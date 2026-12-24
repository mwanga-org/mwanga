"use client";

import type { LeaseDto } from "@/lib/api";
import { formatAmount7 } from "@/lib/format";

const DAY_OPTIONS = [1, 3, 7] as const;

export function PayButtons({
  lease,
  assetLabel,
  connectedAddress,
  busyDays,
  onPay,
}: {
  lease: LeaseDto;
  assetLabel: string;
  connectedAddress: string | null;
  busyDays: number | null;
  onPay: (days: number) => void;
}) {
  const remaining = Math.max(0, lease.totalDays - lease.paidDays);
  const active = lease.status === "active";
  const isCustomer = Boolean(connectedAddress && connectedAddress === lease.customer);
  return (
    <div className="pay-panel">
      <div className="pay-panel-head">
        <div>
          <div className="eyebrow">Pay for this lease</div>
          <h3 className="card-title">
            {!active
              ? lease.status === "owned"
                ? "Owned — no more payments"
                : "Cancelled — no more payments"
              : remaining === 0
                ? "Fully paid — issue the ownership token"
                : `${remaining} day${remaining === 1 ? "" : "s"} remaining`}
          </h3>
        </div>
        <span className="muted small">
          {formatAmount7(lease.pricePerDay7)} {assetLabel}/day
        </span>
      </div>
      <p className="muted pay-copy">
        Pay in {assetLabel}. The payment goes straight from your wallet to the operator. A 9-digit
        OpenPAYGO token is issued right after the payment confirms.
      </p>
      <div className="pay-buttons">
        {DAY_OPTIONS.map((days) => {
          const exceeds = days > remaining;
          const amount = BigInt(lease.pricePerDay7) * BigInt(days);
          const disabled = !active || exceeds || !isCustomer || busyDays !== null;
          return (
            <button
              key={days}
              type="button"
              className="pay-option"
              disabled={disabled}
              onClick={() => onPay(days)}
              title={
                !connectedAddress
                  ? "Connect the lease customer wallet first"
                  : !isCustomer
                    ? "Connected wallet is not the lease customer"
                    : exceeds
                      ? "More days than remain on this lease"
                      : undefined
              }
            >
              <span className="pay-option-days">Pay {days} day{days === 1 ? "" : "s"}</span>
              <span className="pay-option-amount">
                {busyDays === days ? "Working…" : `${formatAmount7(amount)} ${assetLabel}`}
              </span>
            </button>
          );
        })}
      </div>
      {!active ? null : !connectedAddress ? (
        <div className="notice notice-info">
          Read-only view. Connect the customer wallet to pay. Only the lease customer can pay this
          lease.
        </div>
      ) : !isCustomer ? (
        <div className="notice notice-warn">
          Connected wallet is not the lease customer. Only the lease customer can pay. Switch to{" "}
          <span className="mono">{lease.customer.slice(0, 6)}…{lease.customer.slice(-4)}</span>.
        </div>
      ) : null}
    </div>
  );
}
