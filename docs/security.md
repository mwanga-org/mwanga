# Security and Trust Model

**Status:** MVP on Stellar testnet only. Not audited, not mainnet-ready and not a production security claim.

- Contract: `CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2` (`contracts/lease`).
- Asset: Stellar testnet USDC, SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`, 7 decimals.
- Trust model source: `ARCHITECTURE.md` §9.
- Evidence and transaction hashes: `docs/evidence.md`.

## 1. What the contract guarantees

These rules are enforced by `mwanga-lease` and covered by the 28 contract unit tests and the testnet `e2e` negative checks.

- **Payment destination.** In `pay`, the receiver is `lease.operator`, fixed at lease creation. No caller can redirect a payment.
- **Payer identity.** Only `lease.customer` can pay. Both the Soroban auth check and the address equality check must pass. A third party cannot pay for, or take over, a lease.
- **Paid and tokenised day bounds.** `token_days <= paid_days <= total_days`. `pay` rejects a payment that exceeds the lease or an amount outside 1..=7 days. `issue_token` rejects days that exceed untokenised credit.
- **Token order.** A days token needs an even count. An ownership or counter-sync token needs an odd count. Every count must be `last_token_count + 1` or `+ 2`. Token records are append-only.
- **Counter sync (999).** A sync token is operator-only, needs an active lease, `days == 0`, an odd count and the next count jump. It changes only `last_token_count` and `token_seq` and stores a record; it does not change credit, status or USDC. This rule is on the deployed testnet contract and covered by contract tests and fresh testnet evidence. The app has a guarded 999 issue action in `/operator` that needs the operator key and appears only when `supportsCounterSync` is true and the lease is active.
- **Ownership.** The 998 token is issued only when `paid_days == total_days`, with `days == 0`, at most once. It sets the lease to `Owned` and ends further payments and token issues.
- **Cancel.** Only the operator can cancel, and only while the lease is `Active` with `paid_days == 0`. A lease with payments cannot be cancelled.
- **Pause.** The owner can pause the contract. Paused blocks `create_lease`, `pay` and `issue_token`. Views still work, and `cancel_lease` still works for an unpaid lease. The owner has no function to move funds or issue tokens.
- **No custody.** The contract has no deposit, withdraw, fee or balance function. Its only token call is the direct SAC transfer in `pay` from the customer to the lease operator. The contract's USDC balance is checked as `0` in the contract tests and `e2e`; the contract holds no funds.
- **Append-only records and views.** Lease and token records are keyed by lease id and token sequence. Unknown leases return `LeaseNotFound`. Views read stored data.

## 2. What is trusted (off-chain)

- **Token digits.** The contract cannot check OpenPAYGO token digits because the device key is not on-chain. The contract checks credit, status, parity and count order. The device checks the digits, including for a 999 counter-sync token. The demo proves the token format with `openpayg-token-node@1.0.0` and its official `Meter` decoder; see `docs/interop.md`.
- **Device keys.** The operator holds the device keys, as in normal PAYGo. On the hosted demo they are test keys in the server's SQLite file. A live deployment would need a KMS or HSM with per-operator access. No security claim is made about key storage in this demo.
- **Token delivery.** The contract does not force an operator to issue a token after a payment. The customer can see paid days on-chain, and the operator's business depends on delivering tokens. In the web app, the pay page issues the token automatically after payment confirms. A payment watcher now polls leases and issues tokens for paid credit, including payments sent directly from a wallet.
- **Receiving address.** `pay` sends USDC to `lease.operator`. If an operator uses a hot key, that is the operator's risk. The demo operator is a testnet key held by the server.
- **Refunds and disputes.** There is no refund or chargeback path on-chain. Refunds are off-chain and operator-led. `/operator` and `/api/disputes` (operator key required) keep a local dispute row and can send a capped direct testnet USDC refund from the operator wallet to the lease customer. Cap: 20.00 USDC per lease and no more than the lease paid. The flow is in `docs/refunds-and-disputes.md`. A refund does not change lease state, and there is no customer-facing dispute form or third-party arbitration.
- **Hosted demo keys.** `OPERATOR_SECRET` and `DEMO_CUSTOMER_SECRET` are testnet keys stored as host environment variables, with small test balances. The deploy key (`DEPLOY_SECRET`) is not on the host. Demo keys and device keys are test-only.

## 3. Threat notes

| Threat | Answer |
|---|---|
| Someone else pays for a lease to hijack it? | `pay` requires the lease customer's auth and address. A third-party payment is not possible in the MVP. |
| Operator changes the payment destination? | The operator is set in `create_lease` and never changes. A new lease is a new id. |
| Operator issues more token days than paid? | Revert `CreditExceeded`. |
| Operator reuses a token count or picks a bad parity? | Revert `InvalidTokenCount`. A device would reject such a token too. |
| Operator issues 998 before full payment? | Revert `NotFullyPaid`. |
| Operator issues a bad 999 counter-sync token? | Revert unless the lease is active, `days == 0`, the count is odd and the count is the next valid count. A sync token changes no credit or status. |
| Operator cancels after taking money? | Revert `LeaseHasPayments`. |
| Admin steals funds or issues tokens? | The owner has no such function. There are no funds in the contract. The owner can only pause. |
| Fake token at the device? | The official `Meter` rejects it (`invalid`). An invalid entry starts the Meter waiting period. |
| Replay of an old token? | The official `Meter` returns `used` (`value = -2`); no days are added. |
| Stale count read by the service? | The contract rejects the count; the service re-reads once and recomputes. |
| Device key leak | The API never returns the key; logs never include it; pages never include it; keys are never put on-chain or in docs. The demo uses test keys. |
| Spam leases or tokens | Each lease and token costs a network fee paid by the creator. There is no subsidy. Operator-signed API routes require the `OPERATOR_API_KEY` header (timing-safe compare), and the contract caps lease index lists. |
| Demo drained by repeated clicks | One run at a time, 30 s cooldown per visitor, per-IP daily cap (`DEMO_IP_DAILY_RUNS`, default 5), total daily cap (`DEMO_DAILY_RUNS`, default 20), and a low-funds guard that pauses the button. Limits are claimed in one SQLite transaction. |
| Unauthorised token issue | Manual issue needs the operator key. A 999 counter-sync issue always needs the operator key. The pay page sends the payment transaction hash; the server verifies on testnet that the tx is a successful `pay` call on this contract, for this lease, from the lease customer. |
| Simulator lockout spam | The simulator entry route checks the request origin and applies a per-IP rate limit (60 per minute). |
| Phishing on `/pay/[id]` | The pay page shows the exact operator address, amount, lease id and device hash prefix. The wallet shows the receiver. Customers should check the receiver. |
| Secret leak in git | `.env` and `data/` are gitignored; `deployments/testnet.json` has public addresses only; CI uses no secrets. |
| Secret or device key in docs/logs | Checked by a scan for `.env` secret values and device keys before release; no device keys or secret values are present in the repository docs. |

## 4. Key and secret handling

- `.env` and `.env.*` are ignored, except `.env.example`, which contains names and safe defaults only.
- `data/` (local SQLite, including test device keys) is ignored. No `data/` file is committed.
- `.env` secret values checked: `OPERATOR_SECRET`, `DEMO_CUSTOMER_SECRET`. Both are testnet-only keys. `DEPLOY_SECRET` is for deployment scripts only and is never set on the host.
- Device keys live in `devices.device_key_hex` in SQLite, encrypted with AES-256-GCM (`enc:v1:...`) using a key from `DEVICE_KEY_ENC_KEY` or derived from `OPERATOR_SECRET`. Older plaintext rows are migrated on first read. Keys are never returned by an API, never put in a page, never logged, never put in an event or on-chain, and never put in docs or evidence.
- `.railwayignore` and `.dockerignore` exclude `.env`, `.env.*`, `data/`, `.next/`, `node_modules/` and build output.
- `/api/leases` is limited to 50 rows with a 5 s cache, and device fields are returned only to a caller with the operator key.
- `/api/demo/state` returns a minimal health view (no balances, addresses, secret flags or raw error text). `/api/health` returns HTTP 503 when `ok` is false, including when the payment watcher records errors or stops updating (ledger older than 3 watcher intervals, at least 90 s, after a startup grace period of the same length).
- Request bodies are limited to 8 KB. Responses set `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, HSTS and `Permissions-Policy`.
- `npm run backup` writes an encrypted SQLite snapshot; restore checks SQLite integrity and required tables first. The hosted app also runs an in-process backup scheduler (default every 24 h when `HOSTED_DEMO=1`, `BACKUP_INTERVAL_HOURS` 0 disables), keeps the 7 newest snapshots and reports status on `/status` and `/api/health`. A failed backup makes `/api/health` return HTTP 503. `BACKUP_KEY` or `OPERATOR_SECRET` provides the backup encryption key.
- `deployments/testnet.json` records only public network data: contract id, owner, operator, demo customer, asset and demo terms. When the contract id changes, app startup clears old lease, device, demo run and lease lock rows and stores the new contract id; this applies to testnet data only.
- The hosted demo uses two server-side testnet keys and persistent SQLite on a mounted disk. Never run hosted SQLite on a serverless or ephemeral filesystem.
- CI (`.github/workflows/ci.yml`) runs with no repository secrets.

