"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { DemoStateDto, DemoStepDto } from "@/lib/api";
import { describeError, getJson, postJson } from "@/lib/api";
import {
  formatClock,
  formatStepDuration,
  formatUtcTime,
  shortAddress,
  stellarExpertTx,
} from "@/lib/format";
import { HealthCards } from "./HealthCards";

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
    return `lease #${step.value} · ${step.days ?? 14} days`;
  }
  if (step.key.startsWith("pay_") && typeof step.days === "number") {
    return `${step.days} days paid`;
  }
  if (step.key.startsWith("issue_") || step.key.startsWith("device_enter_")) {
    const parts: string[] = [];
    if (typeof step.value === "number") parts.push(`value ${step.value}`);
    if (typeof step.count === "number") parts.push(`count ${step.count}`);
    return parts.join(" · ");
  }
  return "";
}

export function DemoPipeline() {
  const [state, setState] = useState<DemoStateDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [startError, setStartError] = useState("");
  const [starting, setStarting] = useState(false);
  const [fetchedAt, setFetchedAt] = useState(0);
  const [clock, setClock] = useState(() => Date.now());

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
    }, 1500);
    return () => clearInterval(timer);
  }, [state?.active, refresh]);

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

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

  const run = state?.run ?? null;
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
  const runDisabled = starting || !state?.hostedDemo || state?.active || cooldownRemaining > 0 || (state?.dailyRemaining ?? 0) <= 0 || Boolean(state?.health.lowFunds);

  return (
    <div className="stack-lg">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Hosted one-button demo</div>
          <h1>Run the full 14-day lease</h1>
          <p className="lead">
            One click runs six testnet transactions and three simulator entries: create lease, pay
            7 days, issue token, enter token, pay 7 more, issue token, enter token, issue 998, enter
            998. No wallet is needed.
          </p>
        </div>
        <div className="demo-run-box">
          <button
            className="btn btn-primary btn-large"
            type="button"
            onClick={() => void handleRun()}
            disabled={runDisabled}
          >
            {starting ? "Starting…" : state?.active ? "Demo running…" : "Run full demo"}
          </button>
          <div className="muted small">
            {disabledReason ||
              (state
                ? `${state.dailyRemaining} run${state.dailyRemaining === 1 ? "" : "s"} left today · ${Math.round(state.cooldownMs / 1000)} s cooldown`
                : "Loading demo state…")}
          </div>
          {startError ? <div className="banner banner-error">{startError}</div> : null}
        </div>
      </div>

      {loadError ? <div className="banner banner-error">{loadError}</div> : null}

      {state ? <HealthCards health={state.health} /> : loading ? <div className="card empty">Reading testnet health…</div> : null}

      <div className="demo-layout">
        <section className="card pipeline-card">
          <div className="card-head">
            <div>
              <div className="eyebrow">Run pipeline</div>
              <h2 className="card-title">
                {run ? `Run #${run.id}` : "No demo run yet"}
              </h2>
            </div>
            {run ? (
              <span className={`pill pill-${run.status === "ok" ? "active" : run.status === "failed" ? "cancelled" : "pending"}`}>
                {run.status === "ok" ? "Complete" : run.status === "failed" ? "Failed" : "Running"}
              </span>
            ) : null}
          </div>

          {run ? (
            <div className="run-meta">
              <span>{formatUtcTime(run.at)}</span>
              {run.leaseId ? (
                <>
                  <Link className="text-link" href={`/pay/${run.leaseId}`}>
                    Lease #{run.leaseId} pay page
                  </Link>
                  <Link className="text-link" href={`/simulator/${run.leaseId}`}>
                    Simulator
                  </Link>
                </>
              ) : null}
              {run.durationMs !== null ? <span>{(run.durationMs / 1000).toFixed(1)} s</span> : null}
            </div>
          ) : (
            <p className="muted small">
              Click <strong>Run full demo</strong> to create a fresh testnet lease and device.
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
                          {formatClock(step.startedAt ?? step.finishedAt)} ·{" "}
                          {formatStepDuration(step.startedAt, step.finishedAt)}
                        </span>
                      ) : status === "running" ? (
                        <span className="muted small">started {formatClock(step?.startedAt ?? Date.now())}</span>
                      ) : (
                        <span className="muted small">pending</span>
                      )}
                    </div>
                    <div className="step-meta">
                      {detailText ? <span>{detailText}</span> : null}
                      {step?.token ? (
                        <span className="mono step-token">{step.token}</span>
                      ) : null}
                      {step?.txHash ? (
                        <a
                          className="text-link small mono"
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

        <aside className="stack">
          <section className="card sim-live-card">
            <div className="card-head">
              <div>
                <div className="eyebrow">Live simulator card</div>
                <h2 className="card-title">Simulated hardware</h2>
              </div>
              <span className="tag">official OpenPAYGO decoder</span>
            </div>
            <p className="muted small">
              Simulated hardware — official OpenPAYGO decoder. Not a real device.
            </p>
            {state?.simulator ? (
              <>
                <div className={`sim-live-state ${state.simulator.view.paygEnabled ? "" : "sim-owned"}`}>
                  <div className="sim-big">
                    {state.simulator.view.paygEnabled ? "PAYGo on" : "PAYGo disabled"}
                  </div>
                  <div className="muted small">
                    {state.simulator.view.paygEnabled
                      ? "Device is on and counting paid days."
                      : "PAYGo disabled: device is owned."}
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
                  <div>
                    <dt>PAYGo enabled</dt>
                    <dd>{state.simulator.view.paygEnabled ? "Yes" : "No"}</dd>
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
                {run?.leaseId ? (
                  <Link className="text-link" href={`/simulator/${run.leaseId}`}>
                    Open the simulator page →
                  </Link>
                ) : null}
              </>
            ) : (
              <p className="muted small">
                The simulator card fills after a demo lease and device exist. The final state ends
                with “PAYGo disabled”.
              </p>
            )}
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <div className="eyebrow">Recent runs</div>
                <h2 className="card-title">Last 10</h2>
              </div>
            </div>
            {!state || state.recent.length === 0 ? (
              <p className="muted small">No runs yet.</p>
            ) : (
              <ul className="recent-runs">
                {state.recent.map((item) => (
                  <li key={item.id}>
                    <div>
                      <span className="strong">#{item.id}</span>{" "}
                      <span className="muted small">{formatUtcTime(item.at)}</span>
                    </div>
                    <div className="recent-run-meta">
                      <span className={`pill pill-small ${item.status === "ok" ? "pill-active" : item.status === "failed" ? "pill-cancelled" : "pill-pending"}`}>
                        {item.status}
                      </span>
                      {item.leaseId ? (
                        <Link className="text-link small" href={`/simulator/${item.leaseId}`}>
                          lease #{item.leaseId}
                        </Link>
                      ) : null}
                    </div>
                    {item.error ? <div className="step-error">{item.error}</div> : null}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="eyebrow">Who does what</div>
            <p className="muted small">
              Demo customer <span className="mono">{shortAddress(state?.health.demoCustomer.address ?? "", 5)}</span>{" "}
              pays testnet USDC. The server operator key creates the lease and issues tokens. The
              contract records paid days, counts and token digits.
            </p>
            <p className="muted small">
              Each run uses a fresh device key and lease. Device test keys live only in the server
              SQLite file. One run uses 7.00 {state?.health.asset.label ?? "testnet USDC"}.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
