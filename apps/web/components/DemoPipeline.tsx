"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { DemoRunDto, DemoStateDto, DemoStepDto } from "@/lib/api";
import { describeError, getJson, peekPreloadedJson, postJson } from "@/lib/api";
import {
  formatClock,
  formatStepDuration,
  formatUtcTime,
  stellarExpertTx,
} from "@/lib/format";
import { HealthCards } from "./HealthCards";
import { DemoSkeleton } from "./Skeletons";

const STEP_DEFS: Array<{ key: string; label: string }> = [
  { key: "create_lease", label: "Create 14-day lease" },
  { key: "pay_7", label: "Customer pays 7 days" },
  { key: "issue_7", label: "Issue 7-day token" },
  { key: "device_enter_7", label: "Simulator enters 7-day token" },
  { key: "pay_7_more", label: "Customer pays 7 more days" },
  { key: "issue_7_more", label: "Issue second 7-day token" },
  { key: "device_enter_7_more", label: "Simulator enters second token" },
  { key: "issue_998", label: "Issue ownership token (998)" },
  { key: "device_enter_998", label: "Simulator enters 998 token" },
];

function statusIcon(status: DemoStepDto["status"]): string {
  if (status === "ok") return "✓";
  if (status === "failed") return "!";
  if (status === "running") return "…";
  return "·";
}

function stepDetail(step: DemoStepDto): string {
  if (step.key === "create_lease" && typeof step.value === "number") {
    return `lease #${step.value}, ${step.days ?? 14} days`;
  }
  if (step.key.startsWith("pay_") && typeof step.days === "number") {
    return `${step.days} days paid`;
  }
  if (step.key.startsWith("issue_") || step.key.startsWith("device_enter_")) {
    const parts: string[] = [];
    if (typeof step.value === "number") parts.push(`value ${step.value}`);
    if (typeof step.count === "number") parts.push(`count ${step.count}`);
    return parts.join(", ");
  }
  return "";
}

function runTone(status: "running" | "ok" | "failed"): string {
  if (status === "ok") return "status-active";
  if (status === "failed") return "status-cancelled";
  return "status-owned";
}

function tokenKind(value: number): string {
  return value === 998 ? "Ownership · disables PAYGo" : `Days · ${value} days`;
}

function DemoIntro({
  assetLabel,
  dailyLimit,
  cooldownSeconds,
}: {
  assetLabel: string;
  dailyLimit: number;
  cooldownSeconds: number;
}) {
  return (
    <section className="panel demo-intro">
      <h2>See the whole lease in about 30 seconds.</h2>
      <p className="demo-intro-lead">
        Click <strong>Run full demo</strong>. Mwanga creates a fresh 14-day lease on Stellar
        testnet and walks through all three parts:
      </p>
      <ol className="demo-phases">
        <li>
          <span className="demo-phase-num">1</span>
          <div>
            <h3>Pay</h3>
            <p>
              The customer pays 7 days, then 7 more days. Testnet USDC moves straight from the
              customer to the operator.
            </p>
          </div>
        </li>
        <li>
          <span className="demo-phase-num">2</span>
          <div>
            <h3>Issue</h3>
            <p>
              The operator server turns paid credit into three 9-digit OpenPAYGO tokens and
              records each one on-chain.
            </p>
          </div>
        </li>
        <li>
          <span className="demo-phase-num">3</span>
          <div>
            <h3>Unlock</h3>
            <p>
              The official OpenPAYGO decoder enters each token. The 998 token turns PAYGo off
              for good.
            </p>
          </div>
        </li>
      </ol>
      <p className="demo-intro-note">
        The nine steps below light up as the run moves. One run spends 7.00 {assetLabel}, with a{" "}
        {cooldownSeconds} s cooldown and {dailyLimit} runs a day.
      </p>
    </section>
  );
}

