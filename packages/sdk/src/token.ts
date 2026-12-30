import { createHash } from "node:crypto";
import {
  Server,
  constants,
  generateStartingCode,
  keyFromHex,
} from "openpayg-token-node";
import type { DeviceTokenConfig } from "./types";

const TOKEN_PATTERN = /^\d{9}$/;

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
  };
}

function normalizeCurrentCount(currentCount: number): number {
  if (!Number.isInteger(currentCount) || currentCount < 0 || currentCount > 1_000_000) {
    throw new Error("Invalid current token count");
  }
  return currentCount;
}

function normalizeToken(token: unknown): string {
  const value = String(token).padStart(9, "0");
  if (!TOKEN_PATTERN.test(value)) {
    throw new Error("Token generation failed");
  }
  return value;
}

/**
 * Derive the 9-digit device starting code from a 16-byte test device key.
 * The value is returned as a zero-padded string for storage and display.
 */
export function startingCodeFor(keyHex: string): string {
  if (!/^[0-9a-fA-F]{32}$/.test(keyHex)) {
    throw new Error("Invalid device key");
  }
  try {
    return String(generateStartingCode(keyFromHex(keyHex))).padStart(9, "0");
  } catch {
    throw new Error("Could not derive starting code");
  }
}

/**
 * SHA-256 of the UTF-8 device serial. Returns the 32 raw bytes.
 */
export function deviceHash(serial: string): Uint8Array {
  if (typeof serial !== "string" || serial.length === 0) {
    throw new Error("Serial must be a non-empty string");
  }
  return new Uint8Array(createHash("sha256").update(serial, "utf8").digest());
}

/**
 * Generate a 9-digit OpenPAYGO Add Time token for the paid days.
 * currentCount must come from lease.last_token_count on the chain.
 */
export function generateDaysToken(
  device: DeviceTokenConfig,
  currentCount: number,
  days: number,
): { token: string; count: number } {
  if (!Number.isInteger(days) || days < 1 || days > constants.MAX_ACTIVATION_VALUE) {
    throw new Error(`Days must be an integer between 1 and ${constants.MAX_ACTIVATION_VALUE}`);
  }
  const normalized = normalizeDevice(device);
  normalizeCurrentCount(currentCount);
  try {
    const server = new Server({
      key: normalized.key,
      startingCode: normalized.startingCode,
      startingCount: currentCount,
    });
    const token = normalizeToken(
      server.generateTokenForValue(days, constants.TOKEN_TYPE_ADD_TIME),
    );
    return { token, count: server.count };
  } catch (error) {
    if (error instanceof Error && /^Days must be/.test(error.message)) {
      throw error;
    }
    throw new Error("Token generation failed");
  }
}

/**
 * Generate a 9-digit OpenPAYGO Set Time ownership token (998, disable PAYGo).
 * currentCount must come from lease.last_token_count on the chain.
 */
export function generateOwnershipToken(
  device: DeviceTokenConfig,
  currentCount: number,
): { token: string; count: number } {
  const normalized = normalizeDevice(device);
  normalizeCurrentCount(currentCount);
  try {
    const server = new Server({
      key: normalized.key,
      startingCode: normalized.startingCode,
      startingCount: currentCount,
    });
    const token = normalizeToken(
      server.generateTokenForValue(
        constants.PAYG_DISABLE_VALUE,
        constants.TOKEN_TYPE_SET_TIME,
      ),
    );
    return { token, count: server.count };
  } catch {
    throw new Error("Token generation failed");
  }
}

/**
 * Generate a 9-digit OpenPAYGO counter-sync token (999, Set Time mode).
 * The goal is to set the device count to the server count when it drifts.
 * currentCount must come from lease.last_token_count on the chain.
 */
export function generateCounterSyncToken(
  device: DeviceTokenConfig,
  currentCount: number,
): { token: string; count: number } {
  const normalized = normalizeDevice(device);
  normalizeCurrentCount(currentCount);
  try {
    const server = new Server({
      key: normalized.key,
      startingCode: normalized.startingCode,
      startingCount: currentCount,
    });
    const token = normalizeToken(
      server.generateTokenForValue(
        constants.COUNTER_SYNC_VALUE,
        constants.TOKEN_TYPE_SET_TIME,
      ),
    );
    return { token, count: server.count };
  } catch {
    throw new Error("Token generation failed");
  }
}

export function isNineDigitToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}
