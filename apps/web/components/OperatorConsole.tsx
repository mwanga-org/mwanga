"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type {
  CreateLeaseResponseDto,
  IssueResponseDto,
  LeaseListItemDto,
  LeaseListResponseDto,
  PortfolioDto,
} from "@/lib/api";
import {
  describeError,
  getJson,
  getStoredOperatorKey,
  peekPreloadedJson,
  postJson,
  setStoredOperatorKey,
} from "@/lib/api";
import { formatAmount7, shortAddress, statusLabel, tokenKindLabel } from "@/lib/format";
import { CreateLeaseForm } from "./CreateLeaseForm";
import { DisputesPanel } from "./DisputesPanel";
import { TokenCard, type TokenCardData } from "./TokenCard";
import { OperatorLedgerSkeleton } from "./Skeletons";

const EMPTY_PORTFOLIO: PortfolioDto = {
  totalLeases: 0,
  active: 0,
  owned: 0,
  cancelled: 0,
  paidDays: 0,
  totalDays: 0,
  unissuedCredit: 0,
  unavailable: 0,
};

export function OperatorConsole({
  demoCustomer,
  assetLabel,
  supportsCounterSync,
}: {
  demoCustomer: string;
  assetLabel: string;
  supportsCounterSync: boolean;
}) {
  const [leases, setLeases] = useState<LeaseListItemDto[]>(() =>
    peekPreloadedJson<LeaseListResponseDto>("/api/leases")?.leases ?? [],
  );
  const [portfolio, setPortfolio] = useState<PortfolioDto>(() =>
    peekPreloadedJson<LeaseListResponseDto>("/api/leases")?.portfolio ?? EMPTY_PORTFOLIO,
  );
  const [loading, setLoading] = useState(
    () => peekPreloadedJson<LeaseListResponseDto>("/api/leases") === null,
  );
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [issuing, setIssuing] = useState<string | null>(null);
  const [lastIssued, setLastIssued] = useState<{ leaseId: number; token: TokenCardData } | null>(null);
  const [hasKey, setHasKey] = useState(false);
  const [keyInput, setKeyInput] = useState("");

  const refresh = useCallback(async () => {
    try {
      const data = await getJson<LeaseListResponseDto>("/api/leases");
      setLeases(data.leases);
      setPortfolio(data.portfolio);
      setError("");
    } catch (err) {
      setError(describeError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setHasKey(Boolean(getStoredOperatorKey()));
    void refresh();
  }, [refresh]);

  function handleSaveKey(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStoredOperatorKey(keyInput);
    setHasKey(Boolean(keyInput.trim()));
    setKeyInput("");
    setError("");
    void refresh();
  }

  function handleSignOut() {
    setStoredOperatorKey("");
    setHasKey(false);
    setLastIssued(null);
    void refresh();
  }

  async function handleIssue(item: LeaseListItemDto, kind: "days" | "ownership" | "sync") {
    const key = `${item.id}:${kind}`;
    setIssuing(key);
    setError("");
    setNotice("");
    setLastIssued(null);
    try {
      const issued = await postJson<IssueResponseDto>(`/api/leases/${item.id}/issue`, { kind });
      setLastIssued({
        leaseId: item.id,
        token: {
          seq: issued.seq,
          kind: issued.kind,
          value: issued.value,
          count: issued.count,
          token: issued.token,
          txHash: issued.txHash,
        },
      });
      setNotice(
        `Lease #${item.id}: issued ${tokenKindLabel(issued.kind)} token ${issued.token} (count ${issued.count}).`,
      );
      await refresh();
    } catch (err) {
      setError(describeError(err));
    } finally {
      setIssuing(null);
    }
  }

  function handleCreated(created: CreateLeaseResponseDto) {
    setNotice(`Lease #${created.leaseId} created.`);
    setError("");
    void refresh();
  }

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Operator console</h1>
          <p className="lead">Create a lease, track paid days and issue OpenPAYGO tokens.</p>
        </div>
        <div className="notice key-note">
          Demo operator key is held by the server. A real operator runs its own server and key.
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Operator access</h2>
          {hasKey ? (
            <button className="btn btn-ghost btn-sm" type="button" onClick={handleSignOut}>
              Sign out
            </button>
          ) : null}
        </div>
        {hasKey ? (
          <p className="muted small">
            Access key is saved in this browser tab. Lease creation and token issue are unlocked.
          </p>
        ) : (
          <form onSubmit={handleSaveKey} className="operator-key-form">
            <label className="field">
              <span>Operator access key</span>
              <input
                type="password"
                value={keyInput}
                onChange={(event) => setKeyInput(event.target.value)}
                autoComplete="off"
                placeholder="OPERATOR_API_KEY"
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={!keyInput.trim()}>
              Unlock operator actions
            </button>
            <p className="muted small">
              Without the key the ledger is read-only. Customers can still pay and get tokens on
              the pay page.
            </p>
          </form>
        )}
      </section>

      {hasKey ? (
        <CreateLeaseForm defaultCustomer={demoCustomer} assetLabel={assetLabel} onCreated={handleCreated} />
      ) : null}

      <section className="health" aria-label="Operator portfolio">
        <div className="health-item">
          <span className="health-label">Leases</span>
          <span className="health-value">{portfolio.totalLeases}</span>
          <span className="health-note">
            {portfolio.unavailable > 0
              ? `${portfolio.unavailable} chain read failed`
              : "Across the whole lease table"}
          </span>
        </div>
        <div className="health-item">
          <span className="health-label">Active</span>
          <span className="health-value">{portfolio.active}</span>
          <span className="health-note">{portfolio.owned} owned, {portfolio.cancelled} cancelled</span>
        </div>
        <div className="health-item">
          <span className="health-label">Paid days</span>
          <span className="health-value">{portfolio.paidDays}</span>
          <span className="health-note">of {portfolio.totalDays} total days</span>
        </div>
        <div className="health-item">
          <span className="health-label">Unissued credit</span>
          <span className="health-value">{portfolio.unissuedCredit} day{portfolio.unissuedCredit === 1 ? "" : "s"}</span>
          <span className="health-note">Paid days still waiting for a token</span>
        </div>
        <div className="health-item">
          <span className="health-label">Asset</span>
          <span className="health-value">{assetLabel}</span>
          <span className="health-note">Testnet only</span>
        </div>
      </section>

      <section className="panel table-panel">
        <div className="panel-head">
          <h2 className="panel-title">Lease ledger</h2>
          <button className="btn btn-secondary btn-sm" type="button" onClick={() => void refresh()}>
            Refresh from chain
          </button>
        </div>

        {error ? <div className="banner banner-error">{error}</div> : null}
        {notice ? <div className="banner banner-ok">{notice}</div> : null}
        {lastIssued ? (
          <div className="issued-panel">
            <TokenCard heading={`New token for lease #${lastIssued.leaseId}`} token={lastIssued.token} />
          </div>
        ) : null}

        {loading ? (
          <OperatorLedgerSkeleton />
        ) : leases.length === 0 ? (
          <div className="empty">No leases yet. Create one above.</div>
        ) : (
          <div className="table-wrap">
            <table className="ledger">
              <thead>
                <tr>
                  <th>Lease</th>
                  <th>Customer</th>
                  <th>Device</th>
                  <th>Paid / total</th>
                  <th>Credit</th>
                  <th>Status</th>
                  <th>Tokens</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leases.map((item) => {
                  const lease = item.lease;
                  const canDays = Boolean(lease && item.canIssueDays.ok);
                  const canOwn = Boolean(lease && item.canIssueOwnership.ok);
                  const canSync = supportsCounterSync && lease?.status === "active";
                  const rowBusy = issuing !== null && issuing.startsWith(`${item.id}:`);
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="strong">#{item.id}</div>
                        <div className="muted small">
                          {formatAmount7(item.pricePerDay7)} {assetLabel} per day
                        </div>
                      </td>
                      <td>
                        <Link
                          className="mono link"
                          href={`/customer/${item.customer}`}
                          title="Open read-only customer lease view"
                        >
                          {shortAddress(item.customer, 5)}
                        </Link>
                      </td>
                      <td>
                        {item.device ? (
                          <>
                            <div>{item.device.serial}</div>
                            <div className="muted small">start count {item.device.startCount}</div>
                          </>
                        ) : (
                          <span className="muted">
                            {hasKey ? "No device row" : "Unlock to view"}
                          </span>
                        )}
                      </td>
                      <td>
                        {lease ? (
                          <>
                            <div className="strong">
                              {lease.paidDays} / {lease.totalDays}
                            </div>
                            <div className="muted small">{lease.tokenDays} token days</div>
                          </>
                        ) : (
                          <span className="muted">— / {item.totalDays}</span>
                        )}
                      </td>
                      <td>{lease ? `${item.credit} day${item.credit === 1 ? "" : "s"}` : "—"}</td>
                      <td>
                        {lease ? (
                          <span className={`status status-${lease.status}`}>
                            {statusLabel(lease.status)}
                          </span>
                        ) : (
                          <>
                            <span className="status status-cancelled">Chain unavailable</span>
                            <div className="muted small">{item.chainError}</div>
                          </>
                        )}
                      </td>
                      <td>
                        {item.tokens.length > 0 ? (
                          <div className="mini-tokens">
                            {item.tokens.map((token) => (
                              <div
                                key={token.seq}
                                className="mini-token-row"
                                title={`${tokenKindLabel(token.kind)}, value ${token.value}, count ${token.count}`}
                              >
                                <span className="mono mini-token">{token.token}</span>
                                <span className="muted small">
                                  {token.kind === "ownership"
                                    ? "998"
                                    : token.kind === "sync"
                                      ? "999"
                                      : `${token.value}d`}
                                  , c{token.count}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="muted">None</span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <Link className="btn btn-ghost btn-sm" href={item.links.pay}>
                            Pay page
                          </Link>
                          <Link className="btn btn-ghost btn-sm" href={item.links.simulator}>
                            Simulator
                          </Link>
                          {canDays ? (
                            <button
                              className="btn btn-primary btn-sm"
                              type="button"
                              disabled={issuing !== null || !item.device}
                              onClick={() => void handleIssue(item, "days")}
                              title={!item.device ? "No device key stored for this lease" : undefined}
                            >
                              {issuing === `${item.id}:days`
                                ? "Issuing…"
                                : `Issue token for ${item.canIssueDays.days} day${item.canIssueDays.days === 1 ? "" : "s"}`}
                            </button>
                          ) : null}
                          {canOwn ? (
                            <button
                              className="btn btn-secondary btn-sm"
                              type="button"
                              disabled={issuing !== null || !item.device}
                              onClick={() => void handleIssue(item, "ownership")}
                              title={!item.device ? "No device key stored for this lease" : undefined}
                            >
                              {issuing === `${item.id}:ownership`
                                ? "Issuing…"
                                : "Issue ownership token (998)"}
                            </button>
                          ) : null}
                          {canSync ? (
                            <button
                              className="btn btn-secondary btn-sm"
                              type="button"
                              disabled={issuing !== null || !item.device}
                              onClick={() => void handleIssue(item, "sync")}
                              title={
                                !item.device
                                  ? "No device key stored for this lease"
                                  : "Set the device count to the server count. Adds no days."
                              }
                            >
                              {issuing === `${item.id}:sync`
                                ? "Issuing…"
                                : "Issue counter-sync token (999)"}
                            </button>
                          ) : null}
                          {rowBusy ? <span className="muted small">Confirming on testnet…</span> : null}
                          {lease &&
                          lease.status === "active" &&
                          item.canIssueDays.reason === "credit_too_large" ? (
                            <span className="muted small">
                              Credit is over 995 days; issue in batches.
                            </span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {hasKey ? <DisputesPanel assetLabel={assetLabel} /> : null}
    </div>
  );
}
