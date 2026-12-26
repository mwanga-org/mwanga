import type { CSSProperties } from "react";
import Link from "next/link";
import { getDeployment } from "@mwanga/sdk/addresses";
import { formatAmount7, shortAddress, stellarExpertContract } from "@/lib/format";
import { LandingFx } from "@/components/LandingFx";

function Spark({ size = 34 }: { size?: number }) {
  return (
    <svg viewBox="0 0 34 34" width={size} height={size} aria-hidden="true">
      <path
        d="M17 0c1.3 10.2 5 14 17 17-12 3-15.7 6.8-17 17-1.3-10.2-5-14-17-17C12 14 15.7 10.2 17 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function HomePage() {
  const deployment = getDeployment();
  const price = BigInt(deployment.demo.pricePerDay7);
  const totalDays = deployment.demo.totalDays;
  const total = price * BigInt(totalDays);
  const contractUrl = stellarExpertContract(deployment.contract);
  const assetLabel = deployment.asset.label;
  const days = Array.from({ length: totalDays }, (_, index) => index + 1);
  const paidDays = Math.min(7, totalDays);
  const paidPercent = totalDays > 0 ? Math.round((paidDays / totalDays) * 100) : 0;
  const dialLength = 188.5;
  const dialPaid = (dialLength * paidPercent) / 100;

  return (
    <div className="landing">
      <section className="hero-panel">
        <div className="hero-deco hero-deco-sun" data-speed="0.05" aria-hidden="true">
          <svg viewBox="0 0 200 200" width="200" height="200">
            <circle cx="100" cy="100" r="44" fill="none" stroke="currentColor" strokeWidth="3" />
            <circle cx="100" cy="100" r="72" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 10" />
            <g stroke="currentColor" strokeWidth="4" strokeLinecap="round">
              <path d="M100 8v26M100 166v26M8 100h26M166 100h26M35 35l18 18M147 147l18 18M165 35l-18 18M53 147l-18 18" />
            </g>
          </svg>
        </div>
        <span className="hero-deco hero-spark-one" data-speed="0.12" aria-hidden="true">
          <Spark size={30} />
        </span>
        <span className="hero-deco hero-spark-two" data-speed="-0.1" aria-hidden="true">
          <Spark size={20} />
        </span>

        <div className="hero-copy" data-reveal>
          <h1>Energy devices, paid for by the day.</h1>
          <p className="lead">
            PAYGo lease software for light and energy devices: solar home systems, water pumps,
            fridges, cookstoves, power banks and power stations. An operator creates a lease. The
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
          <figure className="lease-device" data-reveal>
            <span className="device-tag" aria-hidden="true">
              {paidDays} days paid
            </span>
            <div className="device-shell">
              <div className="device-bar">
                <span className="device-name">
                  Mwanga <em>PayGo controller</em>
                </span>
                <span className="device-led" aria-hidden="true" />
                <span className="device-model mono">PG-14</span>
              </div>
              <div className="device-screen">
                <div className="screen-top">
                  <div className="screen-days">
                    <span className="screen-big">
                      {paidDays}
                      <span className="screen-of">/{totalDays}</span>
                    </span>
                    <span className="screen-label">days paid</span>
                  </div>
                  <div className="screen-dial" aria-hidden="true">
                    <svg viewBox="0 0 72 72" width="72" height="72">
                      <circle
                        cx="36"
                        cy="36"
                        r="30"
                        fill="none"
                        stroke="rgba(255,255,255,.12)"
                        strokeWidth="6"
                      />
                      <circle
                        cx="36"
                        cy="36"
                        r="30"
                        fill="none"
                        stroke="var(--sun)"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={`${dialPaid.toFixed(1)} ${dialLength}`}
                        transform="rotate(-90 36 36)"
                      />
                    </svg>
                    <span className="screen-dial-label mono">{paidPercent}%</span>
                  </div>
                  <div className="screen-price">
                    <span className="screen-money">{formatAmount7(price)}</span>
                    <span className="screen-label">{assetLabel} / day</span>
                    <span className="screen-chip">PAYGo on</span>
                  </div>
                </div>
                <div className="day-strip" aria-hidden="true">
                  {days.map((day) => (
                    <span
                      key={day}
                      className={`day-cell ${day <= paidDays ? "is-paid" : ""}`}
                      style={{ "--i": day } as CSSProperties}
                    >
                      {String(day).padStart(2, "0")}
                    </span>
                  ))}
                </div>
                <div className="screen-foot">
                  <span className="screen-next">
                    Next: {totalDays - paidDays} more days → token 998 unlocks ownership
                  </span>
                  <span className="screen-token">9 digits</span>
                </div>
              </div>
              <div className="device-chin" aria-hidden="true">
                <span className="device-port" />
                <span className="device-vents">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span className="device-mark mono">TESTNET</span>
              </div>
            </div>
            <figcaption className="sample-foot">
              {totalDays} days cost {formatAmount7(total)} {assetLabel}. The first {paidDays} days
              are paid in the demo; the rest stay open until the next payment.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="flow" aria-labelledby="flow-title">
        <div className="flow-head" data-reveal>
          <h2 id="flow-title">How a lease runs</h2>
          <p className="flow-lead">
            Three steps take a lease from a first payment to a device that stays on.
          </p>
        </div>
        <ol className="flow-steps">
          <li data-reveal>
            <span className="flow-num">1</span>
            <h3>Pay</h3>
            <p>
              The customer pays 1, 3 or 7 days in {assetLabel}. The payment moves from the
              customer wallet to the operator in one transfer. The contract holds no funds.
            </p>
          </li>
          <li data-reveal>
            <span className="flow-num">2</span>
            <h3>Issue</h3>
            <p>
              The contract records paid days and enforces credit, status, count parity and count
              order. The operator server turns paid credit into a 9-digit OpenPAYGO token with{" "}
              <span className="mono">openpayg-token-node</span>.
            </p>
          </li>
          <li data-reveal>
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
        <div data-reveal>
          <h2 id="facts-title">What is real and what is simulated</h2>
        </div>
        <div className="facts-grid">
          <div data-reveal>
            <h3>Real on testnet</h3>
            <ul className="plain">
              <li>The deployed Soroban contract and its lease and token records.</li>
              <li>{assetLabel} payments from the customer to the operator.</li>
              <li>OpenPAYGO tokens from the official library, checked against 80 official vectors.</li>
              <li>The official OpenPAYGO decoder inside the device simulator.</li>
            </ul>
          </div>
          <div data-reveal>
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
        <p className="facts-note" data-reveal>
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
        <p className="facts-note" data-reveal>
          Contract{" "}
          <a className="mono" href={contractUrl} target="_blank" rel="noreferrer">
            {shortAddress(deployment.contract)} ↗
          </a>{" "}
          on Stellar Expert. Asset {assetLabel} ({deployment.asset.decimals} decimals).
        </p>
      </section>

      <section className="cta-band" aria-labelledby="cta-title">
        <div className="cta-inner" data-reveal>
          <h2 id="cta-title">See a lease run end to end.</h2>
          <p>
            One click on testnet. No wallet, no setup. Watch a lease pay, issue tokens and unlock
            a simulated device.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-lg" href="/demo">
              Run the 14-day demo
            </Link>
            <Link className="btn btn-secondary btn-lg" href="/operator">
              Open operator console
            </Link>
          </div>
        </div>
      </section>

      <LandingFx />
    </div>
  );
}
