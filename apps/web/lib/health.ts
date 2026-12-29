import { Horizon } from "@stellar/stellar-sdk";
import { createLeaseClient, getDeployment } from "@mwanga/sdk";
import { ContractCallError } from "@mwanga/sdk";
import type { HealthSnapshot, PublicHealthSnapshot } from "./api";
import { checkDbWritable } from "./db";
import { getEnv } from "./env";
import { parseDecimalToRaw7 } from "./format";
import { evaluateWatcherHealth, getWatcherLastRun } from "./watcher";
import { evaluateBackupHealth, getBackupLastRun } from "./backup-scheduler";

const OPERATOR_MIN_XLM = 50_000_000n; // 5 XLM
const OPERATOR_DEMO_MIN_XLM = 10_000_000n; // 1 XLM
const DEMO_MIN_USDC = 70_000_000n; // 7.00 USDC
const DEMO_WARN_USDC = 140_000_000n; // 14.00 USDC
const HEALTH_CACHE_MS = 10_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      if (error instanceof ContractCallError) throw error;
      lastError = error;
      if (attempt < attempts - 1) await sleep(700);
    }
  }
  throw lastError;
}

async function readBalances(
  horizon: Horizon.Server,
  address: string,
  assetCode: string,
  assetIssuer: string,
): Promise<{ xlm: bigint; usdc: bigint }> {
  const account = await withRetry(() => horizon.loadAccount(address));
  let xlm = 0n;
  let usdc = 0n;
  for (const balance of account.balances) {
    const item = balance as unknown as {
      asset_type: string;
      asset_code?: string;
      asset_issuer?: string;
      balance: string;
    };
    if (item.asset_type === "native") {
      xlm = parseDecimalToRaw7(item.balance) ?? 0n;
    } else if (item.asset_code === assetCode && item.asset_issuer === assetIssuer) {
      usdc = parseDecimalToRaw7(item.balance) ?? 0n;
    }
  }
  return { xlm, usdc };
}

let cachedHealth: { at: number; snapshot: HealthSnapshot } | null = null;
let healthInflight: Promise<HealthSnapshot> | null = null;

export async function getHealthSnapshot(options: { fresh?: boolean } = {}): Promise<HealthSnapshot> {
  if (!options.fresh && cachedHealth && Date.now() - cachedHealth.at < HEALTH_CACHE_MS) {
    return cachedHealth.snapshot;
  }
  if (healthInflight) return healthInflight;
  healthInflight = buildHealthSnapshot()
    .then((snapshot) => {
      cachedHealth = { at: Date.now(), snapshot };
      return snapshot;
    })
    .finally(() => {
      healthInflight = null;
    });
  return healthInflight;
}

