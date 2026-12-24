# mwanga

Mwanga ("light" in Swahili) is PAYGo lease software on Stellar for solar home systems and other energy devices.

**Testnet only — test funds only. Testnet USDC has no value.**

## Status

Step 4 web app is built on `packages/sdk` and the deployed `mwanga-lease` testnet contract (`CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK`).

- Hosted one-button demo (no wallet): https://web-production-3ea42785.up.railway.app/demo
- Pages: `/` overview, `/demo` hosted pipeline, `/operator` operator console, `/pay/[leaseId]` customer pay page, `/simulator/[leaseId]` simulated device.
- The simulator is **simulated hardware — official OpenPAYGO decoder**; it is not a hardware test.
- The demo operator key is held by the server; a real operator runs its own server and key.
- Every money/token page shows: `Testnet — test funds only. Testnet USDC has no value.`
- Rate-limit paths (`busy`, `cooldown`, `daily_limit`, `low_funds`) are tested on a local production server; see `docs/evidence.md`.
- Browser wallet-signed `pay` on `/pay/[leaseId]` is tested with the Albedo web wallet via Stellar Wallets Kit (headless Chromium, lease #11); a browser extension wallet such as Freighter is not yet tested. See `docs/evidence.md`.

## Run locally

Requirements: Node `22.22.1`, Stellar CLI `30.0.1` and the repo's installed dependencies.

1. `npm install`
2. Copy `.env.example` to `.env` and set `OPERATOR_SECRET` and `DEMO_CUSTOMER_SECRET` for the deployed testnet operator and demo customer. Keep `.env` local; never commit secrets.
3. `npm run dev` then open `http://127.0.0.1:3000`.
4. Production check: `npm run build && npm run start`.

Hosted mode uses one Node process with a persistent disk: `HOSTED_DEMO=1`, `DATA_DIR=/data` and SQLite at `$DATA_DIR/mwanga.db`. Never run hosted SQLite on a serverless or ephemeral filesystem, and never set a deploy secret on the host.

## Checks

- `npm run typecheck` — SDK and web app typecheck.
- `npm run build` — SDK typecheck and Next.js production build.
- `npm run verify-tokens` — OpenPAYGO vectors and lifecycle check.

Step 2 testnet transaction evidence is in `docs/evidence.md`; spike results and gates are in `docs/spikes.md`. Architecture and product docs are in `ARCHITECTURE.md` and `PRD.md`.
