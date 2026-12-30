"use client";

import { useCallback, useEffect, useState } from "react";
import type { DisputeDto, DisputeListResponseDto } from "@/lib/api";
import { describeError, getJson, postJson } from "@/lib/api";
import { formatAmount7, formatUtcTime, shortAddress, stellarExpertTx } from "@/lib/format";

function statusText(status: string): string {
  if (status === "open") return "Open";
  if (status === "processing") return "Processing";
  if (status === "refunded") return "Refunded";
  if (status === "rejected") return "Closed without refund";
  return status;
}

export function DisputesPanel({ assetLabel }: { assetLabel: string }) {
  const [disputes, setDisputes] = useState<DisputeDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [leaseId, setLeaseId] = useState("");
  const [reason, setReason] = useState("");
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await getJson<DisputeListResponseDto>("/api/disputes");
      setDisputes(data.disputes);
      setError("");
    } catch (err) {
      setError(describeError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleOpen(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("open");
    setError("");
    setNotice("");
    try {
      const created = await postJson<{ dispute: DisputeDto }>("/api/disputes", {
        leaseId: Number(leaseId),
        reason,
      });
      setNotice(`Dispute #${created.dispute.id} opened for lease #${created.dispute.leaseId}.`);
      setLeaseId("");
      setReason("");
      await load();
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleResolve(dispute: DisputeDto, action: "refund" | "reject") {
    setBusy(`${dispute.id}:${action}`);
    setError("");
    setNotice("");
    try {
      const resolved = await postJson<{ dispute: DisputeDto }>(
        `/api/disputes/${dispute.id}/resolve`,
        {
          action,
          amount: action === "refund" ? (amounts[dispute.id] ?? "") : undefined,
          note: notes[dispute.id] ?? "",
        },
      );
      const tx = resolved.dispute.refundTxHash;
      setNotice(
        tx
          ? `Dispute #${dispute.id} closed with refund tx ${tx}.`
          : `Dispute #${dispute.id} closed without a refund.`,
      );
      await load();
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="panel" aria-label="Refunds and disputes">
      <div className="panel-head">
        <h2 className="panel-title">Refunds and disputes</h2>
        <button className="btn btn-secondary btn-sm" type="button" onClick={() => void load()}>
          Refresh
        </button>
      </div>
      <p className="muted small">
        Operator-led only. A refund is a direct {assetLabel} transfer from the operator wallet to
        the lease customer. It does not change the lease on-chain. Cap: 20.00 {assetLabel} per lease
        and never more than the lease paid.
      </p>
      {error ? <div className="banner banner-error">{error}</div> : null}
      {notice ? <div className="banner banner-ok">{notice}</div> : null}

      <form className="operator-key-form" onSubmit={handleOpen}>
        <label className="field">
          <span>Lease id</span>
          <input
            inputMode="numeric"
            value={leaseId}
            onChange={(event) => setLeaseId(event.target.value)}
            placeholder="e.g. 22"
            required
          />
        </label>
        <label className="field">
          <span>Reason</span>
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Token missing, wrong device, duplicate payment…"
            maxLength={500}
            required
          />
        </label>
        <button className="btn btn-primary" type="submit" disabled={busy !== null}>
          {busy === "open" ? "Opening…" : "Record dispute"}
        </button>
      </form>

      {loading ? (
        <p className="muted small">Loading disputes…</p>
      ) : disputes.length === 0 ? (
        <div className="empty">No disputes recorded.</div>
      ) : (
        <div className="table-wrap">
          <table className="ledger">
            <thead>
              <tr>
                <th>Dispute</th>
                <th>Lease</th>
                <th>Customer</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Resolution</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {disputes.map((dispute) => {
                const canResolve = dispute.status === "open";
                const rowBusy = busy !== null && busy.startsWith(`${dispute.id}:`);
                return (
                  <tr key={dispute.id}>
                    <td>
                      <div className="strong">#{dispute.id}</div>
                      <div className="muted small">{formatUtcTime(dispute.openedAt)}</div>
                    </td>
                    <td>#{dispute.leaseId}</td>
                    <td className="mono" title={dispute.customer}>
                      {shortAddress(dispute.customer, 5)}
                    </td>
                    <td>{dispute.reason}</td>
                    <td>{statusText(dispute.status)}</td>
                    <td>
                      {dispute.status === "refunded" ? (
                        <>
                          <div>
                            {formatAmount7(dispute.refundAmount7)} {assetLabel}
                          </div>
                          {dispute.refundTxHash ? (
                            <a
                              className="mono link small"
                              href={stellarExpertTx(dispute.refundTxHash)}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {shortAddress(dispute.refundTxHash, 6)}
                            </a>
                          ) : null}
                        </>
                      ) : dispute.status === "rejected" ? (
                        "No refund"
                      ) : (
                        "—"
                      )}
                      {dispute.note ? <div className="muted small">{dispute.note}</div> : null}
                    </td>
                    <td>
                      {canResolve ? (
                        <div className="row-actions">
                          <input
                            className="amount-input"
                            inputMode="decimal"
                            aria-label={`Refund amount for dispute ${dispute.id}`}
                            placeholder={`Amount (${assetLabel})`}
                            value={amounts[dispute.id] ?? ""}
                            onChange={(event) =>
                              setAmounts((prev) => ({ ...prev, [dispute.id]: event.target.value }))
                            }
                          />
                          <input
                            aria-label={`Note for dispute ${dispute.id}`}
                            placeholder="Note (optional)"
                            value={notes[dispute.id] ?? ""}
                            maxLength={500}
                            onChange={(event) =>
                              setNotes((prev) => ({ ...prev, [dispute.id]: event.target.value }))
                            }
                          />
                          <button
                            className="btn btn-primary btn-sm"
                            type="button"
                            disabled={busy !== null || !(amounts[dispute.id] ?? "").trim()}
                            onClick={() => void handleResolve(dispute, "refund")}
                          >
                            {busy === `${dispute.id}:refund` ? "Sending…" : "Refund and close"}
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            type="button"
                            disabled={busy !== null}
                            onClick={() => void handleResolve(dispute, "reject")}
                          >
                            {busy === `${dispute.id}:reject` ? "Closing…" : "Close without refund"}
                          </button>
                          {rowBusy ? <span className="muted small">Confirming on testnet…</span> : null}
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
