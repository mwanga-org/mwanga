import { constants } from "openpayg-token-node";
import type { Lease, TokenKind } from "./types";

export const MIN_PRICE_PER_DAY7 = 1n;
export const MAX_PRICE_PER_DAY7 = 100_000_000_000n;
export const MIN_TOTAL_DAYS = 1;
export const MAX_TOTAL_DAYS = 365;
export const MAX_DAYS_PER_PAYMENT = 7;
export const MAX_START_COUNT = 1_000_000;
export const MAX_TOKEN_VALUE = 999_999_999;
export const MIN_TOKEN_DAYS = 1;
export const MAX_TOKEN_DAYS = constants.MAX_ACTIVATION_VALUE;
export const OWNERSHIP_VALUE = constants.PAYG_DISABLE_VALUE;
export const COUNTER_SYNC_VALUE = constants.COUNTER_SYNC_VALUE;

export type IssueBlockReason =
  | "inactive"
  | "no_credit"
  | "credit_too_large"
  | "not_fully_paid";

export interface IssueDecision {
  ok: boolean;
  days: number;
  reason?: IssueBlockReason;
}

export function creditOf(lease: Pick<Lease, "paidDays" | "tokenDays">): number {
  return lease.paidDays - lease.tokenDays;
}

export function canIssueDays(
  lease: Pick<Lease, "status" | "paidDays" | "tokenDays">,
): IssueDecision {
  if (lease.status !== "active") {
    return { ok: false, days: 0, reason: "inactive" };
  }
  const credit = creditOf(lease);
  if (credit <= 0) {
    return { ok: false, days: 0, reason: "no_credit" };
  }
  if (credit > MAX_TOKEN_DAYS) {
    return { ok: false, days: 0, reason: "credit_too_large" };
  }
  return { ok: true, days: credit };
}

export function canIssueOwnership(
  lease: Pick<Lease, "status" | "paidDays" | "totalDays">,
): IssueDecision {
  if (lease.status !== "active" || lease.paidDays !== lease.totalDays) {
    return { ok: false, days: 0, reason: "not_fully_paid" };
  }
  return { ok: true, days: 0 };
}

/**
 * The library's count rule: the next count is last + 1 or last + 2.
 * Add Time (days) uses an even count; Set Time / ownership / sync uses an odd count.
 */
export function expectedNextCounts(lastTokenCount: number): {
  days: number;
  ownership: number;
} {
  if (!Number.isInteger(lastTokenCount) || lastTokenCount < 0) {
    throw new RangeError("lastTokenCount must be a non-negative integer");
  }
  return {
    days: lastTokenCount + (lastTokenCount % 2 === 1 ? 1 : 2),
    ownership: lastTokenCount + (lastTokenCount % 2 === 0 ? 1 : 2),
  };
}

export function isValidNextCount(
  lastTokenCount: number,
  count: number,
  kind: TokenKind,
): boolean {
  if (!Number.isInteger(count) || count < 0) return false;
  const expected = expectedNextCounts(lastTokenCount);
  return count === (kind === "days" ? expected.days : expected.ownership);
}

export function isValidTokenString(value: unknown): value is string {
  return typeof value === "string" && /^\d{9}$/.test(value);
}

export function parseAmount7(value: unknown): bigint | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  try {
    return BigInt(trimmed);
  } catch {
    return null;
  }
}

export function isValidPricePerDay7(value: bigint): boolean {
  return value >= MIN_PRICE_PER_DAY7 && value <= MAX_PRICE_PER_DAY7;
}

export function isValidPaymentDays(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= MAX_DAYS_PER_PAYMENT;
}

export function isValidTotalDays(value: number): boolean {
  return Number.isInteger(value) && value >= MIN_TOTAL_DAYS && value <= MAX_TOTAL_DAYS;
}

export function isValidStartCount(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= MAX_START_COUNT;
}
