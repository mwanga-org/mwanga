import type { HealthSnapshot } from "@/lib/api";
import { formatAmount7, shortAddress } from "@/lib/format";

function Mark({ tone, label }: { tone: "ok" | "warn" | "err"; label: string }) {
  return (
    <span className={`mark mark-${tone}`}>
      <span className="mark-dot" aria-hidden="true" />
      {label}
    </span>
  );
}

export function HealthCards({ health }: { health: HealthSnapshot }) {
  const contractOk = Boolean(
    health.contract.matchesAsset && !health.contract.error && health.contract.paused === false,
  );
  const contractTone: "ok" | "warn" | "err" = health.contract.error
    ? "err"
    : contractOk
      ? "ok"
      : "warn";
  const contractLabel = health.contract.error
    ? "Unavailable"
    : health.contract.paused
      ? "Paused"
      : contractOk
        ? "Ready"
        : "Check asset";
  const contractNote = health.contract.error
    ? health.contract.error
    : health.contract.paused === null
      ? "Reading config…"
      : health.contract.paused
        ? "Paused by owner"
        : health.contract.owner
          ? `Not paused, owner ${shortAddress(health.contract.owner, 4)}`
          : "Not paused";
  const assetOk = !health.asset.isTestDollar && health.contract.matchesAsset;
  const operatorXlmOk = health.operator.xlmOk;
  const customerOk = !health.demoCustomer.low && !health.demoCustomer.error;
  const serviceOk = health.ok && health.db.ok;

  return (
    <section className="health" aria-label="Testnet health">
      <div className="health-item">
        <div className="health-top">
          <span className="health-label">Contract</span>
          <Mark tone={contractTone} label={contractLabel} />
        </div>
        <span className="health-value mono" title={health.contract.id}>
          {shortAddress(health.contract.id, 5)}
        </span>
        <span className="health-note">{contractNote}</span>
      </div>

      <div className="health-item">
        <div className="health-top">
          <span className="health-label">Asset</span>
          <Mark tone={assetOk ? "ok" : "warn"} label={health.asset.label} />
        </div>
        <span className="health-value">{health.asset.code}</span>
        <span className="health-note">
          {health.contract.matchesAsset
            ? `${health.asset.decimals} decimals, SAC ${health.asset.sac.slice(0, 6)}…`
            : "Contract asset mismatch"}
        </span>
      </div>

      <div className="health-item">
        <div className="health-top">
          <span className="health-label">Operator</span>
          <Mark tone={operatorXlmOk ? "ok" : "warn"} label={operatorXlmOk ? "Fees ready" : "Low XLM"} />
        </div>
        <span className="health-value">
          {formatAmount7(health.operator.usdc)} <span className="unit">{health.asset.label}</span>
        </span>
        <span className="health-note">
          {formatAmount7(health.operator.xlm, { maxFraction: 2 })} XLM for fees
        </span>
      </div>

      <div className="health-item">
        <div className="health-top">
          <span className="health-label">Demo customer</span>
          <Mark
            tone={customerOk ? "ok" : "warn"}
            label={health.demoCustomer.low ? "Low test funds" : "Funded"}
          />
        </div>
        <span className="health-value">
          {formatAmount7(health.demoCustomer.usdc)}{" "}
          <span className="unit">{health.asset.label}</span>
        </span>
        <span className="health-note">
          One run uses 7.00, {formatAmount7(health.demoCustomer.xlm, { maxFraction: 2 })} XLM
        </span>
      </div>

      <div className="health-item">
        <div className="health-top">
          <span className="health-label">Service</span>
          <Mark tone={serviceOk ? "ok" : "err"} label={health.ok ? "Healthy" : "Check"} />
        </div>
        <span className="health-value">{health.db.ok ? "SQLite ready" : "DB issue"}</span>
        <span className="health-note">
          {health.errors.length > 0
            ? health.errors[0]
            : health.hostedDemo
              ? "Hosted demo enabled"
              : "Hosted demo disabled"}
        </span>
      </div>
    </section>
  );
}
