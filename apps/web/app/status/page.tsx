import type { BackupHealthState, WatcherHealthState } from "@/lib/api";
import { getHealthSnapshot, toPublicHealth } from "@/lib/health";
import { HealthCards } from "@/components/HealthCards";
import { formatUtcTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const WATCHER_BADGES: Record<WatcherHealthState | "off", { className: string; label: string }> = {
  off: { className: "status", label: "Watcher off" },
  ok: { className: "status status-active", label: "Last run clean" },
  starting: { className: "status", label: "Starting" },
  errors: { className: "status status-warn", label: "Errors" },
  stale: { className: "status status-warn", label: "Stale" },
};

const BACKUP_BADGES: Record<BackupHealthState | "off", { className: string; label: string }> = {
  off: { className: "status", label: "Backups off" },
  ok: { className: "status status-active", label: "Last backup ok" },
  starting: { className: "status", label: "Starting" },
  errors: { className: "status status-warn", label: "Backup failed" },
  stale: { className: "status status-warn", label: "Stale" },
};

export default async function StatusPage() {
  const health = toPublicHealth(await getHealthSnapshot({ fresh: true }));
  const watcherHealth = health.watcherHealth;
  const badge = WATCHER_BADGES[watcherHealth ? watcherHealth.state : "off"];
  const watcherMessage = watcherHealth?.message;
  const backupHealth = health.backupHealth;
  const backup = health.backup;
  const backupBadge = BACKUP_BADGES[backupHealth ? backupHealth.state : "off"];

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
          <span className={badge.className}>{badge.label}</span>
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
            {watcherHealth === null
              ? "The payment watcher is off because the operator key is not configured."
              : watcherHealth.state === "stale"
                ? "The payment watcher has no valid run record."
                : "The payment watcher has not run yet."}
          </p>
        )}
        <p className="muted small">
          The watcher checks leases and issues tokens for paid days. No keys or addresses are
          shown.
        </p>
      </section>
      <section className="panel" aria-label="Backups">
        <div className="panel-head">
          <h2 className="panel-title">Backups</h2>
          <span className={backupBadge.className}>{backupBadge.label}</span>
        </div>
        {backupHealth?.message ? (
          <div className="banner banner-error" role="alert">
            {backupHealth.message}
          </div>
        ) : null}
        {backup ? (
          <>
            <dl className="sim-grid">
              <div>
                <dt>Last backup</dt>
                <dd>{formatUtcTime(backup.at)}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{backup.ok ? "Encrypted snapshot ok" : "Failed"}</dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>{backup.bytes !== null ? `${backup.bytes} bytes` : "None"}</dd>
              </div>
              <div>
                <dt>Interval</dt>
                <dd>{backupHealth ? `Every ${backupHealth.intervalHours} h` : "Off"}</dd>
              </div>
            </dl>
            {backup.file ? <p className="muted small">File: {backup.file}</p> : null}
            {backup.error ? (
              <p className="muted small">Last error: {backup.error}</p>
            ) : null}
          </>
        ) : (
          <p className="muted small">
            {backupHealth
              ? "The first scheduled backup has not run yet."
              : "The backup scheduler is off. Set BACKUP_INTERVAL_HOURS or BACKUP_KEY to enable it."}
          </p>
        )}
        <p className="muted small">
          Encrypted SQLite snapshots are written to the data volume. No keys or addresses are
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
