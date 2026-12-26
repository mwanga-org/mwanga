import type { PublicHealthSnapshot } from "@/lib/api";

function Mark({ tone, label }: { tone: "ok" | "warn" | "err"; label: string }) {
  return (
    <span className={`mark mark-${tone}`}>
      <span className="mark-dot" aria-hidden="true" />
      {label}
    </span>
  );
}

export function HealthCards({ health }: { health: PublicHealthSnapshot }) {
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
        : contractOk
          ? "Not paused, asset matches"
          : "Contract asset mismatch";
  const assetOk = !health.asset.isTestDollar && health.contract.matchesAsset;
  const operatorXlmOk = health.operator.xlmOk;
  const customerOk = !health.demoCustomer.low;
  const serviceOk = health.ok && health.db.ok;

  return (
    <section className="health" aria-label="Testnet health">
      <div className="health-item">
        <div className="health-top">
          <span className="health-label">Contract</span>
          <Mark tone={contractTone} label={contractLabel} />
        </div>
        <span className="health-value">Soroban lease</span>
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
            ? `${health.asset.decimals} decimals`
            : "Contract asset mismatch"}
        </span>
      </div>

      <div className="health-item">
        <div className="health-top">
          <span className="health-label">Operator</span>
          <Mark tone={operatorXlmOk ? "ok" : "warn"} label={operatorXlmOk ? "Fees ready" : "Low XLM"} />
        </div>
        <span className="health-value">{operatorXlmOk ? "Ready" : "Low XLM"}</span>
        <span className="health-note">The operator pays testnet fees.</span>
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
          {health.demoCustomer.canRun ? "Ready" : "Paused"}
        </span>
        <span className="health-note">One run uses 7.00 {health.asset.label}.</span>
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
