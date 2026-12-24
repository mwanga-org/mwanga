import type { HealthSnapshot } from "@/lib/api";
import { formatAmount7, shortAddress } from "@/lib/format";

function StatePill({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <span className={`pill ${ok ? "pill-ok" : "pill-warn"}`}>{children}</span>;
}

export function HealthCards({ health }: { health: HealthSnapshot }) {
  const contractOk = Boolean(
    health.contract.matchesAsset && !health.contract.error && health.contract.paused === false,
  );
  const operatorXlmOk = health.operator.xlmOk;
  const customerOk = !health.demoCustomer.low && !health.demoCustomer.error;
  return (
    <div className="health-grid" aria-label="Testnet health">
      <div className="health-card">
        <div className="health-top">
          <span className="health-kicker">Contract</span>
          <StatePill ok={contractOk}>
            {health.contract.error
              ? "Unavailable"
              : health.contract.paused
                ? "Paused"
                : contractOk
                  ? "Ready"
                  : "Check asset"}
          </StatePill>
        </div>
        <div className="health-main">{health.contract.id.slice(0, 8)}…</div>
        <div className="health-sub">
          {health.contract.error
            ? health.contract.error
            : health.contract.paused === null
              ? "Reading config…"
              : health.contract.paused
                ? "Paused by owner"
                : "Active · not paused"}
        </div>
        {health.contract.owner ? (
          <div className="health-foot mono" title={health.contract.owner}>
            owner {shortAddress(health.contract.owner)}
          </div>
        ) : null}
      </div>

      <div className="health-card">
        <div className="health-top">
          <span className="health-kicker">Asset</span>
          <StatePill ok={!health.asset.isTestDollar && health.contract.matchesAsset}>
            {health.asset.label}
          </StatePill>
        </div>
        <div className="health-main">{health.asset.code}</div>
        <div className="health-sub">
          {health.asset.decimals} decimals · SAC {health.asset.sac.slice(0, 6)}…
        </div>
        <div className="health-foot">
          {health.contract.matchesAsset ? "Matches contract config" : "Contract asset mismatch"}
        </div>
      </div>

      <div className="health-card">
        <div className="health-top">
          <span className="health-kicker">Operator</span>
          <StatePill ok={operatorXlmOk}>{operatorXlmOk ? "Fees ready" : "Low XLM"}</StatePill>
        </div>
        <div className="health-main">
          {formatAmount7(health.operator.usdc)} <span className="unit">{health.asset.label}</span>
        </div>
        <div className="health-sub">
          {formatAmount7(health.operator.xlm, { maxFraction: 2 })} XLM for fees
        </div>
        <div className="health-foot mono" title={health.operator.address}>
          {shortAddress(health.operator.address)}
        </div>
      </div>

      <div className="health-card">
        <div className="health-top">
          <span className="health-kicker">Demo customer</span>
          <StatePill ok={customerOk}>{health.demoCustomer.low ? "Low test funds" : "Funded"}</StatePill>
        </div>
        <div className="health-main">
          {formatAmount7(health.demoCustomer.usdc)}{" "}
          <span className="unit">{health.asset.label}</span>
        </div>
        <div className="health-sub">
          One run uses 7.00. {formatAmount7(health.demoCustomer.xlm, { maxFraction: 2 })} XLM.
        </div>
        <div className="health-foot mono" title={health.demoCustomer.address}>
          {shortAddress(health.demoCustomer.address)}
        </div>
      </div>

      <div className="health-card">
        <div className="health-top">
          <span className="health-kicker">Service</span>
          <StatePill ok={health.ok && health.db.ok}>{health.ok ? "Healthy" : "Check"}</StatePill>
        </div>
        <div className="health-main">{health.db.ok ? "SQLite ready" : "DB issue"}</div>
        <div className="health-sub">
          {health.hostedDemo ? "Hosted demo enabled" : "Hosted demo disabled"}
        </div>
        <div className="health-foot">
          {health.errors.length > 0 ? health.errors[0] : "RPC, Horizon and disk checks passed"}
        </div>
      </div>
    </div>
  );
}
