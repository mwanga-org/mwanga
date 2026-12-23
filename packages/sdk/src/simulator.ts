import { Meter, keyFromHex } from "openpayg-token-node";
import type {
  DeviceTokenConfig,
  EnterResult,
  SimulatorResult,
  SimulatorView,
} from "./types";

function normalizeStartingCode(startingCode: number | string): number {
  const value = typeof startingCode === "string" ? Number(startingCode) : startingCode;
  if (!Number.isInteger(value) || value < 0 || value > 999_999_999) {
    throw new Error("Invalid starting code");
  }
  return value;
}

function normalizeDevice(device: DeviceTokenConfig) {
  if (!/^[0-9a-fA-F]{32}$/.test(device.keyHex)) {
    throw new Error("Invalid device key");
  }
  if (!Number.isInteger(device.startCount) || device.startCount < 0) {
    throw new Error("Invalid device start count");
  }
  return {
    key: keyFromHex(device.keyHex),
    startingCode: normalizeStartingCode(device.startingCode),
    startingCount: device.startCount,
  };
}

/**
 * Create a simulator backed by the official OpenPAYGO Meter decoder.
 * The default waiting period stays enabled.
 */
export function createSimulator(device: DeviceTokenConfig): Meter {
  const normalized = normalizeDevice(device);
  return new Meter({
    key: normalized.key,
    startingCode: normalized.startingCode,
    startingCount: normalized.startingCount,
  });
}

/**
 * Pass the raw token string to the official Meter. The Meter decides.
 */
export function enterToken(meter: Meter, token: string): EnterResult {
  return meter.enterToken(token) as EnterResult;
}

/**
 * Build the UI-safe simulator view. It never includes the device key.
 * daysLeft is clamped at 0 and rounded to 2 decimal places.
 */
export function simulatorView(
  meter: Meter,
  result: EnterResult | null,
): SimulatorView {
  let outcome: SimulatorResult = null;
  if (result) {
    if (result.count !== null) {
      outcome = "accepted";
    } else if (result.value === -2) {
      outcome = "used";
    } else {
      outcome = "invalid";
    }
  }
  const rawDaysLeft = Math.max(0, (meter.expirationDate - Date.now()) / 86_400_000);
  const daysLeft = Math.round(rawDaysLeft * 100) / 100;
  return {
    paygEnabled: meter.paygEnabled,
    lastCount: meter.count,
    daysLeft,
    usedCounts: Array.from(meter.usedCounts ?? []),
    result: outcome,
    value: result?.value ?? null,
    count: result?.count ?? null,
    type: result?.type ?? null,
  };
}
