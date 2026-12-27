import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StrKey } from "@stellar/stellar-sdk";
import { getDeployment } from "@mwanga/sdk/addresses";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Find customer leases — Mwanga",
  description:
    "Enter a Stellar public address to see its read-only Mwanga lease list from the Stellar testnet contract.",
};

type PageProps = {
  searchParams: Promise<{ address?: string | string[] }>;
};

export default async function CustomerLookupPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const raw = Array.isArray(params.address) ? params.address[0] : params.address;
  const address = raw?.trim() ?? "";
  let error = "";
  if (address) {
    if (StrKey.isValidEd25519PublicKey(address)) {
      redirect(`/customer/${address}`);
    }
    error = "That is not a valid Stellar public address. Check the address and try again.";
  }
  const deployment = getDeployment();

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Find customer leases</h1>
          <p className="lead">
            Enter a Stellar public address to open its read-only lease view. No wallet is needed.
          </p>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Customer address</h2>
        </div>
        {error ? <div className="banner banner-error">{error}</div> : null}
        <form method="get" action="/customer" className="customer-lookup-form">
          <label className="field">
            <span>Stellar public address</span>
            <input
              name="address"
              defaultValue={address}
              className="mono"
              placeholder="G…"
              autoComplete="off"
              spellCheck={false}
              required
            />
          </label>
          <button className="btn btn-primary" type="submit">
            View leases
          </button>
        </form>
        <p className="muted small">
          Paid days and lease status come from the testnet contract. Only the public address is
          shown.
        </p>
      </section>

      <section className="panel links">
        <Link className="link" href={`/customer/${deployment.demoCustomer}`}>
          Demo customer lease view
        </Link>
        <Link className="link" href="/operator">
          Operator console
        </Link>
        <Link className="link" href="/demo">
          Run the demo
        </Link>
      </section>
    </div>
  );
}
