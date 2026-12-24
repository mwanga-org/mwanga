"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createLeaseClient } from "@mwanga/sdk/contracts";
import type { IssueResponseDto, LeaseDetailDto } from "@/lib/api";
import { contractErrorCopy, describeError, getJson, postJson } from "@/lib/api";
import { stellarExpertTx, statusLabel } from "@/lib/format";
import { ConnectWallet } from "./ConnectWallet";
import { LeaseSummary } from "./LeaseSummary";
import { PayButtons } from "./PayButtons";
import { TokenCard, type TokenCardData } from "./TokenCard";
import { signWithWallet, submitSignedXdr } from "@/lib/wallet";

export function PayClient({ leaseId }: { leaseId: number }) {
  const [detail, setDetail] = useState<LeaseDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [busyDays, setBusyDays] = useState<number | null>(null);
  const [issuedTokens, setIssuedTokens] = useState<TokenCardData[]>([]);
  const [payHash, setPayHash] = useState<string | null>(null);
  const payingRef = useRef(false);

  const refresh = useCallback(async (): Promise<LeaseDetailDto | null> => {
    const data = await getJson<LeaseDetailDto>(`/api/leases/${leaseId}`);
    setDetail(data);
    return data;
  }, [leaseId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getJson<LeaseDetailDto>(`/api/leases/${leaseId}`);
        if (active) {
          setDetail(data);
          setLoadError("");
        }
      } catch (err) {
        if (active) setLoadError(describeError(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [leaseId]);

  async function handlePay(days: number) {
    if (!detail) return;
    if (payingRef.current) return;
    if (!walletAddress) {
      setActionError("Connect the lease customer wallet to pay.");
      return;
    }
    if (walletAddress !== detail.lease.customer) {
      setActionError("Connected wallet is not the lease customer. Only the lease customer can pay.");
      return;
    }
    if (detail.lease.status !== "active") {
      setActionError("This lease is not active. No more payments are accepted.");
      return;
    }
    const remaining = detail.lease.totalDays - detail.lease.paidDays;
    if (days > remaining) {
      setActionError("This payment is more days than the lease has left.");
      return;
    }
    payingRef.current = true;
    setBusyDays(days);
    setActionError("");
    setMessage("Building the payment transaction…");
    setIssuedTokens([]);
    setPayHash(null);

    try {
      const client = createLeaseClient({
        rpcUrl: detail.rpcUrl,
        networkPassphrase: detail.networkPassphrase,
      });
      let tx;
      try {
        tx = await client.pay(walletAddress, leaseId, days);
      } catch (error) {
        throw new Error(contractErrorCopy(error));
      }

      setMessage("Sign the payment in your wallet. It sends testnet USDC directly to the operator.");
      let signedXdr: string;
      try {
        signedXdr = await signWithWallet(tx.toXDR(), walletAddress, detail.networkPassphrase);
      } catch (error) {
        throw new Error(describeError(error));
      }

      setMessage("Sending the payment to testnet…");
      let paymentHash: string;
      try {
        paymentHash = await submitSignedXdr(signedXdr, detail.rpcUrl, detail.networkPassphrase);
      } catch (error) {
        throw new Error(describeError(error));
      }
      setPayHash(paymentHash);
      setMessage("Payment confirmed. Issuing your OpenPAYGO token…");

      const newCards: TokenCardData[] = [];
      try {
        const issuedDays = await postJson<IssueResponseDto>(`/api/leases/${leaseId}/issue`, {
          kind: "days",
        });
        const daysCard: TokenCardData = {
          seq: issuedDays.seq,
          kind: issuedDays.kind,
          value: issuedDays.value,
          count: issuedDays.count,
          token: issuedDays.token,
          txHash: issuedDays.txHash,
        };
        newCards.push(daysCard);
        setIssuedTokens([...newCards]);
      } catch (issueError) {
        setActionError(
          `Payment confirmed on testnet, but the token did not issue yet: ${describeError(issueError)}`,
        );
        setMessage("");
        try {
          await refresh();
        } catch {
          // The next refresh will show the latest chain state.
        }
        return;
      }

      let afterDays: LeaseDetailDto | null = null;
      try {
        afterDays = await refresh();
      } catch {
        setActionError(
          "Payment confirmed and the days token was issued, but the page could not refresh from testnet. Refresh the page to see the latest state.",
        );
      }

      if (
        afterDays &&
        afterDays.lease.status === "active" &&
        afterDays.lease.paidDays === afterDays.lease.totalDays
      ) {
        setMessage("Lease is fully paid. Issuing the ownership token (998)…");
        try {
          const issuedOwnership = await postJson<IssueResponseDto>(
            `/api/leases/${leaseId}/issue`,
            { kind: "ownership" },
          );
          const ownCard: TokenCardData = {
            seq: issuedOwnership.seq,
            kind: issuedOwnership.kind,
            value: issuedOwnership.value,
            count: issuedOwnership.count,
            token: issuedOwnership.token,
            txHash: issuedOwnership.txHash,
          };
          newCards.push(ownCard);
          setIssuedTokens([...newCards]);
        } catch (ownershipError) {
          setActionError(
            `Days token issued, but the ownership token failed: ${describeError(ownershipError)}`,
          );
        }
        try {
          await refresh();
        } catch {
          // The next refresh will show the latest chain state.
        }
      }

      setMessage(
        newCards.length > 1
          ? "Payment confirmed. Days token and ownership token (998) are ready."
          : "Payment confirmed. Your token is ready.",
      );
    } catch (error) {
      setMessage("");
      setActionError(describeError(error));
    } finally {
      payingRef.current = false;
      setBusyDays(null);
    }
  }

  if (loading) {
    return <div className="card empty">Reading lease #{leaseId} from testnet…</div>;
  }

  if (loadError || !detail) {
    return (
      <div className="stack">
        <div className="banner banner-error">{loadError || "Lease not found."}</div>
        <div>
          <Link className="btn btn-secondary" href="/operator">
            Back to operator console
          </Link>
        </div>
      </div>
    );
  }

  const { lease, tokens } = detail;
  const chainTokenCards: TokenCardData[] = tokens.map((token) => ({
    seq: token.seq,
    kind: token.kind,
    value: token.value,
    count: token.count,
    token: token.token,
  }));

  return (
    <div className="stack-lg">
      <div className="page-heading">
        <div>
          <div className="eyebrow">Customer pay page</div>
          <h1>Pay for lease #{leaseId}</h1>
          <p className="lead">
            Pay {detail.assetLabel} for 1, 3 or 7 days. Get a real 9-digit OpenPAYGO token right
            after payment.
          </p>
        </div>
        <div className="wallet-bar">
          <ConnectWallet
            address={walletAddress}
            onAddressChange={(next) => {
              setWalletAddress(next);
              setActionError("");
            }}
            onError={setActionError}
            disabled={busyDays !== null}
          />
          {walletAddress ? (
            <span className="muted small">
              {walletAddress === lease.customer
                ? "Connected as the lease customer."
                : "Connected wallet is not the lease customer."}
            </span>
          ) : (
            <span className="muted small">Read-only until you connect a wallet.</span>
          )}
        </div>
      </div>

      <div className="pay-layout">
        <div className="stack">
          <LeaseSummary lease={lease} assetLabel={detail.assetLabel} />
          <section className="card">
            <PayButtons
              lease={lease}
              assetLabel={detail.assetLabel}
              connectedAddress={walletAddress}
              busyDays={busyDays}
              onPay={(days) => void handlePay(days)}
            />
          </section>
        </div>

        <aside className="stack">
          {actionError ? <div className="banner banner-error">{actionError}</div> : null}
          {message ? <div className="banner banner-info">{message}</div> : null}
          {payHash ? (
            <div className="banner banner-ok">
              Payment confirmed:{" "}
              <a
                className="text-link mono"
                href={stellarExpertTx(payHash)}
                target="_blank"
                rel="noreferrer"
              >
                {payHash.slice(0, 10)}… ↗
              </a>
            </div>
          ) : null}

          {issuedTokens.length > 0 ? (
            <div className="stack">
              {issuedTokens.map((token) => (
                <TokenCard
                  key={`${token.seq}-${token.token}`}
                  heading={token.kind === "ownership" ? "New ownership token" : "New days token"}
                  token={token}
                />
              ))}
              <Link className="btn btn-primary" href={`/simulator/${leaseId}`}>
                Open simulator and enter the token
              </Link>
            </div>
          ) : null}

          <section className="card">
            <div className="card-head">
              <div>
                <div className="eyebrow">On-chain tokens</div>
                <h2 className="card-title">
                  {chainTokenCards.length} issued
                </h2>
              </div>
              <span className={`pill pill-${lease.status}`}>{statusLabel(lease.status)}</span>
            </div>
            {chainTokenCards.length === 0 ? (
              <p className="muted small">No tokens have been issued for this lease yet.</p>
            ) : (
              <div className="stack">
                {chainTokenCards.map((token) => (
                  <TokenCard
                    key={`${token.seq}-${token.token}`}
                    heading={`Token seq ${token.seq}`}
                    token={token}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="card links-card">
            <div className="eyebrow">Next steps</div>
            <Link className="text-link" href={`/simulator/${leaseId}`}>
              Open the device simulator →
            </Link>
            <Link className="text-link" href="/operator">
              Operator console →
            </Link>
            <a
              className="text-link"
              href={detail.links.contract}
              target="_blank"
              rel="noreferrer"
            >
              Contract on Stellar Expert ↗
            </a>
            {lease.status === "owned" ? (
              <div className="notice notice-ok">Owned — no more payments. PAYGo turns off after the 998 token is entered.</div>
            ) : null}
            {lease.status === "cancelled" ? (
              <div className="notice notice-warn">This lease is cancelled. No payments or tokens are accepted.</div>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  );
}
