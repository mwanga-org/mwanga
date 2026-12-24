"use client";

import { useState } from "react";
import { describeError } from "@/lib/api";
import { shortAddress } from "@/lib/format";
import { connectWallet, disconnectWallet } from "@/lib/wallet";

export function ConnectWallet({
  address,
  onAddressChange,
  onError,
  disabled = false,
}: {
  address: string | null;
  onAddressChange: (address: string | null) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);

  async function handleConnect() {
    setBusy(true);
    onError("");
    try {
      const next = await connectWallet();
      onAddressChange(next);
    } catch (error) {
      onError(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleDisconnect() {
    setBusy(true);
    try {
      await disconnectWallet();
      onAddressChange(null);
    } finally {
      setBusy(false);
    }
  }

  if (address) {
    return (
      <div className="wallet-chip">
        <span className="wallet-dot" aria-hidden="true" />
        <span className="mono" title={address}>
          {shortAddress(address, 5)}
        </span>
        <button className="btn btn-ghost btn-small" type="button" onClick={handleDisconnect} disabled={busy}>
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <button className="btn btn-secondary" type="button" onClick={handleConnect} disabled={busy || disabled}>
      {busy ? "Opening wallet…" : "Connect testnet wallet"}
    </button>
  );
}
