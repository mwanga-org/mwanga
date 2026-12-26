# Mwanga

Mwanga ("light" in Swahili) is PAYGo lease software on Stellar for energy devices: solar home systems, solar water pumps, fridges, cold rooms, clean cookstoves, power banks, swap batteries and portable power stations. The demo device is a solar home system; the code is the same for any OpenPAYGO device on time-based credit.

**Testnet only — test funds only. Testnet USDC has no value.**

- Hosted one-button demo (no wallet needed): https://mwanga.up.railway.app/demo
- Public source repository: https://github.com/mwanga-org/mwanga
- Testnet contract: `CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK` ([Stellar Expert](https://stellar.expert/explorer/testnet/contract/CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK))

## What

Mwanga is an open lease and token service for PAYGo energy devices on Stellar testnet. An operator creates a lease for a customer's device. The customer pays 1, 3 or 7 days at a time in testnet USDC. The payment goes straight from the customer's wallet to the operator. A Soroban contract (`mwanga-lease`) records paid days, token days, the token count and every token issued. A token service uses the official `openpayg-token-node@1.0.0` library to turn paid credit into real 9-digit OpenPAYGO tokens. When the lease is fully paid, the operator issues the OpenPAYGO 998 "disable PAYGo" ownership token.

The contract holds no funds. It has no deposit, withdraw or fee function. Its only token call is the direct USDC transfer from customer to operator inside `pay`.

What is new in Mwanga is a PAYGo lease product: a shared lease ledger, direct customer-to-operator USDC payments, OpenPAYGO token issuance through the official library, a simulator with the official decoder, an operator console, one-command local setup and a hosted one-button demo. OpenPAYGO is not ours; see [Prior art](#prior-art).

## Who

- **PAYGo operators:** create leases, receive testnet USDC directly, see paid days, untokenised credit and on-chain token records, and issue days or ownership tokens.
- **PAYGo customers:** connect a testnet Stellar wallet, pay for days, receive a 9-digit OpenPAYGO token and enter it in the simulated device. They can also use the hosted demo's test customer with no wallet.
- **Device integrators:** use the open contract and token backend as a reference for lease state, counts and OpenPAYGO token issuance.

Not for yet: real hardware control or firmware, mobile money, cards or bank rails, mainnet, real funds, KYC, credit scoring, refunds or disputes, or a custom unlock format.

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

Pages: `/` landing (headline, controller demo lease card, 3-step flow, real vs simulated facts, demo and operator links), `/demo` hosted pipeline with a live run panel (what the run does, step progress, elapsed time and a result summary with the three tokens) and live simulator card, `/operator` operator console, `/pay/[leaseId]` customer pay page, `/simulator/[leaseId]` simulated device. Every page shows the testnet banner, a light/dark theme switch (dark mode uses a muted gold for night use), and loading skeletons while data arrives. Links to the demo, operator, pay and simulator pages preload their data behind a short loading screen before the page changes.

## How to run

Requirements: Node `22.22.1`, npm, Stellar CLI `30.0.1` and the repository dependencies. Rust is needed only to build or test the contract.

```bash
npm ci
npm run demo
```

`npm run demo` is the judges' one command. It builds if needed, starts the production Next.js app on `http://127.0.0.1:3000`, prints the URL and stops on Ctrl+C. Set `PORT` to use another port; the printed URL uses `127.0.0.1`.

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
| `BACKUP_KEY` | Optional 64-hex key for `npm run backup`; if unset, a key is derived from `OPERATOR_SECRET`. |
| `DEPLOY_SECRET` | Deployment scripts only. Never set on the host. |
| `E2E_TIMEOUT_MS` | `e2e` script timeout (default 180000 ms) |

`.env` and `.env.*` (except `.env.example`) and `data/` are gitignored. `deployments/testnet.json` contains public addresses only. CI uses no secrets.

Other commands:

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server on `127.0.0.1:3000` |
| `npm run build && npm run start` | Production build and start |
| `npm run fund` | Adds XLM with Friendbot if needed, recycles USDC from operator to demo customer, or prints the S3 recipe if the operator has no USDC. Target demo float is 50.00 USDC; warns below 14.00. |
| `npm run seed` | Creates demo lease #12 and its device row if missing; idempotent via `kv.demo_lease_id`. |
| `npm run doctor` | 10 local checks: deployment JSON, RPC/Horizon, contract config, asset decimals, balances, DB writable, seed device row, token self-test. Exit 1 on failure. |
| `npm run doctor -- --remote <url>` | Also checks hosted `/api/health` (11 checks). |
| `npm run e2e` | Fresh leases and devices on testnet, full pay/issue/simulator flow, replay rejection, negative simulation checks, and appends evidence. |
| `npm run backup` | Writes an encrypted SQLite snapshot to `data/backups/` (or `--out <dir>`). Use `npm run backup -- --restore <file> --to <dir>` to verify and restore. |
| `npm run verify-tokens` | Runs 80 official OpenPAYGO vectors, the lifecycle scenario and golden fixtures. |
| `npm run typecheck`, `npm test`, `npm run build` | SDK and web typecheck, SDK vitest plus 25 contract tests, and production build. |

Testnet sequence from an operator machine: `npm run fund` → `npm run seed` → `npm run doctor` → `npm run e2e` → `npm run fund` (to recycle the 7.00 testnet USDC spent by `e2e` back to the demo customer). Hosted check: `npm run doctor -- --remote https://mwanga.up.railway.app`.

Hosted mode uses one Node process with a persistent disk: `HOSTED_DEMO=1`, `DATA_DIR=/data`, SQLite at `$DATA_DIR/mwanga.db`. Do not run hosted SQLite on a serverless or ephemeral filesystem. Never set `DEPLOY_SECRET` on the host. Build, start, health check and restart settings live in the Railway service settings; the repo no longer uses `railway.json`.

Hosted demo limits: one run at a time, 30 s cooldown per visitor, `DEMO_IP_DAILY_RUNS` (5) per visitor per day and `DEMO_DAILY_RUNS` (20) per day in total. The limits use the client IP from `x-forwarded-for`. The button pauses when test funds are low. A run takes about 27–29 s and six testnet transactions. Each run spends 7.00 testnet USDC from the demo customer; `npm run fund` moves it back from the operator to hold the 50.00 target.

Operator access: `/operator` asks for `OPERATOR_API_KEY` and keeps it only in the browser tab. Without the key, the ledger is read-only and lease creation and manual token issue stay locked. The pay page issues tokens with the payment transaction hash, which the server verifies on testnet against the lease and customer. The simulator accepts tokens from the same origin with a per-IP rate limit. Device keys are encrypted at rest with AES-256-GCM (key from `DEVICE_KEY_ENC_KEY` or derived from `OPERATOR_SECRET`). The hosted server response includes security headers (frame deny, nosniff, referrer policy, HSTS).

Backup and restore: `npm run backup` writes an encrypted SQLite snapshot to `data/backups/` (mode 600). Restore checks the SQLite integrity and required tables before it writes. Run it from a host timer or by hand; the hosted demo does not run a backup scheduler.

## Evidence

Network: Stellar testnet only. Asset: testnet USDC, code `USDC`, issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`, SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`, 7 decimals. `TMUSDC` was not used.

| Item | Value |
|---|---|
| Contract | `CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK` |
| Owner (pause only) | `GAUBRHRMA2OTS2SL2IVHJXFA5KHUZNXHCWMLOXDUP3Y7SWFRW7XGDTVT` |
| Operator | `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` |
| Demo customer | `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS` |
| Hosted app | https://mwanga.up.railway.app |

### Step 2 scripted testnet flow, lease #1

Lease #1: 14 days at 0.50 testnet USDC/day, start count 0. Six on-chain transactions prove creation, two direct customer-to-operator payments, two days tokens and the 998 ownership token. Contract USDC balance stayed `0`. Tokens are zero-padded to 9 digits on display.

| Step | Transaction | Token / count | Simulator and state result |
|---|---|---|---|
| `create_lease` | [25ea5bc2…0eb674](https://stellar.expert/explorer/testnet/tx/25ea5bc272b09a5eb58565d8487ee9c490a04e649bd7505dcd732d371a0eb674) | — | Lease #1 Active, paid 0, token days 0, last count 0 |
| `pay` 7 days | [d17961b2…4a0862](https://stellar.expert/explorer/testnet/tx/d17961b2a86ec45f2fb2df1e079ae65afb29218d757b510942cd2f035b4a0862) | — | Customer 50.00 → 46.50 USDC; operator 0.00 → 3.50 USDC; contract 0 |
| `issue_token` Days 7 | [d8b8b24e…074e3e](https://stellar.expert/explorer/testnet/tx/d8b8b24e30b377201debb46b3ff774052ee9ae13f6b1c23189839fe238074e3e) | `261836890`, count 2 | Official Meter accepts: value 7, type 2 (`ADD_TIME`), PAYGo on, ~7 days left |
| `pay` 7 more days | [5bc68de8…49add](https://stellar.expert/explorer/testnet/tx/5bc68de8a3a90ca9576bc56774123e29d23eead5ffcf7a880fd646342ee49add) | — | Customer 46.50 → 43.00 USDC; operator 3.50 → 7.00 USDC; paid 14; contract 0 |
| `issue_token` Days 7 | [698774f2…254ed4](https://stellar.expert/explorer/testnet/tx/698774f26225e6916924e6f2b02b1cec4b4b45625cebbb5abe01b0642b254ed4) | `944564890`, count 4 | Official Meter accepts: value 7, type 2; ~14 days left |
| `issue_token` Ownership 998 | [364b2410…85b5ac0](https://stellar.expert/explorer/testnet/tx/364b241029d6bc4802bf4c7a6d40e112c354610db081dbedbf55e2aa785b5ac0) | `524430881`, count 5 | Lease Owned; Meter accepts 998 (Set Time, type 1), `paygEnabled = false` |

### More testnet evidence

- **`e2e` twice-green:** `npm run e2e` passed twice in a row on testnet: leases `#13`/`#14` and `#15`/`#16`. After fresh-eyes review fixes it passed again: lease `#17` (Owned) and `#18` (Cancelled), tokens `201996549` (days 7, count 2), `150579549` (days 7, count 4), `015940540` (ownership 998, count 5). Replay of `201996549` returned used / `value = -2`, count null, no days added. Negative simulation checks passed for wrong count, overpay, non-operator and non-customer. Lease `#18` tested cancellation.
- **Hosted demo Run #1:** lease `#6`, six transactions in 28.7 s, tokens `765075400` (days 7, count 2), `133466400` (days 7, count 4), `306909391` (998 ownership, count 5); ends "PAYGo disabled".
- **Hosted demo Run #2 (clean-browser smoke test, 2026-12-24):** fresh incognito Chromium with no wallet or extensions. `/demo` showed demo customer 50.00 USDC and 20 runs left; clicking **Run full demo** completed in 26.8 s as lease `#19`, six testnet transactions: [create](https://stellar.expert/explorer/testnet/tx/1fd813a53ce203b5e3b8e236028a563018479a1f5102fbedf04706f0236f3c71), [pay 7](https://stellar.expert/explorer/testnet/tx/b00decc5903c075ac34f83c470f1f3ac2fbbb3aefa8932f4ab31828ad0385ce0), [issue 7](https://stellar.expert/explorer/testnet/tx/7e48d30b0c71e1d3ff5a247b611f3cef3c64cd18a00f5dbb407bf849b64bdbe5), [pay 7 more](https://stellar.expert/explorer/testnet/tx/5cf03b74cd17145b8f66b93c713e6165490893e019a8b81b1f58056803b76e4c), [issue 7 more](https://stellar.expert/explorer/testnet/tx/c47bb853957bc998b93b99f2fd38e61a70a90d765da76b8269c751936d62c175), [issue 998](https://stellar.expert/explorer/testnet/tx/80007670bf9ebfd6f70bbe7d776d9b81e2e9a6c7074868d7e873963a469cdf4f). Tokens: `480247085` (days 7, count 2), `774145085` (days 7, count 4), `328980076` (998 ownership, count 5). The simulator card showed "PAYGo disabled: device is owned", days left 14.00, last count 5, accepted tokens 3. On `/simulator/19`, re-entering `480247085` showed "old token: this code was already used.", days left stayed 14.00 and count stayed 5. `/pay/19` worked read-only with no wallet ("Owned — no more payments", 14 paid of 14, 0 days left). `/operator` rendered with the server-key note. No browser console errors. After the run, `npm run fund` recycled 7.00 USDC (tx [086f334b…5226c5e](https://stellar.expert/explorer/testnet/tx/086f334b646fbf09c9e42066ba49c10d7198b9b44b51ed5870943a39d5226c5e)) from operator to demo customer, restoring demo customer 50.00 USDC and operator 0.00 USDC.
- **Wallet pay:** browser wallet-signed `pay` on `/pay/11` passed with the Albedo web wallet via Stellar Wallets Kit on testnet (lease Owned; tokens `903823667`, `274941664`; simulator PAYGo disabled). A browser extension wallet such as Freighter was not tested.
- **Health:** `npm run doctor` passes locally (10/10) and with `--remote` against the hosted URL (11/11; `ok: true`, `lowFunds: false`, `canRun: true`).
- **Checks:** `npm run verify-tokens` passes (80/80 vectors encode and decode; lifecycle scenario and golden fixtures pass). `npm test` passes 20 SDK tests (1 live read-only test skipped by default) and 25 contract tests. `cargo fmt --check`, `cargo clippy -- -D warnings`, `npm run typecheck`, `npm run build` and `npm run verify-tokens` pass locally. The CI workflow runs these with no secrets. GitHub Actions run [51574231457](https://github.com/mwanga-org/mwanga/actions/runs/51574231457) passed on push commit `d6a3f86`: both jobs (`SDK and web`, `Contracts`) concluded `success`. The only annotation is a Node.js 20 deprecation warning for `actions/checkout@v4`. A clean clone from GitHub also ran `npm ci` then `npm run demo` (see `docs/evidence.md`).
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

What Mwanga adds: a lease product with a shared on-chain lease ledger, direct customer-to-operator USDC payments, real OpenPAYGO token issuance through the official library, a simulator with the official decoder, an operator console, a pay page, one-command local setup and a hosted one-button demo. OpenPAYGO Token is an open standard and is not ours.

## Testnet limits

- **Testnet only.** No mainnet, no real funds, no audit, no production or bank-grade claim. Testnet USDC has no value.
- **Simulated device only.** The device is a simulator that runs the official OpenPAYGO decoder. No real hardware, firmware or keypad was tested.
- **Test keys in the demo.** The demo operator and demo customer keys are testnet keys on the server. Device keys are test keys in the server SQLite file. A live service would need a KMS or HSM and per-operator key custody.
- **Contract trust boundary.** The contract enforces payment destination, payer identity, credit bounds, status, token order and ownership. It cannot verify token digits; the device does. The operator is trusted to issue and deliver tokens after payment. There is no payment watcher, so a payment made outside the pay page does not automatically issue a token.
- **Payments and disputes.** No escrow, no refund, no chargeback and no dispute process on-chain. Refunds are off-chain business policy and are not implemented.
- **Wallets.** Browser wallet-signed `pay` was tested with the Albedo web wallet via Stellar Wallets Kit. Browser extension wallets such as Freighter were not tested. The hosted demo needs no wallet.
- **Hosted demo.** One run at a time, 30 s cooldown, 20 runs per day, low-funds guard. The hosted app uses a single Node process and persistent SQLite on a mounted disk; do not use a serverless or ephemeral filesystem. Hosted uptime is not guaranteed. Each run spends 7.00 testnet USDC from the demo customer; run `npm run fund` to recycle it back to 50.00.
- **Simulator limits.** Days left count from simulator rebuild time. Counts, replay rejection and PAYGo state are exact rebuilds from accepted tokens. The waiting period after an invalid token lives in server memory and resets on restart.
- **Protocol limits.** Fixed asset set in the contract at deploy (testnet USDC). Payments are 1, 3 or 7 days (contract accepts 1..=7). Demo lease is 14 days at 0.50 USDC/day. No mobile money, cards, banks, KYC, credit, loans, multi-asset leases, swaps, bridging or privacy.
- **Unsupported verification; CI observed.** `stellar contract verify` is not supported by pinned Stellar CLI `30.0.1`; no source/WASM verification claim is made. GitHub Actions run [51574231457](https://github.com/mwanga-org/mwanga/actions/runs/51574231457) passed on commit `d6a3f86` (both jobs `success`; one Node.js 20 deprecation annotation for `actions/checkout@v4`). `node:sqlite` is experimental and prints a warning.
- **Market context.** The product serves time-based PAYGo devices that use OpenPAYGO Token. The MVP demo device is a solar home system.
- **Not yet done.** The 90-second demo video (Step 7) and the DoraHacks submission (Step 8) are still pending.

## What is mocked (the device)

The "device" is a server-side simulator in `packages/sdk/src/simulator.ts` that runs the official `Meter` decoder from `openpayg-token-node@1.0.0`. It is labelled "Simulated hardware — official OpenPAYGO decoder. Not a real device." on every screen. It keeps accepted tokens in SQLite, rebuilds the Meter from the device key, starting code and start count, and replays accepted tokens in order. It never returns or logs the device key. It does not model firmware, radio links, tamper hardware, battery state or real-time clocks beyond the library's Meter.

The hosted one-button demo uses server-side testnet keys for the operator and demo customer instead of browser wallets. The pipeline, transactions, tokens and simulator are real testnet actions; the customer and operator signing happens on the server.

## Device keys

Each device has a 16-byte OpenPAYGO key. The starting code is derived from the key with `generateStartingCode(key)` at device creation. The contract stores only `device_hash` (SHA-256 of the device serial). Device keys live off-chain in `devices.device_key_hex` in SQLite and in server memory for the simulator. They are never returned by an API, never put in a page or log, never put on-chain and never committed. The demo creates a fresh test key per device/lease. A live deployment would need a KMS or HSM with per-operator access; the demo makes no security claim about key storage. See [`docs/security.md`](docs/security.md).

## Stretch status

All stretch features are **not built**:

| Stretch | Status |
|---|---|
| S1 Counter-sync token (999) | Not built |
| S2 Payment watcher | Not built |
| S3 Operator portfolio view | Not built |
| S4 Hardware adapter notes | Not built |

Only MVP features are implemented. There is no testnet proof for any stretch feature, so none is marked built.

## Security

The trust model, threat notes, key handling, contract guarantees and known limits are in [`docs/security.md`](docs/security.md). Summary: `pay` sends testnet USDC directly from the lease customer to the lease operator; the contract holds no funds; the owner can only pause; the contract checks credit, status, parity and count order; the device checks token digits; the demo uses testnet keys and test device keys only; no audit or production security claim is made.

## Docs

- [`docs/evidence.md`](docs/evidence.md) — testnet transaction hashes, links, token digits, simulator results, negative checks, hosted smoke test and checks.
- [`docs/interop.md`](docs/interop.md) — OpenPAYGO library versions, Node version, 80-vector result, lifecycle scenario, parity findings and Python cross-check.
- [`docs/security.md`](docs/security.md) — security and trust model.
- [`docs/spikes.md`](docs/spikes.md) — S1–S4 spike results, gates and limits.
- [`ARCHITECTURE.md`](ARCHITECTURE.md) and [`PRD.md`](PRD.md) — architecture and product requirements.

## License

Mwanga code is released under the [MIT License](LICENSE). Copyright (c) 2026 Mwanga contributors.

The web app bundles Bricolage Grotesque and Instrument Sans under the SIL Open Font License; the license files are in `apps/web/app/fonts/`.

OpenPAYGO libraries and test vectors are Apache-2.0. The source, upstream commit and Apache-2.0 notice for the vendored `sample_tokens.json` corpus are preserved in [`packages/sdk/src/vectors/NOTICE`](packages/sdk/src/vectors/NOTICE). `openpayg-token-node@1.0.0` is used as a dependency under Apache-2.0 and is not vendored in this repository.
