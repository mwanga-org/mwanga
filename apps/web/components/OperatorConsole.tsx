"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type {
  CreateLeaseResponseDto,
  IssueResponseDto,
  LeaseListItemDto,
} from "@/lib/api";
import { describeError, getJson, postJson } from "@/lib/api";
import { formatAmount7, shortAddress, statusLabel, tokenKindLabel } from "@/lib/format";
import { CreateLeaseForm } from "./CreateLeaseForm";
import { TokenCard, type TokenCardData } from "./TokenCard";

export function OperatorConsole({
  demoCustomer,
  assetLabel,
}: {
  demoCustomer: string;
  assetLabel: string;
}) {
  const [leases, setLeases] = useState<LeaseListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [issuing, setIssuing] = useState<string | null>(null);
  const [lastIssued, setLastIssued] = useState<{ leaseId: number; token: TokenCardData } | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await getJson<{ leases: LeaseListItemDto[] }>("/api/leases");
      setLeases(data.leases);
      setError("");
    } catch (err) {
      setError(describeError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleIssue(item: LeaseListItemDto, kind: "days" | "ownership") {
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
      <div className="page-heading">
        <div>
          <div className="eyebrow">Operator console</div>
          <h1>Leases and tokens</h1>
          <p className="lead">
            Create a lease, watch paid days and issue OpenPAYGO tokens from the server operator key.
          </p>
        </div>
        <div className="notice notice-info operator-key-note">
          Demo operator key is held by the server. A real operator runs its own server and key.
        </div>
      </div>

      <CreateLeaseForm defaultCustomer={demoCustomer} assetLabel={assetLabel} onCreated={handleCreated} />

      <section className="card table-card">
        <div className="card-head">
          <div>
            <div className="eyebrow">Operator leases</div>
            <h2 className="card-title">Lease ledger</h2>
          </div>
          <button className="btn btn-secondary btn-small" type="button" onClick={() => void refresh()}>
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
          <div className="empty">Reading leases from testnet…</div>
        ) : leases.length === 0 ? (
          <div className="empty">No leases yet. Create one above.</div>
        ) : (
          <div className="table-wrap">
            <table className="lease-table">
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
                  const rowBusy = issuing !== null && issuing.startsWith(`${item.id}:`);
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="strong">#{item.id}</div>
                        <div className="muted small">
                          {formatAmount7(item.pricePerDay7)} {assetLabel}/day
                        </div>
                      </td>
                      <td>
                        <span className="mono" title={item.customer}>
                          {shortAddress(item.customer, 5)}
                        </span>
                      </td>
                      <td>
                        {item.device ? (
                          <>
                            <div>{item.device.serial}</div>
                            <div className="muted small">start count {item.device.startCount}</div>
                          </>
                        ) : (
                          <span className="muted">No device row</span>
                        )}
                      </td>
                      <td>
                        {lease ? (
                          <>
                            <div className="strong">
                              {lease.paidDays} / {lease.totalDays}
                            </div>
                            <div className="muted small">
                              {lease.tokenDays} token days
                            </div>
                          </>
                        ) : (
                          <span className="muted">— / {item.totalDays}</span>
                        )}
                      </td>
                      <td>{lease ? `${item.credit} day${item.credit === 1 ? "" : "s"}` : "—"}</td>
                      <td>
                        {lease ? (
                          <span className={`pill pill-${lease.status}`}>{statusLabel(lease.status)}</span>
                        ) : (
                          <>
                            <span className="pill pill-warn">Chain unavailable</span>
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
                                title={`${tokenKindLabel(token.kind)} · value ${token.value} · count ${token.count}`}
                              >
                                <span className="mono mini-token">{token.token}</span>
                                <span className="muted small">
                                  {token.kind === "ownership" ? "998" : `${token.value}d`} · c{token.count}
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
                          <Link className="btn btn-ghost btn-small" href={item.links.pay}>
                            Pay page
                          </Link>
                          <Link className="btn btn-ghost btn-small" href={item.links.simulator}>
                            Simulator
                          </Link>
                          {canDays ? (
                            <button
                              className="btn btn-primary btn-small"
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
                              className="btn btn-secondary btn-small"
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
                          {rowBusy ? <span className="muted small">Confirming on testnet…</span> : null}
                          {lease && lease.status === "active" && item.canIssueDays.reason === "credit_too_large" ? (
                            <span className="muted small">Credit is over 995 days; issue in batches.</span>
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
    </div>
  );
}
