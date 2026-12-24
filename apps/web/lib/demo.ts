import { randomBytes } from "node:crypto";
import {
  createLeaseClient,
  deviceHash,
  getDeployment,
  OWNERSHIP_VALUE,
  startingCodeFor,
} from "@mwanga/sdk";
import type {
  DemoRunDto,
  DemoRunSummaryDto,
  DemoStateDto,
  DemoStepDto,
  IssueResponseDto,
  SimulatorStateDto,
} from "./api";
import { contractErrorCopy } from "./api";
import {
  countDemoRunsSince,
  getDemoRun,
  getDeviceByLeaseId,
  getKv,
  getLatestDemoRun,
  insertDemoRun,
  insertLeaseWithDevice,
  listDemoRuns,
  markStaleDemoRunsFailed,
  setKv,
  updateDemoRun,
} from "./db";
import { getEnv } from "./env";
import { getHealthSnapshot } from "./health";
import { HttpError } from "./http";
import {
  getDemoCustomerKeypair,
  issueLeaseToken,
  operatorCreateLease,
  submitSigned,
} from "./operator";
import { enterSimulatorToken, getSimulatorState } from "./simulator-store";

const STEP_LABELS: Record<string, string> = {
  create_lease: "Create 14-day lease",
  pay_7: "Customer pays 7 days",
  issue_7: "Issue 7-day token",
  device_enter_7: "Simulator enters 7-day token",
  pay_7_more: "Customer pays 7 more days",
  issue_7_more: "Issue second 7-day token",
  device_enter_7_more: "Simulator enters second token",
  issue_998: "Issue ownership token (998)",
  device_enter_998: "Simulator enters 998 token",
};

let activeRunId: number | null = null;
let runStartLock = false;

function shortDemoError(error: unknown): string {
  if (error instanceof HttpError) return error.message.slice(0, 240);
  if (error && typeof error === "object" && "contractError" in error) {
    return contractErrorCopy(error).slice(0, 240);
  }
  if (error instanceof Error && error.message) return error.message.slice(0, 240);
  return "demo step failed";
}

function parseSteps(raw: string): DemoStepDto[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (step): step is DemoStepDto =>
        Boolean(step) &&
        typeof step === "object" &&
        typeof (step as { key?: unknown }).key === "string" &&
        typeof (step as { status?: unknown }).status === "string",
    );
  } catch {
    return [];
  }
}

function runDuration(steps: DemoStepDto[]): number | null {
  if (steps.length === 0) return null;
  const starts = steps.map((step) => step.startedAt).filter((v): v is number => typeof v === "number");
  const finishes = steps
    .map((step) => step.finishedAt)
    .filter((v): v is number => typeof v === "number");
  if (starts.length === 0 || finishes.length === 0) return null;
  const start = Math.min(...starts);
  const finish = Math.max(...finishes);
  return Math.max(0, finish - start);
}

async function demoPay(leaseId: number, days: number): Promise<{ txHash: string }> {
  const customer = getDemoCustomerKeypair();
  const client = createLeaseClient();
  const tx = await client.pay(customer.publicKey(), leaseId, days);
  const submitted = await submitSigned(tx, customer);
  return { txHash: submitted.hash };
}

