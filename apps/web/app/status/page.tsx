import { getHealthSnapshot, toPublicHealth } from "@/lib/health";
import { HealthCards } from "@/components/HealthCards";
import { formatUtcTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function StatusPage() {
  const health = toPublicHealth(await getHealthSnapshot({ fresh: true }));
  const watcherHealth = health.watcherHealth;
  const watcherTone = watcherHealth.ok
    ? watcherHealth.state === "ok"
      ? "status status-active"
      : "status"
    : "status status-warn";
  const watcherLabel = !watcherHealth.ok
    ? watcherHealth.state === "errors" && health.watcher
      ? `${health.watcher.errors} error${health.watcher.errors === 1 ? "" : "s"}`
      : watcherHealth.state === "stale"
        ? "Stopped updating"
        : watcherHealth.state === "missing"
          ? "No runs yet"
          : "Watcher problem"
    : watcherHealth.state === "disabled"
      ? "Watcher off"
      : watcherHealth.state === "starting"
        ? "Starting"
        : "Last run clean";
  const watcherMessage = watcherHealth.message;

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
          <span className={watcherTone}>{watcherLabel}</span>
        </div>
        {watcherMessage && health.errors[0] !== watcherMessage ? (
          <div className="banner banner-error" role="alert">
            {watcherMessage}
          </div>
        ) : null}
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
          <p className="muted small">
            {watcherHealth.state === "disabled"
              ? "The payment watcher is off because the operator key is not configured."
              : watcherHealth.state === "starting"
                ? "The payment watcher has not run yet."
                : "The payment watcher has not run."}
          </p>
        )}
        <p className="muted small">
          The watcher checks leases and issues tokens for paid days. No keys or addresses are
          shown.
        </p>
      </section>
      {health.errors.length > 0 ? (
        <div className="banner banner-error" role="alert">
          {health.errors[0]}
        </div>
      ) : (
        <div className="banner banner-ok">All checks pass.</div>
      )}
    </div>
  );
}
