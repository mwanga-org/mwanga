import fs from "node:fs";
import { describe, expect, it, beforeAll, vi } from "vitest";
import type { DemoClaimResult } from "../db";

let claimDemoRun: (params: {
  nowSec: number;
  staleBeforeSec: number;
  ip: string;
  cooldownMs: number;
  dailyRuns: number;
  ipDailyRuns: number;
}) => DemoClaimResult;

beforeAll(async () => {
  process.env.DATA_DIR = fs.mkdtempSync("/tmp/mwanga-demo-test-");
  process.env.PUBLIC_URL = "http://localhost:3000";
  vi.resetModules();
  const mod = await import("../db");
  claimDemoRun = mod.claimDemoRun;
});

describe("claimDemoRun", () => {
  it("allows one run and blocks a second while it is running", () => {
    const first = claimDemoRun({
      nowSec: 100_000,
      staleBeforeSec: 99_900,
      ip: "x",
      cooldownMs: 30_000,
      dailyRuns: 5,
      ipDailyRuns: 2,
    });
    const second = claimDemoRun({
      nowSec: 100_001,
      staleBeforeSec: 99_900,
      ip: "x",
      cooldownMs: 30_000,
      dailyRuns: 5,
      ipDailyRuns: 2,
    });
    expect(first.ok).toBe(true);
    expect(second).toEqual({ ok: false, reason: "busy" });
  });

  it("applies the global cooldown", () => {
    const result = claimDemoRun({
      nowSec: 100_010,
      staleBeforeSec: 100_600,
      ip: "x",
      cooldownMs: 30_000,
      dailyRuns: 5,
      ipDailyRuns: 2,
    });
    expect(result.ok).toBe(false);
    if (!result.ok && result.reason === "cooldown") {
      expect(result.retryAfterS).toBe(20);
    } else {
      throw new Error("expected cooldown");
    }
  });

  it("does not treat a stale running row as busy", () => {
    const result = claimDemoRun({
      nowSec: 100_500,
      staleBeforeSec: 100_400,
      ip: "x",
      cooldownMs: 30_000,
      dailyRuns: 5,
      ipDailyRuns: 2,
    });
    expect(result.ok).toBe(true);
  });

  it("enforces the global daily limit", () => {
    const base = {
      cooldownMs: 0,
      dailyRuns: 2,
      ipDailyRuns: 5,
    };
    const first = claimDemoRun({ nowSec: 200_000, staleBeforeSec: 1_000_000, ip: "a", ...base });
    const second = claimDemoRun({ nowSec: 200_001, staleBeforeSec: 1_000_000, ip: "b", ...base });
    const third = claimDemoRun({ nowSec: 200_002, staleBeforeSec: 1_000_000, ip: "c", ...base });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(third).toEqual({ ok: false, reason: "daily_limit" });
  });

  it("enforces the per-IP daily limit", () => {
    const base = {
      cooldownMs: 0,
      dailyRuns: 5,
      ipDailyRuns: 2,
    };
    const first = claimDemoRun({ nowSec: 300_000, staleBeforeSec: 1_000_000, ip: "same", ...base });
    const second = claimDemoRun({ nowSec: 300_001, staleBeforeSec: 1_000_000, ip: "same", ...base });
    const third = claimDemoRun({ nowSec: 300_002, staleBeforeSec: 1_000_000, ip: "same", ...base });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(third).toMatchObject({ ok: false, reason: "ip_daily_limit", dailyLimit: 2 });
  });
});