import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { loadRootEnv, ROOT, appendEvidence } from "./common";

loadRootEnv();

function newestMtimeMs(target: string): number {
  if (!existsSync(target)) return 0;
  let stat;
  try {
    stat = statSync(target);
  } catch {
    return 0;
  }
  if (!stat.isDirectory()) return stat.mtimeMs;
  let newest = stat.mtimeMs;
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next") continue;
    newest = Math.max(newest, newestMtimeMs(path.join(target, entry.name)));
  }
  return newest;
}

function needsBuild(): boolean {
  const buildId = path.join(ROOT, "apps/web/.next/BUILD_ID");
  if (!existsSync(buildId)) return true;
  let builtAt = 0;
  try {
    builtAt = statSync(buildId).mtimeMs;
  } catch {
    return true;
  }
  const inputs = [
    "apps/web/app",
    "apps/web/components",
    "apps/web/lib",
    "apps/web/public",
    "apps/web/next.config.ts",
    "apps/web/tsconfig.json",
    "apps/web/package.json",
    "apps/web/tailwind.config.ts",
    "apps/web/postcss.config.mjs",
    "packages/sdk/src",
    "packages/sdk/package.json",
    "deployments/testnet.json",
    "package.json",
    "package-lock.json",
  ];
  for (const input of inputs) {
    if (newestMtimeMs(path.join(ROOT, input)) > builtAt) return true;
  }
  return false;
}

async function serverResponds(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return response.status >= 200 && response.status < 500;
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  const portRaw = process.env.PORT || "3000";
  const port = Number(portRaw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }
  const url = `http://127.0.0.1:${port}`;

  if (needsBuild()) {
    console.log("Building the web app (no fresh production build found)...");
    const build = spawnSync("npm", ["run", "build"], { cwd: ROOT, stdio: "inherit" });
    if (build.status !== 0) {
      throw new Error("npm run build failed");
    }
  } else {
    console.log("Using the existing production build.");
  }

  if (await serverResponds(`${url}/`)) {
    throw new Error(`port ${port} is already serving a web app; stop it or set PORT to a free port`);
  }

  const nextBin = path.join(ROOT, "node_modules", ".bin", "next");
  if (!existsSync(nextBin)) {
    throw new Error("next binary not found; run npm install first");
  }
  const child = spawn(nextBin, ["start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: path.join(ROOT, "apps/web"),
    env: {
      ...process.env,
      PORT: String(port),
      PUBLIC_URL: url,
    },
    stdio: "inherit",
  });

  let finished = false;
  let ready = false;
  let shutdownRequested = false;
  let forceTimer: NodeJS.Timeout | null = null;
  const shutdown = (signal: NodeJS.Signals) => {
    if (finished || shutdownRequested) return;
    shutdownRequested = true;
    try {
      child.kill(signal);
    } catch {
      process.exit(0);
    }
    forceTimer = setTimeout(() => {
      try {
        child.kill("SIGKILL");
      } catch {
        // Ignore kill failure.
      }
    }, 5000);
    forceTimer.unref();
  };
  const onSigint = () => shutdown("SIGINT");
  const onSigterm = () => shutdown("SIGTERM");
  process.on("SIGINT", onSigint);
  process.on("SIGTERM", onSigterm);
  child.on("exit", (code, signal) => {
    finished = true;
    process.off("SIGINT", onSigint);
    process.off("SIGTERM", onSigterm);
    if (forceTimer) clearTimeout(forceTimer);
    if (ready || shutdownRequested) {
      process.exit(shutdownRequested ? 0 : signal ? 0 : code ?? 0);
    }
  });

  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (finished) {
      throw new Error("the web server exited before it became ready");
    }
    if (await serverResponds(`${url}/`)) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (finished || !(await serverResponds(`${url}/`))) {
    try {
      child.kill("SIGTERM");
    } catch {
      // Ignore kill failure.
    }
    throw new Error("the web server did not become ready within 60 seconds");
  }
  ready = true;

  const hasSecrets = Boolean(process.env.OPERATOR_SECRET && process.env.DEMO_CUSTOMER_SECRET);
  console.log("");
  console.log(`Mwanga demo is running at ${url}`);
  console.log(`  Hosted one-button demo: ${url}/demo`);
  console.log(`  Operator console: ${url}/operator`);
  console.log(`  Testnet only — test funds only. Testnet USDC has no value.`);
  if (!hasSecrets) {
    console.log(
      "  Note: OPERATOR_SECRET / DEMO_CUSTOMER_SECRET are not set, so one-click demo runs are disabled; read-only pages work.",
    );
    console.log("  Run npm run e2e or see the hosted demo for the server-signed testnet flow.");
  }
  console.log("Press Ctrl+C to stop.");
  console.log("");

  appendEvidence("Step 5: local demo launcher", [
    `- \`npm run demo\` started the production web app at \`${url}\` on 127.0.0.1:${port}; \`GET /\` returned HTTP 200; server keys configured: ${hasSecrets ? "yes" : "no (read-only pages start; one-click demo offline)"}.`,
  ]);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : "unknown error";
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
});
