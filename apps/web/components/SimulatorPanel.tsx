"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { SimulatorStateDto } from "@/lib/api";
import { describeError, getJson, peekPreloadedJson, postJson } from "@/lib/api";
import { formatUtcTime, tokenTypeLabel } from "@/lib/format";
import { SimulatorSkeleton } from "./Skeletons";

const KEYPAD_ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["clear", "0", "del"],
] as const;

export function SimulatorPanel({ leaseId }: { leaseId: number }) {
  const [data, setData] = useState<SimulatorStateDto | null>(() =>
    peekPreloadedJson<SimulatorStateDto>(`/api/leases/${leaseId}/sim`),
  );
  const [loading, setLoading] = useState(
    () => peekPreloadedJson<SimulatorStateDto>(`/api/leases/${leaseId}/sim`) === null,
  );
  const [loadError, setLoadError] = useState("");
  const [token, setToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const load = useCallback(async () => {
    try {
      const next = await getJson<SimulatorStateDto>(`/api/leases/${leaseId}/sim`);
      setData(next);
      setLoadError("");
    } catch (err) {
      setLoadError(describeError(err));
    } finally {
      setLoading(false);
    }
  }, [leaseId]);

  useEffect(() => {
    void load();
  }, [load]);

  function pressKey(key: string) {
    if (key === "clear") {
      setToken("");
      return;
    }
    if (key === "del") {
      setToken((current) => current.slice(0, -1));
      return;
    }
    setToken((current) => (current.length >= 9 ? current : `${current}${key}`));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (token.length !== 9) {
      setSubmitError("Enter the full 9-digit token.");
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const next = await postJson<SimulatorStateDto>(`/api/leases/${leaseId}/sim/enter`, { token });
      setData(next);
    } catch (err) {
      setSubmitError(describeError(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <SimulatorSkeleton />;
  }

  if (loadError || !data) {
    return (
      <div className="stack">
        <div className="banner banner-error">
          {loadError || "No simulator device exists for this lease."}
        </div>
        <div className="row-actions">
          <Link className="btn btn-secondary" href="/operator">
            Operator console
          </Link>
          <Link className="btn btn-ghost" href={`/pay/${leaseId}`}>
            Pay page
          </Link>
        </div>
      </div>
    );
  }

  const { view } = data;
  const result = view.result;
  const accepted = result === "accepted";
  const used = result === "used";
  const invalid = result === "invalid";

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Device simulator</h1>
          <p className="required">
            Simulated hardware — official OpenPAYGO decoder. Not a real device.
          </p>
          <p className="lead">
            Lease #{leaseId}. Enter the 9-digit token from the operator. The official OpenPAYGO
            Meter decodes it the same way a device would.
          </p>
        </div>
      </div>

      <div className="sim-layout">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Device state</h2>
          </div>
          <div className={`device-plate ${view.paygEnabled ? "" : "is-owned"}`}>
            <div className="plate-state">{view.paygEnabled ? "PAYGo on" : "PAYGo disabled"}</div>
            <div className="plate-note">
              {view.paygEnabled
                ? "The device stays on while paid days remain. Enter a new token to add days."
                : "Device is owned. No more tokens are needed."}
            </div>
          </div>
          <dl className="sim-grid">
            <div>
              <dt>Days left</dt>
              <dd>{view.daysLeft.toFixed(2)} days</dd>
            </div>
            <div>
              <dt>Last token count</dt>
              <dd>{view.lastCount}</dd>
            </div>
            <div>
              <dt>Used counts</dt>
              <dd className="mono">
                {view.usedCounts.length > 0 ? view.usedCounts.join(", ") : "None"}
              </dd>
            </div>
          </dl>
          <p className="muted small">
            {data.telemetry
              ? `Latest telemetry snapshot: ${formatUtcTime(data.telemetry.at)} — ${data.telemetry.daysLeft.toFixed(2)} days left, ${data.telemetry.paygEnabled ? "PAYGo on" : "PAYGo off"}, last count ${data.telemetry.lastCount}.`
              : "No telemetry snapshot yet."}
          </p>
        </section>

        <section className="panel sim-entry">
          <div className="panel-head">
            <h2 className="panel-title">Enter token</h2>
          </div>
          <form onSubmit={handleSubmit}>
            <label className="field">
              <span>Token digits</span>
              <input
                className="token-input mono"
                value={token}
                onChange={(event) => setToken(event.target.value.replace(/\D/g, "").slice(0, 9))}
                inputMode="numeric"
                autoComplete="off"
                placeholder="000000000"
                aria-label="9-digit token"
                maxLength={9}
                disabled={submitting}
              />
            </label>
            <div className="keypad" role="group" aria-label="Token digit keypad">
              {KEYPAD_ROWS.flat().map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`keypad-key ${key === "clear" || key === "del" ? "keypad-fn" : ""}`}
                  onClick={() => pressKey(key)}
                  disabled={submitting}
                  aria-label={
                    key === "clear"
                      ? "Clear token"
                      : key === "del"
                        ? "Delete last digit"
                        : `Digit ${key}`
                  }
                >
                  {key === "clear" ? "Clear" : key === "del" ? "Del" : key}
                </button>
              ))}
            </div>
            {submitError ? <div className="banner banner-error">{submitError}</div> : null}
            <button
              className="btn btn-primary btn-block"
              type="submit"
              disabled={submitting || token.length !== 9}
            >
              {submitting ? "Decoding token…" : "Enter token"}
            </button>
          </form>

          <div className="sim-result" aria-live="polite">
            {!result ? (
              <p className="muted small">
                No token entered yet. Accepted tokens are stored in this device&apos;s history.
              </p>
            ) : accepted ? (
              <div className="banner banner-ok">
                <strong>Token accepted.</strong> Value {view.value} (
                {view.value === 999 ? "Counter sync" : tokenTypeLabel(view.type)}), count{" "}
                {view.count}.{" "}
                {view.value === 998
                  ? "PAYGo is now disabled."
                  : view.value === 999
                    ? "Counter synced. Days on the device are unchanged."
                    : `${view.daysLeft.toFixed(2)} days on the device.`}
              </div>
            ) : used ? (
              <div className="banner banner-warn">
                <strong>old token:</strong> this code was already used.
              </div>
            ) : invalid ? (
              <div className="banner banner-error">
                <strong>invalid token:</strong> the device did not accept this code.
                {data.lockedMinutes
                  ? ` Keypad locked for ${data.lockedMinutes} minute${data.lockedMinutes === 1 ? "" : "s"} after an invalid token.`
                  : ""}
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <div className="sim-lower">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Accepted tokens</h2>
            <span className="muted small">{data.enteredTokens.length} accepted</span>
          </div>
          {data.enteredTokens.length === 0 ? (
            <p className="muted small">No accepted tokens yet.</p>
          ) : (
            <ol className="token-history">
              {data.enteredTokens.map((item, index) => (
                <li key={`${item}-${index}`}>
                  <span className="muted small">{index + 1}.</span>{" "}
                  <span className="mono token-history-digits">{item}</span>
                </li>
              ))}
            </ol>
          )}
          <p className="muted small">
            Only accepted tokens are stored. Used and invalid tokens add no days.
          </p>
        </section>

        <section className="panel links">
          <p className="muted small">
            The server rebuilds the OpenPAYGO Meter from the test device key and replays accepted
            tokens in order. The device key never appears on this page or in an API response.
          </p>
          <p className="muted small">
            The waiting period after an invalid token lives in server memory and resets on restart.
          </p>
          <Link className="link" href={`/pay/${leaseId}`}>
            Pay page
          </Link>
          <Link className="link" href="/operator">
            Operator console
          </Link>
        </section>
      </div>
    </div>
  );
}
