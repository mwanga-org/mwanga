import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { loadEnvFile } from "node:process";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import {
  Address,
  BASE_FEE,
  Contract,
  Horizon,
  Keypair,
  Networks,
  StrKey,
  TransactionBuilder,
  rpc,
  scValToNative,
} from "@stellar/stellar-sdk";
import type { Transaction, xdr } from "@stellar/stellar-sdk";
import {
  ContractCallError,
  createLeaseClient,
  getDeployment,
  type Deployment,
  type Lease,
} from "@mwanga/sdk";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const RAW7 = 10_000_000n;

let envLoaded = false;

export function loadRootEnv(): void {
  if (envLoaded) return;
  envLoaded = true;
  const envFile = path.join(ROOT, ".env");
  if (!existsSync(envFile)) return;
  try {
    loadEnvFile(envFile);
  } catch {
    // Env parsing is validated by the scripts when they read values.
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class NonRetryableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NonRetryableError";
  }
}

function isNotFound(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as {
    name?: string;
    message?: string;
    response?: { status?: number };
  };
  return (
    candidate.name === "NotFoundError" ||
    candidate.response?.status === 404 ||
    (typeof candidate.message === "string" && /status code 404|resource missing/i.test(candidate.message))
  );
}

export async function retry<T>(
  fn: () => Promise<T>,
  attempts = 4,
  delayMs = 900,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const nonRetryable =
        error instanceof ContractCallError ||
        error instanceof NonRetryableError ||
        isNotFound(error);
      if (nonRetryable || attempt === attempts - 1) throw error;
      await sleep(delayMs * (attempt + 1));
    }
  }
  throw lastError;
}

export async function mainWrapper(fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    console.error(`FAIL: ${message}`);
    process.exitCode = 1;
  }
}

export function assertTestnet(deployment: Deployment = getDeployment()): void {
  if (deployment.network !== "testnet" || deployment.networkPassphrase !== Networks.TESTNET) {
    throw new Error("This project is testnet only; deployment is not Stellar testnet");
  }
  const envNetwork = process.env.STELLAR_NETWORK;
  if (envNetwork && envNetwork !== "testnet") {
    throw new Error("STELLAR_NETWORK must be testnet");
  }
}

export function requireKeypair(envName: string, expectedPublicKey: string): Keypair {
  const secret = process.env[envName];
  if (!secret) {
    throw new Error(`${envName} is not set`);
  }
  if (!StrKey.isValidEd25519SecretSeed(secret)) {
    throw new Error(`${envName} is not a valid Stellar secret seed`);
  }
  const keypair = Keypair.fromSecret(secret);
  if (keypair.publicKey() !== expectedPublicKey) {
    throw new Error(`${envName} does not match deployments/testnet.json`);
  }
  return keypair;
}

export function parseDecimalToRaw7(value: string): bigint | null {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,7})?$/.test(trimmed)) return null;
  const [whole, fraction = ""] = trimmed.split(".");
  try {
    return BigInt(whole) * RAW7 + BigInt(fraction.padEnd(7, "0") || "0");
  } catch {
    return null;
  }
}

export function formatAmount7(
  value: bigint | string | number,
  options: { minFraction?: number; maxFraction?: number } = {},
): string {
  let raw: bigint;
  try {
    raw = typeof value === "bigint" ? value : BigInt(String(value));
  } catch {
    return "0";
  }
  const negative = raw < 0n;
  const abs = negative ? -raw : raw;
  const digits = abs.toString().padStart(8, "0");
  const whole = digits.slice(0, -7);
  const fullFraction = digits.slice(-7);
  const maxFraction = options.maxFraction ?? 7;
  const minFraction = Math.min(options.minFraction ?? 2, maxFraction);
  let fraction = fullFraction.slice(0, maxFraction).replace(/0+$/, "");
  if (fraction.length === 0) fraction = "0".repeat(minFraction);
  while (fraction.length < minFraction) fraction += "0";
  return `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
}

export function shortAddress(address: string, size = 6): string {
  if (address.length <= size * 2 + 1) return address;
  return `${address.slice(0, size)}…${address.slice(-size)}`;
}

export function loadEnvNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return parsed;
}

async function loadAccountOrNull(
  horizon: Horizon.Server,
  address: string,
): Promise<Awaited<ReturnType<Horizon.Server["loadAccount"]>> | null> {
  try {
    return await retry(() => horizon.loadAccount(address));
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export interface AccountBalances {
  xlm: bigint;
  asset: bigint;
  assetTrustline: boolean;
}

export async function getAccountBalances(
  horizon: Horizon.Server,
  address: string,
  assetCode: string,
  assetIssuer: string,
): Promise<AccountBalances | null> {
  const account = await loadAccountOrNull(horizon, address);
  if (!account) return null;
  let xlm = 0n;
  let asset = 0n;
  let assetTrustline = false;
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
      assetTrustline = true;
      asset = parseDecimalToRaw7(item.balance) ?? 0n;
    }
  }
  return { xlm, asset, assetTrustline };
}

export async function friendbot(publicKey: string): Promise<void> {
  const deployment = getDeployment();
  if (deployment.network !== "testnet") throw new Error("Friendbot is testnet only");
  const url = `https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    } catch {
      if (attempt < 2) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      throw new Error("Friendbot could not be reached");
    }
    if (response.ok) return;
    if (attempt < 2) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    throw new Error(`Friendbot failed with HTTP ${response.status}`);
  }
}