## 5. Controls checked by tests and scripts

- **Contract unit tests:** 28 tests pass for auth, customer/operator equality, payment moves, zero contract balance, credit bounds, count parity and jump, ownership preconditions, counter-sync rules, cancel rules, pause rules, views, TTL extension and the index cap. `docs/audit-readiness.md` maps invariants I1–I12 to these tests and to `e2e` checks.
- **Protocol flow:** `npm run e2e` passes on testnet twice in a row and again after review. It checks the full days and ownership flow, replay rejection, and negative simulations for wrong count, overpay (exceed lease), non-operator and non-customer. It also checks lease cancellation on an unpaid lease.
- **Token self-test:** `npm run doctor` generates a throwaway key and checks that the days token is accepted and the 998 token disables PAYGo.
- **Simulator:** uses the official OpenPAYGO `Meter`; replay returns `old token` with `value = -2`; accepted history excludes used and invalid tokens.
- **Wallet pay path:** browser wallet-signed `pay` on `/pay/[leaseId]` passed with the Albedo web wallet via Stellar Wallets Kit on testnet (lease `#11`). Browser extension wallets are not proven: the installed LOBSTR extension (`2.2.0`) needs pairing with the LOBSTR mobile app on a phone, and the 2026-12-27 connect test stopped there; Freighter is not installed.
- **Hosted smoke test:** a browser session with no wallet loaded the hosted app on 2026-12-26 against the redeployed contract, ran `/demo` Run #5 (lease `#6`, 29.0 s, six testnet transactions, three tokens), checked the simulator card showed PAYGo disabled and saw no browser console errors. The earlier `/demo` Run #2 (lease `#19`) and `/simulator/19` replay checks were on the previous contract instance and remain in `docs/evidence.md`.
- **Hosted rate-limit paths:** `busy` (409), `cooldown` (429 with `Retry-After`), `daily_limit` (429) and `low_funds` (503) were tested on a local production server; see `docs/evidence.md` and `docs/spikes.md`.
- **Health:** `npm run doctor` runs 11 local checks (the local payment watcher check fails on recorded errors and warns if its last-run ledger is missing or stale) and 13 with `--remote` against the hosted URL (the remote watcher check fails if the hosted ledger records errors or is stale, missing or malformed). The hosted `/api/health` returns HTTP 503 and `/status` shows a red watcher alert when the watcher is unhealthy.

