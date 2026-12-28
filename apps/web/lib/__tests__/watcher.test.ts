import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  listLeaseRows: vi.fn(),
  getDeviceByLeaseId: vi.fn(),
  setKvValue: vi.fn(),
  getKvValue: vi.fn((): string | null => null),
  readLeaseWithRetry: vi.fn(),
  issueLeaseToken: vi.fn(),
  createLeaseClient: vi.fn(() => ({})),
}));

vi.mock("../db", () => ({
  listLeaseRows: mocks.listLeaseRows,
  getDeviceByLeaseId: mocks.getDeviceByLeaseId,
  setKvValue: mocks.setKvValue,
  getKvValue: mocks.getKvValue,
}));
vi.mock("../operator", () => ({
  readLeaseWithRetry: mocks.readLeaseWithRetry,
  issueLeaseToken: mocks.issueLeaseToken,
}));
vi.mock("@mwanga/sdk", () => ({ createLeaseClient: mocks.createLeaseClient }));
vi.mock("../env", () => ({ getEnv: () => ({ operatorSecret: "test-secret" }) }));

import {
  evaluateWatcherHealth,
  getWatcherLastRun,
  runWatcherTick,
  watcherStaleAfterSeconds,
} from "../watcher";

function lease(overrides: Record<string, unknown> = {}) {
  return {
    id: 7,
    operator: "GOPERATOR",
    customer: "GCUSTOMER",
    deviceHash: "00".repeat(32),
    pricePerDay7: 5_000_000n,
    totalDays: 14,
    paidDays: 0,
    tokenDays: 0,
    startCount: 0,
    lastTokenCount: 0,
    tokenSeq: 0,
    status: "active",
    createdAt: 0,
    ...overrides,
  };
}

function issued(seq: number, kind: "days" | "ownership", count: number) {
  return {
    seq,
    kind,
    value: kind === "ownership" ? 998 : 1,
    days: kind === "ownership" ? 0 : 1,
    count,
    token: "000000001",
    txHash: "00".repeat(32),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listLeaseRows.mockReturnValue([{ id: 7 }]);
  mocks.getDeviceByLeaseId.mockReturnValue({ id: "device-1", lease_id: 7 });
  mocks.issueLeaseToken.mockResolvedValue(issued(1, "days", 2));
});

describe("payment watcher", () => {
  it("issues a days token for unissued credit", async () => {
    mocks.readLeaseWithRetry
      .mockResolvedValueOnce(lease({ paidDays: 5, tokenDays: 0, totalDays: 14 }))
      .mockResolvedValueOnce(lease({ paidDays: 5, tokenDays: 5, totalDays: 14 }));

    await runWatcherTick();

    expect(mocks.issueLeaseToken).toHaveBeenCalledTimes(1);
    expect(mocks.issueLeaseToken).toHaveBeenCalledWith(7, "days");
  });

  it("does nothing when there is no credit and the lease is not fully paid", async () => {
    mocks.readLeaseWithRetry.mockResolvedValue(
      lease({ paidDays: 0, tokenDays: 0, totalDays: 14 }),
    );

    await runWatcherTick();

    expect(mocks.issueLeaseToken).not.toHaveBeenCalled();
  });

  it("issues days then ownership when the payment completes the lease", async () => {
    mocks.readLeaseWithRetry
      .mockResolvedValueOnce(lease({ paidDays: 2, tokenDays: 1, totalDays: 2 }))
      .mockResolvedValueOnce(lease({ paidDays: 2, tokenDays: 2, totalDays: 2 }));
    mocks.issueLeaseToken
      .mockResolvedValueOnce(issued(1, "days", 2))
      .mockResolvedValueOnce(issued(2, "ownership", 5));

    await runWatcherTick();

    expect(mocks.issueLeaseToken).toHaveBeenCalledTimes(2);
    expect(mocks.issueLeaseToken).toHaveBeenNthCalledWith(1, 7, "days");
    expect(mocks.issueLeaseToken).toHaveBeenNthCalledWith(2, 7, "ownership");
  });

  it("issues ownership only when fully paid and all credit is tokenised", async () => {
    mocks.readLeaseWithRetry.mockResolvedValue(
      lease({ paidDays: 2, tokenDays: 2, totalDays: 2 }),
    );
    mocks.issueLeaseToken.mockResolvedValue(issued(3, "ownership", 5));

    await runWatcherTick();

    expect(mocks.issueLeaseToken).toHaveBeenCalledTimes(1);
    expect(mocks.issueLeaseToken).toHaveBeenCalledWith(7, "ownership");
  });

  it("skips leases with no device row and inactive leases", async () => {
    mocks.getDeviceByLeaseId.mockReturnValue(null);
    await runWatcherTick();
    expect(mocks.issueLeaseToken).not.toHaveBeenCalled();

    mocks.getDeviceByLeaseId.mockReturnValue({ id: "device-1", lease_id: 7 });
    mocks.readLeaseWithRetry.mockResolvedValue(
      lease({ paidDays: 2, tokenDays: 0, totalDays: 2, status: "owned" }),
    );
    await runWatcherTick();
    expect(mocks.issueLeaseToken).not.toHaveBeenCalled();
  });

  it("records a short error in the last-run ledger and keeps going", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.readLeaseWithRetry.mockResolvedValue(
      lease({ paidDays: 1, tokenDays: 0, totalDays: 14 }),
    );
    mocks.issueLeaseToken.mockRejectedValue(new Error("boom"));

    await runWatcherTick();

    expect(warn).toHaveBeenCalledWith("payment-watcher: lease=7 failed: boom");
    const ledgerArg = mocks.setKvValue.mock.calls.find(
      (call: unknown[]) => call[0] === "watcher_last_run",
    );
    expect(ledgerArg).toBeTruthy();
    const ledger = JSON.parse(String(ledgerArg![1]));
    expect(ledger.errors).toBe(1);
    expect(ledger.lastError).toBe("boom");
    warn.mockRestore();
  });

  it("returns the stored ledger for valid JSON", () => {
    mocks.getKvValue.mockReturnValueOnce(
      JSON.stringify({ at: 1700000000, checked: 3, maxLeaseId: 9, errors: 1, lastError: "boom" }),
    );

    expect(getWatcherLastRun()).toEqual({
      at: 1700000000,
      checked: 3,
      maxLeaseId: 9,
      errors: 1,
      lastError: "boom",
    });
  });

  it("returns null for malformed JSON", () => {
    mocks.getKvValue.mockReturnValueOnce("{not json");

    expect(getWatcherLastRun()).toBeNull();
  });

  it("returns null when no ledger is stored", () => {
    mocks.getKvValue.mockReturnValueOnce(null);

    expect(getWatcherLastRun()).toBeNull();
    expect(mocks.getKvValue).toHaveBeenCalledWith("watcher_last_run");
  });
});

