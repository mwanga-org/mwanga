import Link from "next/link";
import { getDeployment } from "@mwanga/sdk/addresses";
import { formatAmount7, shortAddress, stellarExpertContract } from "@/lib/format";

export default function HomePage() {
  const deployment = getDeployment();
  const price = BigInt(deployment.demo.pricePerDay7);
  const totalDays = deployment.demo.totalDays;
  const total = price * BigInt(totalDays);
  const contractUrl = stellarExpertContract(deployment.contract);
  const assetLabel = deployment.asset.label;
  const days = Array.from({ length: totalDays }, (_, index) => index + 1);

  return (
    <>
      <section className="hero">
        <div>
          <h1>Solar devices, paid for by the day.</h1>
          <p className="lead">
            Mwanga is PAYGo lease software on Stellar testnet. An operator creates a lease. The
            customer pays 1, 3 or 7 days from a Stellar wallet, straight to the operator. The
            contract records paid days and issues 9-digit OpenPAYGO tokens for the device.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-lg" href="/demo">
              Run the 14-day demo
            </Link>
            <Link className="btn btn-secondary btn-lg" href="/operator">
              Open operator console
            </Link>
          </div>
          <p className="hero-note">No wallet needed for the demo.</p>
        </div>
        <div className="hero-visual">
          <figure className="lease-sample">
            <div className="sample-head">
              <span className="sample-title">Demo lease</span>
              <span className="sample-amount mono">
                {formatAmount7(price)} {assetLabel} per day
              </span>
            </div>
            <div className="day-strip" aria-hidden="true">
              {days.map((day) => (
                <span key={day} className={`day-cell ${day <= 7 ? "is-paid" : ""}`} />
              ))}
            </div>
            <figcaption className="sample-foot">
              {totalDays} days cost {formatAmount7(total)} {assetLabel}. The first 7 days are paid
              in the demo; the rest stay open until the next payment.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="flow" aria-labelledby="flow-title">
        <h2 id="flow-title">How a lease runs</h2>
        <ol className="flow-steps">
          <li>
            <span className="flow-num">1</span>
            <h3>Pay</h3>
            <p>
              The customer pays 1, 3 or 7 days in {assetLabel}. The payment moves from the
              customer wallet to the operator in one transfer. The contract holds no funds.
            </p>
          </li>
          <li>
            <span className="flow-num">2</span>
            <h3>Issue</h3>
            <p>
              The contract records paid days and enforces credit, status, count parity and count
              order. The operator server turns paid credit into a 9-digit OpenPAYGO token with{" "}
              <span className="mono">openpayg-token-node</span>.
            </p>
          </li>
          <li>
            <span className="flow-num">3</span>
            <h3>Unlock</h3>
            <p>
              The token goes into the device simulator. The official OpenPAYGO decoder adds days
              and rejects a used code. On full payment, the 998 ownership token disables PAYGo
              for good.
            </p>
          </li>
        </ol>
      </section>

      <section className="facts" aria-labelledby="facts-title">
        <h2 id="facts-title">What is real and what is simulated</h2>
        <div className="facts-grid">
          <div>
            <h3>Real on testnet</h3>
            <ul className="plain">
              <li>The deployed Soroban contract and its lease and token records.</li>
              <li>{assetLabel} payments from the customer to the operator.</li>
              <li>OpenPAYGO tokens from the official library, checked against 80 official vectors.</li>
              <li>The official OpenPAYGO decoder inside the device simulator.</li>
            </ul>
          </div>
          <div>
            <h3>Simulated or limited</h3>
            <ul className="plain">
              <li>The device is a simulator, not hardware. No hardware was tested.</li>
              <li>
                Demo device keys sit in a local SQLite file on the server. A live deployment needs
                a KMS or HSM. Device keys never go on-chain.
              </li>
              <li>
                The contract checks credit, status, parity and count order. It cannot check token
                digits.
              </li>
              <li>Testnet only. No real funds, no mainnet, no audit.</li>
            </ul>
          </div>
        </div>
        <p className="facts-note">
          Earlier public PAYGo work on Stellar:{" "}
          <a
            href="https://fredenergy.org/news/demonstrating-usdc-to-paygo-token-generation-using-the-stellar-network"
            target="_blank"
            rel="noreferrer"
          >
            FRED Energy (2022) ↗
          </a>{" "}
          and{" "}
          <a
            href="https://www.arkreen.com/blog/the-next-generation-of-paygo-connecting-onchain-capital-with-community-energy"
            target="_blank"
            rel="noreferrer"
          >
            arkreen (2026) ↗
          </a>
          . Mwanga adds a lease product: a shared lease ledger, direct customer-to-operator
          payments, token issuance through the official library, an operator console and a
          one-click demo.
        </p>
        <p className="facts-note">
          Contract{" "}
          <a className="mono" href={contractUrl} target="_blank" rel="noreferrer">
            {shortAddress(deployment.contract)} ↗
          </a>{" "}
          on Stellar Expert. Asset {assetLabel} ({deployment.asset.decimals} decimals).
        </p>
      </section>
    </>
  );
}
