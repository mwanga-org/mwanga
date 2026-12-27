import { getEnv } from "./env";
import { getDeviceByLeaseId, getKvValue, listLeaseRows, setKvValue } from "./db";
import { issueLeaseToken, readLeaseWithRetry } from "./operator";
import { createLeaseClient } from "@mwanga/sdk";
import type { WatcherHealthDto, WatcherLastRunDto } from "./api";

const DEFAULT_INTERVAL_MS = 30_000;
const DEFAULT_CONCURRENCY = 4;
const LAST_RUN_KEY = "watcher_last_run";
const ERROR_MAX = 160;
const MIN_STALE_SECONDS = 90;
const STARTED_AT = Math.floor(Date.now() / 1000);

let started = false;
let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

function intervalMs(): number {
  const raw = process.env.WATCHER_INTERVAL_MS;
  if (raw && /^\\d+$/.test(raw)) {
    const value = Number(raw);
    if (value >= 5_000 && value <= 600_000) return value;
  }
  return DEFAULT_INTERVAL_MS;
}

export function watcherStaleAfterSeconds(): number {
  return Math.max(MIN_STALE_SECONDS, Math.ceil((intervalMs() * 3) / 1000));
}

function concurrency(): number {
  const raw = process.env.WATCHER_CONCURRENCY;
  if (raw && /^\\d+$/.test(raw)) {
    const value = Number(raw);
    if (value >= 1 && value <= 8) return value;
  }
  return DEFAULT_CONCURRENCY;
}

function shortError(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message.slice(0, ERROR_MAX);
  }
  return "unknown error";
}

async function processLease(
  client: ReturnType<typeof createLeaseClient>,
  leaseId: number,
  onError: (leaseId: number, message: string) => void,
): Promise<void> {
  const device = getDeviceByLeaseId(leaseId);
  if (!device) return; // no device key means we cannot issue a token

  let lease;
  try {
    lease = await readLeaseWithRetry(client, leaseId);
  } catch (error) {
    onError(leaseId, shortError(error));
    return;
  }
  if (lease.status !== "active") return;

  // Issue a days token when paid credit is still untokenised.
  if (lease.paidDays > lease.tokenDays) {
    try {
      const issued = await issueLeaseToken(leaseId, "days");
      console.log(
        `payment-watcher: issued days token lease=${leaseId} seq=${issued.seq} count=${issued.count}`,
      );
    } catch (error) {
      onError(leaseId, shortError(error));
    }
    try {
      lease = await readLeaseWithRetry(client, leaseId);
    } catch (error) {
      onError(leaseId, shortError(error));
      return;
    }
    if (lease.status !== "active") return;
  }

  // Issue ownership once the lease is fully paid and all credit is tokenised.
  if (
    lease.paidDays === lease.totalDays &&
    lease.tokenDays === lease.paidDays
  ) {
    try {
      const issued = await issueLeaseToken(leaseId, "ownership");
      console.log(
        `payment-watcher: issued ownership token lease=${leaseId} seq=${issued.seq} count=${issued.count}`,
      );
    } catch (error) {
      onError(leaseId, shortError(error));
    }
  }
}

async function runPool<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let index = 0;
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (index < items.length) {
        const item = items[index];
        index += 1;
        await worker(item);
      }
    },
  );
  await Promise.all(workers);
}

export function getWatcherLastRun(): WatcherLastRunDto | null {
  try {
    const raw = getKvValue(LAST_RUN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WatcherLastRunDto>;
    if (typeof parsed.at !== "number" || typeof parsed.checked !== "number") {
      return null;
    }
    return {
      at: parsed.at,
      checked: parsed.checked,
      maxLeaseId: typeof parsed.maxLeaseId === "number" ? parsed.maxLeaseId : null,
      errors: typeof parsed.errors === "number" ? parsed.errors : 0,
      lastError: typeof parsed.lastError === "string" ? parsed.lastError : null,
    };
  } catch {
    return null;
  }
}

export function evaluateWatcherHealth(
  lastRun: WatcherLastRunDto | null,
  nowSeconds: number = Math.floor(Date.now() / 1000),
  options: { startedAt?: number; enabled?: boolean } = {},
): WatcherHealthDto {
  const staleAfterSeconds = watcherStaleAfterSeconds();
  if (options.enabled === false) {
    return {
      ok: true,
      state: "disabled",
      ageSeconds: lastRun ? Math.max(0, nowSeconds - lastRun.at) : null,
      staleAfterSeconds,
      message: null,
    };
  }
  if (!lastRun) {
    const startedAt = options.startedAt ?? STARTED_AT;
    if (nowSeconds - startedAt > staleAfterSeconds) {
      return {
        ok: false,
        state: "missing",
        ageSeconds: null,
        staleAfterSeconds,
        message: "payment watcher has not run",
      };
    }
    return {
      ok: true,
      state: "starting",
      ageSeconds: null,
      staleAfterSeconds,
      message: null,
    };
  }
  const ageSeconds = Math.max(0, nowSeconds - lastRun.at);
  if (lastRun.errors > 0) {
    const count = lastRun.errors === 1 ? "1 error" : `${lastRun.errors} errors`;
    const suffix = lastRun.lastError ? `: ${lastRun.lastError}` : "";
    return {
      ok: false,
      state: "errors",
      ageSeconds,
      staleAfterSeconds,
      message: `payment watcher had ${count}${suffix}`,
    };
  }
  if (ageSeconds > staleAfterSeconds) {
    return {
      ok: false,
      state: "stale",
      ageSeconds,
      staleAfterSeconds,
      message: `payment watcher stopped updating: last run ${ageSeconds}s ago (> ${staleAfterSeconds}s)`,
    };
  }
  return {
    ok: true,
    state: "ok",
    ageSeconds,
    staleAfterSeconds,
    message: null,
  };
}

export async function runWatcherTick(): Promise<void> {
  if (running) return;
  if (!getEnv().operatorSecret) return;
  running = true;
  try {
    const client = createLeaseClient();
    const rows = listLeaseRows(100);
    let errors = 0;
    let lastError: string | null = null;
    const onError = (leaseId: number, message: string) => {
      errors += 1;
      lastError = message;
      console.warn(`payment-watcher: lease=${leaseId} failed: ${message}`);
    };
    await runPool(rows, concurrency(), async (row) => {
      try {
        await processLease(client, row.id, onError);
      } catch (error) {
        onError(row.id, shortError(error));
      }
    });
    const ledger = {
      at: Math.floor(Date.now() / 1000),
      checked: rows.length,
      maxLeaseId: rows.reduce((max, row) => Math.max(max, row.id), 0) || null,
      errors,
      lastError,
    };
    setKvValue(LAST_RUN_KEY, JSON.stringify(ledger));
  } finally {
    running = false;
  }
}

export function startPaymentWatcher(): void {
  if (started) return;
  started = true;
  void runWatcherTick();
  timer = setInterval(() => {
    void runWatcherTick();
  }, intervalMs());
}