async function runDemo(runId: number): Promise<void> {
  const deployment = getDeployment();
  const steps: DemoStepDto[] = [];
  let leaseId: number | null = null;
  let deviceId: string | null = null;

  const persist = (status: "running" | "ok" | "failed", error: string | null = null) => {
    updateDemoRun(runId, {
      leaseId,
      status,
      stepsJson: JSON.stringify(steps),
      error,
    });
  };

  const runStep = async (key: string, fn: () => Promise<Partial<DemoStepDto>>) => {
    const step: DemoStepDto = {
      key,
      label: STEP_LABELS[key] ?? key,
      status: "running",
      startedAt: Date.now(),
    };
    steps.push(step);
    persist("running");
    try {
      const patch = await fn();
      Object.assign(step, patch, { status: "ok", finishedAt: Date.now() });
      persist("running");
    } catch (error) {
      step.status = "failed";
      step.finishedAt = Date.now();
      step.error = shortDemoError(error);
      persist("failed", `${key}: ${step.error}`);
      throw error;
    }
  };

  try {
    let issuedDays1: IssueResponseDto | null = null;
    let issuedDays2: IssueResponseDto | null = null;
    let issuedOwnership: IssueResponseDto | null = null;

    await runStep("create_lease", async () => {
      const deviceRowId = randomBytes(16).toString("hex");
      const keyHex = randomBytes(16).toString("hex");
      const serial = `MWANGA-DEMO-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`;
      const startingCode = startingCodeFor(keyHex);
      const hash = deviceHash(serial);
      const created = await operatorCreateLease({
        customer: deployment.demoCustomer,
        deviceHash: hash,
        pricePerDay7: BigInt(deployment.demo.pricePerDay7),
        totalDays: deployment.demo.totalDays,
        startCount: deployment.demo.startCount,
      });
      leaseId = created.leaseId;
      deviceId = deviceRowId;
      const createdAt = Math.floor(Date.now() / 1000);
      insertLeaseWithDevice(
        {
          id: leaseId,
          operator: deployment.operator,
          customer: deployment.demoCustomer,
          deviceId: deviceRowId,
          pricePerDay7: deployment.demo.pricePerDay7,
          totalDays: deployment.demo.totalDays,
          createdAt,
        },
        {
          id: deviceRowId,
          serial,
          keyHex,
          startingCode,
          startCount: deployment.demo.startCount,
        },
      );
      persist("running");
      return {
        txHash: created.txHash,
        value: leaseId,
        days: deployment.demo.totalDays,
      };
    });

    if (leaseId === null || deviceId === null) throw new Error("lease was not created");

    await runStep("pay_7", async () => {
      const paid = await demoPay(leaseId!, 7);
      return { txHash: paid.txHash, days: 7, value: 7 };
    });

    await runStep("issue_7", async () => {
      const issued = await issueLeaseToken(leaseId!, "days");
      if (issued.days !== 7 || issued.value !== 7) {
        throw new Error("unexpected days token value");
      }
      issuedDays1 = issued;
      return {
        txHash: issued.txHash,
        token: issued.token,
        count: issued.count,
        value: issued.value,
        days: issued.days,
      };
    });

    await runStep("device_enter_7", async () => {
      if (!issuedDays1) throw new Error("days token missing");
      const state = enterSimulatorToken(deviceId!, issuedDays1.token);
      if (state.view.result !== "accepted" || state.view.value !== 7) {
        throw new Error("simulator did not accept the 7-day token");
      }
      return {
        token: issuedDays1.token,
        count: state.view.count ?? issuedDays1.count,
        value: state.view.value,
        days: issuedDays1.days,
      };
    });

    await runStep("pay_7_more", async () => {
      const paid = await demoPay(leaseId!, 7);
      return { txHash: paid.txHash, days: 7, value: 7 };
    });

    await runStep("issue_7_more", async () => {
      const issued = await issueLeaseToken(leaseId!, "days");
      if (issued.days !== 7 || issued.value !== 7) {
        throw new Error("unexpected days token value");
      }
      issuedDays2 = issued;
      return {
        txHash: issued.txHash,
        token: issued.token,
        count: issued.count,
        value: issued.value,
        days: issued.days,
      };
    });

    await runStep("device_enter_7_more", async () => {
      if (!issuedDays2) throw new Error("second days token missing");
      const state = enterSimulatorToken(deviceId!, issuedDays2.token);
      if (state.view.result !== "accepted" || state.view.value !== 7) {
        throw new Error("simulator did not accept the second 7-day token");
      }
      return {
        token: issuedDays2.token,
        count: state.view.count ?? issuedDays2.count,
        value: state.view.value,
        days: issuedDays2.days,
      };
    });

    await runStep("issue_998", async () => {
      const issued = await issueLeaseToken(leaseId!, "ownership");
      if (issued.value !== OWNERSHIP_VALUE || issued.days !== 0) {
        throw new Error("unexpected ownership token value");
      }
      issuedOwnership = issued;
      return {
        txHash: issued.txHash,
        token: issued.token,
        count: issued.count,
        value: issued.value,
        days: 0,
      };
    });

    await runStep("device_enter_998", async () => {
      if (!issuedOwnership) throw new Error("ownership token missing");
      const state = enterSimulatorToken(deviceId!, issuedOwnership.token);
      if (state.view.result !== "accepted" || state.view.value !== OWNERSHIP_VALUE) {
        throw new Error("simulator did not accept the 998 token");
      }
      if (state.view.paygEnabled) {
        throw new Error("PAYGo stayed enabled after the 998 token");
      }
      return {
        token: issuedOwnership.token,
        count: state.view.count ?? issuedOwnership.count,
        value: state.view.value,
        days: 0,
      };
    });

    persist("ok", null);
  } catch (error) {
    const failed = steps.find((step) => step.status === "failed");
    const message = failed
      ? `${failed.key}: ${failed.error ?? "failed"}`
      : shortDemoError(error);
    try {
      persist("failed", message.slice(0, 300));
    } catch {
      // The run row may already be marked failed by the step.
    }
  } finally {
    activeRunId = null;
  }
}

