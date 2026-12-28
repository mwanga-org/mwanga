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

function BrandMark({ size = 30 }: { size?: number }) {
  const gradientId = `mwanga-sun-${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe27a" />
          <stop offset="0.55" stopColor="#ffd451" />
          <stop offset="1" stopColor="#f2b705" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="126" height="126" rx="29" fill="#17150f" stroke="#ffd451" strokeOpacity="0.35" strokeWidth="2" />
      <g fill="none" stroke={`url(#${gradientId})`} strokeWidth="7" strokeLinecap="round">
        <path d="M64 9v9M64 110v9M9 64h9M110 64h9" />
        <path d="M25.1 25.1l6.4 6.4M96.5 96.5l6.4 6.4M102.9 25.1l-6.4 6.4M31.5 96.5l-6.4 6.4" />
      </g>
      <circle cx="64" cy="64" r="33" fill={`url(#${gradientId})`} />
      <path d="M47 81V49l17 18 17-18v32" fill="none" stroke="#17150f" strokeWidth="8.5" strokeLinejoin="round" strokeLinecap="round" />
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
              <strong className="footer-name">
                <BrandMark size={22} />
                <span>Mwanga</span>
              </strong>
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
