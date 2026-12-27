import type { DeviceTokenConfig } from "./types";

export interface DeviceState {
  paygEnabled: boolean;
  lastCount: number;
  daysLeft: number;
}

export interface DeviceTokenEntry {
  accepted: boolean;
  value: number | null;
  count: number | null;
  type: number | null;
  state: DeviceState;
}

/**
 * Minimal contract that a real OpenPAYGO meter firmware adapter must provide.
 * The simulator's Meter calls map 1:1: enterToken -> firmware keypad entry,
 * state -> firmware display (days left, PAYGo state, last count).
 * This interface is a design aid only; no hardware adapter is implemented.
 */
export interface DeviceAdapter {
  readonly config: DeviceTokenConfig;
  enterToken(token: string): Promise<DeviceTokenEntry> | DeviceTokenEntry;
  state(): Promise<DeviceState> | DeviceState;
}
