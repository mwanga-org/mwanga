import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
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

CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

let database: DatabaseSync | null = null;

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
  database = db;
  return db;
}

function asLeaseRow(value: unknown): LeaseRow | null {
  return value ? (value as LeaseRow) : null;
}

function asDeviceRow(value: unknown): DeviceRow | null {
  return value ? (value as DeviceRow) : null;
}

function asDemoRunRow(value: unknown): DemoRunRow | null {
  return value ? (value as DemoRunRow) : null;
}

export function getLeaseRow(id: number): LeaseRow | null {
  return asLeaseRow(getDb().prepare("SELECT * FROM leases WHERE id = ?").get(id));
}

export function listLeaseRows(): LeaseRow[] {
  return getDb().prepare("SELECT * FROM leases ORDER BY id DESC").all() as unknown as LeaseRow[];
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
      device.keyHex,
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
  return asDeviceRow(getDb().prepare("SELECT * FROM devices WHERE lease_id = ?").get(leaseId));
}

export function getDeviceById(id: string): DeviceRow | null {
  return asDeviceRow(getDb().prepare("SELECT * FROM devices WHERE id = ?").get(id));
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

export function markStaleDemoRunsFailed(activeRunId: number | null): void {
  getDb()
    .prepare(
      "UPDATE demo_runs SET status = 'failed', error = COALESCE(error, 'interrupted by server restart') WHERE status = 'running' AND id != ?",
    )
    .run(activeRunId ?? -1);
}

export function checkDbWritable(): { ok: boolean; error?: string } {
  try {
    getDb().prepare("SELECT 1").get();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "database error" };
  }
}
