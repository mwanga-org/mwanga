import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getDeployment } from "@mwanga/sdk";
import {
  canEncryptDeviceKeys,
  decryptDeviceKey,
  encryptDeviceKey,
  isEncryptedDeviceKey,
  isPlainDeviceKey,
} from "./crypto";
import { getEnv } from "./env";

export interface LeaseRow {
  id: number;
  operator: string;
  customer: string;
  device_id: string;
  price_per_day7: string;
  total_days: number;
  created_at: number;
  last_synced_at: number | null;
}

export interface DeviceRow {
  id: string;
  lease_id: number;
  serial: string;
  device_key_hex: string;
  starting_code: string;
  start_count: number;
  entered_tokens: string;
  created_at: number;
}

export interface DemoRunRow {
  id: number;
  at: number;
  lease_id: number | null;
  status: "running" | "ok" | "failed";
  steps_json: string;
  error: string | null;
}

export type DemoClaimResult =
  | { ok: true; runId: number }
  | { ok: false; reason: "busy" }
  | { ok: false; reason: "cooldown"; retryAfterS: number }
  | { ok: false; reason: "ip_cooldown"; retryAfterS: number }
  | { ok: false; reason: "daily_limit" }
  | { ok: false; reason: "ip_daily_limit"; dailyLimit: number };

const SCHEMA = `
CREATE TABLE IF NOT EXISTS leases (
  id INTEGER PRIMARY KEY,
  operator TEXT NOT NULL,
  customer TEXT NOT NULL,
  device_id TEXT NOT NULL UNIQUE,
  price_per_day7 TEXT NOT NULL,
  total_days INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  last_synced_at INTEGER
);

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  lease_id INTEGER NOT NULL UNIQUE REFERENCES leases(id),
  serial TEXT NOT NULL,
  device_key_hex TEXT NOT NULL,
  starting_code TEXT NOT NULL,
  start_count INTEGER NOT NULL DEFAULT 0,
  entered_tokens TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS demo_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  lease_id INTEGER,
  status TEXT NOT NULL CHECK (status IN ('running','ok','failed')),
  steps_json TEXT NOT NULL DEFAULT '[]',
  error TEXT
);
CREATE INDEX IF NOT EXISTS idx_demo_runs_at ON demo_runs(at DESC);

CREATE TABLE IF NOT EXISTS demo_ip_runs (
  ip TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_demo_ip_runs ON demo_ip_runs(ip, at DESC);

CREATE TABLE IF NOT EXISTS lease_locks (
  lease_id INTEGER PRIMARY KEY,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

let database: DatabaseSync | null = null;

function ensureContractData(db: DatabaseSync): void {
  const contractId = getDeployment().contract;
  const stored = db.prepare("SELECT value FROM kv WHERE key = 'contract_id'").get() as
    | { value?: string }
    | undefined;
  if (stored?.value === contractId) return;
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(
      "DELETE FROM devices; DELETE FROM leases; DELETE FROM demo_runs; DELETE FROM lease_locks; DELETE FROM kv WHERE key = 'demo_lease_id';",
    );
    db.prepare(
      "INSERT INTO kv (key, value) VALUES ('contract_id', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    ).run(contractId);
    db.exec("COMMIT");
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignore rollback failure.
    }
    throw error;
  }
}

export function getDb(): DatabaseSync {
  if (database) return database;
  const env = getEnv();
  mkdirSync(env.dataDir, { recursive: true });
  const dbPath = path.join(env.dataDir, "mwanga.db");
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  db.prepare(
    "INSERT INTO kv (key, value) VALUES ('schema_version', '1') ON CONFLICT(key) DO NOTHING",
  ).run();
  ensureContractData(db);
  database = db;
  return db;
}

function asLeaseRow(value: unknown): LeaseRow | null {
  return value ? (value as LeaseRow) : null;
}

function hydrateDeviceRow(value: unknown): DeviceRow | null {
  if (!value) return null;
  const row = value as DeviceRow;
  const stored = row.device_key_hex;
  if (isEncryptedDeviceKey(stored)) {
    return { ...row, device_key_hex: decryptDeviceKey(stored) };
  }
  if (isPlainDeviceKey(stored) && canEncryptDeviceKeys()) {
    try {
      const encrypted = encryptDeviceKey(stored);
      getDb().prepare("UPDATE devices SET device_key_hex = ? WHERE id = ?").run(encrypted, row.id);
    } catch {
      // Keep the legacy row readable if migration fails.
    }
  }
  return row;
}

function asDemoRunRow(value: unknown): DemoRunRow | null {
  return value ? (value as DemoRunRow) : null;
}

export function getLeaseRow(id: number): LeaseRow | null {
  return asLeaseRow(getDb().prepare("SELECT * FROM leases WHERE id = ?").get(id));
}

export function listLeaseRows(limit = 50): LeaseRow[] {
  const capped = Math.min(Math.max(1, Math.floor(limit)), 50);
  return getDb()
    .prepare("SELECT * FROM leases ORDER BY id DESC LIMIT ?")
    .all(capped) as unknown as LeaseRow[];
}

export function insertLeaseWithDevice(
  lease: {
    id: number;
    operator: string;
    customer: string;
    deviceId: string;
    pricePerDay7: string;
    totalDays: number;
    createdAt: number;
  },
  device: {
    id: string;
    serial: string;
    keyHex: string;
    startingCode: string;
    startCount: number;
  },
): void {
  const db = getDb();
  const storedKey = encryptDeviceKey(device.keyHex);
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      `INSERT INTO leases (id, operator, customer, device_id, price_per_day7, total_days, created_at, last_synced_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      lease.id,
      lease.operator,
      lease.customer,
      lease.deviceId,
      lease.pricePerDay7,
      lease.totalDays,
      lease.createdAt,
      lease.createdAt,
    );
    db.prepare(
      `INSERT INTO devices (id, lease_id, serial, device_key_hex, starting_code, start_count, entered_tokens, created_at)
       VALUES (?, ?, ?, ?, ?, ?, '[]', ?)`,
    ).run(
      device.id,
      lease.id,
      device.serial,
      storedKey,
      device.startingCode,
      device.startCount,
      lease.createdAt,
    );
    db.exec("COMMIT");
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignore rollback failure.
    }
    throw error;
  }
}

