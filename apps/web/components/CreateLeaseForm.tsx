"use client";

import { useState } from "react";
import Link from "next/link";
import type { CreateLeaseResponseDto } from "@/lib/api";
import { describeError, postJson } from "@/lib/api";

export function CreateLeaseForm({
  defaultCustomer,
  assetLabel,
  onCreated,
}: {
  defaultCustomer: string;
  assetLabel: string;
  onCreated: (lease: CreateLeaseResponseDto) => void;
}) {
  const [customer, setCustomer] = useState(defaultCustomer);
  const [deviceSerial, setDeviceSerial] = useState("");
  const [pricePerDay, setPricePerDay] = useState("0.50");
  const [totalDays, setTotalDays] = useState("14");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<CreateLeaseResponseDto | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setCreated(null);
    try {
      const response = await postJson<CreateLeaseResponseDto>("/api/leases", {
        customer: customer.trim(),
        deviceSerial: deviceSerial.trim(),
        pricePerDay: pricePerDay.trim(),
        totalDays: Number(totalDays),
      });
      setCreated(response);
      onCreated(response);
      setDeviceSerial("");
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <h2 className="panel-title">Create a lease</h2>
      <p className="muted small">
        The server creates a test device key, stores it off-chain and never returns it.
      </p>
      <div className="form-grid">
        <label className="field field-wide">
          <span>Customer address</span>
          <input
            className="mono"
            value={customer}
            onChange={(event) => setCustomer(event.target.value)}
            placeholder="G..."
            required
            spellCheck={false}
          />
        </label>
        <label className="field">
          <span>Device serial</span>
          <input
            value={deviceSerial}
            onChange={(event) => setDeviceSerial(event.target.value)}
            placeholder="MWANGA-SHS-001"
            required
            maxLength={120}
          />
        </label>
        <label className="field">
          <span>Price per day ({assetLabel})</span>
          <input
            inputMode="decimal"
            value={pricePerDay}
            onChange={(event) => setPricePerDay(event.target.value)}
            placeholder="0.50"
            required
          />
        </label>
        <label className="field">
          <span>Total days</span>
          <input
            type="number"
            min={1}
            max={365}
            value={totalDays}
            onChange={(event) => setTotalDays(event.target.value)}
            required
          />
        </label>
      </div>
      {error ? <div className="banner banner-error">{error}</div> : null}
      {created ? (
        <div className="banner banner-ok">
          Lease #{created.leaseId} created.{" "}
          <Link className="link" href={created.payUrl}>
            Open pay page
          </Link>{" "}
          or{" "}
          <Link className="link" href={created.simUrl}>
            open simulator
          </Link>
          .
        </div>
      ) : null}
      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Creating lease on testnet…" : "Create lease"}
        </button>
      </div>
    </form>
  );
}
