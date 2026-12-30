import { describe, expect, it } from "vitest";
import {
  MAX_PRICE_PER_DAY7,
  MAX_TOKEN_DAYS,
  MIN_PRICE_PER_DAY7,
  canIssueDays,
  canIssueOwnership,
  creditOf,
  expectedNextCounts,
  isValidNextCount,
  isValidPaymentDays,
  isValidPricePerDay7,
  isValidStartCount,
  isValidTokenString,
  isValidTotalDays,
  parseAmount7,
} from "../policy";
import type { Lease } from "../types";

const baseLease: Lease = {
  id: 1,
  operator: "GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH",
  customer: "GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS",
  deviceHash: "4ce23a057b55fb2cec063c3c676e4d126ee8b8c0196d6e36855c7290b0f81f62",
  pricePerDay7: 5_000_000n,
  totalDays: 14,
  paidDays: 7,
  tokenDays: 0,
  startCount: 0,
  lastTokenCount: 0,
  tokenSeq: 0,
  status: "active",
  createdAt: 1_797_985_377,
};

describe("policy helpers", () => {
  it("computes credit and can-issue-days decisions", () => {
    expect(creditOf(baseLease)).toBe(7);
    expect(canIssueDays(baseLease)).toEqual({ ok: true, days: 7 });
    expect(canIssueDays({ ...baseLease, paidDays: 14, tokenDays: 7 })).toEqual({
      ok: true,
      days: 7,
    });
    expect(canIssueDays({ ...baseLease, tokenDays: 7 })).toMatchObject({
      ok: false,
      reason: "no_credit",
    });
    const hugeCredit: Lease = {
      ...baseLease,
      totalDays: 1200,
      paidDays: 1000,
      tokenDays: 0,
    };
    expect(canIssueDays(hugeCredit)).toMatchObject({
      ok: false,
      reason: "credit_too_large",
    });
    expect(canIssueDays({ ...baseLease, status: "owned" })).toMatchObject({
      ok: false,
      reason: "inactive",
    });
    expect(MAX_TOKEN_DAYS).toBe(995);
  });

  it("checks ownership eligibility only for active fully paid leases", () => {
    const fullyPaid: Lease = { ...baseLease, paidDays: 14, tokenDays: 14 };
    expect(canIssueOwnership(fullyPaid)).toEqual({ ok: true, days: 0 });
    expect(canIssueOwnership(baseLease)).toMatchObject({
      ok: false,
      reason: "not_fully_paid",
    });
    expect(
      canIssueOwnership({ ...fullyPaid, status: "owned" }),
    ).toMatchObject({ ok: false, reason: "not_fully_paid" });
    expect(
      canIssueOwnership({ ...fullyPaid, status: "cancelled" }),
    ).toMatchObject({ ok: false, reason: "not_fully_paid" });
  });

  it("predicts the next counts and validates them by kind", () => {
    expect(expectedNextCounts(0)).toEqual({ days: 2, ownership: 1 });
    expect(expectedNextCounts(1)).toEqual({ days: 2, ownership: 3 });
    expect(expectedNextCounts(2)).toEqual({ days: 4, ownership: 3 });
    expect(expectedNextCounts(3)).toEqual({ days: 4, ownership: 5 });
    expect(expectedNextCounts(4)).toEqual({ days: 6, ownership: 5 });
    expect(expectedNextCounts(5)).toEqual({ days: 6, ownership: 7 });
    expect(expectedNextCounts(6)).toEqual({ days: 8, ownership: 7 });
    expect(expectedNextCounts(7)).toEqual({ days: 8, ownership: 9 });
    expect(isValidNextCount(0, 2, "days")).toBe(true);
    expect(isValidNextCount(0, 1, "ownership")).toBe(true);
    expect(isValidNextCount(0, 1, "sync")).toBe(true);
    expect(isValidNextCount(0, 1, "days")).toBe(false);
    expect(isValidNextCount(0, 3, "days")).toBe(false);
    expect(isValidNextCount(4, 5, "ownership")).toBe(true);
    expect(isValidNextCount(4, 6, "ownership")).toBe(false);
    expect(isValidNextCount(4, 6, "sync")).toBe(false);
    expect(() => expectedNextCounts(-1)).toThrow();
  });

  it("validates prices, days, counts and token strings", () => {
    expect(parseAmount7("5000000")).toBe(5_000_000n);
    expect(parseAmount7(" 50 ")).toBe(50n);
    expect(parseAmount7("1.5")).toBeNull();
    expect(parseAmount7("-1")).toBeNull();
    expect(parseAmount7("")).toBeNull();
    expect(parseAmount7(50)).toBeNull();
    expect(isValidPricePerDay7(MIN_PRICE_PER_DAY7)).toBe(true);
    expect(isValidPricePerDay7(MAX_PRICE_PER_DAY7)).toBe(true);
    expect(isValidPricePerDay7(0n)).toBe(false);
    expect(isValidPricePerDay7(MAX_PRICE_PER_DAY7 + 1n)).toBe(false);
    expect(isValidPaymentDays(1)).toBe(true);
    expect(isValidPaymentDays(7)).toBe(true);
    expect(isValidPaymentDays(0)).toBe(false);
    expect(isValidPaymentDays(8)).toBe(false);
    expect(isValidPaymentDays(1.5)).toBe(false);
    expect(isValidTotalDays(1)).toBe(true);
    expect(isValidTotalDays(365)).toBe(true);
    expect(isValidTotalDays(0)).toBe(false);
    expect(isValidTotalDays(366)).toBe(false);
    expect(isValidStartCount(0)).toBe(true);
    expect(isValidStartCount(1_000_000)).toBe(true);
    expect(isValidStartCount(1_000_001)).toBe(false);
    expect(isValidStartCount(-1)).toBe(false);
    expect(isValidTokenString("016609796")).toBe(true);
    expect(isValidTokenString("16609796")).toBe(false);
    expect(isValidTokenString("12345678a")).toBe(false);
    expect(isValidTokenString(123456789)).toBe(false);
  });
});
