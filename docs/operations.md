# Operations

Testnet only. One Node process with a persistent disk and SQLite.

## Backup scheduler

The hosted app runs an in-process backup scheduler. `apps/web/instrumentation.ts`
starts it on server boot, together with the payment watcher.

- Interval: `BACKUP_INTERVAL_HOURS` (0 disables, 1..168). The default is 24 when
  `HOSTED_DEMO=1`, and 0 otherwise. The first snapshot runs 30 s after start, then
  every interval.
- Each snapshot is an encrypted SQLite copy at `$DATA_DIR/backups/mwanga-<timestamp>.db.enc`
  (mode 600). The app keeps the 7 newest snapshots.
- Encryption uses `BACKUP_KEY` (64 hex characters) or a key derived from
  `OPERATOR_SECRET`. The key stays in the host environment, never in the repo, logs
  or API responses.
- The scheduler checks SQLite integrity and the required tables before it writes.
- The last result is stored in `kv` under `backup_last_run`. `/status` shows a
  Backups panel and `/api/health` includes `backup` and `backupHealth`. A failed
  backup adds an error and makes `/api/health` return HTTP 503. A last good backup
  older than 2 intervals is stale. With no record yet, the check reports `starting`
  for 15 minutes after server start, then stale.
- Run `npm run backup` by hand at any time. Use `--out <dir>` for another output
  directory.
- Restore: `npm run backup -- --restore <file> --to <dir>`. The script decrypts,
  checks SQLite integrity and the required tables, then writes `mwanga.db`. Pass
  `--force` to overwrite an existing file.

Host cron or a systemd timer is still a valid extra layer and can alert on failure.
Cron example (daily at 02:15 UTC):

```cron
15 2 * * * cd /app && npm run backup >> /var/log/mwanga-backup.log 2>&1 || curl -fsS -X POST "$ALERT_WEBHOOK_URL" -d "mwanga backup failed"
```

Systemd timer example: run `npm run backup` in a oneshot service, set
`OnCalendar=daily`, and use `OnFailure=` to trigger a unit that sends the alert.

Notes:
- A failed backup must alert. A silent failure is worse than no timer.
- The scheduler stores snapshots on the same data volume as SQLite. Copy
  snapshots off-host if you need protection from loss of the whole volume.

## Key custody

Current demo state (testnet keys only):

- `OPERATOR_SECRET` and `DEMO_CUSTOMER_SECRET` are testnet keys stored as host
  environment variables. `DEPLOY_SECRET` is not set on the host.
- Device keys live in `devices.device_key_hex` in SQLite. They are encrypted with
  AES-256-GCM using `DEVICE_KEY_ENC_KEY`, or a key derived from `OPERATOR_SECRET`.
  They are never returned by an API, never put in a page or log, never put on-chain
  and never committed.
- Backup snapshots are encrypted with `BACKUP_KEY` or a key derived from
  `OPERATOR_SECRET`.

Not done: there is no KMS, HSM, per-operator key isolation, key rotation or key
access audit. Do not call the demo key handling production-grade.

Target for a live service (design only, blocked on a service choice):

1. Put the operator signing key and the device-key wrapping key in a cloud KMS or
   HSM. The app requests sign/decrypt operations with a short-lived identity; raw
   key material never enters the app environment or disk.
2. Use one key namespace and one operator service account per operator, with least
   privilege. Log every sign and decrypt request.
3. Envelope-encrypt each device key with a per-device data key, wrapped by the KMS
   key. Add key rotation, revocation and a break-glass procedure.
4. Keep the backup encryption key in the KMS. Restore needs an authorized KMS
   decrypt operation.
5. Prove the change on testnet with a fresh lease, then remove the old environment
   keys and update this file.

## Public status page

`/status` shows the public health view from `toPublicHealth(getHealthSnapshot())`. It shows
contract pause/asset match, asset label, operator XLM readiness, demo customer readiness,
DB state, the Payment watcher panel and the Backups panel. It never shows balances,
addresses, keys or raw errors. The Payment watcher panel turns red with an alert when
the watcher records errors or stops updating. In the same cases `/api/health` returns
HTTP 503 with `ok: false` and `watcherHealth` explains the problem. The Backups panel
shows the last snapshot time, size and interval, and turns red when the scheduler
records a failure or a stale backup.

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
