import { existsSync } from "node:fs";
import path from "node:path";
import { loadEnvFile } from "node:process";
import { z } from "zod";

const envSchema = z.object({
  STELLAR_NETWORK: z.literal("testnet").default("testnet"),
  RPC_URL: z.string().min(1).optional(),
  HORIZON_URL: z.string().min(1).optional(),
  OPERATOR_SECRET: z.string().min(1).optional(),
  DEMO_CUSTOMER_SECRET: z.string().min(1).optional(),
  DATA_DIR: z.string().min(1).optional(),
  PORT: z.string().regex(/^\d+$/).optional(),
  PUBLIC_URL: z.string().min(1).optional(),
  HOSTED_DEMO: z.enum(["0", "1"]).optional(),
  DEMO_DAILY_RUNS: z.string().regex(/^\d+$/).optional(),
  DEMO_COOLDOWN_MS: z.string().regex(/^\d+$/).optional(),
});

export type AppEnv = {
  network: "testnet";
  dataDir: string;
  hostedDemo: boolean;
  dailyRuns: number;
  cooldownMs: number;
  publicUrl: string;
  operatorSecret?: string;
  demoCustomerSecret?: string;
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
  if (!Number.isInteger(dailyRuns) || dailyRuns < 1 || dailyRuns > 1000) {
    throw new Error("DEMO_DAILY_RUNS must be an integer between 1 and 1000");
  }
  if (!Number.isInteger(cooldownMs) || cooldownMs < 0 || cooldownMs > 3_600_000) {
    throw new Error("DEMO_COOLDOWN_MS must be an integer between 0 and 3600000");
  }
  cached = {
    network: parsed.STELLAR_NETWORK,
    dataDir,
    hostedDemo: parsed.HOSTED_DEMO === "1",
    dailyRuns,
    cooldownMs,
    publicUrl: parsed.PUBLIC_URL ?? "http://localhost:3000",
    operatorSecret: parsed.OPERATOR_SECRET,
    demoCustomerSecret: parsed.DEMO_CUSTOMER_SECRET,
  };
  return cached;
}

export function getProjectRoot(): string {
  return projectRoot;
}

export function isHostedDemo(): boolean {
  return getEnv().hostedDemo;
}
