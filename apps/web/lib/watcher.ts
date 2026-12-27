import { getEnv } from "./env";
import {
  acquireLeaseLock,
  getDeviceByLeaseId,
  listLeaseRows,
  releaseLeaseLock,
} from "./db";
import { issueLeaseToken, readLeaseWithRetry } from "./operator";
import { createLeaseClient } from "@mwanga/sdk";

const DEFAULT_INTERVAL_MS = 30_000;
const LOCK_TTL_MS = 180_000;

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

async function processLease(leaseId: number): Promise<void> {
  const device = getDeviceByLeaseId(leaseId);
  if (!device) return; // no device key means we cannot issue a token

  const client = createLeaseClient();
  const lease = await readLeaseWithRetry(client, leaseId);
  if (lease.status !== "active") return;

  // Issue a days token when paid credit is still untokenised.
  if (lease.paidDays > lease.tokenDays) {
    try {
      await issueLeaseToken(leaseId, "days");
    } catch {
      // Contract or busy lock rejected it; the next tick retries.
    }
    // Re-read to decide about ownership.
    let updated;
    try {
      updated = await readLeaseWithRetry(client, leaseId);
    } catch {
      return;
    }
    if (updated.status !== "active") return;
    if (
      updated.paidDays === updated.totalDays &&
      updated.tokenDays === updated.paidDays
    ) {
      try {
        await issueLeaseToken(leaseId, "ownership");
      } catch {
        // Retry on the next tick.
      }
    }
    return;
  }

  // No days credit left: issue ownership once the lease is fully paid.
  if (lease.paidDays === lease.totalDays && lease.tokenDays === lease.paidDays) {
    try {
      await issueLeaseToken(leaseId, "ownership");
    } catch {
      // Retry on the next tick.
    }
  }
}

async function tick(): Promise<void> {
  if (running) return;
  const env = getEnv();
  if (!env.operatorSecret) return;
  running = true;
  try {
    const rows = listLeaseRows(100);
    for (const row of rows) {
      try {
        await processLease(row.id);
      } catch {
        // Keep watching the other leases.
      }
    }
  } finally {
    running = false;
  }
}

export function startPaymentWatcher(): void {
  if (started) return;
  started = true;
  // Run once shortly after boot, then on the interval.
  setTimeout(() => {
    void tick();
  }, 5_000);
  timer = setInterval(() => {
    void tick();
  }, intervalMs());
}

export function stopPaymentWatcher(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  started = false;
}
