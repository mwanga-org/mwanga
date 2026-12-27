import { getEnv } from "./env";
import { getDeviceByLeaseId, listLeaseRows } from "./db";
import { issueLeaseToken, readLeaseWithRetry } from "./operator";
import { createLeaseClient } from "@mwanga/sdk";

const DEFAULT_INTERVAL_MS = 30_000;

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

async function processLease(
  client: ReturnType<typeof createLeaseClient>,
  leaseId: number,
): Promise<void> {
  const device = getDeviceByLeaseId(leaseId);
  if (!device) return; // no device key means we cannot issue a token

  let lease;
  try {
    lease = await readLeaseWithRetry(client, leaseId);
  } catch {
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
    } catch {
      // Contract or lock rejected it; the next tick retries.
    }
    try {
      lease = await readLeaseWithRetry(client, leaseId);
    } catch {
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
    } catch {
      // Retry on the next tick.
    }
  }
}

async function tick(): Promise<void> {
  if (running) return;
  if (!getEnv().operatorSecret) return;
  running = true;
  try {
    const client = createLeaseClient();
    const rows = listLeaseRows(100);
    for (const row of rows) {
      try {
        await processLease(client, row.id);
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
  void tick();
  timer = setInterval(() => {
    void tick();
  }, intervalMs());
}
