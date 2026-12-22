# Mwanga — Architecture Essentials (short outline)

> Read this first. Full detail lives in `ARCHITECTURE.md`. If this file and `ARCHITECTURE.md` disagree, `ARCHITECTURE.md` wins; tell the human.

## 1. What we build

- **Mwanga:** PAYGo lease software on Stellar for light and energy devices (solar home systems, solar water pumps, fridges, clean cookstoves, power banks, swap batteries, portable power stations). The operator creates a lease. The customer pays 1, 3 or 7 days in USDC directly to the operator. A Soroban contract records paid days and tokens. The token service issues **real 9-digit OpenPAYGO tokens**. The device simulator runs the **official OpenPAYGO decoder**. When fully paid, the operator issues the ownership token (998) and PAYGo turns off for good. The demo device is a solar home system; the code is the same for any OpenPAYGO device on time-based credit.
- **For:** PAYGo energy operators (mixed fleets), their customers (Stellar wallet + USDC), device integrators.
- **MVP:** one Rust contract (`mwanga-lease`) + `@mwanga/sdk` (contract clients, token service wrapper, simulator wrapper, pure policy) + one Next.js app (operator console, pay page, simulator, hosted one-button demo) + scripts. Testnet only.
- **Deadline:** Dec 29, 2026, 20:00 UTC. Today: Dec 21, 2026.
- **Target score:** ~93/100 (Working 27, Innovation 24, Market fit 23, Code 19).

## 2. Non-negotiable decisions

