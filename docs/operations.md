# Operations

Testnet only. One Node process with a persistent disk and SQLite.

## Backup scheduler

`npm run backup` writes an encrypted SQLite snapshot to `data/backups/`. There is no host
timer in the repo yet. Add one on the host (cron or a systemd timer) and alert on failure.

Cron example (daily at 02:15 UTC):

```cron
15 2 * * * cd /app && npm run backup >> /var/log/mwanga-backup.log 2>&1 || curl -fsS -X POST "$ALERT_WEBHOOK_URL" -d "mwanga backup failed"
```

Systemd timer example: run `npm run backup` in a oneshot service, set `OnCalendar=daily`,
and use `OnFailure=` to trigger a unit that sends the alert.

Notes:
- `BACKUP_KEY` or `OPERATOR_SECRET` is needed to encrypt the snapshot. Keep it in the host
  environment, never in the repo.
- Restore checks SQLite integrity and required tables before writing.
- A failed backup must alert. A silent failure is worse than no timer.

## Public status page

`/status` shows the public health view from `toPublicHealth(getHealthSnapshot())`. It shows
contract pause/asset match, asset label, operator XLM readiness, demo customer readiness and
DB state. It never shows balances, addresses, keys or raw errors. The Payment watcher panel
turns red with an alert when the watcher records errors or stops updating. In the same cases
`/api/health` returns HTTP 503 with `ok: false` and `watcherHealth` explains the problem.

## Payment watcher

Runs in the Next.js server via instrumentation. Every 30 s (`WATCHER_INTERVAL_MS`) it scans
known leases with bounded concurrency (`WATCHER_CONCURRENCY`, default 4) and issues tokens
for paid credit. Issued tokens log `payment-watcher:` lines with lease id, seq and count.
The last run is stored in `kv` under `watcher_last_run` (time, checked, errors). The watcher
is unhealthy when `errors > 0` or the last run is older than 3 intervals (at least 90 s).
During the first 3 intervals (at least 90 s) after the server starts, a stale or missing
ledger reports `watcherHealth.state: "starting"` and does not fail `/api/health`; recorded
errors always fail. `npm run doctor -- --remote <url>` fails on watcher errors or a
stale/missing ledger.
