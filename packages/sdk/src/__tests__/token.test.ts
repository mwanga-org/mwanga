import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  Server as TokenServer,
  constants,
  decodeExtendedToken,
  decodeToken,
  generateExtendedToken,
  generateToken,
  keyFromHex,
} from "openpayg-token-node";
import {
  deviceHash,
  generateCounterSyncToken,
  generateDaysToken,
  generateOwnershipToken,
  isNineDigitToken,
  startingCodeFor,
} from "../token";
import { createSimulator, enterToken } from "../simulator";
import type { DeviceTokenConfig } from "../types";

interface Vector {
  serial_number: string;
  starting_code: number;
  key: string;
  count: number;
  token_type: "ADD_TIME" | "SET_TIME" | "DISABLE_PAYG" | "COUNTER_SYNC";
  value_raw: number | null;
  restricted_digit_set: boolean;
  extended_token: boolean;
  new_count: number;
  token: string;
}

interface GoldenFixture {
  device: { keyHex: string; startingCode: number; startCount: number };
  tokens: Array<{
    kind: "days" | "ownership";
    value: number;
    prevCount: number;
    count: number;
    token: string;
  }>;
  simulator: {
    entered: Array<{ value: number; count: number; type: number }>;
    paygEnabled: boolean;
    lastCount: number;
  };
}

const vectors: Vector[] = JSON.parse(
  readFileSync(new URL("../vectors/sample_tokens.json", import.meta.url), "utf8"),
);
const golden: GoldenFixture = JSON.parse(
  readFileSync(new URL("../token.golden.json", import.meta.url), "utf8"),
);

const fixtureDevice: DeviceTokenConfig = {
  keyHex: golden.device.keyHex,
  startingCode: golden.device.startingCode,
  startCount: golden.device.startCount,
};

function vectorMode(type: Vector["token_type"]) {
  return type === "ADD_TIME"
    ? constants.TOKEN_TYPE_ADD_TIME
    : constants.TOKEN_TYPE_SET_TIME;
}

function vectorValue(vector: Vector): number {
  if (vector.token_type === "ADD_TIME" || vector.token_type === "SET_TIME") {
    if (vector.value_raw === null) throw new Error("Vector is missing value_raw");
    return vector.value_raw;
  }
  if (vector.token_type === "DISABLE_PAYG") return constants.PAYG_DISABLE_VALUE;
  return constants.COUNTER_SYNC_VALUE;
}