export async function submitSignedTransaction(
  tx: Transaction,
  signer: Keypair,
  options: { timeoutMs?: number; server?: rpc.Server } = {},
): Promise<{ hash: string; returnValue: unknown }> {
  const deployment = getDeployment();
  const server = options.server ?? new rpc.Server(deployment.rpcUrl);
  const timeoutMs = options.timeoutMs ?? 60_000;
  tx.sign(signer);

  let sent: Awaited<ReturnType<rpc.Server["sendTransaction"]>> | null = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const candidate = await server.sendTransaction(tx);
      if (candidate.status === "ERROR") {
        throw new NonRetryableError("testnet rejected the transaction");
      }
      if (candidate.status === "TRY_AGAIN_LATER") {
        await sleep(1200 * (attempt + 1));
        continue;
      }
      sent = candidate;
      break;
    } catch (error) {
      if (error instanceof NonRetryableError) throw error;
      if (attempt === 3) throw new Error("could not send the transaction to testnet RPC");
      await sleep(1200 * (attempt + 1));
    }
  }
  if (!sent) throw new Error("testnet RPC did not accept the transaction after retries");

  const hash = sent.hash;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    let got: Awaited<ReturnType<rpc.Server["getTransaction"]>> | null = null;
    try {
      got = await server.getTransaction(hash);
    } catch {
      got = null;
    }
    if (got?.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      return {
        hash,
        returnValue: got.returnValue ? scValToNative(got.returnValue) : undefined,
      };
    }
    if (got?.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error(`transaction failed on testnet: ${hash}`);
    }
    await sleep(1000);
  }
  throw new Error(`transaction not confirmed in time: ${hash}`);
}

export async function readLeaseRetry(
  client: ReturnType<typeof createLeaseClient>,
  leaseId: number,
): Promise<Lease> {
  return retry(() => client.getLease(leaseId));
}

export async function simulateContractCall(
  sourcePublicKey: string,
  contractId: string,
  method: string,
  args: xdr.ScVal[],
): Promise<unknown> {
  const deployment = getDeployment();
  const server = new rpc.Server(deployment.rpcUrl);
  const horizon = new Horizon.Server(deployment.horizonUrl);
  return retry(async () => {
    const account = await horizon.loadAccount(sourcePublicKey);
    const contract = new Contract(contractId);
    const tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: deployment.networkPassphrase,
    })
      .addOperation(contract.call(method, ...args))
      .setTimeout(60)
      .build();
    const sim = await server.simulateTransaction(tx);
    if (rpc.Api.isSimulationError(sim)) {
      throw new NonRetryableError(`SAC ${method} simulation failed`);
    }
    return sim.result?.retval ? scValToNative(sim.result.retval) : undefined;
  });
}

export async function getSacDecimals(
  sourcePublicKey: string,
  sacContractId: string,
): Promise<number> {
  const raw = await simulateContractCall(sourcePublicKey, sacContractId, "decimals", []);
  const decimals = Number(raw);
  if (!Number.isInteger(decimals)) throw new Error("asset decimals is not an integer");
  return decimals;
}

export async function getSacBalance(
  sourcePublicKey: string,
  sacContractId: string,
  holderAddress: string,
): Promise<bigint> {
  const raw = await simulateContractCall(sourcePublicKey, sacContractId, "balance", [
    new Address(holderAddress).toScVal(),
  ]);
  if (typeof raw === "bigint") return raw;
  if (typeof raw === "number" && Number.isInteger(raw)) return BigInt(raw);
  if (typeof raw === "string" && /^-?\d+$/.test(raw.trim())) return BigInt(raw.trim());
  throw new Error("asset balance is not an integer");
}

export async function expectContractError(
  label: string,
  fn: () => Promise<unknown>,
  expected: string,
): Promise<string> {
  try {
    await fn();
  } catch (error) {
    if (error instanceof ContractCallError) {
      if (error.contractError !== expected) {
        throw new Error(`${label}: expected ${expected}, got ${error.contractError}`);
      }
      return `${label}: ${expected}`;
    }
    throw error;
  }
  throw new Error(`${label}: expected ${expected}, but the simulation succeeded`);
}

export function randomHex(byteCount = 16): string {
  return randomBytes(byteCount).toString("hex");
}

const DB_SCHEMA = `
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

export function getDataDir(): string {
  const raw = process.env.DATA_DIR || "./data";
  return path.isAbsolute(raw) ? raw : path.resolve(ROOT, raw);
}

export function openAppDb(): DatabaseSync {
  const dir = getDataDir();
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, "mwanga.db"));
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(DB_SCHEMA);
  db.prepare(
    "INSERT INTO kv (key, value) VALUES ('schema_version', '1') ON CONFLICT(key) DO NOTHING",
  ).run();
  return db;
}

export function getKvValue(db: DatabaseSync, key: string): string | null {
  const row = db.prepare("SELECT value FROM kv WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  return row ? row.value : null;
}

export function setKvValue(db: DatabaseSync, key: string, value: string): void {
  db.prepare(
    "INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(key, value);
}

export function appendEvidence(title: string, lines: string[]): void {
  const stamp = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";
  const block = `\n\n## ${stamp} — ${title}\n\n${lines.join("\n")}\n`;
  appendFileSync(path.join(ROOT, "docs", "evidence.md"), block, "utf8");
}
