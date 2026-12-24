import type { NextConfig } from "next";
import { existsSync } from "node:fs";
import path from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const envFile = path.join(root, ".env");
if (existsSync(envFile)) {
  try {
    loadEnvFile(envFile);
  } catch {
    // Env parsing is validated lazily at request time.
  }
}

const nextConfig: NextConfig = {
  agentRules: false,
  transpilePackages: ["@mwanga/sdk"],
  serverExternalPackages: ["openpayg-token-node"],
  turbopack: {
    root,
  },
};

export default nextConfig;