function RunSummary({
  run,
  assetLabel,
  elapsedSeconds,
}: {
  run: DemoRunDto;
  assetLabel: string;
  elapsedSeconds: number;
}) {
  const total = STEP_DEFS.length;
  const done = run.steps.filter((step) => step.status === "ok").length;
  const running = run.steps.find((step) => step.status === "running");
  const failed = run.steps.find((step) => step.status === "failed");
  const tokens = run.steps.filter((step) => step.token && step.key.startsWith("issue_"));
  const txCount = run.steps.filter((step) => step.txHash).length;

  if (run.status === "running") {
    const activeIndex = Math.min(done + (running ? 1 : 0), total);
    const percent = Math.max(5, Math.round(((done + (running ? 0.4 : 0)) / total) * 100));
    return (
      <section className="panel run-hero is-running" aria-live="polite">
        <div className="run-hero-top">
          <span className="run-pulse" aria-hidden="true" />
          <div className="run-hero-text">
            <p className="run-eyebrow">Demo run #{run.id} in progress</p>
            <h2 className="run-title">{running?.label ?? "Starting the run…"}</h2>
            {running && stepDetail(running) ? (
              <p className="run-sub">{stepDetail(running)}</p>
            ) : null}
          </div>
          <div className="run-clock" aria-hidden="true">
            <span className="run-clock-label">Step</span>
            <span className="run-clock-value">
              {activeIndex}
              <span>/{total}</span>
            </span>
          </div>
        </div>
        <div
          className="run-progress"
          role="progressbar"
          aria-label="Demo run progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-valuetext={`${done} of ${total} steps complete`}
        >
          <div className="run-progress-bar" style={{ width: `${percent}%` }} />
        </div>
        <div className="run-hero-foot">
          <span>
            {done} of {total} steps done
          </span>
          <span className="run-elapsed mono">{elapsedSeconds}s elapsed · about 30 s in total</span>
        </div>
        <p className="run-hint">
          Stay on this page. It updates by itself after each step. Next it pays, issues tokens
          and enters them in the simulated device.
        </p>
      </section>
    );
  }

  if (run.status === "ok") {
    return (
      <section className="panel run-hero is-done" aria-live="polite">
        <div className="run-hero-top">
          <span className="run-done-mark" aria-hidden="true">
            ✦
          </span>
          <div className="run-hero-text">
            <p className="run-eyebrow run-eyebrow-ok">
              Run #{run.id} complete · {run.durationMs !== null ? (run.durationMs / 1000).toFixed(1) : "~30"} s
            </p>
            <h2 className="run-title">
              {run.leaseId ? `Lease #${run.leaseId} is paid in full and owned.` : "The lease is paid in full and owned."}
            </h2>
            <p className="run-sub">
              The 998 ownership token is in the simulator. PAYGo is off for good, so the device
              stays on without more payments.
            </p>
          </div>
        </div>

        <div className="run-stats">
          <div>
            <strong>7.00</strong>
            <span>{assetLabel} paid</span>
          </div>
          <div>
            <strong>{txCount}</strong>
            <span>testnet transactions</span>
          </div>
          <div>
            <strong>{tokens.length}</strong>
            <span>OpenPAYGO tokens</span>
          </div>
          <div>
            <strong>14</strong>
            <span>days paid</span>
          </div>
        </div>

        {tokens.length > 0 ? (
          <div className="run-tokens">
            {tokens.map((step) => (
              <div className="run-token" key={step.key}>
                <span className="run-token-kind">
                  {tokenKind(step.value ?? 0)} · count {step.count}
                </span>
                <span className="mono run-token-digits">{step.token}</span>
              </div>
            ))}
          </div>
        ) : null}

        <div className="run-actions">
          {run.leaseId ? (
            <Link className="btn btn-primary" href={`/pay/${run.leaseId}`}>
              Open lease page
            </Link>
          ) : null}
          {run.leaseId ? (
            <Link className="btn btn-secondary" href={`/simulator/${run.leaseId}`}>
              Open device simulator
            </Link>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section className="panel run-hero is-failed" aria-live="polite">
      <p className="run-eyebrow">Run #{run.id} failed</p>
      <h2 className="run-title">The demo stopped at one step.</h2>
      <p className="run-sub">
        {run.error ?? failed?.error ?? "Open the step list below to see what happened."}
      </p>
      <p className="run-hint">
        No funds are lost. The testnet state stays as it is. Run the demo again when the cooldown
        ends.
      </p>
    </section>
  );
}

export function DemoPipeline({ demoCustomer }: { demoCustomer: string }) {
  const [state, setState] = useState<DemoStateDto | null>(() =>
    peekPreloadedJson<DemoStateDto>("/api/demo/state"),
  );
  const [loading, setLoading] = useState(() => !peekPreloadedJson<DemoStateDto>("/api/demo/state"));
  const [loadError, setLoadError] = useState("");
  const [startError, setStartError] = useState("");
  const [starting, setStarting] = useState(false);
  const [fetchedAt, setFetchedAt] = useState(0);
  const [clock, setClock] = useState(() => Date.now());
  const [seenRun, setSeenRun] = useState<{ id: number; at: number } | null>(null);
  const seenRunRef = useRef(seenRun);

  seenRunRef.current = seenRun;

  const refresh = useCallback(async () => {
    try {
      const next = await getJson<DemoStateDto>("/api/demo/state");
      setState(next);
      setFetchedAt(Date.now());
      setLoadError("");
    } catch (err) {
      setLoadError(describeError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!state?.active) return;
    const timer = setInterval(() => {
      void refresh();
    }, 1200);
    return () => clearInterval(timer);
  }, [state?.active, refresh]);

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const run = state?.run ?? null;

  useEffect(() => {
    if (run?.status !== "running") return;
    const current = seenRunRef.current;
    if (!current || current.id !== run.id) {
      const next = { id: run.id, at: Date.now() };
      seenRunRef.current = next;
      setSeenRun(next);
    }
  }, [run?.id, run?.status]);

  async function handleRun() {
    setStarting(true);
    setStartError("");
    try {
      await postJson<{ runId: number }>("/api/demo/run", {});
      await refresh();
    } catch (err) {
      setStartError(describeError(err));
    } finally {
      setStarting(false);
    }
  }

  const cooldownRemaining = useMemo(() => {
    if (!state || state.cooldownRemainingMs <= 0) return 0;
    return Math.max(0, Math.ceil((fetchedAt + state.cooldownRemainingMs - clock) / 1000));
  }, [state, fetchedAt, clock]);

  const stepMap = useMemo(() => {
    const map = new Map<string, DemoStepDto>();
    for (const step of run?.steps ?? []) map.set(step.key, step);
    return map;
  }, [run?.steps]);

  const disabledReason = !state
    ? ""
    : !state.hostedDemo
      ? "Hosted demo is disabled on this server."
      : state.active
        ? "A demo run is in progress."
        : cooldownRemaining > 0
          ? `Cooldown: next run in ${cooldownRemaining}s.`
          : state.dailyRemaining <= 0
            ? "Daily demo limit reached. Try again tomorrow (UTC)."
            : state.health.lowFunds
              ? "demo paused: low test funds"
              : "";
  const runDisabled =
    starting ||
    !state?.hostedDemo ||
    state?.active ||
    cooldownRemaining > 0 ||
    (state?.dailyRemaining ?? 0) <= 0 ||
    Boolean(state?.health.lowFunds);

  const elapsedSeconds =
    run?.status === "running" && seenRun && seenRun.id === run.id
      ? Math.max(0, Math.floor((clock - seenRun.at) / 1000))
      : 0;
  const assetLabel = state?.health.asset.label ?? "testnet USDC";

  if (loading && !state && !loadError) {
    return <DemoSkeleton />;
  }

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Run the 14-day lease</h1>
          <p className="lead">
            One click creates the lease, pays twice, issues three tokens and enters them in the
            simulator. No wallet is needed.
          </p>
          <p className="muted small">
            <Link className="link" href={`/customer/${demoCustomer}`}>
              Demo customer lease view
            </Link>{" "}
            ·{" "}
            <Link className="link" href="/customer">
              Look up a customer address
            </Link>
          </p>
        </div>
        <div className="run-box">
          <button
            className="btn btn-primary btn-lg"
            type="button"
            onClick={() => void handleRun()}
            disabled={runDisabled}
          >
            {starting || state?.active ? (
              <span className="btn-spinner" aria-hidden="true" />
            ) : null}
            {starting ? "Starting…" : state?.active ? "Demo running…" : "Run full demo"}
          </button>
          <div className="muted small">
            {disabledReason ||
              (state
                ? `${state.dailyRemaining} run${state.dailyRemaining === 1 ? "" : "s"} left today, ${Math.round(state.cooldownMs / 1000)} s cooldown`
                : "Loading demo state…")}
          </div>
          {startError ? <div className="banner banner-error">{startError}</div> : null}
        </div>
      </div>

      {loadError ? <div className="banner banner-error">{loadError}</div> : null}

      {state ? (
        <HealthCards health={state.health} />
      ) : loading ? (
        <div className="panel empty">Reading testnet health…</div>
      ) : null}

      <div className="demo-layout">
        <div className="stack">
          {run ? (
            <RunSummary run={run} assetLabel={assetLabel} elapsedSeconds={elapsedSeconds} />
          ) : state ? (
            <DemoIntro
              assetLabel={assetLabel}
              dailyLimit={state.dailyLimit}
              cooldownSeconds={Math.round(state.cooldownMs / 1000)}
            />
          ) : null}

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">{run ? `Run #${run.id} · step by step` : "The nine steps"}</h2>
              {run ? (
                <span className={`status ${runTone(run.status)}`}>
                  {run.status === "ok" ? "Complete" : run.status === "failed" ? "Failed" : "Running"}
                </span>
              ) : (
                <span className="muted small">Pending</span>
              )}
            </div>

            {run ? (
              <div className="run-meta">
                <span>{formatUtcTime(run.at)}</span>
                {run.leaseId ? (
                  <>
                    <Link className="link" href={`/pay/${run.leaseId}`}>
                      Pay page for lease #{run.leaseId}
                    </Link>
                    <Link className="link" href={`/simulator/${run.leaseId}`}>
                      Simulator
                    </Link>
                  </>
                ) : null}
                {run.durationMs !== null ? <span>{(run.durationMs / 1000).toFixed(1)} s</span> : null}
              </div>
            ) : (
              <p className="muted small">
                Each step turns green as it finishes. Tokens appear as soon as they are issued.
              </p>
            )}

            {run?.error ? <div className="banner banner-error">{run.error}</div> : null}

            <ol className="pipeline">
              {STEP_DEFS.map((definition, index) => {
                const step = stepMap.get(definition.key);
                const status = step?.status ?? "pending";
                const detailText = step ? stepDetail(step) : "";
                return (
                  <li key={definition.key} className={`pipeline-step step-${status}`}>
                    <div className="step-index">{index + 1}</div>
                    <div className="step-dot" aria-hidden="true">
                      {statusIcon(status)}
                    </div>
                    <div className="step-body">
                      <div className="step-top">
                        <span className="step-label">{step?.label ?? definition.label}</span>
                        {step?.finishedAt ? (
                          <span className="muted small">
                            {formatClock(step.startedAt ?? step.finishedAt)},{" "}
                            {formatStepDuration(step.startedAt, step.finishedAt)}
                          </span>
                        ) : status === "running" ? (
                          <span className="muted small">
                            started {formatClock(step?.startedAt ?? Date.now())}
                          </span>
                        ) : (
                          <span className="muted small">pending</span>
                        )}
                      </div>
                      <div className="step-meta">
                        {detailText ? <span>{detailText}</span> : null}
                        {step?.token ? <span className="mono step-token">{step.token}</span> : null}
                        {step?.txHash ? (
                          <a
                            className="link small mono"
                            href={stellarExpertTx(step.txHash)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            tx {step.txHash.slice(0, 10)}… ↗
                          </a>
                        ) : null}
                      </div>
                      {step?.error ? <div className="step-error">{step.error}</div> : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        <aside className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">
                Live device {state?.active ? <span className="live-flag"><i aria-hidden="true" /> live</span> : null}
              </h2>
              {run?.leaseId ? (
                <Link className="link small" href={`/simulator/${run.leaseId}`}>
                  Open simulator
                </Link>
              ) : null}
            </div>
            <p className="muted small">
              Simulated hardware — official OpenPAYGO decoder. Not a real device.
            </p>
            {state?.simulator ? (
              <>
                <div className={`device-plate ${state.simulator.view.paygEnabled ? "" : "is-owned"}`}>
                  <div className="plate-state">
                    {state.simulator.view.paygEnabled ? "PAYGo on" : "PAYGo disabled"}
                  </div>
                  <div className="plate-note">
                    {state.simulator.view.paygEnabled
                      ? "The device is on and counting paid days."
                      : "Device is owned. No more tokens are needed."}
                  </div>
                </div>
                <dl className="sim-grid">
                  <div>
                    <dt>Days left</dt>
                    <dd>{state.simulator.view.daysLeft.toFixed(2)}</dd>
                  </div>
                  <div>
                    <dt>Last count</dt>
                    <dd>{state.simulator.view.lastCount}</dd>
                  </div>
                  <div>
                    <dt>Accepted tokens</dt>
                    <dd>{state.simulator.enteredTokens.length}</dd>
                  </div>
                </dl>
                {state.simulator.enteredTokens.length > 0 ? (
                  <div className="mini-tokens">
                    {state.simulator.enteredTokens.map((token, index) => (
                      <div key={`${token}-${index}`} className="mini-token-row">
                        <span className="muted small">{index + 1}.</span>
                        <span className="mono mini-token">{token}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </>
            ) : (
              <p className="muted small" style={{ marginTop: 12 }}>
                The simulator fills after a demo lease and device exist. A finished run ends with
                PAYGo disabled.
              </p>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Recent runs</h2>
            </div>
            {!state || state.recent.length === 0 ? (
              <p className="muted small">No runs yet.</p>
            ) : (
              <ul className="recent">
                {state.recent.map((item) => (
                  <li key={item.id}>
                    <span className="strong">#{item.id}</span>
                    <span className="muted small">{formatUtcTime(item.at)}</span>
                    <span className={`status ${runTone(item.status)}`}>
                      {item.status === "ok" ? "Complete" : item.status === "failed" ? "Failed" : "Running"}
                    </span>
                    {item.leaseId ? (
                      <Link className="link small" href={`/simulator/${item.leaseId}`}>
                        Lease #{item.leaseId}
                      </Link>
                    ) : null}
                    {item.error ? <div className="step-error">{item.error}</div> : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
