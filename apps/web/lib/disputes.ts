import { createLeaseClient, getDeployment } from "@mwanga/sdk";
import type { DisputeDto } from "./api";
import {
  acquireLeaseLock,
  claimDispute,
  closeDispute,
  getDisputeRow,
  insertDispute,
  listDisputeRows,
  refundedTotalForLease,
  releaseDisputeClaim,
  releaseLeaseLock,
} from "./db";
import type { DisputeRow } from "./db";
import { formatAmount7 } from "./format";
import { HttpError } from "./http";
import { operatorRefundUsdc, readLeaseWithRetry } from "./operator";

// Hard cap for operator-led refunds on one lease (20.00 testnet USDC, 7 decimals).
export const REFUND_CAP_PER_LEASE7 = 200_000_000n;
const MAX_TEXT = 500;
const REFUND_LOCK_TTL_MS = 120_000;

export type RefundCapResult =
  | { ok: true }
  | { ok: false; reason: "amount" | "paid" | "cap" };

export function checkRefundCap(params: {
  amount7: bigint;
  paidTotal7: bigint;
  priorRefunded7: bigint;
}): RefundCapResult {
  if (params.amount7 <= 0n) return { ok: false, reason: "amount" };
  if (params.amount7 > params.paidTotal7) return { ok: false, reason: "paid" };
  if (params.priorRefunded7 + params.amount7 > REFUND_CAP_PER_LEASE7) {
    return { ok: false, reason: "cap" };
  }
  return { ok: true };
}

export function disputeToDto(row: DisputeRow): DisputeDto {
  return {
    id: row.id,
    leaseId: row.lease_id,
    customer: row.customer,
    reason: row.reason,
    status: row.status,
    note: row.note,
    refundAmount7: row.refund_amount7,
    refundTxHash: row.refund_tx_hash,
    openedAt: row.opened_at,
    resolvedAt: row.resolved_at,
  };
}

export function listDisputes(leaseId?: number): DisputeDto[] {
  return listDisputeRows(100, leaseId).map(disputeToDto);
}

export async function openDispute(params: {
  leaseId: number;
  reason: string;
}): Promise<DisputeDto> {
  const reason = params.reason.trim();
  if (reason.length < 3) {
    throw new HttpError(400, "bad_input", "reason must be at least 3 characters");
  }
  if (reason.length > MAX_TEXT) {
    throw new HttpError(400, "bad_input", "reason is too long");
  }
  const lease = await readLeaseWithRetry(createLeaseClient(), params.leaseId, 2);
  if (lease.operator !== getDeployment().operator) {
    throw new HttpError(403, "bad_input", "this operator does not own this lease");
  }
  const row = insertDispute({
    leaseId: params.leaseId,
    customer: lease.customer,
    reason,
    openedAt: Math.floor(Date.now() / 1000),
  });
  return disputeToDto(row);
}

export async function resolveDispute(params: {
  id: number;
  action: "refund" | "reject";
  amount7?: bigint;
  note?: string;
}): Promise<DisputeDto> {
  const note = (params.note ?? "").trim();
  if (note.length > MAX_TEXT) {
    throw new HttpError(400, "bad_input", "note is too long");
  }
  const existing = getDisputeRow(params.id);
  if (!existing) {
    throw new HttpError(404, "not_found", "dispute not found");
  }
  if (existing.status !== "open") {
    throw new HttpError(409, "not_open", "this dispute is already resolved or in progress");
  }
  if (params.action === "refund" && (params.amount7 === undefined || params.amount7 <= 0n)) {
    throw new HttpError(400, "bad_input", "refund amount must be more than 0");
  }
  if (!acquireLeaseLock(existing.lease_id, REFUND_LOCK_TTL_MS)) {
    throw new HttpError(409, "busy", "another action is in progress for this lease");
  }
  try {
    if (!claimDispute(params.id)) {
      throw new HttpError(409, "not_open", "this dispute is already resolved or in progress");
    }
    let refundSent: string | null = null;
    try {
      const now = Math.floor(Date.now() / 1000);
      if (params.action === "reject") {
        const closed = closeDispute({
          id: params.id,
          status: "rejected",
          note,
          refundAmount7: "0",
          refundTxHash: null,
          resolvedAt: now,
        });
        if (!closed) throw new HttpError(409, "not_open", "this dispute changed state. Refresh.");
        return disputeToDto(closed);
      }

      const amount7 = params.amount7!;
      const lease = await readLeaseWithRetry(createLeaseClient(), existing.lease_id, 2);
      if (lease.operator !== getDeployment().operator) {
        throw new HttpError(403, "bad_input", "this operator does not own this lease");
      }
      if (lease.customer !== existing.customer) {
        throw new HttpError(409, "bad_input", "lease customer does not match the dispute record");
      }
      const paidTotal7 = lease.pricePerDay7 * BigInt(lease.paidDays);
      const cap = checkRefundCap({
        amount7,
        paidTotal7,
        priorRefunded7: refundedTotalForLease(existing.lease_id),
      });
      if (!cap.ok) {
        if (cap.reason === "paid") {
          throw new HttpError(409, "refund_cap", "refund cannot exceed the amount paid on this lease");
        }
        if (cap.reason === "cap") {
          throw new HttpError(
            409,
            "refund_cap",
            `refund limit for one lease is ${formatAmount7(REFUND_CAP_PER_LEASE7)} USDC`,
          );
        }
        throw new HttpError(400, "bad_input", "refund amount must be more than 0");
      }

      const sent = await operatorRefundUsdc(lease.customer, amount7);
      refundSent = sent.txHash;
      const closed = closeDispute({
        id: params.id,
        status: "refunded",
        note,
        refundAmount7: amount7.toString(),
        refundTxHash: sent.txHash,
        resolvedAt: now,
      });
      if (!closed) {
        throw new HttpError(500, "issue_failed", "refund was sent but the dispute record could not be closed", {
          txHash: sent.txHash,
        });
      }
      return disputeToDto(closed);
    } catch (error) {
      if (refundSent) {
        // A refund left the operator wallet. Keep the record locked and try to
        // store the hash so a retry cannot send a second refund.
        try {
          closeDispute({
            id: params.id,
            status: "refunded",
            note,
            refundAmount7: String(params.amount7 ?? 0n),
            refundTxHash: refundSent,
            resolvedAt: Math.floor(Date.now() / 1000),
          });
        } catch {
          // Keep the processing status so the row cannot be refunded again.
        }
      } else {
        releaseDisputeClaim(params.id);
      }
      throw error;
    }
  } finally {
    releaseLeaseLock(existing.lease_id);
  }
}