async function buildHealthSnapshot(): Promise<HealthSnapshot> {
  const env = getEnv();
  const deployment = getDeployment();
  const errors: string[] = [];
  const horizon = new Horizon.Server(deployment.horizonUrl);


  const contract: HealthSnapshot["contract"] = {
    id: deployment.contract,
    owner: null,
    usdc: null,
    paused: null,
    matchesAsset: false,
  };
  try {
    const config = await withRetry(() => createLeaseClient().getConfig());
    contract.owner = config.owner;
    contract.usdc = config.usdc;
    contract.paused = config.paused;
    contract.matchesAsset = config.usdc === deployment.asset.sac;
    if (!contract.matchesAsset) {
      errors.push("contract asset does not match deployments/testnet.json");
    }
    if (contract.paused) {
      errors.push("contract is paused");
    }
  } catch (error) {
    contract.error =
      error instanceof ContractCallError ? "contract read failed" : "testnet RPC unavailable";
    errors.push(contract.error);
  }

  const operator: HealthSnapshot["operator"] = {
    address: deployment.operator,
    xlm: "0",
    usdc: "0",
    xlmOk: false,
  };
  const demoCustomer: HealthSnapshot["demoCustomer"] = {
    address: deployment.demoCustomer,
    xlm: "0",
    usdc: "0",
    canRun: false,
    low: true,
  };

  const [operatorRead, customerRead] = await Promise.allSettled([
    readBalances(horizon, deployment.operator, deployment.asset.code, deployment.asset.issuer),
    readBalances(horizon, deployment.demoCustomer, deployment.asset.code, deployment.asset.issuer),
  ]);

  let operatorXlm = 0n;
  let operatorUsdc = 0n;
  if (operatorRead.status === "fulfilled") {
    operatorXlm = operatorRead.value.xlm;
    operatorUsdc = operatorRead.value.usdc;
    operator.xlm = operatorXlm.toString();
    operator.usdc = operatorUsdc.toString();
    operator.xlmOk = operatorXlm >= OPERATOR_MIN_XLM;
  } else {
    operator.error = "operator account balance unavailable";
    errors.push(operator.error);
  }

  let customerUsdc = 0n;
  let customerXlm = 0n;
  if (customerRead.status === "fulfilled") {
    customerXlm = customerRead.value.xlm;
    customerUsdc = customerRead.value.usdc;
    demoCustomer.xlm = customerXlm.toString();
    demoCustomer.usdc = customerUsdc.toString();
  } else {
    demoCustomer.error = "demo customer balance unavailable";
    errors.push(demoCustomer.error);
  }

  const lowFunds =
    operatorRead.status !== "fulfilled" ||
    customerRead.status !== "fulfilled" ||
    !env.operatorSecret ||
    !env.demoCustomerSecret ||
    customerUsdc < DEMO_MIN_USDC ||
    operatorXlm < OPERATOR_DEMO_MIN_XLM;
  demoCustomer.canRun = !lowFunds;
  demoCustomer.low = customerUsdc < DEMO_WARN_USDC || operatorXlm < OPERATOR_MIN_XLM;

  const db = checkDbWritable();
  if (!db.ok) errors.push("database not writable");

  const watcher = getWatcherLastRun();
  const watcherHealth = env.operatorSecret ? evaluateWatcherHealth(watcher) : null;
  if (watcherHealth?.message) errors.push(watcherHealth.message);

  const backup = getBackupLastRun();
  const backupHealth =
    env.backupIntervalHours > 0
      ? evaluateBackupHealth(backup, env.backupIntervalHours)
      : null;
  if (backupHealth?.message) errors.push(backupHealth.message);

  return {
    ok: contract.matchesAsset && contract.paused !== true && db.ok && errors.length === 0,
    hostedDemo: env.hostedDemo,
    watcher,
    watcherHealth,
    backup,
    backupHealth,
    contract,
    asset: {
      code: deployment.asset.code,
      label: deployment.asset.label,
      isTestDollar: deployment.asset.isTestDollar,
      sac: deployment.asset.sac,
      decimals: deployment.asset.decimals,
    },
    operator,
    demoCustomer,
    db,
    lowFunds,
    errors,
  };
}

export function toPublicHealth(snapshot: HealthSnapshot): PublicHealthSnapshot {
  return {
    ok: snapshot.ok,
    hostedDemo: snapshot.hostedDemo,
    watcher: snapshot.watcher,
    watcherHealth: snapshot.watcherHealth,
    backup: snapshot.backup,
    backupHealth: snapshot.backupHealth,
    contract: {
      paused: snapshot.contract.paused,
      matchesAsset: snapshot.contract.matchesAsset,
      error: snapshot.contract.error,
    },
    asset: {
      code: snapshot.asset.code,
      label: snapshot.asset.label,
      isTestDollar: snapshot.asset.isTestDollar,
      decimals: snapshot.asset.decimals,
    },
    operator: {
      xlmOk: snapshot.operator.xlmOk,
    },
    demoCustomer: {
      canRun: snapshot.demoCustomer.canRun,
      low: snapshot.demoCustomer.low,
    },
    db: { ok: snapshot.db.ok },
    lowFunds: snapshot.lowFunds,
    errors: snapshot.errors.slice(0, 5),
  };
}
