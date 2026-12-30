<p align="center">
  <img src="apps/web/public/logo.png" width="112" height="112" alt="Mwanga logo" />
</p>

# Mwanga

Mwanga ("light" in Swahili) is PAYGo lease software on Stellar for energy devices: solar home systems, solar water pumps, fridges, cold rooms, clean cookstoves, power banks, swap batteries and portable power stations. The demo device is a solar home system; the code is the same for any OpenPAYGO device on time-based credit.

**Testnet only — test funds only. Testnet USDC has no value.**

**Hardware status:** No physical device has been tested yet. A first real-device test plan is written, but no date or owner is set yet. For the hackathon, Mwanga uses a device simulator only; the simulator is not hardware.

- Hosted one-button demo (no wallet needed): https://mwanga.up.railway.app/demo
- Hosted status and health: https://mwanga.up.railway.app/status and https://mwanga.up.railway.app/api/health
- Customer lease lookup: https://mwanga.up.railway.app/customer
- Operator console with portfolio: https://mwanga.up.railway.app/operator
- Public source repository: https://github.com/mwanga-org/mwanga
- Testnet contract: `CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2` ([Stellar Expert](https://stellar.expert/explorer/testnet/contract/CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2))

## What

Mwanga is an open lease and token service for PAYGo energy devices on Stellar testnet. An operator creates a lease for a customer's device. The customer pays 1, 3 or 7 days at a time in testnet USDC. The payment goes straight from the customer's wallet to the operator. A Soroban contract (`mwanga-lease`) records paid days, token days, the token count and every token issued. A token service uses the official `openpayg-token-node@1.0.0` library to turn paid credit into real 9-digit OpenPAYGO tokens. When the lease is fully paid, the operator issues the OpenPAYGO 998 "disable PAYGo" ownership token.

The contract holds no funds. It has no deposit, withdraw or fee function. Its only token call is the direct USDC transfer from customer to operator inside `pay`.

What is new in Mwanga is a PAYGo lease product: a shared lease ledger, direct customer-to-operator USDC payments, OpenPAYGO token issuance through the official library, a simulator with the official decoder, an operator console with a portfolio view, a customer lease lookup, a hosted one-button demo, a payment watcher with a public status page, and one-command local setup. OpenPAYGO is not ours; see [Prior art](#prior-art).

## Who

- **PAYGo operators:** create leases, receive testnet USDC directly, see paid days, untokenised credit and on-chain token records, and issue days or ownership tokens.
- **PAYGo customers:** connect a testnet Stellar wallet, pay for days, receive a 9-digit OpenPAYGO token and enter it in the simulated device. They can also use the hosted demo's test customer with no wallet.
- **Device integrators:** use the open contract and token backend as a reference for lease state, counts and OpenPAYGO token issuance.

Not for yet: real hardware control or firmware, mobile money, cards or bank rails, mainnet, real funds, KYC, credit scoring, customer-facing dispute forms, on-chain refunds or disputes (an operator-led capped flow and local dispute record are in [`docs/refunds-and-disputes.md`](docs/refunds-and-disputes.md)), or a custom unlock format.

## How it works

```text
Operator  --create lease-->  Mwanga contract (paid days, token count, token records)
Customer  --pay 7 days USDC-->  Operator (direct; contract holds no funds)
Operator  --issue token-->  Mwanga contract --> 9-digit OpenPAYGO token
Customer  --enter token-->  Device simulator (official OpenPAYGO Meter decoder)
```

1. **Create.** The operator creates a 14-day lease at 0.50 testnet USDC per day (7.00 total), with a fresh device hash and start count 0. The operator server creates a device row with a fresh test device key and starting code. Those stay off-chain.
2. **Pay.** The customer pays 7 days (3.50 testnet USDC) from their wallet. `pay(customer, lease_id, days)` checks status, days and customer auth, moves the SAC USDC directly to `lease.operator`, adds paid days and emits `payment_recorded`.
3. **Issue.** The server issues a days token with value 7 in OpenPAYGO Add Time mode. The contract requires an even count, a count jump of +1 or +2 from the last count, and `token_days + days <= paid_days`. It stores the token record on-chain.
4. **Enter token.** The device simulator rebuilds the official OpenPAYGO `Meter` from the device key, starting code and start count, replays accepted tokens, then enters the new token. The Meter accepts the token and adds days. A replay returns `value = -2` and adds no days.
5. **Payoff.** The customer pays the remaining 7 days. A second days token uses count 4. Then the server issues the ownership token: value 998 in Set Time mode, odd count 5, `days = 0`, only when `paid_days == total_days`. The contract sets the lease to `Owned`. The simulator enters the 998 token and shows "PAYGo disabled: device is owned."

The contract checks credit, status, parity and count order. It cannot check token digits because the device key is not on-chain. The device checks the digits.

Pages: `/` landing (headline, controller demo lease card, 3-step flow, real vs simulated facts, demo and operator links), `/demo` hosted pipeline with a live run panel (what the run does, step progress, elapsed time and a result summary with the three tokens) and live simulator card, `/operator` operator console with a portfolio summary (total leases, active/owned/cancelled, paid days, unissued credit), `/customer` address lookup page that opens `/customer/[address]`, a read-only customer lease view, `/status` public testnet health with the payment watcher panel (ledger plus a red alert when the watcher records errors or stops updating), `/pay/[leaseId]` customer pay page, `/simulator/[leaseId]` simulated device. The main navigation links to Demo, Operator, Customer and Status. Every page shows the testnet banner, a light/dark theme switch (dark mode uses a muted gold for night use), and loading skeletons while data arrives. Links to the demo, operator, pay and simulator pages preload their data behind a short loading screen before the page changes.

## How to run

Requirements: Node `22.22.1`, npm, Stellar CLI `30.0.1` and the repository dependencies. Rust is needed only to build or test the contract.

```bash
npm ci
npm run demo
```

`npm run demo` is the one-command local start. It builds if needed, starts the production Next.js app on `http://127.0.0.1:3000`, prints the URL and stops on Ctrl+C. Set `PORT` to use another port; the printed URL uses `127.0.0.1`.

A fresh copy with no `.env`, `.next` or `data` builds and starts this way. It serves read-only pages and `/api/health` reports that server keys are not configured. One-click demo runs need the testnet server keys; the hosted demo has them. To run server-signed operations locally, copy `.env.example` to `.env` and set the testnet keys. Never commit `.env`.

Environment names (no secret values are listed here):

| Name | Purpose |
|---|---|
| `STELLAR_NETWORK` | `testnet` |
| `RPC_URL`, `HORIZON_URL` | Stellar testnet RPC and Horizon endpoints |
| `OPERATOR_SECRET` | Testnet operator secret key; server-signed leases/tokens and hosted demo. Test-only; never commit or log. |
| `DEMO_CUSTOMER_SECRET` | Testnet demo customer secret key; used by server-signed demo payments. Test-only; never commit or log. |
| `OPERATOR_API_KEY` | 16+ character key for the operator console and operator-signed API routes (`POST /api/leases`, manual token issue). Without it those routes stay locked. |
| `DEVICE_KEY_ENC_KEY` | Optional 32-byte hex key (64 hex chars) for device-key encryption at rest. If unset, a key is derived from `OPERATOR_SECRET`. |
| `DATA_DIR` | SQLite data directory (default `./data`; hosted `/data`) |
| `PORT`, `PUBLIC_URL` | Local/hosted server port and public URL |
| `HOSTED_DEMO` | `1` enables the hosted demo page and run API |
| `DEMO_DAILY_RUNS`, `DEMO_COOLDOWN_MS` | Hosted demo total daily run cap (default 20) and cooldown (default 30000 ms) |
| `DEMO_IP_DAILY_RUNS` | Per-visitor daily demo run cap (default 5) |
| `WATCHER_INTERVAL_MS`, `WATCHER_CONCURRENCY` | Payment watcher poll interval in ms (default 30000; 5000–600000) and lease checks at once (default 4; 1–8) |
| `BACKUP_KEY` | Optional 64-hex key for backups; if unset, a key is derived from `OPERATOR_SECRET`. |
| `BACKUP_INTERVAL_HOURS` | Hosted backup scheduler interval in hours (0 disables, 1..168; default 24 when `HOSTED_DEMO=1`, else 0). |
| `DEPLOY_SECRET` | Deployment scripts only. Never set on the host. |
| `E2E_TIMEOUT_MS` | `e2e` script timeout (default 180000 ms) |

`.env` and `.env.*` (except `.env.example`) and `data/` are gitignored. `deployments/testnet.json` contains public addresses only. CI uses no secrets.

Other commands:

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server on `127.0.0.1:3000` |
| `npm run build && npm run start` | Production build and start |
| `npm run fund` | Adds XLM with Friendbot if needed, recycles USDC from operator to demo customer, or prints the S3 recipe if the operator has no USDC. Target demo float is 50.00 USDC; warns below 14.00. |
| `npm run seed` | Creates the demo lease (currently #5) and its device row if missing; idempotent via `kv.demo_lease_id`. |
| `npm run doctor` | 11 local checks: deployment JSON, RPC/Horizon, contract config, asset decimals, balances, DB writable, payment watcher ledger (fail on recorded errors; warn if missing or stale locally), seed device row, token self-test. Exit 1 on failure. |
| `npm run doctor -- --remote <url>` | Also checks hosted `/api/health` and its watcher ledger (13 checks). Fails if the hosted watcher recorded errors, stopped updating, or has no valid ledger. |
| `npm run e2e` | Fresh leases and devices on testnet, full pay/issue/simulator flow, replay rejection, negative simulation checks, and appends evidence. |
| `npm run backup` | Writes an encrypted SQLite snapshot to `data/backups/` (or `--out <dir>`). Use `npm run backup -- --restore <file> --to <dir>` to verify and restore. |
| `npm run device-match -- --lease <id> --out <path>` or `--device-key-file <path>` | Local hardware-test helper. Exports a lease device key, starting code and start count to a new mode-600 JSON file, or imports a mode-600 device key file into the local device row after checks and an encrypted backup. Never prints the key. See [`docs/hardware-adapter.md`](docs/hardware-adapter.md). |
| `npm run verify-tokens` | Runs 80 official OpenPAYGO vectors, the lifecycle scenario and golden fixtures. |
| `npm run typecheck`, `npm test`, `npm run build` | SDK and web typecheck, vitest (SDK and web) plus 28 contract tests, and production build. |

Testnet sequence from an operator machine: `npm run fund` → `npm run seed` → `npm run doctor` → `npm run e2e` → `npm run fund` (to recycle the 7.00 testnet USDC spent by `e2e` back to the demo customer). Hosted check: `npm run doctor -- --remote https://mwanga.up.railway.app`.

Hosted mode uses one Node process with a persistent disk: `HOSTED_DEMO=1`, `DATA_DIR=/data`, SQLite at `$DATA_DIR/mwanga.db`. Do not run hosted SQLite on a serverless or ephemeral filesystem. Never set `DEPLOY_SECRET` on the host. Build, start, health check and restart settings live in the Railway service settings; the repo no longer uses `railway.json`.

Hosted demo limits: one run at a time, 30 s cooldown per visitor, `DEMO_IP_DAILY_RUNS` (5) per visitor per day and `DEMO_DAILY_RUNS` (20) per day in total. The limits use the client IP from `x-forwarded-for`. The button pauses when test funds are low. A run takes about 27–32 s and six testnet transactions. Each run spends 7.00 testnet USDC from the demo customer; `npm run fund` moves it back from the operator to hold the 50.00 target. When `deployments/testnet.json` points to a new contract, the app clears old lease, device and demo rows on startup so SQLite data matches the new contract.

Operator access: `/operator` asks for `OPERATOR_API_KEY` and keeps it only in the browser tab. Without the key, the ledger is read-only and lease creation and manual token issue stay locked. The pay page issues tokens with the payment transaction hash, which the server verifies on testnet against the lease and customer. The simulator accepts tokens from the same origin with a per-IP rate limit. Device keys are encrypted at rest with AES-256-GCM (key from `DEVICE_KEY_ENC_KEY` or derived from `OPERATOR_SECRET`). The hosted server response includes security headers (frame deny, nosniff, referrer policy, HSTS).

Backup and restore: `npm run backup` writes an encrypted SQLite snapshot to `data/backups/` (mode 600). The hosted app also runs an in-process backup scheduler (`apps/web/lib/backup-scheduler.ts`): a first snapshot 30 s after start, then every `BACKUP_INTERVAL_HOURS` (default 24 when `HOSTED_DEMO=1`; 0 disables). It keeps the 7 newest snapshots and reports status on `/status` and `/api/health`. A failed backup makes `/api/health` return HTTP 503. Restore checks the SQLite integrity and required tables before it writes. Run it from a host timer or by hand as an extra layer; see [`docs/operations.md`](docs/operations.md).

## Evidence

Network: Stellar testnet only. Asset: testnet USDC, code `USDC`, issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`, SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`, 7 decimals. `TMUSDC` was not used.

| Item | Value |
|---|---|
| Contract | `CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2` |
| Owner (pause only) | `GAUBRHRMA2OTS2SL2IVHJXFA5KHUZNXHCWMLOXDUP3Y7SWFRW7XGDTVT` |
| Operator | `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` |
| Demo customer | `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS` |
| Hosted app | https://mwanga.up.railway.app |

### Hosted live app (deploy 2026-12-29)

The hosted app runs deployment `af7a82b6-4578-49d0-9520-f0d5bd8f0633` (created 2026-12-30 11:23 UTC, `SUCCESS`; deployed from the local folder, not from a new commit). It runs against contract `CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2` and includes the guarded 999 counter-sync issue action in `/operator` (operator key required; shown only when `supportsCounterSync` is true and the lease is active). It serves `/demo`, `/operator`, `/customer`, `/customer/[address]`, `/status`, `/api/health`, `/pay/[leaseId]` and `/simulator/[leaseId]`.

- **Pages live on the host:** `/status` shows the public health cards and the Payment watcher panel (last run time, leases checked, max lease id, errors, "Last run clean"). `/customer` accepts a Stellar public address and opens its read-only `/customer/[address]` lease view. `/operator` shows the portfolio summary over all leases. The main navigation links to Demo, Operator, Customer and Status.
- **Hosted health check:** `/api/health` includes the watcher ledger and `watcherHealth`. It returns HTTP 503 with `ok: false` if the watcher records errors or stops updating (ledger older than 3 watcher intervals, at least 90 s; a stale or missing ledger is allowed during a startup grace period of the same length); `/status` shows a red alert. `npm run doctor -- --remote https://mwanga.up.railway.app` fails on the same conditions.
- **Hosted watcher proof (lease #13):** lease #13 was created on the host for the demo customer (1 day at 0.50 testnet USDC). A direct Stellar CLI payment outside the pay page was picked up by the hosted watcher with no manual issue call. Steps: [create_lease](https://stellar.expert/explorer/testnet/tx/558fed957ffa3dbd6b2f212c29f8ecdb9da2084c91ddd51cbf20971a5113aab7), [pay 1 day](https://stellar.expert/explorer/testnet/tx/f246d0fc411d600c49a7ce9df3ac52be62d23254aa73af5bb51bad4d21911493), [days token](https://stellar.expert/explorer/testnet/tx/e48bbc0292c293c97f8e4670522b34b2fbb7a85b65e7b6fe4a7485b254066aa5) `612619985` (count 2, value 1, seq 1) and [ownership token](https://stellar.expert/explorer/testnet/tx/db9f15b1a820ea19779503799b044000109d3e373aa373485970eab13c11470a) `946964982` (count 3, value 998, seq 2); lease #13 became Owned. The hosted ledger then showed 7 leases checked, max lease id 13, errors 0 on `/api/health` and `/status`. Later hosted proofs on leases #15 and #17 are in [`docs/evidence.md`](docs/evidence.md).
- **Hosted backup scheduler:** the script and the scheduler share one backup core in `scripts/backup-core.ts`. `/api/health` at 2026-12-29 06:17 UTC showed `backup` `{ at: 1798525015, ok: true, file: "mwanga-2026-12-29T06-16-55-587Z.db.enc", bytes: 172097, error: null }` and `backupHealth` `{ ok: true, state: "ok", message: null, intervalHours: 24 }`.
- **Checks and latest snapshot (2026-12-29 06:17 UTC):** `/api/health` returned HTTP 200 with `ok: true`, `lowFunds: false`, `errors: []`, watcher 13 leases checked, max lease id 19, errors 0, `watcherHealth.ok: true`; `/status` returned HTTP 200. Remote `npm run doctor -- --remote https://mwanga.up.railway.app`: 13 pass, 0 warn, 0 fail. The 05:57 UTC check of deployment `42b9ca4b` is recorded in [`docs/evidence.md`](docs/evidence.md).

### Fresh testnet flow, lease #1 (redeploy 2026-12-26, previous contract)

This proof is on the previous contract `CASRX4QFNMXZIHLOB2U7GIU2DBNB63OZGQ7YA4N2J3LHQMGGBA424M6B`, deployed on 2026-12-26 with the lease index cap (100 entries) and TTL extension on views. Lease #1: 14 days at 0.50 testnet USDC/day, start count 0. Six on-chain transactions prove creation, two direct customer-to-operator payments, two days tokens and the 998 ownership token. Contract USDC balance stayed `0`. Tokens are zero-padded to 9 digits on display. The current contract `CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2` was deployed on 2026-12-30 with `TokenKind::Sync` (999); its fresh 999 flow on lease #1 is in [`docs/evidence.md`](docs/evidence.md).

| Step | Transaction | Token / count | Simulator and state result |
|---|---|---|---|
| `create_lease` | [482cff18…95bcf1](https://stellar.expert/explorer/testnet/tx/482cff18d23498d69023d150d966e4c0d49022d4bd7f40f69673752ef995bcf1) | — | Lease #1 Active, paid 0, token days 0, last count 0 |
| `pay` 7 days | [e1fcfae6…be6f73](https://stellar.expert/explorer/testnet/tx/e1fcfae62b72afcc675de1f97b56ae6e028ccde8f771350dc82ac747e9be6f73) | — | Customer −3.50 USDC; operator +3.50 USDC; paid 7; contract 0 |
| `issue_token` Days 7 | [03abec64…2b1c0f](https://stellar.expert/explorer/testnet/tx/03abec64fa2d7b6f0567c878b9e9ef5ffe2e4acd84a1d35d4bd0ddbd422b1c0f) | `291592805`, count 2 | Official Meter accepts: value 7, type 2 (`ADD_TIME`), PAYGo on, ~7 days left |
| `pay` 7 more days | [32886c3a…411154](https://stellar.expert/explorer/testnet/tx/32886c3a3a29508dabc45a6040a341c5f30776f80d22ef2648549b2da8411154) | — | Customer −3.50 USDC; operator +3.50 USDC; paid 14; contract 0 |
| `issue_token` Days 7 | [7260b7cf…204918](https://stellar.expert/explorer/testnet/tx/7260b7cf2136d7a00475021635085f7a8ef1dc3cea46738add5e45a774204918) | `914790805`, count 4 | Official Meter accepts: value 7, type 2; ~14 days left |
| `issue_token` Ownership 998 | [30192615…e41137](https://stellar.expert/explorer/testnet/tx/301926150f4496e7df972b26dfe34ce682312393588b52c5f3ffa7dcace41137) | `662812796`, count 5 | Lease Owned; Meter accepts 998 (Set Time, type 1), `paygEnabled = false` |

### More testnet evidence

- **2026-12-28 hosted demo and local leases:** hosted demo run #14 (lease #19) completed in 43.6 s with tokens `615124380` (days 7, count 2), `155371380` (days 7, count 4) and `485008371` (998 ownership, count 5); the simulator showed PAYGo disabled, 14 days left, last count 5, accepted tokens 3. Local operator lease #21 took six wallet payments (30 of 30 days, 3.00 testnet USDC), issued six days tokens and the 998 ownership token `860528364` (count 13); only the ownership token was entered in the simulator, so days left is 0. Local test lease #22 had its days token `144037791` (14 days, count 2) entered before the ownership token `133885775` (998, count 3): the simulator showed 14 days left and PAYGo enabled, then PAYGo disabled with 14 days left. The local payment watcher auto-issued the lease #22 ownership token. Details and transaction links are in [`docs/evidence.md`](docs/evidence.md).
- **`e2e` twice-green on the current contract:** `npm run e2e` passed twice in a row on testnet: leases `#1` (Owned) / `#2` (Cancelled) and `#3` (Owned) / `#4` (Cancelled). First run tokens `291592805` (days 7, count 2), `914790805` (days 7, count 4), `662812796` (ownership 998, count 5); replay of `291592805` returned used / `value = -2`, count null, no days added. Second run tokens `459681021` (days 7, count 2), `784116021` (days 7, count 4), `518381012` (ownership 998, count 5). Negative simulation checks passed for wrong count, overpay, non-operator and non-customer. Leases `#2` and `#4` tested cancellation.
- **Fund and seed:** after the two runs, `npm run fund` moved 42.00 testnet USDC from operator to demo customer (tx [88d60d4c…](https://stellar.expert/explorer/testnet/tx/88d60d4c107c945abc85e09a93f3d18cdf0d16748e38d8ac784b5c909935ee11)) and restored demo customer 50.00 USDC and operator 0.00 USDC. `npm run seed` created demo lease `#5` (tx [91e40e13…](https://stellar.expert/explorer/testnet/tx/91e40e13d7c2a0f9ae4b6c59c7af1c3a5d4bfa54fbd64982c8065ffd2dece78d)).
- **Hosted demo on the current contract:** hosted Run #5 (lease `#6`) completed in 29.0 s with six testnet transactions: [create](https://stellar.expert/explorer/testnet/tx/bb2a5e30bb41047fc6468c5f04fb6374752b6620540ba0928aad0bb02c7e6022), [pay 7](https://stellar.expert/explorer/testnet/tx/4876c24da2f754904370c4db0edc4bcdef5251b5ac37a9afd51782182a6ed82a), [issue 7](https://stellar.expert/explorer/testnet/tx/737c1ffb4dc2ff66327cad5e2b148499843c12f0abaf4b1c0abe0f39e74e857f), [pay 7 more](https://stellar.expert/explorer/testnet/tx/8d2c898f8a0140f40f037faa1847a377bbf87d35be2f6b19939582632e3b1a07), [issue 7 more](https://stellar.expert/explorer/testnet/tx/bef1ac4d8bdd8eef39535957f4a3488b4a5d863526bb03c26b81578b797b0d2d), [issue 998](https://stellar.expert/explorer/testnet/tx/230aa7e792aca1f51dec916ba5d17b1f1a6dc58d74a0fa80a25f29e344e78f9c). Tokens: `984593701` (days 7, count 2), `795466701` (days 7, count 4), `423433692` (998 ownership, count 5). The live device card showed PAYGo disabled, 14.00 days left, last count 5, accepted tokens 3. No browser console errors. After the run, `npm run fund` moved 7.00 testnet USDC back to the demo customer (tx [b39fef35…](https://stellar.expert/explorer/testnet/tx/b39fef358a59d823490628d49da5de1e67a6bec2aa0300185a8e8fab304f3fb1)) and restored demo customer 50.00 USDC and operator 0.00 USDC.
- **Health:** `npm run doctor` runs 11 local checks on the current contract; the local payment watcher check fails if the ledger records errors and warns if it is missing or older than 3 watcher intervals. With `--remote https://mwanga.up.railway.app` it runs 13 checks; the remote health and watcher checks fail if the watcher records errors, stops updating (ledger older than 3 intervals, at least 90 s), or has no valid ledger. The hosted `/api/health` returns HTTP 503 with `ok: false` in those cases (after a startup grace period of 3 intervals, at least 90 s, for a stale or missing ledger; recorded errors always fail), and `/status` shows a red watcher alert. Remote checks pass (`ok: true`, `lowFunds: false`, `canRun: true`).
- **Checks:** `npm run verify-tokens` passes (80/80 vectors encode and decode; lifecycle scenario and golden fixtures pass). `npm test` passes 71 offline tests (1 live read-only test skipped by default) and 28 contract tests; the read-only live test (`MWANGA_LIVE_TESTNET=1`) is skipped by default. `cargo fmt --check`, `cargo clippy -- -D warnings`, `npm run typecheck`, `npm run build` and `npm run verify-tokens` pass locally. The CI workflow runs these with no secrets. GitHub Actions run [51574231457](https://github.com/mwanga-org/mwanga/actions/runs/51574231457) passed on push commit `d6a3f86`: both jobs (`SDK and web`, `Contracts`) concluded `success`. The only annotation is a Node.js 20 deprecation warning for `actions/checkout@v4`. A clean clone from GitHub also ran `npm ci` then `npm run demo` (see `docs/evidence.md`).
- **Earlier evidence:** checks dated 2026-12-23 to 2026-12-26 on the previous contract instance (`CCFUX…LZCK`) remain in `docs/evidence.md` as history; the links above are for the current contract.
- **Contract verification:** `stellar contract verify` is not supported by the pinned Stellar CLI `30.0.1` (`error: unrecognized subcommand 'verify'`). No source/WASM verification claim is made. Deployment and read-only config/balance checks are used instead.

Full hashes, links, simulator results, negative checks, rate-limit tests and the leak scan are in `docs/evidence.md`.

## Interop

Full details: [`docs/interop.md`](docs/interop.md). Library: `openpayg-token-node@1.0.0` (Apache-2.0), pinned Node `22.22.1`.

- Official 80-vector corpus: 80/80 tokens encode to the exact string and new count, and 80/80 decode to the exact value, count and type (40 extended, 40 restricted digit set).
- Lifecycle scenario passes: Add Time, replay, Set Time correction, out-of-order counts, disable PAYGo 998, re-activate, count lockstep.
- Golden fixtures (`016609796` count 2, `490583792` count 4, `129635787` ownership 998 count 5) match the wrapper and the official Meter.
- Cross-check with the official Python library `openpaygo 0.8.1`: Node tokens decode in Python and Python-generated tokens match the same three tokens and decode in Node. Python `DISABLE_PAYGO` for 998 matches Node 998 even though the enum names and numbers differ by language.
- Parity rule: days tokens use even counts; Set Time / ownership 998 uses odd counts; each new count is `last + 1` or `last + 2`. The contract uses this rule.
- `npm run verify-tokens` and the SDK tests run this wrapper in the repository. Tokens are never a custom format.

## Prior art

Mwanga does not claim to be the first PAYGo work on Stellar. Earlier public work includes:

- FRED Energy, "Demonstrating USDC to PAYGO token generation using the Stellar network" (2022): https://fredenergy.org/news/demonstrating-usdc-to-paygo-token-generation-using-the-stellar-network
- arkreen, "The next generation of PAYGo: connecting onchain capital with community energy" (2026): https://www.arkreen.com/blog/the-next-generation-of-paygo-connecting-onchain-capital-with-community-energy

What is the same as prior art: both FRED Energy and arkreen move value on Stellar and turn it into OpenPAYGO tokens. Mwanga does not claim novelty in that idea.

What Mwanga adds on top, and what you can verify from this repository:

- A **shared on-chain lease ledger**: lease id, customer, operator, price per day, total days, paid days, token days, last token count, token records, status. Credit, status, parity and count order are enforced by the contract, not by a server.
- **Direct customer-to-operator USDC transfer inside `pay`**: the contract holds no funds and has no deposit, withdraw or fee function.
- **Real OpenPAYGO token issuance through the official library** (`openpayg-token-node@1.0.0`), with 80/80 official vectors and a Python cross-check, not a reimplementation.
- **An official-decoder simulator** that rejects replayed tokens (`value = -2`) and keeps accepted tokens in SQLite.
- **Operator console** (create lease, view credit, issue days or 998 ownership token) and a **customer pay page** that signs `pay` in the browser.
- **One-command local setup** (`npm run demo`) and a **hosted one-button demo** with no wallet and transaction links.
- **Honest limits** written down: no mainnet, no hardware, no on-chain refunds, no audit claim. (Payment watcher and hosted backup scheduler are built; refunds are operator-led and capped, with a local dispute record.)

OpenPAYGO is an open standard and is not ours. See also [`docs/security.md`](docs/security.md).

## Testnet limits

- **Testnet only.** No mainnet, no real funds, no audit, no production or bank-grade claim. Testnet USDC has no value.
- **Simulated device only.** The device is a simulator that runs the official OpenPAYGO decoder. For the hackathon, the device stays simulated. A first real-device test plan is written, but no date or owner is set yet, and no real hardware, firmware or keypad has been tested. The official OpenPAYGO C device implementation accepted the testnet lease #22 tokens and a 999 counter-sync test token in a desktop test (see [`docs/hardware-adapter.md`](docs/hardware-adapter.md)); that is a software decoder test, not hardware. The 999 path is on the current testnet contract and in the hosted `/operator` console (operator key required; shown only when `supportsCounterSync` is true and the lease is active); fresh 999 testnet evidence is in [`docs/evidence.md`](docs/evidence.md).
- **Test keys in the demo.** The demo operator and demo customer keys are testnet keys on the server. Device keys are test keys in the server SQLite file. A live service would need a KMS or HSM and per-operator key custody.
- **Contract trust boundary.** The contract enforces payment destination, payer identity, credit bounds, status, token order and ownership. It cannot verify token digits; the device does. The operator is trusted to issue and deliver tokens after payment. A payment watcher now polls leases and issues tokens for paid credit, including payments made outside the pay page.
- **Payments and disputes.** No escrow, no refund, no chargeback and no dispute process on-chain. Once `pay` confirms, the USDC sits with the operator; refunds and disputes are off-chain and operator-led. `/operator` has a Refunds and disputes panel and `/api/disputes` keeps a local dispute record. The operator can send a capped direct testnet USDC refund from the operator wallet to the lease customer: 20.00 USDC per lease and never more than the lease paid. A refund does not change the lease on-chain. The contract enforces only credit, status, parity and count order. The operator carries payment and delivery risk. See [`docs/refunds-and-disputes.md`](docs/refunds-and-disputes.md).
- **Wallets.** Browser wallet-signed `pay` was tested with the Albedo web wallet via Stellar Wallets Kit. The kit is initialised with `defaultModules()`, which includes Freighter (Varial), xBull, Lobstr, Albedo and Hana. The installed LOBSTR extension (`2.2.0`) was tried on 2026-12-27, but it needs pairing with the LOBSTR mobile app on a phone to connect; the test stopped at connect, so no extension-signed payment was completed. Freighter is not installed. The hosted demo needs no wallet.
- **Hosted demo.** One run at a time, 30 s cooldown, 20 runs per day, low-funds guard. The hosted app uses a single Node process and persistent SQLite on a mounted disk; do not use a serverless or ephemeral filesystem. Hosted uptime is not guaranteed. Each run spends 7.00 testnet USDC from the demo customer; run `npm run fund` to recycle it back to 50.00.
- **Simulator limits.** Days left count from simulator rebuild time. Counts, replay rejection and PAYGo state are exact rebuilds from accepted tokens. The waiting period after an invalid token lives in server memory and resets on restart.
- **Protocol limits.** Fixed asset set in the contract at deploy (testnet USDC). Payments are 1, 3 or 7 days (contract accepts 1..=7). Demo lease is 14 days at 0.50 USDC/day. No mobile money, cards, banks, KYC, credit, loans, multi-asset leases, swaps, bridging or privacy.
- **Unsupported verification; CI observed.** `stellar contract verify` is not supported by pinned Stellar CLI `30.0.1`; no source/WASM verification claim is made. The source build and testnet deployed WASM hash match (`8836e9e1…291ad6`, see [`docs/audit-readiness.md`](docs/audit-readiness.md)). GitHub Actions run [51574231457](https://github.com/mwanga-org/mwanga/actions/runs/51574231457) passed on commit `d6a3f86` (both jobs `success`; one Node.js 20 deprecation annotation for `actions/checkout@v4`). `node:sqlite` is experimental and prints a warning.
- **Market context.** The product serves time-based PAYGo devices that use OpenPAYGO Token. The MVP demo device is a solar home system.
- **Demo video:** https://www.youtube.com/watch?v=zdkcD9p6m5I (hosted `/demo` run #9, lease #10. It does not show replay rejection or a separate ownership token step.)

## What is mocked (the device)

The "device" is a server-side simulator in `packages/sdk/src/simulator.ts` that runs the official `Meter` decoder from `openpayg-token-node@1.0.0`. It is labelled "Simulated hardware — official OpenPAYGO decoder. Not a real device." on every screen. It keeps accepted tokens in SQLite, rebuilds the Meter from the device key, starting code and start count, and replays accepted tokens in order. It never returns or logs the device key. It does not model firmware, radio links, tamper hardware, battery state or real-time clocks beyond the library's Meter.

The hosted one-button demo uses server-side testnet keys for the operator and demo customer instead of browser wallets. The pipeline, transactions, tokens and simulator are real testnet actions; the customer and operator signing happens on the server.

## Device keys

Each device has a 16-byte OpenPAYGO key. The starting code is derived from the key with `generateStartingCode(key)` at device creation. The contract stores only `device_hash` (SHA-256 of the device serial). Device keys live off-chain in `devices.device_key_hex` in SQLite and in server memory for the simulator. They are never returned by an API, never put in a page or log, never put on-chain and never committed. The demo creates a fresh test key per device/lease. A live deployment would need a KMS or HSM with per-operator access; the demo makes no security claim about key storage. See [`docs/security.md`](docs/security.md).

## Extra features

| Feature | Status |
|---|---|
| S1 Counter-sync token (999) | Built in contract source, SDK, simulator and `/operator` (operator key required; shown only when `supportsCounterSync` is true and the lease is active); deployed on testnet 2026-12-30 with fresh 999 flow evidence and local Node/C decoder tests. `supportsCounterSync: true`. |
| S2 Payment watcher | Built and live: polls leases every 30 s and issues tokens for paid credit; hosted ledger proof on lease #13; status, health and remote doctor fail on watcher errors or a stale ledger |
| S3 Operator portfolio view | Built: aggregates all leases, paid days and unissued credit in the operator console |
| S4 Hardware path notes | Done as notes plus an official C device implementation test; no hardware adapter module and no physical hardware tested |

S2 is built, verified on testnet and live on the host (a direct CLI payment on lease #13 produced both tokens automatically). S3 is built (server-side portfolio aggregate over the whole lease table, shown on `/operator`). S4 is the hardware path notes plus tests with the official OpenPAYGO C device implementation; no hardware adapter module and no physical hardware test exist. S1 (counter sync 999) is built in contract source, SDK, simulator and `/operator`, deployed on testnet, and tested with local and fresh testnet evidence. The hosted app was redeployed on 2026-12-30 against the new contract.

## Security

The trust model, threat notes, key handling, contract guarantees and known limits are in [`docs/security.md`](docs/security.md). Summary: `pay` sends testnet USDC directly from the lease customer to the lease operator; the contract holds no funds; the owner can only pause; the contract checks credit, status, parity and count order; the device checks token digits; the demo uses testnet keys and test device keys only; no audit or production security claim is made.

## Docs

- [`docs/evidence.md`](docs/evidence.md) — testnet transaction hashes, links, token digits, simulator results, negative checks, hosted smoke test and checks.
- [`docs/interop.md`](docs/interop.md) — OpenPAYGO library versions, Node version, 80-vector result, lifecycle scenario, parity findings and Python cross-check.
- [`docs/security.md`](docs/security.md) — security and trust model.
- [`docs/spikes.md`](docs/spikes.md) — S1–S4 validation results and limits.
- [`docs/hardware-adapter.md`](docs/hardware-adapter.md) — hardware path, official C device test, first hardware test plan and untested list.
- [`docs/refunds-and-disputes.md`](docs/refunds-and-disputes.md) — operator-led refund flow (capped testnet USDC transfer) and local dispute record.
- [`docs/audit-readiness.md`](docs/audit-readiness.md) — I1–I12 test map, frozen contract interface and source/deployed WASM hash. Not an audit.
- [`docs/future-work.md`](docs/future-work.md) — design starts and blockers for follow-up work.
- [`docs/wallet-tests.md`](docs/wallet-tests.md) — wallet test record and Freighter test plan.
- [`docs/operations.md`](docs/operations.md) — backup scheduler, key custody plan, status page and watcher notes.
- [`ARCHITECTURE.md`](ARCHITECTURE.md) and [`PRD.md`](PRD.md) — architecture and product requirements.

## License

Mwanga code is released under the [MIT License](LICENSE). Copyright (c) 2026 Mwanga contributors.

The web app bundles Bricolage Grotesque and Instrument Sans under the SIL Open Font License; the license files are in `apps/web/app/fonts/`.

OpenPAYGO libraries and test vectors are Apache-2.0. The source, upstream commit and Apache-2.0 notice for the vendored `sample_tokens.json` corpus are preserved in [`packages/sdk/src/vectors/NOTICE`](packages/sdk/src/vectors/NOTICE). `openpayg-token-node@1.0.0` is used as a dependency under Apache-2.0 and is not vendored in this repository.
