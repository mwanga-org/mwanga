# mwanga

Mwanga ("light" in Swahili) is PAYGo lease software on Stellar for solar home systems and other energy devices.

**Testnet only — test funds only. Testnet USDC has no value.**

## Status

Step 5 scripts and CI are built on `packages/sdk`, the deployed `mwanga-lease` testnet contract (`CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK`) and the Step 4 web app.

- Hosted one-button demo (no wallet): https://web-production-3ea42785.up.railway.app/demo
- Pages: `/` overview, `/demo` hosted pipeline, `/operator` operator console, `/pay/[leaseId]` customer pay page, `/simulator/[leaseId]` simulated device.
- Scripts: `npm run fund` (Friendbot XLM, USDC top-up from the operator to the demo customer, or S3 recipe fallback), `npm run seed` (idempotent demo 14-day lease + device), `npm run doctor` (local checks; `--remote <url>` checks hosted `/api/health`), `npm run e2e` (fresh testnet leases/devices, simulator, negative checks and evidence), `npm run demo` (builds if needed and starts the web app).
- `npm run e2e` passed twice in a row on testnet: leases `#13`/`#14` and `#15`/`#16`; `fund` recycled the 7.00 USDC back to the demo customer after each run (demo customer `50.00` USDC). Hashes, tokens, counts and simulator results are in `docs/evidence.md`.
- `npm run doctor` passes locally (10 checks) and with `--remote` against the hosted URL (11 checks).
- CI workflow `.github/workflows/ci.yml` runs `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test --workspace`, `npm ci`, `npm run typecheck`, `npm test`, `npm run verify-tokens` and `npm run build` with no secrets. The same commands pass locally; a GitHub Actions run has not yet been observed.
- Contract verification: `stellar contract verify` is not supported by the pinned Stellar CLI `30.0.1` (`error: unrecognized subcommand 'verify'`). No source/WASM verification claim is made; deployment and read-only `get_config()` / balance checks are used instead.
- The simulator is **simulated hardware — official OpenPAYGO decoder**; it is not a hardware test.
- The demo operator key is held by the server; a real operator runs its own server and key.
- Every money/token page shows: `Testnet — test funds only. Testnet USDC has no value.`
- Rate-limit paths (`busy`, `cooldown`, `daily_limit`, `low_funds`) are tested on a local production server; see `docs/evidence.md`.
- Browser wallet-signed `pay` on `/pay/[leaseId]` is tested with the Albedo web wallet via Stellar Wallets Kit (headless Chromium, lease #11); a browser extension wallet such as Freighter is not yet tested. See `docs/evidence.md`.

## Run locally

Requirements: Node `22.22.1`, Stellar CLI `30.0.1` and the repo's installed dependencies.

1. `npm install`
2. Optional for server-signed testnet runs: copy `.env.example` to `.env` and set `OPERATOR_SECRET` and `DEMO_CUSTOMER_SECRET` for the deployed testnet operator and demo customer. Keep `.env` local; never commit secrets. Without keys, `npm run demo` still starts the read-only pages and `/api/health` reports that secrets are not configured; one-click demo runs need the keys (the hosted demo has them).
3. Judges' one command: `npm run demo` — builds if needed, starts the production app on `http://127.0.0.1:3000`, prints the URL and stops on Ctrl+C. Set `PORT` to use another port (the launch URL uses `127.0.0.1`). A clean copy with no `.env`, `.next` or `data` builds and starts this way.
4. Other local commands: `npm run dev` (dev server on `127.0.0.1:3000`); `npm run build && npm run start` (production check).
5. Testnet operations from the operator machine: `npm run fund` → `npm run seed` → `npm run doctor`; hosted check: `npm run doctor -- --remote <url>`; full testnet flow: `npm run e2e`.

Hosted mode uses one Node process with a persistent disk: `HOSTED_DEMO=1`, `DATA_DIR=/data` and SQLite at `$DATA_DIR/mwanga.db`. Never run hosted SQLite on a serverless or ephemeral filesystem, and never set a deploy secret on the host.

## Checks

- `npm run typecheck` — SDK and web app typecheck.
- `npm run build` — SDK typecheck and Next.js production build.
- `npm test` — SDK vitest suite plus contract tests.
- `npm run verify-tokens` — OpenPAYGO 80 vectors, lifecycle scenario and golden fixtures.
- `cd contracts && cargo fmt --check && cargo clippy -- -D warnings && cargo test --workspace` — contract formatting, lints and 25 unit tests.
- `npm run doctor` and `npm run doctor -- --remote <url>` — local and hosted health checks.
- `npm run e2e` — full testnet flow and negative checks (needs testnet keys and demo USDC; appends evidence).

Step 2 testnet transaction evidence is in `docs/evidence.md`; spike results and gates are in `docs/spikes.md`. Architecture and product docs are in `ARCHITECTURE.md` and `PRD.md`.
