import type { Metadata } from "next";
import Link from "next/link";
import { getDeployment } from "@mwanga/sdk/addresses";
import { NetworkBadge } from "@/components/NetworkBadge";
import { shortAddress } from "@/lib/format";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mwanga — PAYGo leases on Stellar testnet",
  description:
    "Mwanga is PAYGo lease software on Stellar testnet. Customers pay testnet USDC directly to the operator; a Soroban contract records the lease and issues real OpenPAYGO tokens to a device simulator.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const deployment = getDeployment();
  const contractUrl = `https://stellar.expert/explorer/testnet/contract/${deployment.contract}`;
  return (
    <html lang="en">
      <body>
        <div className="testnet-strip">
          <div className="container">
            <NetworkBadge label={deployment.asset.label} />
          </div>
        </div>
        <header className="site-header">
          <div className="container header-inner">
            <Link href="/" className="brand" aria-label="Mwanga home">
              <span className="brand-mark" aria-hidden="true">
                ☀
              </span>
              <span className="brand-text">
                Mwanga <span className="brand-sub">PAYGo leases</span>
              </span>
            </Link>
            <nav className="nav-links" aria-label="Main navigation">
              <Link href="/">Overview</Link>
              <Link href="/demo">Demo</Link>
              <Link href="/operator">Operator console</Link>
            </nav>
            <a
              className="header-contract mono"
              href={contractUrl}
              target="_blank"
              rel="noreferrer"
              title={deployment.contract}
            >
              testnet · {shortAddress(deployment.contract, 4)} ↗
            </a>
          </div>
        </header>
        <main className="page-shell">{children}</main>
        <footer className="site-footer">
          <div className="container footer-inner">
            <div>
              <strong>Mwanga</strong> — PAYGo lease software for light and energy devices. Testnet
              only; test funds have no value.
            </div>
            <div>
              Contract{" "}
              <a className="text-link mono" href={contractUrl} target="_blank" rel="noreferrer">
                {shortAddress(deployment.contract, 5)} ↗
              </a>{" "}
              · Prior art: FRED Energy (2022), arkreen (2026). The device is a simulator, not
              hardware.
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
