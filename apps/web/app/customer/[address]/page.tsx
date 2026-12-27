import Link from "next/link";
import { notFound } from "next/navigation";
import { StrKey } from "@stellar/stellar-sdk";
import { createLeaseClient } from "@mwanga/sdk";
import type { Lease } from "@mwanga/sdk";
import { formatAmount7, shortAddress, statusLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ address: string }> };

export default async function CustomerPage({ params }: PageProps) {
  const { address } = await params;
  if (!StrKey.isValidEd25519PublicKey(address)) notFound();

  const client = createLeaseClient();
  let leaseIds: number[] = [];
  let error = "";
  try {
    leaseIds = await client.listCustomerLeases(address);
  } catch {
    error = "Could not read leases from testnet. Try again shortly.";
  }

  const leases = (
    await Promise.all(
      leaseIds.slice(-50).map(async (id) => {
        try {
          return await client.getLease(id);
        } catch {
          return null;
        }
      }),
    )
  ).filter((lease): lease is Lease => lease !== null);

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Customer leases</h1>
          <p className="lead">
            Read-only view for <span className="mono">{shortAddress(address, 6)}</span>. Paid days
            and status come from the testnet contract.
          </p>
          <p className="muted small">
            <Link className="link" href="/customer">
              Look up another customer
            </Link>
          </p>
        </div>
      </div>

      {error ? <div className="banner banner-error">{error}</div> : null}

      <section className="panel table-panel">
        <div className="panel-head">
          <h2 className="panel-title">Leases ({leases.length})</h2>
        </div>
        {leases.length === 0 ? (
          <div className="empty">No leases found for this address.</div>
        ) : (
          <div className="table-wrap">
            <table className="ledger">
              <thead>
                <tr>
                  <th>Lease</th>
                  <th>Status</th>
                  <th>Paid / total</th>
                  <th>Token days</th>
                  <th>Price per day</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leases.map((lease) => (
                  <tr key={lease.id}>
                    <td className="strong">#{lease.id}</td>
                    <td>
                      <span className={`status status-${lease.status}`}>
                        {statusLabel(lease.status)}
                      </span>
                    </td>
                    <td>
                      {lease.paidDays} / {lease.totalDays}
                    </td>
                    <td>{lease.tokenDays}</td>
                    <td>{formatAmount7(lease.pricePerDay7)}</td>
                    <td>
                      <div className="row-actions">
                        <Link className="btn btn-ghost btn-sm" href={`/pay/${lease.id}`}>
                          Pay page
                        </Link>
                        <Link className="btn btn-ghost btn-sm" href={`/simulator/${lease.id}`}>
                          Simulator
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
