import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { constants } from "openpayg-token-node";
import {
  generateCounterSyncToken,
  generateDaysToken,
  generateOwnershipToken,
} from "../token";
import { createSimulator, enterToken, simulatorView } from "../simulator";
import type { DeviceTokenConfig } from "../types";

interface GoldenFixture {
  device: { keyHex: string; startingCode: number; startCount: number };
  tokens: Array<{ kind: "days" | "ownership"; value: number; prevCount: number; count: number; token: string }>;
  simulator: {
    entered: Array<{ value: number; count: number; type: number }>;
    paygEnabled: boolean;
    lastCount: number;
  };
}

const golden: GoldenFixture = JSON.parse(
  readFileSync(new URL("../token.golden.json", import.meta.url), "utf8"),
);
const fixtureDevice: DeviceTokenConfig = {
  keyHex: golden.device.keyHex,
  startingCode: golden.device.startingCode,
  startCount: golden.device.startCount,
};

describe("simulator wrapper", () => {
  it("accepts days tokens, reports days left and never exposes the key", () => {
    const meter = createSimulator(fixtureDevice);
    const days7 = generateDaysToken(fixtureDevice, 0, 7);
    const result = enterToken(meter, days7.token);
    expect(result).toEqual({
      value: 7,
      count: 2,
      type: constants.TOKEN_TYPE_ADD_TIME,
    });
    const view = simulatorView(meter, result);
    expect(view.paygEnabled).toBe(true);
    expect(view.lastCount).toBe(2);
    expect(view.result).toBe("accepted");
    expect(view.value).toBe(7);
    expect(view.count).toBe(2);
    expect(view.type).toBe(constants.TOKEN_TYPE_ADD_TIME);
    expect(view.daysLeft).toBeGreaterThan(6.9);
    expect(view.daysLeft).toBeLessThanOrEqual(7);
    expect(view.usedCounts).toContain(2);
    expect(Object.keys(view).sort()).toEqual(
      [
        "count",
        "daysLeft",
        "lastCount",
        "paygEnabled",
        "result",
        "type",
        "usedCounts",
        "value",
      ].sort(),
    );
    expect("keyHex" in view).toBe(false);
    expect("key" in view).toBe(false);
    expect(JSON.stringify(view)).not.toContain(fixtureDevice.keyHex);
  });

  it("accepts the golden sequence, disables PAYGo on 998 and handles replay", () => {
    const meter = createSimulator(fixtureDevice);
    let lastResult = null;
    for (const [index, row] of golden.tokens.entries()) {
      const generated =
        row.kind === "days"
          ? generateDaysToken(fixtureDevice, row.prevCount, row.value)
          : generateOwnershipToken(fixtureDevice, row.prevCount);
      lastResult = enterToken(meter, generated.token);
      expect(lastResult).toEqual(golden.simulator.entered[index]);
      const view = simulatorView(meter, lastResult);
      expect(view.result).toBe("accepted");
      if (row.kind === "days") {
        expect(view.paygEnabled).toBe(true);
      }
    }
    const finalView = simulatorView(meter, lastResult);
    expect(finalView.paygEnabled).toBe(false);
    expect(finalView.lastCount).toBe(5);
    expect(meter.count).toBe(golden.simulator.lastCount);

    const beforeReplay = simulatorView(meter, lastResult);
    const replay = enterToken(meter, golden.tokens[2].token);
    expect(replay).toEqual({ value: -2, count: null, type: null });
    const afterReplay = simulatorView(meter, replay);
    expect(afterReplay.result).toBe("used");
    expect(afterReplay.paygEnabled).toBe(false);
    expect(afterReplay.lastCount).toBe(5);
    expect(afterReplay.daysLeft).toBeLessThanOrEqual(beforeReplay.daysLeft);
  });

  it("reports invalid tokens and locks entry during the waiting period", () => {
    const meter = createSimulator(fixtureDevice);
    const invalid = enterToken(meter, "000000000");
    expect(invalid).toEqual({ value: null, count: null, type: null });
    const invalidView = simulatorView(meter, invalid);
    expect(invalidView.result).toBe("invalid");
    expect(invalidView.lastCount).toBe(0);
    expect(invalidView.value).toBeNull();

    const valid = generateDaysToken(fixtureDevice, 0, 7);
    const locked = enterToken(meter, valid.token);
    expect(locked).toEqual({ value: null, count: null, type: null });
    expect(simulatorView(meter, locked).result).toBe("invalid");
    expect(meter.count).toBe(0);
  });

  it("accepts a 999 counter-sync token and changes only the count", () => {
    const meter = createSimulator({ ...fixtureDevice, startCount: 10 });
    const sync = generateCounterSyncToken(fixtureDevice, 4);
    const result = enterToken(meter, sync.token);
    expect(result).toEqual({
      value: constants.COUNTER_SYNC_VALUE,
      count: 5,
      type: constants.TOKEN_TYPE_SET_TIME,
    });
    const view = simulatorView(meter, result);
    expect(view.result).toBe("accepted");
    expect(view.count).toBe(5);
    expect(view.lastCount).toBe(5);
    expect(view.paygEnabled).toBe(true);
    expect(view.daysLeft).toBe(0);
  });

  it("rejects a token from a different device key", () => {
    const meter = createSimulator(fixtureDevice);
    const otherDevice: DeviceTokenConfig = {
      keyHex: "bc41ec9530f6dac86b1a29ab82edc5fb",
      startingCode: 123456789,
      startCount: 0,
    };
    const foreign = generateDaysToken(otherDevice, 0, 7);
    const result = enterToken(meter, foreign.token);
    expect(result).toEqual({ value: null, count: null, type: null });
    expect(simulatorView(meter, result).result).toBe("invalid");
  });

  it("rebuilds the same count and PAYGo state by replaying entered tokens", () => {
    const first = createSimulator(fixtureDevice);
    const entered: string[] = [];
    for (const row of golden.tokens) {
      const generated =
        row.kind === "days"
          ? generateDaysToken(fixtureDevice, row.prevCount, row.value)
          : generateOwnershipToken(fixtureDevice, row.prevCount);
      expect(enterToken(first, generated.token).count).not.toBeNull();
      entered.push(generated.token);
    }

    const rebuilt = createSimulator(fixtureDevice);
    for (const token of entered) {
      expect(enterToken(rebuilt, token).count).not.toBeNull();
    }
    expect(rebuilt.count).toBe(first.count);
    expect(rebuilt.paygEnabled).toBe(first.paygEnabled);
    expect(rebuilt.paygEnabled).toBe(false);
    expect(simulatorView(rebuilt, null).result).toBeNull();
    expect(simulatorView(rebuilt, null).usedCounts).toEqual(
      simulatorView(first, null).usedCounts,
    );
  });

  it("keeps daysLeft clamped at 0 with two decimal places for a fresh meter", () => {
    const meter = createSimulator(fixtureDevice);
    const view = simulatorView(meter, null);
    expect(view.result).toBeNull();
    expect(view.value).toBeNull();
    expect(view.daysLeft).toBeGreaterThanOrEqual(0);
    expect(view.daysLeft).toBe(0);
    expect(Math.round(view.daysLeft * 100)).toBe(view.daysLeft * 100);
  });
});
