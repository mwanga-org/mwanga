import { existsSync } from "node:fs";
import path from "node:path";
import { loadEnvFile } from "node:process";
import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;
const optionalString = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(emptyToUndefined, schema.optional());

const envSchema = z.object({
  STELLAR_NETWORK: z.literal("testnet").default("testnet"),
  RPC_URL: optionalString(z.string().min(1)),
  HORIZON_URL: optionalString(z.string().min(1)),
  OPERATOR_SECRET: optionalString(z.string().min(1)),
  DEMO_CUSTOMER_SECRET: optionalString(z.string().min(1)),
  OPERATOR_API_KEY: optionalString(z.string().min(16)),
  DEVICE_KEY_ENC_KEY: optionalString(z.string().regex(/^[0-9a-fA-F]{64}$/)),
  DATA_DIR: optionalString(z.string().min(1)),
  PORT: optionalString(z.string().regex(/^\d+$/)),
  PUBLIC_URL: optionalString(z.string().min(1)),
  HOSTED_DEMO: optionalString(z.enum(["0", "1"])),
  DEMO_DAILY_RUNS: optionalString(z.string().regex(/^\d+$/)),
  DEMO_COOLDOWN_MS: optionalString(z.string().regex(/^\d+$/)),
  DEMO_IP_DAILY_RUNS: optionalString(z.string().regex(/^\d+$/)),
  BACKUP_KEY: optionalString(z.string().regex(/^[0-9a-fA-F]{64}$/)),
  BACKUP_INTERVAL_HOURS: optionalString(z.string().regex(/^\d+$/)),
});

export type AppEnv = {
  network: "testnet";
  dataDir: string;
  hostedDemo: boolean;
  dailyRuns: number;
  cooldownMs: number;
  ipDailyRuns: number;
  publicUrl: string;
  operatorSecret?: string;
  demoCustomerSecret?: string;
  operatorApiKey?: string;
  deviceKeyEncKey?: string;
  backupKey?: string;
  backupIntervalHours: number;
};

function findProjectRoot(start: string): string {
  let dir = path.resolve(start);
  for (let i = 0; i < 10; i += 1) {
    if (existsSync(path.join(dir, "deployments", "testnet.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return path.resolve(start);
}

const projectRoot = findProjectRoot(process.cwd());
let envLoaded = false;
let cached: AppEnv | null = null;

function loadRootEnv(): void {
  if (envLoaded) return;
  envLoaded = true;
  const envFile = path.join(projectRoot, ".env");
  if (!existsSync(envFile)) return;
  try {
    loadEnvFile(envFile);
  } catch {
    // Missing or unreadable .env falls back to process env.
  }
}

export function getEnv(): AppEnv {
  loadRootEnv();
  if (cached) return cached;
  const parsed = envSchema.parse(process.env);
  const dataDir = parsed.DATA_DIR
    ? path.isAbsolute(parsed.DATA_DIR)
      ? parsed.DATA_DIR
      : path.resolve(projectRoot, parsed.DATA_DIR)
    : path.join(projectRoot, "data");
  const dailyRuns = parsed.DEMO_DAILY_RUNS ? Number(parsed.DEMO_DAILY_RUNS) : 20;
  const cooldownMs = parsed.DEMO_COOLDOWN_MS ? Number(parsed.DEMO_COOLDOWN_MS) : 30_000;
  const ipDailyRuns = parsed.DEMO_IP_DAILY_RUNS ? Number(parsed.DEMO_IP_DAILY_RUNS) : 5;
  if (!Number.isInteger(dailyRuns) || dailyRuns < 1 || dailyRuns > 1000) {
    throw new Error("DEMO_DAILY_RUNS must be an integer between 1 and 1000");
  }
  if (!Number.isInteger(cooldownMs) || cooldownMs < 0 || cooldownMs > 3_600_000) {
    throw new Error("DEMO_COOLDOWN_MS must be an integer between 0 and 3600000");
  }
  if (!Number.isInteger(ipDailyRuns) || ipDailyRuns < 1 || ipDailyRuns > 1000) {
    throw new Error("DEMO_IP_DAILY_RUNS must be an integer between 1 and 1000");
  }
  let backupIntervalHours = parsed.HOSTED_DEMO === "1" ? 24 : 0;
  if (parsed.BACKUP_INTERVAL_HOURS !== undefined) {
    backupIntervalHours = Number(parsed.BACKUP_INTERVAL_HOURS);
    if (!Number.isInteger(backupIntervalHours) || backupIntervalHours < 0 || backupIntervalHours > 168) {
      throw new Error("BACKUP_INTERVAL_HOURS must be an integer between 0 and 168");
    }
  }
  cached = {
    network: parsed.STELLAR_NETWORK,
    dataDir,
    hostedDemo: parsed.HOSTED_DEMO === "1",
    dailyRuns,
    cooldownMs,
    ipDailyRuns,
    publicUrl: parsed.PUBLIC_URL ?? "http://localhost:3000",
    operatorSecret: parsed.OPERATOR_SECRET,
    demoCustomerSecret: parsed.DEMO_CUSTOMER_SECRET,
    operatorApiKey: parsed.OPERATOR_API_KEY,
    deviceKeyEncKey: parsed.DEVICE_KEY_ENC_KEY,
    backupKey: parsed.BACKUP_KEY,
    backupIntervalHours,
  };
  return cached;
}

export function getProjectRoot(): string {
  return projectRoot;
}

export function isHostedDemo(): boolean {
  return getEnv().hostedDemo;
}