- **No funds at rest.** The contract holds no USDC. The only token call is `pay`: customer → operator directly. No vault, no float, no escrow, no bridge.
- **Real standard tokens only.** Use `openpayg-token-node` 1.0.0 (Apache-2.0). It must pass the **80 official test vectors** and the library's lifecycle scenario. Never make up a code format.
- **The chain enforces credit and counter order.** `token_days <= paid_days <= total_days`. Token count follows the library rule: **days token = even count, ownership token = odd count, count = last + 1 or last + 2**.
- **The device is a simulator.** It runs the library's `Meter` (the official decoder). Never call it hardware.
- **Device keys stay off-chain.** The contract stores only `device_hash`. Keys live in the operator's server (test keys in the demo). Never put a key on-chain, in an API response or in a log.
- **Asset:** primary = Stellar testnet USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` (7 dp). Fallback (spike S3) = clearly-labelled team test dollar `TMUSDC`. Fixed in the contract at deploy.
- **Stretch only after MVP is green:** counter-sync token (999), payment watcher, operator portfolio view, hardware adapter notes.
- **Versions pinned:** `soroban-sdk` 30.0.0, Stellar CLI 30.0.1, `@stellar/stellar-sdk` 17.4.0, Node 22.18+ (pin exact; test Node 24 in S1), `openpayg-token-node` 1.0.0.

## 3. Contract (`contracts/lease`, crate `mwanga-lease`)

Storage: `Config { owner, usdc, paused }`, `Lease(id)`, `Token(lease_id, seq)`, `OperatorLeases(operator)`, `CustomerLeases(customer)`, `NextLeaseId`.

`Lease { id, operator, customer, device_hash, price_per_day7, total_days, paid_days, token_days, start_count, last_token_count, token_seq, status, created_at }`.
`Status = Active | Owned | Cancelled`. `TokenKind = Days | Ownership`.
`TokenRecord { lease_id, seq, kind, value, count, token, issued_at }`.

```rust
__constructor(owner: Address, usdc: Address)
set_paused(paused: bool)                                        // owner only
create_lease(operator, customer, device_hash, price_per_day7, total_days, start_count) -> u64
pay(customer, lease_id, days) -> i128                           // customer only
issue_token(operator, lease_id, kind, days, count, token) -> u32 // operator only
cancel_lease(operator, lease_id)                                // operator only
get_config() -> Config
get_lease(lease_id) -> Lease
get_token(lease_id, seq) -> TokenRecord
list_tokens(lease_id) -> Vec<TokenRecord>
list_operator_leases(operator) -> Vec<u64>
list_customer_leases(customer) -> Vec<u64>
lease_count() -> u64
```

- **`pay`:** Active lease; customer auth + equality; `1 <= days <= 7`; `paid_days + days <= total_days`; `amount7 = price_per_day7 × days`; `usdc.transfer(customer → operator, amount7)`; `paid_days += days`; emit `payment_recorded`.
- **`issue_token`:** Active lease; operator auth + equality; `token <= 999_999_999`; `count == last_token_count + 1 || + 2`.
  - `Days`: `1 <= days <= 995`; even count; `token_days + days <= paid_days`; value = days; `token_days += days`.
  - `Ownership`: `days == 0`; odd count; `paid_days == total_days`; value = 998; status = Owned.
  - Then `token_seq += 1`, `last_token_count = count`, store TokenRecord, emit `token_issued` (+ `lease_owned` for Ownership).
- **`cancel_lease`:** Active lease; operator only; `paid_days == 0`; status = Cancelled.
- **`set_paused`:** blocks `create_lease`, `pay`, `issue_token`. `cancel_lease` and views still work.
- Events: `lease_created`, `payment_recorded`, `token_issued`, `lease_owned`, `lease_cancelled`, `paused_changed`.
- Errors: `NotOwner`, `NotOperator`, `NotCustomer`, `Paused`, `LeaseNotFound`, `LeaseNotActive`, `LeaseHasPayments`, `InvalidDays`, `ExceedsLease`, `InvalidTotalDays`, `InvalidPrice`, `InvalidStartCount`, `InvalidDevice`, `CreditExceeded`, `InvalidTokenCount`, `InvalidToken`, `NotFullyPaid`, `MathOverflow`.

## 4. Token rules (exact)

| Rule | Value |
|---|---|
| Token digits | 9 (numeric 0..=999,999,999; display zero-padded) |
| Days token | value `days` (1..=995); **Add Time** mode (`TOKEN_TYPE_ADD_TIME`); **even** count |
| Ownership token | value `998` (OpenPAYGO disable PAYGo); **Set Time** mode (`TOKEN_TYPE_SET_TIME`); **odd** count |
| Count jump | `count = last_token_count + 1` or `+ 2` (library rule: same type +2, type switch +1) |
| Start count | `start_count` 0..=1,000,000 (demo 0). Device `Meter` uses the same value. |
| Starting code | derived from the device key (`generateStartingCode(key)`, 9 digits) |
| Device key | 16 bytes (32 hex chars); test key in demo; never on-chain, never in an API response, never in logs |
| Device identity | `device_hash` = SHA-256(device serial), 32 bytes; non-zero |
| Library call (days) | `new Server({ key, startingCode, startingCount: lease.last_token_count }).generateTokenForValue(days, constants.TOKEN_TYPE_ADD_TIME)` |
| Library call (ownership) | `...generateTokenForValue(constants.PAYG_DISABLE_VALUE, constants.TOKEN_TYPE_SET_TIME)` |

The service reads `last_token_count` from the chain, computes `{ token, newCount }`, and sends `issue_token(..., count = newCount, token = Number(token))`. If the read was stale, the contract rejects the count (`InvalidTokenCount`) and the service recomputes.

## 5. Flows

1. **Create lease (operator):** console → `POST /api/leases` → device row (fresh key, starting code, start_count) → `create_lease` → lease Active.
2. **Pay (customer):** `/pay/[id]` → wallet signs `pay(customer, lease_id, days)` → USDC customer → operator → `payment_recorded`.
3. **Issue (operator server):** `POST /api/leases/[id]/issue {kind:"days"}` → credit = `paid_days − token_days` → new token → `issue_token` → token digits in DB and on-chain.
4. **Enter token (simulator):** rebuild `Meter` from device config, replay `entered_tokens`, call `meter.enterToken(token)`. The Meter checks the count, used counts, waiting period and PAYGo state. Show value, count, type, days left, PAYGo on/off.
5. **Payoff:** second payment makes `paid_days == total_days` → days token, then ownership token (998) → status Owned → simulator shows PAYGo disabled.
6. **Hosted demo (`/demo`):** server demo customer + server operator run steps 1–5 on a fresh 14-day lease in one click. Lock, 30 s cooldown, `DEMO_DAILY_RUNS=20`.

## 6. Off-chain

- One Next.js app: `/`, `/demo`, `/operator`, `/pay/[leaseId]`, `/simulator/[leaseId]`. API routes: `/api/health`, `/api/demo/state`, `/api/demo/run`, `/api/leases`, `/api/leases/[id]`, `/api/leases/[id]/issue`, `/api/leases/[id]/sim`, `/api/leases/[id]/sim/enter`.
- SQLite `data/mwanga.db`: `leases`, `devices` (holds the test device key — secret, server-only), `demo_runs`, `kv`. Amounts as decimal strings.
- `@mwanga/sdk`: contract clients, token service (`generateDaysToken`, `generateOwnershipToken`), simulator (`createSimulator`, `enterToken`), pure decisions (credit, count check, render helpers), event decode, types. No DB, no UI, no secrets.
- Server-only: `OPERATOR_SECRET`, `DEMO_CUSTOMER_SECRET`, device keys, SQLite. Never import into client components.
- Addresses in `deployments/testnet.json` (no secrets). Env secrets only in `.env` (gitignored).

## 7. Fixed numbers

| Rule | Value |
|---|---|
| Demo lease | 14 days × 0.50 USDC/day (5,000,000 raw) = 7.00 USDC |
| Payment sizes | 1, 3, 7 days (contract 1..=7) |
| Price per day | 1 raw .. 10,000 USDC (100,000,000,000 raw) |
| Total days | 1..=365 |
| Days per token | 1..=995 |
| Start count | 0..=1,000,000 (demo 0) |
| Ownership value | 998 |
| Demo customer float | target 50 USDC; warn < 14; one run = 7.00 |
| Operator XLM | ≥ 5 XLM |
| Hosted demo | 1 run at a time; 30 s cooldown; `DEMO_DAILY_RUNS=20` |
| E2E | must pass twice in a row |

## 8. Commands (target)

```
npm run build:contracts   npm run deploy     npm run fund
npm run seed              npm run doctor     npm run demo
npm run e2e               npm run verify-tokens
npm test                  npm run typecheck  npm run build
```

## 9. Spikes and gates

- **Day 1, S1 (2 h):** `openpayg-token-node` on the pinned Node: its 80 vectors + scenario; generate a days token and a 998 token; confirm parity, count jumps, start count 0, 998 semantics. Record in `docs/interop.md`. Fallback: OpenPAYGO-python or OpenPAYGO-js. If tokens do not interoperate, **stop and ask**.
- **Day 1, S2 (2 h):** real `pay` with the testnet USDC SAC on a deployed contract (customer auth, customer → operator). Fallback: fix SDK auth assembly; no contract change.
- **Day 1, S3 (2 h):** source of testnet USDC (faucet, DEX swap, top-up). Record the recipe. Fallback: `TMUSDC` test dollar, labelled.
- **Gate end of day 2:** scripted pay → issue → simulator accept on testnet, with tx hash and token digits in `docs/spikes.md`.
- **Stretch gate:** all MVP criteria + `e2e` twice + hosted demo works.

## 10. Score moves (keep them in the build)

- Day-1 interop + transfer spike (2 h each), not day 3.
- Official library + 80 vectors + Python cross-check (`npm run verify-tokens`, `docs/interop.md`).
- No float, no escrow, no bridge: direct customer → operator payment.
- Hosted one-button demo (`/demo`), one-command local demo, `doctor`, `e2e` twice.
- Official-decoder simulator with replay rejection and waiting period.
- Counter parity and count jump enforced on-chain.
- Prior art disclosed (FRED Energy 2022, arkreen 2026); claim only what is new.
- Market numbers with sources; honest caps.
- Golden fixtures, verified contract, CI, security note.

## 11. Never do

- Never let the contract hold funds or add a withdraw path.
- Never let non-customers pay, non-operators issue tokens, or the admin issue tokens.
- Never add a token format other than OpenPAYGO; never claim tokens are ours.
- Never put a device key on-chain, in an API response, in a log, in a doc or in the repo.
- Never call the simulator hardware. Never claim "first PAYGo on Stellar".
- Never claim "trustless", "audited", "mainnet ready", "non-custodial".
- Never add mainnet, real funds, a second asset, fees, points or a token.
- Never skip, weaken or mock around a failing check.
- Never start stretch work while any MVP acceptance criterion fails.

## 12. Definition of done (MVP)

- `cargo test`, `npm test`, `npm run typecheck`, `npm run build` pass. CI green.
- `npm run verify-tokens` passes (80 official vectors + scenario + golden fixtures).
- `scripts/e2e.ts` passes twice: pay, issue, simulator, replay rejected, ownership 998, wrong count, overpay, non-operator, non-customer. Links and token digits in `docs/evidence.md`.
- `npm run doctor` passes locally and with `--remote <url>` on the host.
- Hosted `/demo` runs the full flow with one click and Stellar Expert links; `/operator`, `/pay/[id]` and `/simulator/[id]` work.
- README has the contract ID, asset, verified link (if any), 5+ tx links, interop note, prior art, trust model and honest limits.
