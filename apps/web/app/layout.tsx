import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import { getDeployment } from "@mwanga/sdk/addresses";
import { NetworkBadge } from "@/components/NetworkBadge";
import { RoutePreloader } from "@/components/RoutePreloader";
import { ThemeToggle } from "@/components/ThemeToggle";
import { shortAddress } from "@/lib/format";
import "./globals.css";

const display = localFont({
  src: "./fonts/BricolageGrotesque.ttf",
  variable: "--font-display",
  weight: "200 800",
  display: "swap",
});

const sans = localFont({
  src: "./fonts/InstrumentSans.ttf",
  variable: "--font-sans",
  weight: "400 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mwanga — PAYGo leases on Stellar testnet",
  description:
    "Mwanga is PAYGo lease software for light and energy devices on Stellar testnet. Customers pay testnet USDC directly to the operator; a Soroban contract records the lease and issues real OpenPAYGO tokens to a device simulator.",
};

const themeScript = `(function(){try{var k="mwanga-theme";var s=localStorage.getItem(k);var t=s==="dark"||s==="light"?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="light";}})();`;

function BrandMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <circle cx="13" cy="13" r="5.5" fill="#ffd34e" stroke="currentColor" strokeWidth="1.8" />
      <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M13 1.5v4M13 20.5v4M1.5 13h4M20.5 13h4" />
        <path d="M4.9 4.9l2.8 2.8M18.3 18.3l2.8 2.8M21.1 4.9l-2.8 2.8M7.7 18.3l-2.8 2.8" />
      </g>
    </svg>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const deployment = getDeployment();
  const contractUrl = `https://stellar.expert/explorer/testnet/contract/${deployment.contract}`;
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="testnet-strip">
          <div className="wrap">
            <NetworkBadge label={deployment.asset.label} />
          </div>
        </div>
        <header className="site-header">
          <div className="wrap">
            <div className="header-inner">
            <Link href="/" className="brand" aria-label="Mwanga home">
              <BrandMark />
              <span>Mwanga</span>
            </Link>
            <nav className="nav" aria-label="Main navigation">
              <Link href="/demo">Demo</Link>
              <Link href="/operator">Operator</Link>
              <Link href="/customer">Customer</Link>
              <Link href="/status">Status</Link>
              <Link className="nav-cta" href="/demo">
                Run demo
              </Link>
              <ThemeToggle />
            </nav>
            <a
              className="contract-link mono"
              href={contractUrl}
              target="_blank"
              rel="noreferrer"
              title={deployment.contract}
            >
              testnet {shortAddress(deployment.contract, 4)} ↗
            </a>
            </div>
          </div>
        </header>
        <main id="main" className="page">
          {children}
        </main>
        <footer className="site-footer">
          <div className="wrap footer-inner">
            <div className="footer-brand">
              <strong>Mwanga</strong>
              <span>PAYGo lease software for light and energy devices. Testnet only.</span>
            </div>
            <div className="footer-meta">
              <span>{deployment.asset.label}</span>
              <span>The device is a simulator, not hardware.</span>
            </div>
          </div>
        </footer>
        <RoutePreloader />
      </body>
    </html>
  );
}
