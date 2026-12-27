import { Horizon, Networks, rpc } from "@stellar/stellar-sdk";
import {
  createLeaseClient,
  createSimulator,
  enterToken,
  generateDaysToken,
  generateOwnershipToken,
  getDeployment,
  isNineDigitToken,
  startingCodeFor,
} from "@mwanga/sdk";
import {
  RAW7,
  appendEvidence,
  assertTestnet,
  formatAmount7,
  getAccountBalances,
  getKvValue,
  getSacDecimals,
  loadRootEnv,
  mainWrapper,
  openAppDb,
  randomHex,
  retry,
  shortAddress,
  sleep,
} from "./common";

const OPERATOR_MIN_XLM = 5n * RAW7;
const DEMO_MIN_XLM = 2n * RAW7;
const DEMO_MIN_ASSET = 7n * RAW7;
const DEMO_WARN_ASSET = 14n * RAW7;
const DEFAULT_WATCHER_INTERVAL_MS = 30_000;
const MIN_WATCHER_STALE_SECONDS = 90;

type Status = "PASS" | "FAIL" | "WARN";
interface Row {
  check: string;
  status: Status;
  detail: string;
}

function parseArgs(argv: string[]): { remote?: string } {
  let remote: string | undefined;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "--remote") {
      const value = argv[i + 1];
      if (!value) throw new Error("--remote needs a URL");
      remote = value;
      i += 1;
    } else if (arg.startsWith("--remote=")) {
      remote = arg.slice("--remote=".length);
      if (!remote) throw new Error("--remote needs a URL");
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (remote) {
    let parsed: URL;
    try {
      parsed = new URL(remote);
    } catch {
      throw new Error("--remote must be a valid http(s) URL");
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("--remote must be a valid http(s) URL");
    }
    remote = remote.replace(/\/$/, "");
  }
  return { remote };
}

function push(rows: Row[], check: string, status: Status, detail: string): void {
  rows.push({ check, status, detail });
}

function watcherStaleAfterSeconds(): number {
  const raw = process.env.WATCHER_INTERVAL_MS;
  let intervalMs = DEFAULT_WATCHER_INTERVAL_MS;
  if (raw && /^\d+$/.test(raw)) {
    const value = Number(raw);
    if (value >= 5_000 && value <= 600_000) intervalMs = value;
  }
  return Math.max(MIN_WATCHER_STALE_SECONDS, Math.ceil((intervalMs * 3) / 1000));
}

function checkWatcherLedger(
  value: string | null,
  nowSeconds: number,
  options: { failOnStale?: boolean } = {},
): { status: Status; detail: string } {
  const failOnStale = options.failOnStale === true;
  const warningOrFail: Status = failOnStale ? "FAIL" : "WARN";
  if (value === null) {
    return {
      status: warningOrFail,
      detail: failOnStale
        ? "missing: no watcher last-run ledger on the host"
        : "missing: no watcher last-run ledger; start the web app and wait for one watcher run",
    };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(value);
  } catch {
    return { status: warningOrFail, detail: "malformed: last-run ledger is not valid JSON" };
  }
  if (!raw || typeof raw !== "object") {
    return { status: warningOrFail, detail: "malformed: last-run ledger is not an object" };
  }
  const parsed = raw as Record<string, unknown>;
  const at = parsed.at;
  const checked = parsed.checked;
  if (typeof at !== "number" || !Number.isFinite(at) || typeof checked !== "number") {
    return { status: warningOrFail, detail: "malformed: last-run ledger lacks at or checked" };
  }
  const age = Math.max(0, nowSeconds - at);
  const staleAfter = watcherStaleAfterSeconds();
  const errors = typeof parsed.errors === "number" ? parsed.errors : 0;
  const lastError = typeof parsed.lastError === "string" && parsed.lastError ? parsed.lastError : null;
  const maxLeaseId = typeof parsed.maxLeaseId === "number" ? parsed.maxLeaseId : null;
  const stale = age > staleAfter;
  if (errors > 0) {
    return {
      status: "FAIL",
      detail: `last run ${age}s ago; checked ${checked}; errors ${errors}${stale ? `; stale (> ${staleAfter}s)` : ""}${lastError ? `; last error: ${lastError}` : ""}`,
    };
  }
  if (stale) {
    return {
      status: warningOrFail,
      detail: `stale: last run ${age}s ago (> ${staleAfter}s); checked ${checked}; errors 0`,
    };
  }
  return {
    status: "PASS",
    detail: `last run ${age}s ago; checked ${checked}; max lease id ${maxLeaseId ?? "none"}; errors 0`,
  };
}

