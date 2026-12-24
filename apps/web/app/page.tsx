import Link from "next/link";
import { getDeployment } from "@mwanga/sdk/addresses";
import { formatAmount7, stellarExpertContract } from "@/lib/format";

export default function HomePage() {
  const deployment = getDeployment();
  const price = BigInt(deployment.demo.pricePerDay7);
  const total = price * BigInt(deployment.demo.totalDays);
  const contractUrl = stellarExpertContract(deployment.contract);
  return (
    <div className="stack-lg">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">PAYGo leases on Stellar testnet</div>
          <h1>
            Light, paid forward.
          </h1>
          <p className="lead">
            Mwanga is open PAYGo lease software for solar home systems, pumps, fridges, cookstoves
            and power stations. A customer pays testnet USDC straight to the operator. A Soroban
            contract records paid days and turns them into real 9-digit OpenPAYGO tokens.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-large" href="/demo">
              Open the one-button demo
            </Link>
            <Link className="btn btn-secondary btn-large" href="/operator">
              Operator console
            </Link>
          </div>
          <div className="hero-stats">
            <div className="stat">
              <div className="stat-value">14 days</div>
              <div className="stat-label">
                demo lease · {formatAmount7(price)} {deployment.asset.label}/day ·{" "}
                {formatAmount7(total)} total
              </div>
            </div>
            <div className="stat">
              <div className="stat-value">6 txs</div>
              <div className="stat-label">
                one demo run: create, 2 payments, 2 days tokens, 1 ownership token
              </div>
            </div>
            <div className="stat">
              <div className="stat-value">998</div>
              <div className="stat-label">
                OpenPAYGO ownership token disables PAYGo for good
              </div>
            </div>
          </div>
        </div>
        <div className="hero-card">
          <div className="eyebrow">Direct payment, no float</div>
          <div className="hero-diagram">
            <div className="hero-node">
              <span className="hero-node-label">Customer</span>
              <span className="mono small">pays 1, 3 or 7 days</span>
            </div>
            <div className="hero-arrow">
              <span>{formatAmount7(price)}–{formatAmount7(price * 7n)} {deployment.asset.label}</span>
              <span aria-hidden="true">──────▶</span>
            </div>
            <div className="hero-node hero-node-operator">
              <span className="hero-node-label">Operator</span>
              <span className="mono small">receives USDC directly</span>
            </div>
          </div>
          <div className="notice notice-info">
            The contract holds no funds. It has no deposit, no withdraw and no fee. The only token
            call in <span className="mono">pay</span> moves USDC from the customer to the lease
            operator.
          </div>
          <div className="asset-line">
            <span className="tag">{deployment.asset.label}</span>
            <span className="mono small">{deployment.asset.sac.slice(0, 12)}…</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div className="eyebrow">How it works</div>
          <h2>Three steps, one shared record</h2>
        </div>
        <div className="step-cards">
          <article className="card step-card">
            <div className="step-card-num">01</div>
            <h3>Pay</h3>
            <p>
              The customer connects a Stellar testnet wallet on the pay page and pays 1, 3 or 7
              days in {deployment.asset.label}. The payment goes directly to the operator in one
              transfer.
            </p>
            <Link className="text-link" href="/operator">
              Create a lease →
            </Link>
          </article>
          <article className="card step-card">
            <div className="step-card-num">02</div>
            <h3>Token</h3>
            <p>
              The contract updates paid days and the token count. The operator server turns paid
              credit into a real 9-digit OpenPAYGO token with{" "}
              <span className="mono">openpayg-token-node</span>. The chain enforces credit limits,
              count parity and the count jump.
            </p>
            <Link className="text-link" href="/demo">
              See the pipeline →
            </Link>
          </article>
          <article className="card step-card">
            <div className="step-card-num">03</div>
            <h3>Unlock</h3>
            <p>
              The token is entered on the device simulator. The official OpenPAYGO Meter decodes
              it, adds days and rejects replays. When the lease is fully paid, the 998 ownership
              token disables PAYGo for good.
            </p>
            <Link className="text-link" href="/demo">
              See the pipeline and simulator →
            </Link>
          </article>
        </div>
      </section>

      <section className="section two-col">
        <div className="card feature-card">
          <div className="eyebrow">Who it is for</div>
          <h2>One engine for a mixed fleet</h2>
          <ul className="tick-list">
            <li>
              <strong>PAYGo operators</strong> get an open lease ledger, a pay page and a token
              service that works with any OpenPAYGO time-credit device.
            </li>
            <li>
              <strong>Customers</strong> pay from a Stellar wallet in USD stablecoin and receive a
              9-digit unlock code right away.
            </li>
            <li>
              <strong>Device integrators</strong> get a clear, open reference for lease state,
              counts and token issuance.
            </li>
          </ul>
        </div>
        <div className="card feature-card">
          <div className="eyebrow">Honest limits</div>
          <h2>What is real, and what is simulated</h2>
          <ul className="plain-list">
            <li>
              <strong>Real:</strong> OpenPAYGO tokens from the official library, testnet USDC
              payments, the deployed Soroban contract and on-chain token records.
            </li>
            <li>
              <strong>Simulated:</strong> the device is a simulator using the official OpenPAYGO
              decoder. It is not hardware, and no hardware was tested.
            </li>
            <li>
              <strong>Keys:</strong> the demo stores test device keys in a local SQLite file on the
              server. A live deployment needs a KMS or HSM. Device keys never go on-chain.
            </li>
            <li>
              <strong>Trust:</strong> the contract checks credit, status, parity and count order.
              The device checks the token digits. There is no token-digit check on-chain.
            </li>
            <li>
              <strong>Scope:</strong> testnet only, no real funds, no mainnet, no audit, no mobile
              money, no hardware.
            </li>
          </ul>
        </div>
      </section>

      <section className="section two-col">
        <div className="card feature-card">
          <div className="eyebrow">Deployment</div>
          <h2>Testnet addresses</h2>
          <dl className="lease-grid">
            <div>
              <dt>Contract</dt>
              <dd>
                <a className="text-link mono" href={contractUrl} target="_blank" rel="noreferrer">
                  {deployment.contract.slice(0, 12)}… ↗
                </a>
              </dd>
            </div>
            <div>
              <dt>Asset</dt>
              <dd>
                {deployment.asset.label} · {deployment.asset.decimals} decimals
              </dd>
            </div>
            <div>
              <dt>Operator</dt>
              <dd className="mono" title={deployment.operator}>
                {deployment.operator.slice(0, 10)}…
              </dd>
            </div>
            <div>
              <dt>Demo customer</dt>
              <dd className="mono" title={deployment.demoCustomer}>
                {deployment.demoCustomer.slice(0, 10)}…
              </dd>
            </div>
          </dl>
          <div className="fineprint">{deployment.notes}</div>
        </div>
        <div className="card feature-card">
          <div className="eyebrow">Prior art</div>
          <h2>Open standard, cited work</h2>
          <p className="muted">
            Mwanga does not claim to be the first PAYGo work on Stellar. Earlier public work
            includes:
          </p>
          <ul className="plain-list">
            <li>
              <a
                className="text-link"
                href="https://fredenergy.org/news/demonstrating-usdc-to-paygo-token-generation-using-the-stellar-network"
                target="_blank"
                rel="noreferrer"
              >
                FRED Energy (2022): USDC to PAYGO token generation on Stellar ↗
              </a>
            </li>
            <li>
              <a
                className="text-link"
                href="https://www.arkreen.com/blog/the-next-generation-of-paygo-connecting-onchain-capital-with-community-energy"
                target="_blank"
                rel="noreferrer"
              >
                arkreen (2026): on-chain capital and community energy ↗
              </a>
            </li>
          </ul>
          <p className="muted small">
            What Mwanga adds is a lease product: a shared lease ledger, direct customer-to-operator
            USDC payments, OpenPAYGO token issuance through the official library, a simulator with
            the official decoder, an operator console and a one-click demo.
          </p>
        </div>
      </section>
    </div>
  );
}
