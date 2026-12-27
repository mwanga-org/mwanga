import { getHealthSnapshot, toPublicHealth } from "@/lib/health";
import { HealthCards } from "@/components/HealthCards";
import { formatUtcTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function StatusPage() {
  const health = toPublicHealth(await getHealthSnapshot({ fresh: true }));
  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Service status</h1>
          <p className="lead">
            Public testnet health for the hosted demo. No balances, addresses or keys are shown.
          </p>
        </div>
      </div>
      <HealthCards health={health} />
      <section className="panel" aria-label="Payment watcher">
        <div className="panel-head">
          <h2 className="panel-title">Payment watcher</h2>
          {health.watcher ? (
            <span
              className={`status ${health.watcher.errors > 0 ? "status-warn" : "status-active"}`}
            >
              {health.watcher.errors > 0
                ? `${health.watcher.errors} error${health.watcher.errors === 1 ? "" : "s"}`
                : "Last run clean"}
            </span>
          ) : (
            <span className="status">No runs yet</span>
          )}
        </div>
        {health.watcher ? (
          <>
            <dl className="sim-grid">
              <div>
                <dt>Last run</dt>
                <dd>{formatUtcTime(health.watcher.at)}</dd>
              </div>
              <div>
                <dt>Leases checked</dt>
                <dd>{health.watcher.checked}</dd>
              </div>
              <div>
                <dt>Max lease id</dt>
                <dd>{health.watcher.maxLeaseId ?? "None"}</dd>
              </div>
              <div>
                <dt>Errors</dt>
                <dd>{health.watcher.errors}</dd>
              </div>
            </dl>
            {health.watcher.lastError ? (
              <p className="muted small">Last error: {health.watcher.lastError}</p>
            ) : null}
          </>
        ) : (
          <p className="muted small">The payment watcher has not run yet.</p>
        )}
        <p className="muted small">
          The watcher checks leases and issues tokens for paid days. No keys or addresses are
          shown.
        </p>
      </section>
      {health.errors.length > 0 ? (
        <div className="banner banner-error">{health.errors[0]}</div>
      ) : (
        <div className="banner banner-ok">All checks pass.</div>
      )}
    </div>
  );
}