export async function startDemoRun(): Promise<{ runId: number }> {
  const env = getEnv();
  if (!env.hostedDemo) {
    throw new HttpError(403, "bad_input", "the hosted demo is disabled on this server");
  }
  if (runStartLock || activeRunId !== null) {
    throw new HttpError(409, "busy", "a demo run is already in progress");
  }
  markStaleDemoRunsFailed(activeRunId);
  runStartLock = true;
  try {
    const nowSec = Math.floor(Date.now() / 1000);
    const lastRaw = getKv("last_demo_run_at");
    const lastRun = getLatestDemoRun();
    const lastAt = lastRaw ? Number(lastRaw) : lastRun?.at ?? null;
    if (lastAt !== null && Number.isFinite(lastAt)) {
      const elapsedMs = Date.now() - lastAt * 1000;
      if (elapsedMs < env.cooldownMs) {
        const retryAfterS = Math.max(1, Math.ceil((env.cooldownMs - elapsedMs) / 1000));
        throw new HttpError(429, "cooldown", `wait ${retryAfterS}s before the next demo run`, {
          retryAfterS,
        });
      }
    }

    const dayStart = Math.floor(nowSec / 86_400) * 86_400;
    const usedToday = countDemoRunsSince(dayStart);
    if (usedToday >= env.dailyRuns) {
      throw new HttpError(429, "daily_limit", "daily demo limit reached. Try again tomorrow (UTC).", {
        dailyLimit: env.dailyRuns,
      });
    }

    if (!env.operatorSecret || !env.demoCustomerSecret) {
      throw new HttpError(503, "low_funds", "demo paused: low test funds", {
        requiredUsdc: "7.00",
      });
    }

    const health = await getHealthSnapshot();
    if (health.contract.error) {
      throw new HttpError(502, "rpc_error", "testnet RPC unavailable. Try again.");
    }
    if (health.contract.paused) {
      throw new HttpError(409, "paused", "the contract is paused. Try again later.");
    }
    if (health.lowFunds) {
      throw new HttpError(503, "low_funds", "demo paused: low test funds", {
        requiredUsdc: "7.00",
      });
    }

    const runId = insertDemoRun(nowSec);
    // Store cooldown time and the active run id before the first await inside the background job.
    setKv("last_demo_run_at", String(nowSec));
    activeRunId = runId;
    runStartLock = false;
    void runDemo(runId).catch(() => {
      activeRunId = null;
    });
    return { runId };
  } catch (error) {
    runStartLock = false;
    throw error;
  }
}

function summaryOf(row: {
  id: number;
  at: number;
  lease_id: number | null;
  status: "running" | "ok" | "failed";
  error: string | null;
}): DemoRunSummaryDto {
  return {
    id: row.id,
    at: row.at,
    leaseId: row.lease_id,
    status: row.status,
    error: row.error,
  };
}

export async function getDemoState(): Promise<DemoStateDto> {
  const env = getEnv();
  markStaleDemoRunsFailed(activeRunId);
  const latest = getLatestDemoRun();
  let run: DemoRunDto | null = null;
  if (latest) {
    const steps = parseSteps(latest.steps_json);
    const checked = getDemoRun(latest.id) ?? latest;
    run = {
      id: checked.id,
      at: checked.at,
      leaseId: checked.lease_id,
      status: checked.status,
      steps,
      error: checked.error,
      durationMs: runDuration(steps),
    };
  }
  const recent = listDemoRuns(10).map(summaryOf);
  const health = await getHealthSnapshot();

  let simulator: SimulatorStateDto | null = null;
  if (run?.leaseId) {
    const device = getDeviceByLeaseId(run.leaseId);
    if (device) {
      try {
        simulator = getSimulatorState(device);
      } catch {
        simulator = null;
      }
    }
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const lastRaw = getKv("last_demo_run_at");
  const lastAt = lastRaw ? Number(lastRaw) : latest?.at ?? null;
  const cooldownRemainingMs =
    lastAt !== null && Number.isFinite(lastAt)
      ? Math.max(0, env.cooldownMs - (Date.now() - lastAt * 1000))
      : 0;
  const dayStart = Math.floor(nowSec / 86_400) * 86_400;
  const dailyUsed = countDemoRunsSince(dayStart);

  return {
    hostedDemo: env.hostedDemo,
    cooldownMs: env.cooldownMs,
    cooldownRemainingMs,
    dailyLimit: env.dailyRuns,
    dailyRemaining: Math.max(0, env.dailyRuns - dailyUsed),
    active: activeRunId !== null || run?.status === "running",
    run,
    recent,
    health,
    simulator,
  };
}