describe("watcher health check", () => {
  const realNow = Math.floor(Date.now() / 1000);
  const base = {
    at: realNow,
    checked: 10,
    maxLeaseId: 16,
    errors: 0,
    lastError: null,
  };
  const staleAfter = watcherStaleAfterSeconds();

  afterEach(() => {
    vi.useRealTimers();
  });

  it("passes for a fresh clean ledger", () => {
    expect(evaluateWatcherHealth(base, base.at + 30)).toEqual({
      ok: true,
      state: "ok",
      message: null,
    });
  });

  it("fails on recorded errors, including during startup grace", () => {
    for (const now of [realNow, realNow + staleAfter + 100]) {
      const result = evaluateWatcherHealth(
        { ...base, errors: 2, lastError: "rpc unavailable" },
        now,
      );
      expect(result.ok).toBe(false);
      expect(result.state).toBe("errors");
      expect(result.message).toBe("payment watcher had 2 errors: rpc unavailable");
    }
  });

  it("fails when the ledger stops updating after startup grace", () => {
    vi.useFakeTimers();
    vi.setSystemTime(realNow * 1000);
    expect(evaluateWatcherHealth(base, base.at + staleAfter).ok).toBe(true);
    const now = realNow + staleAfter + 1;
    vi.setSystemTime(now * 1000);
    const result = evaluateWatcherHealth(base, now);
    expect(result.ok).toBe(false);
    expect(result.state).toBe("stale");
    expect(result.message).toContain("stopped updating");
  });

  it("treats a missing ledger as starting during grace, then stale", () => {
    vi.useFakeTimers();
    vi.setSystemTime(realNow * 1000);
    expect(evaluateWatcherHealth(null, realNow)).toEqual({
      ok: true,
      state: "starting",
      message: null,
    });
    const now = realNow + staleAfter + 1;
    vi.setSystemTime(now * 1000);
    expect(evaluateWatcherHealth(null, now)).toEqual({
      ok: false,
      state: "stale",
      message: "payment watcher has no valid run record",
    });
  });

  it("allows a stale existing ledger during startup grace only", () => {
    vi.useFakeTimers();
    vi.setSystemTime(realNow * 1000);
    const staleLedger = { ...base, at: realNow - 500 };
    expect(evaluateWatcherHealth(staleLedger, realNow)).toEqual({
      ok: true,
      state: "starting",
      message: null,
    });
    const now = realNow + staleAfter + 1;
    vi.setSystemTime(now * 1000);
    const late = evaluateWatcherHealth(staleLedger, now);
    expect(late.ok).toBe(false);
    expect(late.state).toBe("stale");
    expect(late.message).toContain("stopped updating");
  });
});
