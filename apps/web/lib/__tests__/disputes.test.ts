import fs from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";

type DbModule = typeof import("../db");
type DisputeModule = typeof import("../disputes");

let db: DbModule;
let disputes: DisputeModule;

beforeAll(async () => {
  process.env.DATA_DIR = fs.mkdtempSync("/tmp/mwanga-dispute-test-");
  process.env.PUBLIC_URL = "http://localhost:3000";
  vi.resetModules();
  db = await import("../db");
  disputes = await import("../disputes");
});

describe("checkRefundCap", () => {
  it("accepts a positive amount within paid total and cap", () => {
    expect(
      disputes.checkRefundCap({ amount7: 5_000_000n, paidTotal7: 70_000_000n, priorRefunded7: 0n }),
    ).toEqual({ ok: true });
  });

  it("rejects zero and negative amounts", () => {
    expect(
      disputes.checkRefundCap({ amount7: 0n, paidTotal7: 70_000_000n, priorRefunded7: 0n }),
    ).toEqual({ ok: false, reason: "amount" });
    expect(
      disputes.checkRefundCap({ amount7: -1n, paidTotal7: 70_000_000n, priorRefunded7: 0n }),
    ).toEqual({ ok: false, reason: "amount" });
  });

  it("rejects an amount above the lease paid total", () => {
    expect(
      disputes.checkRefundCap({ amount7: 70_000_001n, paidTotal7: 70_000_000n, priorRefunded7: 0n }),
    ).toEqual({ ok: false, reason: "paid" });
  });

  it("enforces the 20.00 USDC per-lease cap across prior refunds", () => {
    expect(
      disputes.checkRefundCap({
        amount7: 150_000_000n,
        paidTotal7: 500_000_000n,
        priorRefunded7: 50_000_001n,
      }),
    ).toEqual({ ok: false, reason: "cap" });
    expect(
      disputes.checkRefundCap({
        amount7: 150_000_000n,
        paidTotal7: 500_000_000n,
        priorRefunded7: 50_000_000n,
      }),
    ).toEqual({ ok: true });
  });
});

describe("dispute record lifecycle", () => {
  it("stores, locks and closes a dispute with its refund tx", () => {
    const row = db.insertDispute({
      leaseId: 20,
      customer: "GCUSTOMER",
      reason: "token missing after payment",
      openedAt: 1_700_000_000,
    });
    expect(row.status).toBe("open");
    expect(db.getDisputeRow(row.id)?.reason).toBe("token missing after payment");

    expect(db.claimDispute(row.id)).toBe(true);
    expect(db.claimDispute(row.id)).toBe(false);

    db.releaseDisputeClaim(row.id);
    expect(db.getDisputeRow(row.id)?.status).toBe("open");
    expect(db.claimDispute(row.id)).toBe(true);

    const closed = db.closeDispute({
      id: row.id,
      status: "refunded",
      note: "duplicate payment",
      refundAmount7: "3500000",
      refundTxHash: "a".repeat(64),
      resolvedAt: 1_700_000_100,
    });
    expect(closed?.status).toBe("refunded");
    expect(closed?.refund_tx_hash).toBe("a".repeat(64));
    expect(db.closeDispute({
      id: row.id,
      status: "rejected",
      note: "",
      refundAmount7: "0",
      refundTxHash: null,
      resolvedAt: 1_700_000_200,
    })).toBeNull();
  });

  it("sums prior refunds for one lease only", () => {
    const first = db.insertDispute({
      leaseId: 21,
      customer: "GCUSTOMER",
      reason: "first",
      openedAt: 1_700_000_000,
    });
    const second = db.insertDispute({
      leaseId: 21,
      customer: "GCUSTOMER",
      reason: "second",
      openedAt: 1_700_000_001,
    });
    db.insertDispute({
      leaseId: 22,
      customer: "GCUSTOMER",
      reason: "other lease",
      openedAt: 1_700_000_002,
    });
    for (const [id, amount] of [[first.id, "2000000"], [second.id, "1000000"]] as const) {
      db.claimDispute(id);
      db.closeDispute({
        id,
        status: "refunded",
        note: "",
        refundAmount7: amount,
        refundTxHash: "b".repeat(64),
        resolvedAt: 1_700_000_100,
      });
    }
    expect(db.refundedTotalForLease(21)).toBe(3_000_000n);
    expect(db.refundedTotalForLease(22)).toBe(0n);
  });
});