describe("token wrapper", () => {
  it("encodes and decodes all 80 official vectors with the library", () => {
    expect(vectors).toHaveLength(80);
    let passed = 0;
    for (const vector of vectors) {
      const key = keyFromHex(vector.key);
      const mode = vectorMode(vector.token_type);
      const value = vectorValue(vector);
      const encoded = vector.extended_token
        ? generateExtendedToken({
            key,
            startingCode: vector.starting_code,
            value,
            count: vector.count,
            mode,
            restrictedDigitSet: vector.restricted_digit_set,
          })
        : generateToken({
            key,
            startingCode: vector.starting_code,
            value,
            count: vector.count,
            mode,
            restrictedDigitSet: vector.restricted_digit_set,
          });
      expect(encoded.token, vector.serial_number).toBe(vector.token);
      expect(encoded.newCount, vector.serial_number).toBe(vector.new_count);

      const decoded = vector.extended_token
        ? decodeExtendedToken({
            token: vector.token,
            key,
            startingCode: vector.starting_code,
            lastCount: vector.count,
            restrictedDigitSet: vector.restricted_digit_set,
          })
        : decodeToken({
            token: vector.token,
            key,
            startingCode: vector.starting_code,
            lastCount: vector.count,
            restrictedDigitSet: vector.restricted_digit_set,
          });
      expect(decoded.value, vector.serial_number).toBe(value);
      expect(decoded.count, vector.serial_number).toBe(vector.new_count);
      expect(decoded.type, vector.serial_number).toBe(mode);
      passed += 1;
    }
    expect(passed).toBe(80);
  });

  it("runs the lifecycle scenario with replay, set time, disable 998 and counter lockstep", () => {
    const meter = createSimulator(fixtureDevice);
    const key = keyFromHex(fixtureDevice.keyHex);

    const buy30 = generateDaysToken(fixtureDevice, 0, 30);
    expect(buy30).toEqual({ token: "399845819", count: 2 });
    expect(enterToken(meter, buy30.token)).toEqual({
      value: 30,
      count: 2,
      type: constants.TOKEN_TYPE_ADD_TIME,
    });

    expect(enterToken(meter, buy30.token)).toEqual({ value: -2, count: null, type: null });
    expect(meter.count).toBe(2);

    const buy7 = generateDaysToken(fixtureDevice, 2, 7);
    expect(buy7).toEqual({ token: "395084796", count: 4 });
    expect(enterToken(meter, buy7.token)).toEqual({
      value: 7,
      count: 4,
      type: constants.TOKEN_TYPE_ADD_TIME,
    });

    const support = new TokenServer({
      key,
      startingCode: 123456789,
      startingCount: 4,
    }).generateTokenForValue(10, constants.TOKEN_TYPE_SET_TIME);
    expect(support).toBe("867735799");
    expect(enterToken(meter, String(support))).toEqual({
      value: 10,
      count: 5,
      type: constants.TOKEN_TYPE_SET_TIME,
    });

    const addA = generateDaysToken(fixtureDevice, 5, 5);
    const addB = generateDaysToken(fixtureDevice, 6, 3);
    expect(addA).toEqual({ token: "751851794", count: 6 });
    expect(addB).toEqual({ token: "922643792", count: 8 });
    expect(enterToken(meter, addB.token)).toEqual({
      value: 3,
      count: 8,
      type: constants.TOKEN_TYPE_ADD_TIME,
    });
    expect(enterToken(meter, addA.token)).toEqual({
      value: 5,
      count: 6,
      type: constants.TOKEN_TYPE_ADD_TIME,
    });
    expect(meter.count).toBe(8);

    const disable = generateOwnershipToken(fixtureDevice, 8);
    expect(disable).toEqual({ token: "415340787", count: 9 });
    expect(enterToken(meter, disable.token)).toEqual({
      value: 998,
      count: 9,
      type: constants.TOKEN_TYPE_SET_TIME,
    });
    expect(meter.paygEnabled).toBe(false);

    const reactivate = new TokenServer({
      key,
      startingCode: 123456789,
      startingCount: 9,
    }).generateTokenForValue(14, constants.TOKEN_TYPE_SET_TIME);
    expect(reactivate).toBe("799278803");
    expect(enterToken(meter, String(reactivate))).toEqual({
      value: 14,
      count: 11,
      type: constants.TOKEN_TYPE_SET_TIME,
    });
    expect(meter.paygEnabled).toBe(true);
    expect(meter.count).toBe(11);
  });

  it("generates a 999 counter-sync token with an odd next count", () => {
    const sync = generateCounterSyncToken(fixtureDevice, 4);
    expect(sync).toEqual({ token: "343571788", count: 5 });
    expect(sync.count % 2).toBe(1);
    expect(isNineDigitToken(sync.token)).toBe(true);
    expect(() => generateCounterSyncToken(fixtureDevice, -1)).toThrow();
  });

  it("generates the golden fixtures and the golden simulator accepts them", () => {
    const meter = createSimulator(fixtureDevice);
    for (const [index, row] of golden.tokens.entries()) {
      const generated =
        row.kind === "days"
          ? generateDaysToken(fixtureDevice, row.prevCount, row.value)
          : generateOwnershipToken(fixtureDevice, row.prevCount);
      expect(generated.token).toBe(row.token);
      expect(generated.count).toBe(row.count);
      expect(isNineDigitToken(generated.token)).toBe(true);
      expect(enterToken(meter, generated.token)).toEqual(golden.simulator.entered[index]);
    }
    expect(meter.paygEnabled).toBe(golden.simulator.paygEnabled);
    expect(meter.count).toBe(golden.simulator.lastCount);
  });

  it("enforces parity, count jumps and range limits without keeping a counter", () => {
    for (let lastCount = 0; lastCount <= 7; lastCount += 1) {
      const days = generateDaysToken(fixtureDevice, lastCount, 1);
      expect(days.count % 2).toBe(0);
      expect([lastCount + 1, lastCount + 2]).toContain(days.count);

      const ownership = generateOwnershipToken(fixtureDevice, lastCount);
      expect(ownership.count % 2).toBe(1);
      expect([lastCount + 1, lastCount + 2]).toContain(ownership.count);

      // The wrapper is stateless: the same input returns the same token.
      expect(generateDaysToken(fixtureDevice, lastCount, 1)).toEqual(days);
    }

    expect(() => generateDaysToken(fixtureDevice, 0, 0)).toThrow();
    expect(() => generateDaysToken(fixtureDevice, 0, 996)).toThrow();
    expect(() => generateDaysToken(fixtureDevice, 0, -1)).toThrow();
    expect(() => generateDaysToken(fixtureDevice, 0, 1.5)).toThrow();
    expect(() => generateOwnershipToken(fixtureDevice, -1)).toThrow();
    expect(() => generateDaysToken({ ...fixtureDevice, keyHex: "not-a-key" }, 0, 1)).toThrow(
      "Invalid device key",
    );
    expect(() =>
      generateOwnershipToken({ ...fixtureDevice, startingCode: "not-a-code" }, 0),
    ).toThrow("Invalid starting code");
    try {
      generateDaysToken({ ...fixtureDevice, keyHex: "not-a-key" }, 0, 7);
      throw new Error("Expected invalid key to throw");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(message).toBe("Invalid device key");
      expect(message).not.toContain(fixtureDevice.keyHex);
    }
    expect(isNineDigitToken("016609796")).toBe(true);
    expect(isNineDigitToken("16609796")).toBe(false);
    expect(isNineDigitToken(16609796)).toBe(false);
  });

  it("derives the starting code and device hash per the spec", () => {
    expect(startingCodeFor("a29ab82edc5fbbc41ec9530f6dac86b1")).toBe("573664003");
    expect(startingCodeFor("a29ab82edc5fbbc41ec9530f6dac86b1")).toHaveLength(9);
    expect(() => startingCodeFor("bad")).toThrow("Invalid device key");

    // Matches lease 1 in docs/evidence.md (Step 2).
    const hash = deviceHash("MWANGA-STEP2-20261223-001");
    expect(hash).toHaveLength(32);
    expect(Buffer.from(hash).toString("hex")).toBe(
      "4ce23a057b55fb2cec063c3c676e4d126ee8b8c0196d6e36855c7290b0f81f62",
    );
    expect(() => deviceHash("")).toThrow();
  });
});
