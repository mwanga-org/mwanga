import path from "node:path";
import type { BackupHealthDto, BackupLastRunDto } from "./api";
import { backupKeyFromEnv, createEncryptedBackup } from "../../../scripts/backup-core";
import { getKvValue, setKvValue } from "./db";
import { getEnv } from "./env";

const LAST_RUN_KEY = "backup_last_run";
const FIRST_DELAY_MS = 30_000;
const START_GRACE_SECONDS = 900;
const ERROR_MAX = 160;
const STARTED_AT = Math.floor(Date.now() / 1000);

let started = false;
let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

function shortError(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message.slice(0, ERROR_MAX);
  }
  return "unknown error";
}

export function getBackupLastRun(): BackupLastRunDto | null {
  try {
    const raw = getKvValue(LAST_RUN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BackupLastRunDto>;
    if (typeof parsed.at !== "number" || typeof parsed.ok !== "boolean") {
      return null;
    }
    return {
      at: parsed.at,
      ok: parsed.ok,
      file: typeof parsed.file === "string" ? parsed.file : null,
      bytes: typeof parsed.bytes === "number" ? parsed.bytes : null,
      error: typeof parsed.error === "string" ? parsed.error : null,
    };
  } catch {
    return null;
  }
}

export function evaluateBackupHealth(
  lastRun: BackupLastRunDto | null,
  intervalHours: number,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): BackupHealthDto {
  if (lastRun && !lastRun.ok) {
    const suffix = lastRun.error ? `: ${lastRun.error}` : "";
    return {
      ok: false,
      state: "errors",
      message: `backup failed${suffix}`,
      intervalHours,
    };
  }
  const intervalSeconds = Math.max(3600, intervalHours * 3600);
  if (lastRun) {
    const ageSeconds = Math.max(0, nowSeconds - lastRun.at);
    if (ageSeconds <= intervalSeconds * 2) {
      return { ok: true, state: "ok", message: null, intervalHours };
    }
    const ageHours = Math.floor(ageSeconds / 3600);
    const limitHours = Math.floor((intervalSeconds * 2) / 3600);
    return {
      ok: false,
      state: "stale",
      message: `last backup was ${ageHours}h ago (> ${limitHours}h)`,
      intervalHours,
    };
  }
  if (nowSeconds - STARTED_AT <= START_GRACE_SECONDS) {
    return { ok: true, state: "starting", message: null, intervalHours };
  }
  return { ok: false, state: "stale", message: "no backup run record", intervalHours };
}

export async function runBackupTick(): Promise<void> {
  const env = getEnv();
  if (env.backupIntervalHours <= 0) return;
  if (running) return;
  running = true;
  const at = Math.floor(Date.now() / 1000);
  try {
    const key = backupKeyFromEnv({
      backupKey: env.backupKey,
      operatorSecret: env.operatorSecret,
    });
    const result = createEncryptedBackup({ dataDir: env.dataDir, key });
    const ledger: BackupLastRunDto = {
      at,
      ok: true,
      file: path.basename(result.file),
      bytes: result.bytes,
      error: null,
    };
    setKvValue(LAST_RUN_KEY, JSON.stringify(ledger));
    console.log(`backup: wrote ${path.basename(result.file)} (${result.bytes} bytes)`);
  } catch (error) {
    const message = shortError(error);
    const ledger: BackupLastRunDto = {
      at,
      ok: false,
      file: null,
      bytes: null,
      error: message,
    };
    try {
      setKvValue(LAST_RUN_KEY, JSON.stringify(ledger));
    } catch {
      // Health check reports the database state separately.
    }
    console.warn(`backup: failed: ${message}`);
  } finally {
    running = false;
  }
}

export function startBackupScheduler(): void {
  if (started) return;
  const env = getEnv();
  if (env.backupIntervalHours <= 0) return;
  try {
    backupKeyFromEnv({ backupKey: env.backupKey, operatorSecret: env.operatorSecret });
  } catch (error) {
    console.warn(`backup: scheduler off: ${shortError(error)}`);
    return;
  }
  started = true;
  const intervalMs = env.backupIntervalHours * 3600 * 1000;
  const first = setTimeout(() => {
    void runBackupTick();
    timer = setInterval(() => {
      void runBackupTick();
    }, intervalMs);
  }, Math.min(FIRST_DELAY_MS, intervalMs));
  first.unref?.();
  if (timer) timer.unref?.();
}