## 6. Known limits and open security items

- No third-party audit. Do not call this contract audited, production-ready or bank-grade. Audit preparation (invariant-to-test map, frozen interface, source and deployed WASM hash) is in `docs/audit-readiness.md`.
- Testnet only. Testnet USDC has no value. There is no mainnet deployment.
- No real hardware. The device is a server-side simulator that runs the official OpenPAYGO decoder. No firmware, keypad, BLE, GSM or WiFi device was tested.
- Device keys are test keys encrypted at rest in SQLite with a key derived from the server environment. A live service would need a KMS/HSM, per-operator key isolation, key rotation and operational controls.
- The contract owner is fixed at deploy; there is no `transfer_owner` function. To change the owner, deploy a new contract instance.
- The current testnet contract `CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2` was deployed on 2026-12-30 with `TokenKind::Sync` (999). The previous contracts `CASRX4QFNMXZIHLOB2U7GIU2DBNB63OZGQ7YA4N2J3LHQMGGBA424M6B` and `CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK` are historical. A source change needs a new deploy and fresh evidence to take effect on testnet. The app has a guarded 999 issue action in `/operator` (operator key required; shown only when `supportsCounterSync` is true and the lease is active), and the hosted app runs this contract since the 2026-12-30 redeploy.
- Backups run from an in-process scheduler in the hosted app (default every 24 h when `HOSTED_DEMO=1`) and from `npm run backup`. Snapshots stay on the same data volume as SQLite; no off-host copy is configured. Copy snapshots off-host if you need protection from loss of the whole volume. Key custody is still demo-grade: testnet keys in host environment variables and device keys encrypted with an app-held key; no KMS/HSM is built.
- The contract does not verify token digits. The operator is trusted to generate valid tokens and deliver them after payment.
- A payment watcher polls leases every 30 s and issues tokens for paid credit, including payments outside the pay page. Manual issue remains available.
- No refunds, chargebacks, escrow or dispute process on-chain. Refunds and disputes are off-chain and operator-led (`docs/refunds-and-disputes.md`). The app records disputes in local SQLite and can send capped testnet USDC refunds from the operator wallet; the cap and paid-amount checks are app-level, not contract rules.
- The simulator waiting period lives in server memory and resets on restart. Days left count from simulator rebuild time; counts, replay rejection and PAYGo state are rebuilt from accepted tokens.
- Only the Albedo web wallet path was tested in a browser. Browser extension wallets were not tested.
- `npm run e2e` spends 7.00 testnet USDC from the demo customer per run; `npm run fund` recycles USDC from the operator back to the demo customer to keep the hosted demo float at the 50.00 target.
- GitHub Actions run [51574231457](https://github.com/mwanga-org/mwanga/actions/runs/51574231457) passed on commit `d6a3f86` (both jobs `success`; only a Node.js 20 deprecation warning for `actions/checkout@v4`). `stellar contract verify` is not supported by the pinned Stellar CLI `30.0.1`, so no source/WASM verification claim is made.
- No secrets, private keys, `.env` file or device keys are committed. A final scan is recorded in `docs/evidence.md`.
