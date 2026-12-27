import { createSimulator, enterToken, simulatorView } from "@mwanga/sdk";
import type { DeviceTokenConfig } from "@mwanga/sdk";
import type { Meter } from "openpayg-token-node";
import type { SimulatorStateDto } from "./api";
import {
  appendEnteredToken,
  getDeviceById,
  getEnteredTokens,
  getLatestDeviceTelemetry,
  parseEnteredTokens,
  recordDeviceTelemetry,
} from "./db";
import type { DeviceRow } from "./db";
import { HttpError } from "./http";

const meters = new Map<string, Meter>();

function configFor(device: DeviceRow): DeviceTokenConfig {
  return {
    keyHex: device.device_key_hex,
    startingCode: device.starting_code,
    startCount: device.start_count,
  };
}

function getOrBuildMeter(device: DeviceRow): Meter {
  const existing = meters.get(device.id);
  if (existing) return existing;
  const meter = createSimulator(configFor(device));
  for (const token of parseEnteredTokens(device.entered_tokens)) {
    enterToken(meter, token);
  }
  meters.set(device.id, meter);
  return meter;
}

function lockedMinutes(meter: Meter): number | undefined {
  if (!meter.waitingPeriodEnabled) return undefined;
  const remaining = meter.tokenEntryLockedUntil - Date.now();
  if (remaining <= 0) return undefined;
  return Math.max(1, Math.ceil(remaining / 60_000));
}

function saveTelemetry(deviceId: string, view: SimulatorStateDto["view"]): void {
  try {
    recordDeviceTelemetry(deviceId, {
      daysLeft: view.daysLeft,
      paygEnabled: view.paygEnabled,
      lastCount: view.lastCount,
    });
  } catch {
    // Telemetry must never break the simulator.
  }
}

export function getSimulatorState(device: DeviceRow): SimulatorStateDto {
  const meter = getOrBuildMeter(device);
  const view = simulatorView(meter, null);
  saveTelemetry(device.id, view);
  return {
    view,
    enteredTokens: getEnteredTokens(device.id),
    lockedMinutes: lockedMinutes(meter),
    telemetry: getLatestDeviceTelemetry(device.id),
  };
}

export function enterSimulatorToken(deviceId: string, token: string): SimulatorStateDto {
  const device = getDeviceById(deviceId);
  if (!device) {
    throw new HttpError(404, "not_found", "device not found for this lease");
  }
  const meter = getOrBuildMeter(device);
  const result = enterToken(meter, token);
  const view = simulatorView(meter, result);
  if (view.result === "accepted") {
    appendEnteredToken(device.id, token);
  }
  saveTelemetry(device.id, view);
  return {
    view,
    enteredTokens: getEnteredTokens(device.id),
    lockedMinutes: view.result === "invalid" ? lockedMinutes(meter) : undefined,
    telemetry: getLatestDeviceTelemetry(device.id),
  };
}