export function updateLeaseSynced(id: number, at: number): void {
  getDb().prepare("UPDATE leases SET last_synced_at = ? WHERE id = ?").run(at, id);
}

export function getDeviceByLeaseId(leaseId: number): DeviceRow | null {
  return hydrateDeviceRow(getDb().prepare("SELECT * FROM devices WHERE lease_id = ?").get(leaseId));
}

export function getDeviceById(id: string): DeviceRow | null {
  return hydrateDeviceRow(getDb().prepare("SELECT * FROM devices WHERE id = ?").get(id));
}

export function parseEnteredTokens(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is string => typeof value === "string");
  } catch {
    return [];
  }
}

export function getEnteredTokens(deviceId: string): string[] {
  const row = getDeviceById(deviceId);
  if (!row) return [];
  return parseEnteredTokens(row.entered_tokens);
}

export function appendEnteredToken(deviceId: string, token: string): void {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = getDeviceById(deviceId);
    if (!row) throw new Error("device not found");
    const tokens = parseEnteredTokens(row.entered_tokens);
    tokens.push(token);
    db.prepare("UPDATE devices SET entered_tokens = ? WHERE id = ?").run(
      JSON.stringify(tokens),
      deviceId,
    );
    db.exec("COMMIT");
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignore rollback failure.
    }
    throw error;
  }
}

export function acquireLeaseLock(leaseId: number, ttlMs: number): boolean {
  const db = getDb();
  const now = Date.now();
  const expiresAt = now + ttlMs;
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = db
      .prepare("SELECT expires_at FROM lease_locks WHERE lease_id = ?")
      .get(leaseId) as { expires_at: number } | undefined;
    if (row && row.expires_at > now) {
      db.exec("ROLLBACK");
      return false;
    }
    db.prepare(
      "INSERT INTO lease_locks (lease_id, expires_at) VALUES (?, ?) ON CONFLICT(lease_id) DO UPDATE SET expires_at = excluded.expires_at",
    ).run(leaseId, expiresAt);
    db.exec("COMMIT");
    return true;
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignore rollback failure.
    }
    throw error;
  }
}

export function releaseLeaseLock(leaseId: number): void {
  getDb().prepare("DELETE FROM lease_locks WHERE lease_id = ?").run(leaseId);
}

