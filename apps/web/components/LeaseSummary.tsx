import type { LeaseDto } from "@/lib/api";
import { formatAmount7, formatUtcTime, statusLabel, statusMessage } from "@/lib/format";

export function LeaseSummary({
  lease,
  assetLabel,
}: {
  lease: LeaseDto;
  assetLabel: string;
}) {
  const remaining = Math.max(0, lease.totalDays - lease.paidDays);
  const credit = lease.paidDays - lease.tokenDays;
  const percent = lease.totalDays > 0 ? Math.min(100, Math.round((lease.paidDays / lease.totalDays) * 100)) : 0;
  return (
    <section className="card lease-summary" aria-label="Lease summary">
      <div className="card-head">
        <div>
          <div className="eyebrow">Lease #{lease.id}</div>
          <h2 className="card-title">{statusMessage(lease.status, lease.id)}</h2>
        </div>
        <span className={`pill pill-${lease.status}`}>{statusLabel(lease.status)}</span>
      </div>

      <div className="progress" aria-label={`${lease.paidDays} of ${lease.totalDays} days paid`}>
        <div className="progress-bar" style={{ width: `${percent}%` }} />
      </div>
      <div className="progress-caption">
        <span>
          <strong>{lease.paidDays}</strong> paid of {lease.totalDays} days
        </span>
        <span>
          {remaining} day{remaining === 1 ? "" : "s"} left
        </span>
      </div>

      <dl className="lease-grid">
        <div>
          <dt>Price per day</dt>
          <dd>
            {formatAmount7(lease.pricePerDay7)} {assetLabel}
          </dd>
        </div>
        <div>
          <dt>Total lease value</dt>
          <dd>
            {formatAmount7(BigInt(lease.pricePerDay7) * BigInt(lease.totalDays))} {assetLabel}
          </dd>
        </div>
        <div>
          <dt>Token days issued</dt>
          <dd>{lease.tokenDays} days</dd>
        </div>
        <div>
          <dt>Untokenized credit</dt>
          <dd>{credit > 0 ? `${credit} day${credit === 1 ? "" : "s"}` : "None"}</dd>
        </div>
        <div>
          <dt>Customer (payer)</dt>
          <dd className="mono" title={lease.customer}>
            {lease.customer}
          </dd>
        </div>
        <div>
          <dt>Operator (receiver)</dt>
          <dd className="mono" title={lease.operator}>
            {lease.operator}
          </dd>
        </div>
        <div>
          <dt>Device hash</dt>
          <dd className="mono" title={lease.deviceHash}>
            {lease.deviceHash.slice(0, 12)}…
          </dd>
        </div>
        <div>
          <dt>Last token count</dt>
          <dd>
            {lease.lastTokenCount} · {lease.tokenSeq} token{lease.tokenSeq === 1 ? "" : "s"} on-chain
          </dd>
        </div>
      </dl>
      <div className="notice notice-info">
        Payments go directly from the customer wallet to the operator. Check the receiver in your
        wallet before you sign. The contract holds no funds.
      </div>
      <div className="fineprint">Created {formatUtcTime(lease.createdAt)}</div>
    </section>
  );
}
