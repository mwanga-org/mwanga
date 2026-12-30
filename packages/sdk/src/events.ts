import { scValToNative, xdr } from "@stellar/stellar-sdk";
import { deployment } from "./addresses";
import type { TokenKind } from "./types";

export interface LeaseEventRecord {
  topic: readonly xdr.ScVal[];
  value: xdr.ScVal;
  txHash?: string;
  ledger?: number;
  contractId?: string | { toString(): string };
}

interface EventMeta {
  txHash?: string;
  ledger?: number;
}

export type LeaseCreatedEvent = EventMeta & {
  type: "lease_created";
  leaseId: number;
  operator: string;
  customer: string;
  deviceHash: string;
  pricePerDay7: bigint;
  totalDays: number;
  startCount: number;
};

export type PaymentRecordedEvent = EventMeta & {
  type: "payment_recorded";
  leaseId: number;
  customer: string;
  days: number;
  amount7: bigint;
  paidDays: number;
};

export type TokenIssuedEvent = EventMeta & {
  type: "token_issued";
  leaseId: number;
  seq: number;
  kind: TokenKind;
  value: number;
  count: number;
  token: string;
};

export type LeaseOwnedEvent = EventMeta & {
  type: "lease_owned";
  leaseId: number;
  seq: number;
  count: number;
  token: string;
};

export type LeaseCancelledEvent = EventMeta & {
  type: "lease_cancelled";
  leaseId: number;
};

export type PausedChangedEvent = EventMeta & {
  type: "paused_changed";
  paused: boolean;
};

export type LeaseEvent =
  | LeaseCreatedEvent
  | PaymentRecordedEvent
  | TokenIssuedEvent
  | LeaseOwnedEvent
  | LeaseCancelledEvent
  | PausedChangedEvent;

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) {
    return Number(value.trim());
  }
  throw new Error("Expected an integer event field");
}

function toBigInt(value: unknown): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") return BigInt(value);
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) {
    return BigInt(value.trim());
  }
  throw new Error("Expected a bigint event field");
}

function bytesToHex(value: unknown): string {
  if (typeof value === "string" && /^[0-9a-fA-F]{64}$/.test(value)) {
    return value.toLowerCase();
  }
  if (Array.isArray(value) || value instanceof Uint8Array) {
    return Array.from(value as ArrayLike<number>)
      .map((byte) => Number(byte).toString(16).padStart(2, "0"))
      .join("");
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([key]) => /^\d+$/.test(key))
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([, byte]) => Number(byte));
    if (entries.length === 32) {
      return entries.map((byte) => byte.toString(16).padStart(2, "0")).join("");
    }
  }
  throw new Error("Expected bytes event field");
}

function tokenString(value: unknown): string {
  return String(toNumber(value)).padStart(9, "0");
}

function enumName(value: unknown): string {
  if (Array.isArray(value) && value.length > 0) return String(value[0]);
  return String(value);
}

function tokenKind(value: unknown): TokenKind {
  const name = enumName(value).toLowerCase();
  if (name === "days" || name === "ownership" || name === "sync") return name;
  throw new Error("Unknown token kind in event");
}

function eventName(record: LeaseEventRecord): string | null {
  const topic = record.topic?.[0];
  if (!topic) return null;
  const value = scValToNative(topic);
  return typeof value === "string" ? value : null;
}

function meta(record: LeaseEventRecord): EventMeta {
  return {
    txHash: typeof record.txHash === "string" ? record.txHash : undefined,
    ledger: typeof record.ledger === "number" ? record.ledger : undefined,
  };
}

/**
 * Decode Mwanga lease contract events from Stellar RPC event records.
 * Unknown event names are ignored. Other contracts are filtered out when a
 * contractId is supplied; records with no contractId are accepted.
 */
export function decodeLeaseEvents(
  records: readonly LeaseEventRecord[],
  contractId: string = deployment.contract,
): LeaseEvent[] {
  const decoded: LeaseEvent[] = [];
  for (const record of records) {
    if (record.contractId !== undefined) {
      const recordContract = String(record.contractId);
      if (recordContract !== contractId) continue;
    }
    const name = eventName(record);
    if (!name) continue;
    const rawValue = record.value ? scValToNative(record.value) : null;
    if (!rawValue || typeof rawValue !== "object") continue;
    const data = rawValue as Record<string, unknown>;
    const base = meta(record);
    switch (name) {
      case "lease_created":
        decoded.push({
          type: "lease_created",
          ...base,
          leaseId: toNumber(data.lease_id),
          operator: String(data.operator),
          customer: String(data.customer),
          deviceHash: bytesToHex(data.device_hash),
          pricePerDay7: toBigInt(data.price_per_day7),
          totalDays: toNumber(data.total_days),
          startCount: toNumber(data.start_count),
        });
        break;
      case "payment_recorded":
        decoded.push({
          type: "payment_recorded",
          ...base,
          leaseId: toNumber(data.lease_id),
          customer: String(data.customer),
          days: toNumber(data.days),
          amount7: toBigInt(data.amount7),
          paidDays: toNumber(data.paid_days),
        });
        break;
      case "token_issued":
        decoded.push({
          type: "token_issued",
          ...base,
          leaseId: toNumber(data.lease_id),
          seq: toNumber(data.seq),
          kind: tokenKind(data.kind),
          value: toNumber(data.value),
          count: toNumber(data.count),
          token: tokenString(data.token),
        });
        break;
      case "lease_owned":
        decoded.push({
          type: "lease_owned",
          ...base,
          leaseId: toNumber(data.lease_id),
          seq: toNumber(data.seq),
          count: toNumber(data.count),
          token: tokenString(data.token),
        });
        break;
      case "lease_cancelled":
        decoded.push({
          type: "lease_cancelled",
          ...base,
          leaseId: toNumber(data.lease_id),
        });
        break;
      case "paused_changed":
        decoded.push({
          type: "paused_changed",
          ...base,
          paused: Boolean(data.paused),
        });
        break;
      default:
        break;
    }
  }
  return decoded;
}
