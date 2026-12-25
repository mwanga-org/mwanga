import type { LeaseDto } from "@/lib/api";
import { formatAmount7, formatUtcTime } from "@/lib/format";

export function LeaseSummary({
  lease,
  assetLabel,
}: {
  lease: LeaseDto;
  assetLabel: string;
}) {
  const remaining = Math.max(0, lease.totalDays - lease.paidDays);
  const credit = lease.paidDays - lease.tokenDays;
  const percent =
    lease.totalDays > 0 ? Math.min(100, Math.round((lease.paidDays / lease.totalDays) * 100)) : 0;
  return (
    <section className="panel" aria-label="Lease summary">
      <div className="panel-head">
        <div>
          <h2 className="panel-title">Lease summary</h2>
          <div className="muted small">Started {formatUtcTime(lease.createdAt)}</div>
        </div>
      </div>

      <div
        className="progress"
        role="progressbar"
        aria-label="Lease progress"
        aria-valuemin={0}
        aria-valuemax={lease.totalDays}
        aria-valuenow={lease.paidDays}
        aria-valuetext={`${lease.paidDays} of ${lease.totalDays} days paid`}
      >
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
          <dt>Lease value</dt>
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
          <dt>Customer</dt>
          <dd className="mono" title={lease.customer}>
            {lease.customer}
          </dd>
        </div>
        <div>
          <dt>Operator</dt>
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
            {lease.lastTokenCount}, {lease.tokenSeq} token{lease.tokenSeq === 1 ? "" : "s"} issued
          </dd>
        </div>
      </dl>
      <div className="notice">
        Payments go straight from the customer wallet to the operator. Check the receiver in your
        wallet before you sign. The contract holds no funds.
      </div>
    </section>
  );
}