export function getKv(key: string): string | null {
  const row = getDb().prepare("SELECT value FROM kv WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  return row ? row.value : null;
}

export function setKv(key: string, value: string): void {
  getDb()
    .prepare("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .run(key, value);
}

export function insertDemoRun(at: number): number {
  const result = getDb()
    .prepare("INSERT INTO demo_runs (at, status, steps_json) VALUES (?, 'running', '[]')")
    .run(at);
  return Number(result.lastInsertRowid);
}

export function claimDemoRun(params: {
  nowSec: number;
  ip: string;
  cooldownMs: number;
  dailyRuns: number;
  ipDailyRuns: number;
}): DemoClaimResult {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const staleBefore = params.nowSec - 180;
    db.prepare(
      "UPDATE demo_runs SET status = 'failed', error = COALESCE(error, 'interrupted by server restart') WHERE status = 'running' AND at < ?",
    ).run(staleBefore);
    const running = db.prepare("SELECT id FROM demo_runs WHERE status = 'running' LIMIT 1").get();
    if (running) {
      db.exec("ROLLBACK");
      return { ok: false, reason: "busy" };
    }
    const lastGlobalRaw = getKv("last_demo_run_at");
    const lastGlobalRow = db.prepare("SELECT MAX(at) AS at FROM demo_runs").get() as
      | { at: number | null }
      | undefined;
    const lastGlobal = lastGlobalRaw ? Number(lastGlobalRaw) : (lastGlobalRow?.at ?? null);
    if (lastGlobal !== null && Number.isFinite(lastGlobal)) {
      const elapsedMs = (params.nowSec - lastGlobal) * 1000;
      if (elapsedMs < params.cooldownMs) {
        db.exec("ROLLBACK");
        return {
          ok: false,
          reason: "cooldown",
          retryAfterS: Math.max(1, Math.ceil((params.cooldownMs - elapsedMs) / 1000)),
        };
      }
    }
    const lastIpRow = db
      .prepare("SELECT MAX(at) AS at FROM demo_ip_runs WHERE ip = ?")
      .get(params.ip) as { at: number | null } | undefined;
    const lastIp = lastIpRow?.at ?? null;
    if (lastIp !== null && Number.isFinite(lastIp)) {
      const elapsedMs = (params.nowSec - lastIp) * 1000;
      if (elapsedMs < params.cooldownMs) {
        db.exec("ROLLBACK");
        return {
          ok: false,
          reason: "ip_cooldown",
          retryAfterS: Math.max(1, Math.ceil((params.cooldownMs - elapsedMs) / 1000)),
        };
      }
    }
    const dayStart = Math.floor(params.nowSec / 86_400) * 86_400;
    const globalCount = db
      .prepare("SELECT COUNT(*) AS count FROM demo_runs WHERE at >= ?")
      .get(dayStart) as { count: number } | undefined;
    if (Number(globalCount?.count ?? 0) >= params.dailyRuns) {
      db.exec("ROLLBACK");
      return { ok: false, reason: "daily_limit" };
    }
    const ipCount = db
      .prepare("SELECT COUNT(*) AS count FROM demo_ip_runs WHERE ip = ? AND at >= ?")
      .get(params.ip, dayStart) as { count: number } | undefined;
    if (Number(ipCount?.count ?? 0) >= params.ipDailyRuns) {
      db.exec("ROLLBACK");
      return { ok: false, reason: "ip_daily_limit", dailyLimit: params.ipDailyRuns };
    }
    const result = db
      .prepare("INSERT INTO demo_runs (at, status, steps_json) VALUES (?, 'running', '[]')")
      .run(params.nowSec);
    const runId = Number(result.lastInsertRowid);
    db.prepare("INSERT INTO demo_ip_runs (ip, at) VALUES (?, ?)").run(params.ip, params.nowSec);
    db.prepare(
      "INSERT INTO kv (key, value) VALUES ('last_demo_run_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    ).run(String(params.nowSec));
    db.exec("COMMIT");
    return { ok: true, runId };
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignore rollback failure.
    }
    throw error;
  }
}

export function updateDemoRun(
  id: number,
  patch: {
    leaseId?: number | null;
    status?: "running" | "ok" | "failed";
    stepsJson?: string;
    error?: string | null;
  },
): void {
  const row = getDemoRun(id);
  if (!row) return;
  getDb()
    .prepare(
      "UPDATE demo_runs SET lease_id = ?, status = ?, steps_json = ?, error = ? WHERE id = ?",
    )
    .run(
      patch.leaseId !== undefined ? patch.leaseId : row.lease_id,
      patch.status ?? row.status,
      patch.stepsJson ?? row.steps_json,
      patch.error !== undefined ? patch.error : row.error,
      id,
    );
}

export function getDemoRun(id: number): DemoRunRow | null {
  return asDemoRunRow(getDb().prepare("SELECT * FROM demo_runs WHERE id = ?").get(id));
}

export function getLatestDemoRun(): DemoRunRow | null {
  return asDemoRunRow(
    getDb().prepare("SELECT * FROM demo_runs ORDER BY id DESC LIMIT 1").get(),
  );
}

export function listDemoRuns(limit = 10): DemoRunRow[] {
  return getDb()
    .prepare("SELECT * FROM demo_runs ORDER BY id DESC LIMIT ?")
    .all(limit) as unknown as DemoRunRow[];
}

export function countDemoRunsSince(sinceUnix: number): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS count FROM demo_runs WHERE at >= ?")
    .get(sinceUnix) as { count: number } | undefined;
  return row ? Number(row.count) : 0;
}

export function countDemoIpRunsSince(ip: string, sinceUnix: number): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS count FROM demo_ip_runs WHERE ip = ? AND at >= ?")
    .get(ip, sinceUnix) as { count: number } | undefined;
  return row ? Number(row.count) : 0;
}

export function lastDemoIpRunAt(ip: string): number | null {
  const row = getDb()
    .prepare("SELECT MAX(at) AS at FROM demo_ip_runs WHERE ip = ?")
    .get(ip) as { at: number | null } | undefined;
  return row?.at ?? null;
}

export function markStaleDemoRunsFailed(staleBeforeSec: number): void {
  getDb()
    .prepare(
      "UPDATE demo_runs SET status = 'failed', error = COALESCE(error, 'interrupted by server restart') WHERE status = 'running' AND at < ?",
    )
    .run(staleBeforeSec);
}

export function checkDbWritable(): { ok: boolean; error?: string } {
  try {
    getDb().prepare("SELECT 1").get();
    return { ok: true };
  } catch {
    return { ok: false, error: "database unavailable" };
  }
}