async function safeCheck(
  rows: Row[],
  check: string,
  fn: () => Promise<{ status: Status; detail: string }>,
): Promise<void> {
  try {
    const result = await fn();
    push(rows, check, result.status, result.detail);
  } catch (error) {
    const message = error instanceof Error ? error.message : "check failed";
    push(rows, check, "FAIL", message.length > 160 ? message.slice(0, 157) + "..." : message);
  }
}

function printRows(rows: Row[]): void {
  const checkWidth = Math.max("Check".length, ...rows.map((row) => row.check.length));
  const statusWidth = 6;
  console.log("");
  console.log(
    `${"Check".padEnd(checkWidth)} | ${"Result".padEnd(statusWidth)} | Detail`,
  );
  console.log(`${"-".repeat(checkWidth)}-+-${"-".repeat(statusWidth)}-+-${"-".repeat(40)}`);
  for (const row of rows) {
    console.log(
      `${row.check.padEnd(checkWidth)} | ${row.status.padEnd(statusWidth)} | ${row.detail}`,
    );
  }
  console.log("");
}

async function main(): Promise<void> {
  loadRootEnv();
  const args = parseArgs(process.argv.slice(2));
  const rows: Row[] = [];
  let deployment: ReturnType<typeof getDeployment> | null = null;

  await safeCheck(rows, "Deployment JSON", async () => {
    deployment = getDeployment();
    assertTestnet(deployment);
    if (!deployment.contract.startsWith("C")) throw new Error("contract must be a contract ID");
    if (!deployment.asset.sac.startsWith("C")) throw new Error("asset.sac must be a contract ID");
    if (deployment.asset.decimals !== 7) throw new Error("asset.decimals must be 7");
    if (!deployment.asset.label) throw new Error("asset.label is missing");
    if (!/^G[A-Z0-9]{55}$/.test(deployment.operator)) throw new Error("operator is not a public key");
    if (!/^G[A-Z0-9]{55}$/.test(deployment.demoCustomer)) throw new Error("demoCustomer is not a public key");
    if (!/^G[A-Z0-9]{55}$/.test(deployment.owner)) throw new Error("owner is not a public key");
    if (deployment.networkPassphrase !== Networks.TESTNET) throw new Error("networkPassphrase is not testnet");
    return {
      status: "PASS",
      detail: `testnet; contract ${shortAddress(deployment.contract)}; asset ${deployment.asset.code} (${deployment.asset.label}, ${deployment.asset.decimals} dp)`,
    };
  });

  const dep = deployment;
  if (!dep) {
    printRows(rows);
    console.log("FAIL: deployment could not be loaded.");
    process.exitCode = 1;
    return;
  }

  await safeCheck(rows, "RPC / Horizon / passphrase", async () => {
    if (dep.networkPassphrase !== Networks.TESTNET) {
      throw new Error("network passphrase is not Stellar testnet");
    }
    const server = new rpc.Server(dep.rpcUrl);
    const horizon = new Horizon.Server(dep.horizonUrl);
    await Promise.all([
      retry(async () => {
        const health = await server.getHealth();
        const status = String((health as { status?: string }).status ?? "").toLowerCase();
        if (status !== "healthy") throw new Error("RPC health is not healthy");
        const ledger = await server.getLatestLedger();
        if (!ledger || typeof ledger.sequence !== "number") {
          throw new Error("RPC latest ledger is unavailable");
        }
      }),
      retry(async () => {
        const ledgers = await horizon.ledgers().order("desc").limit(1).call();
        if (!ledgers.records || ledgers.records.length === 0) {
          throw new Error("Horizon returned no ledgers");
        }
      }),
    ]);
    return {
      status: "PASS",
      detail: "RPC healthy; Horizon reachable; passphrase is Stellar testnet",
    };
  });

  const client = createLeaseClient();
  await safeCheck(rows, "Contract config", async () => {
    const config = await retry(() => client.getConfig());
    if (config.usdc !== dep.asset.sac) {
      throw new Error(
        `usdc mismatch: contract has ${shortAddress(config.usdc)}, deployment asset.sac is ${shortAddress(dep.asset.sac)}`,
      );
    }
    if (config.paused) {
      return {
        status: "FAIL",
        detail: `usdc matches asset.sac; paused=true; owner ${shortAddress(config.owner)}`,
      };
    }
    return {
      status: "PASS",
      detail: `usdc == asset.sac; paused=false; owner ${shortAddress(config.owner)}`,
    };
  });

  let operatorBalances: Awaited<ReturnType<typeof getAccountBalances>> | null = null;
  let demoBalances: Awaited<ReturnType<typeof getAccountBalances>> | null = null;
  const horizon = new Horizon.Server(dep.horizonUrl);
  let accountError: string | null = null;
  try {
    operatorBalances = await retry(() =>
      getAccountBalances(horizon, dep.operator, dep.asset.code, dep.asset.issuer),
    );
    demoBalances = await retry(() =>
      getAccountBalances(horizon, dep.demoCustomer, dep.asset.code, dep.asset.issuer),
    );
  } catch (error) {
    accountError = error instanceof Error ? error.message : "Horizon balance read failed";
  }

  await safeCheck(rows, "Asset SAC + decimals", async () => {
    if (!operatorBalances && !demoBalances) {
      throw new Error(accountError ?? "no existing account to simulate asset SAC calls");
    }
    const source = operatorBalances ? dep.operator : dep.demoCustomer;
    const decimals = await getSacDecimals(source, dep.asset.sac);
    if (decimals !== 7) throw new Error(`asset SAC decimals are ${decimals}, expected 7`);
    return {
      status: "PASS",
      detail: `SAC ${shortAddress(dep.asset.sac)} exists; decimals ${decimals}`,
    };
  });

  await safeCheck(rows, "Demo customer USDC", async () => {
    if (accountError) throw new Error(accountError);
    if (!demoBalances) throw new Error("demo customer account not found");
    const operatorText = operatorBalances
      ? `${formatAmount7(operatorBalances.asset)} ${dep.asset.code}`
      : "operator account not found";
    if (demoBalances.asset < DEMO_MIN_ASSET) {
      return {
        status: "FAIL",
        detail: `demo customer ${formatAmount7(demoBalances.asset)} ${dep.asset.code} < 7.00; operator ${operatorText}`,
      };
    }
    if (demoBalances.asset < DEMO_WARN_ASSET) {
      return {
        status: "WARN",
        detail: `demo customer ${formatAmount7(demoBalances.asset)} ${dep.asset.code} (warn < 14.00); operator ${operatorText}`,
      };
    }
    return {
      status: "PASS",
      detail: `demo customer ${formatAmount7(demoBalances.asset)} ${dep.asset.code}; operator ${operatorText}`,
    };
  });

  await safeCheck(rows, "Operator XLM", async () => {
    if (accountError) throw new Error(accountError);
    if (!operatorBalances) throw new Error("operator account not found");
    if (operatorBalances.xlm < OPERATOR_MIN_XLM) {
      return {
        status: "FAIL",
        detail: `${formatAmount7(operatorBalances.xlm)} XLM < 5.00`,
      };
    }
    return {
      status: "PASS",
      detail: `${formatAmount7(operatorBalances.xlm)} XLM (≥ 5.00); account exists`,
    };
  });

  await safeCheck(rows, "Demo customer XLM", async () => {
    if (accountError) throw new Error(accountError);
    if (!demoBalances) throw new Error("demo customer account not found");
    if (demoBalances.xlm < DEMO_MIN_XLM) {
      return {
        status: "FAIL",
        detail: `${formatAmount7(demoBalances.xlm)} XLM < 2.00`,
      };
    }
    return {
      status: "PASS",
      detail: `${formatAmount7(demoBalances.xlm)} XLM (≥ 2.00)`,
    };
  });

  let db: ReturnType<typeof openAppDb> | null = null;
  try {
    db = openAppDb();
  } catch {
    db = null;
  }

  await safeCheck(rows, "Database writable", async () => {
    if (!db) throw new Error("could not open SQLite data/mwanga.db");
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare("SELECT 1").get();
    } finally {
      db.exec("ROLLBACK");
    }
    return { status: "PASS", detail: "SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)" };
  });

  await safeCheck(rows, "Payment watcher", async () => {
    if (!db) throw new Error("database unavailable");
    return checkWatcherLedger(getKvValue(db, "watcher_last_run"), Math.floor(Date.now() / 1000));
  });

  await safeCheck(rows, "Device row (seed)", async () => {
    if (!db) throw new Error("database unavailable");
    const rowsFound = db
      .prepare("SELECT id, device_key_hex FROM devices ORDER BY lease_id")
      .all() as unknown as Array<{ id: string; device_key_hex: string }>;
    if (rowsFound.length === 0) {
      throw new Error("no device row; run npm run seed");
    }
    const valid = rowsFound.some(
      (row) =>
        /^[0-9a-fA-F]{32}$/.test(row.device_key_hex) ||
        /^enc:v1:[0-9a-f]+:[0-9a-f]+:[0-9a-f]+$/.test(row.device_key_hex),
    );
    if (!valid) {
      throw new Error(`${rowsFound.length} device row(s), but no valid device key; run npm run seed`);
    }
    const encrypted = rowsFound.some((row) => row.device_key_hex.startsWith("enc:v1:"));
    return {
      status: "PASS",
      detail: `${rowsFound.length} device row(s); device key present (not shown; encrypted at rest: ${encrypted ? "yes" : "legacy/plain"})`,
    };
  });

  if (db) {
    try {
      db.close();
    } catch {
      // Ignore close failure.
    }
  }

  await safeCheck(rows, "Token self-test", async () => {
    const keyHex = randomHex(16);
    const device = { keyHex, startingCode: startingCodeFor(keyHex), startCount: 0 };
    const days = generateDaysToken(device, 0, 7);
    if (!isNineDigitToken(days.token) || days.count !== 2) {
      throw new Error("days token self-test did not produce 9 digits at count 2");
    }
    const meter = createSimulator(device);
    const first = enterToken(meter, days.token);
    if (first.value !== 7 || first.count !== 2) {
      throw new Error("official Meter did not accept the days self-test token");
    }
    const ownership = generateOwnershipToken(device, days.count);
    if (!isNineDigitToken(ownership.token) || ownership.count !== 3) {
      throw new Error("ownership token self-test did not produce 9 digits at count 3");
    }
    const second = enterToken(meter, ownership.token);
    if (second.value !== 998 || second.count !== 3 || meter.paygEnabled !== false) {
      throw new Error("official Meter did not accept 998 or did not disable PAYGo");
    }
    return {
      status: "PASS",
      detail: "throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled",
    };
  });

  if (args.remote) {
    await safeCheck(rows, "Remote /api/health", async () => {
      const url = `${args.remote}/api/health`;
      let response: Response | null = null;
      let lastError: unknown;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          response = await fetch(url, {
            cache: "no-store",
            signal: AbortSignal.timeout(20_000),
          });
          if (response.status >= 500 && attempt < 2) {
            await sleep(1000 * (attempt + 1));
            continue;
          }
          break;
        } catch (error) {
          lastError = error;
          if (attempt < 2) await sleep(1000 * (attempt + 1));
        }
      }
      if (!response) {
        throw new Error(
          lastError instanceof Error && lastError.message
            ? `health request failed: ${lastError.message}`
            : "health request failed",
        );
      }
      let rawBody: unknown = null;
      try {
        rawBody = await response.json();
      } catch {
        rawBody = null;
      }
      const body = rawBody as {
        ok?: boolean;
        lowFunds?: boolean;
        contract?: { paused?: boolean };
        db?: { ok?: boolean };
        demoCustomer?: { canRun?: boolean };
        errors?: string[];
      } | null;
      if (!response.ok) {
        const detail =
          body && Array.isArray(body.errors) && body.errors.length > 0
            ? `: ${body.errors.join("; ")}`
            : "";
        throw new Error(`health returned HTTP ${response.status}${detail}`);
      }
      if (!body) throw new Error("health returned invalid JSON");
      if (body.ok !== true) {
        const detail = Array.isArray(body.errors) && body.errors.length > 0
          ? body.errors.join("; ")
          : "ok is not true";
        throw new Error(`remote health not ok: ${detail}`);
      }
      return {
        status: "PASS",
        detail: `HTTP 200; ok=true; lowFunds=${String(body.lowFunds)}; contract.paused=${String(body.contract?.paused)}; db.ok=${String(body.db?.ok)}; canRun=${String(body.demoCustomer?.canRun)}`,
      };
    });

    await safeCheck(rows, "Remote payment watcher", async () => {
      const response = await fetch(`${args.remote}/api/health`, {
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
      let rawBody: unknown = null;
      try {
        rawBody = await response.json();
      } catch {
        rawBody = null;
      }
      const body = rawBody as { watcher?: unknown; errors?: string[] } | null;
      if (!body) {
        throw new Error(`health returned HTTP ${response.status} with no JSON body`);
      }
      if (!response.ok && body.watcher === undefined) {
        const detail =
          Array.isArray(body.errors) && body.errors.length > 0
            ? `: ${body.errors.join("; ")}`
            : "";
        throw new Error(`health returned HTTP ${response.status}${detail}`);
      }
      const watcher = body.watcher;
      const value = watcher === null || watcher === undefined ? null : JSON.stringify(watcher);
      return checkWatcherLedger(value, Math.floor(Date.now() / 1000), { failOnStale: true });
    });
  }

  printRows(rows);
  const pass = rows.filter((row) => row.status === "PASS").length;
  const warn = rows.filter((row) => row.status === "WARN").length;
  const fail = rows.filter((row) => row.status === "FAIL").length;
  console.log(`Summary: ${pass} pass, ${warn} warn, ${fail} fail${args.remote ? `; remote ${args.remote}` : ""}.`);

  const evidenceLines = [
    `- Result: ${pass} pass, ${warn} warn, ${fail} fail${args.remote ? `; remote \`${args.remote}/api/health\`` : ""}.`,
    ...rows.map(
      (row) => `- ${row.check}: ${row.status} — ${row.detail}`,
    ),
  ];
  appendEvidence("Step 5: doctor health check", evidenceLines);

  if (fail > 0) {
    process.exitCode = 1;
    return;
  }
  console.log("Doctor passed. Testnet only. Testnet USDC has no value.");
}

void mainWrapper(main);
