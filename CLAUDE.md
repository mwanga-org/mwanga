# CLAUDE.md — Agent instructions (Claude Code)

> This file mirrors `AGENTS.md`. Keep both in sync. If they differ, `AGENTS.md` is the source of truth.
> Read `ARCHITECTURE_ESSENTIALS.md` first, then use this file while working.

## Project

**Mwanga** is PAYGo lease software on Stellar for light and energy devices (solar home systems, solar water pumps, fridges, clean cookstoves, power banks, swap batteries, portable power stations; demo device = solar home system). The operator creates a lease. The customer pays 1, 3 or 7 days in USDC **directly to the operator**. A Soroban contract (`mwanga-lease`) records paid days, token days and every token. A token service issues **real 9-digit OpenPAYGO tokens** with `openpayg-token-node`. A device simulator runs the official OpenPAYGO `Meter`. When fully paid, the operator issues the ownership token (**998**, disable PAYGo) and the device stays on.
For PAYGo energy operators (mixed fleets), their customers (Stellar wallet + USDC) and device integrators.
Event: **Stellar Hacks: Full Orbit**. **Deadline: Dec 29, 2026, 20:00 UTC.** Today: Dec 21, 2026.
Target score: ~93/100 (Working 27, Innovation 24, Market fit 23, Code 19). Ties go to Working product. Only work in the submission period counts. Unverifiable claims count as not done.
Prior art (cite, do not hide): FRED Energy 2022 (USDC → PAYGO tokens on Stellar) and arkreen 2026 blog. Never say "first PAYGo on Stellar".

## Read before editing

1. `ARCHITECTURE_ESSENTIALS.md` (short outline)
2. `PRD.md` (scope, acceptance criteria, score moves, timeline)
3. `project_structure.md` (where files go)
4. `ARCHITECTURE.md` (section for your task)
5. `docs/spikes.md`, `docs/interop.md`, `docs/evidence.md` (what is already proven on testnet)

## Architecture in five lines

- **Contract `mwanga-lease`:** `create_lease`, `pay`, `issue_token`, `cancel_lease`, `set_paused`, views. Stores leases, paid days, token days, last token count, token records. **Holds no funds.** `pay` moves USDC customer → operator directly.
- **Token service (server):** `openpayg-token-node` 1.0.0. Days token = value `days`, `TOKEN_TYPE_ADD_TIME`, **even** count. Ownership token = value `998`, `TOKEN_TYPE_SET_TIME`, **odd** count. Count = `last_token_count + 1` or `+ 2`.
- **Simulator (server):** the library's `Meter` (official decoder) with the device key, starting code and start count. Replay → `used` (`-2`); bad token → `invalid` (`null`); 998 → `paygEnabled = false`. It is not hardware.
- **Web:** one Next.js app: `/`, `/demo` (hosted one-button run), `/operator`, `/pay/[id]`, `/simulator/[id]`. SQLite `data/mwanga.db`. `@mwanga/sdk` for contract calls, token wrapper, simulator wrapper, policy.
- **Asset:** primary = testnet USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` (7 dp). Fallback (S3 only) = labelled `TMUSDC`. Stretch only after MVP: counter sync 999, payment watcher, portfolio view, hardware notes.

## Commands (create these in build step 1)

```bash
npm run build:contracts     # stellar contract build
npm test                    # vitest + cargo test
npm run verify-tokens       # 80 official vectors + scenario + golden fixtures
npm run deploy              # contract + deployments/testnet.json (--test-dollar for fallback)
npm run fund                # XLM (Friendbot, testnet only) + demo customer USDC top-up
npm run seed                # demo 14-day lease + device (idempotent)
npm run doctor              # health checks; exit 1 on failure; --remote <url>
npm run demo                # starts web, prints URL (judges' one command)
npm run e2e                 # full testnet flow + negative checks + docs/evidence.md
npm run typecheck
npm run build
```

Run the smallest check that covers a change. Contract → `cd contracts && cargo test --workspace`. Token/simulator/policy → `npx vitest run <file>`. Token library or fixture change → `npm run verify-tokens` + token/simulator tests. Web → `npm run typecheck` (and `npm run build -w web` for routes). Run `npm run e2e` only when a flow is complete and before calling the MVP done.

## Hard rules

1. **The contract holds no funds.** No deposit, withdraw, vault or fee. The only token call is `pay`'s direct transfer from lease customer to lease operator. Never make the contract a receiver.
2. **The chain enforces credit and counter order.** `token_days <= paid_days <= total_days`. Days token = even count; ownership token = odd count; count = `last_token_count + 1` or `+ 2`.
3. **Real OpenPAYGO tokens only.** Generate and decode with `openpayg-token-node` 1.0.0. Never write your own token algorithm. Pass the 80 official vectors and the lifecycle scenario.
4. **The device is a simulator.** Use the library's `Meter`. Never call it hardware.
5. **Device keys stay off-chain and server-side.** No key on-chain (only `device_hash`), in an API response, in a page, in a log, in a doc or in the repo. Test keys only in the demo; production needs a KMS/HSM.
6. **Fail closed, atomically.** Wrong count → revert; service re-reads once and recomputes.
7. **MVP first.** No stretch work until all MVP criteria pass, `e2e` passes twice and the hosted demo works.
8. **Testnet only.** No mainnet, no real funds. Testnet keys live only in `.env` (gitignored).
9. **Be honest.** No mock called real. No "trustless", "audited", "mainnet ready", "production", "non-custodial", "hardware tested", "first PAYGo on Stellar". Label TMUSDC if used. The contract does not verify token digits; the device does.
10. **No secrets** in git, docs, logs or errors. Never print `DEPLOY_SECRET`, `OPERATOR_SECRET`, `DEMO_CUSTOMER_SECRET`, a device key or a signed XDR.
11. **Follow `project_structure.md`.** Ask before a new dependency, folder, service or asset.
12. **Do not weaken, skip, or mock around a failing check.** Fix the cause or ask.

## Fixed numbers

- Asset: testnet USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` (7 dp), issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`. Fallback: `TMUSDC`, labelled, `isTestDollar: true`.
- Demo lease: 14 days × 0.50 USDC/day (5,000,000 raw) = 7.00 USDC. Payment sizes 1, 3, 7 days (contract 1..=7). Price/day 1 raw .. 100,000,000,000 raw. Total days 1..=365. Days per token 1..=995. Start count 0..=1,000,000 (demo 0).
- Ownership value 998. Token digits 9 (numeric 0..=999,999,999; display zero-padded). Device hash = SHA-256(serial), 32 bytes, non-zero.
- Demo customer float: target 50 USDC, warn < 14, one run = 7.00. Operator ≥ 5 XLM. Hosted demo: 1 run at a time, 30 s cooldown, `DEMO_DAILY_RUNS=20`.
- Versions: `soroban-sdk = 30.0.0`, Stellar CLI `30.0.1`, `@stellar/stellar-sdk = 17.4.0`, Node `22.18+` (pin exact; test Node 24 in S1), `openpayg-token-node = 1.0.0`. Do not upgrade.

## Contract rules (Rust)

- One crate `contracts/lease` (`mwanga-lease`). Roles: `owner` (admin, `set_paused` only), `operator` (per lease), `customer` (payer). Explicit actor args + `require_auth()` + equality checks (`NotOperator`, `NotCustomer`).
- `create_lease`: not paused; price `1..=MAX_PRICE_PER_DAY7`; total days `1..=365`; start count `<= 1_000_000`; non-zero `device_hash`; `last_token_count = start_count`; Active; add to both index lists; emit `lease_created`.
- `pay`: not paused; Active; `1 <= days <= 7`; `paid_days + days <= total_days` (`ExceedsLease`); `amount7 = price_per_day7 * days` (checked); `usdc.transfer(customer, operator, amount7)`; `paid_days += days`; emit `payment_recorded`.
- `issue_token`: not paused; Active; operator auth + equality; `token <= 999_999_999`; `count == last_token_count + 1 || + 2`.
  - `Days`: `1 <= days <= 995`; even count; `token_days + days <= paid_days` (`CreditExceeded`); `token_days += days`; value = days.
  - `Ownership`: `days == 0`; odd count; `paid_days == total_days` (`NotFullyPaid`); value = 998; status = Owned.
  - `token_seq += 1`; `last_token_count = count`; store `TokenRecord`; emit `token_issued` (+ `lease_owned`); return seq.
- `cancel_lease`: operator auth + equality; Active; `paid_days == 0` (`LeaseHasPayments`); Cancelled; emit `lease_cancelled`. Allowed while paused.
- `set_paused`: `config.owner.require_auth()`; blocks create/pay/issue; cancel + views work; emit `paused_changed`.
- `checked_mul` / `checked_add`; `Error` enum; no `panic!` on user input; extend TTL on writes.
- Tests use the real test token contract (`env.register_stellar_asset_contract_v2`). Cover every rule and auth path, counter sequences from start 0/1/2, contract USDC balance 0, `token_days <= paid_days <= total_days`.
- **Never add a token-digit check to the contract.** No device key on-chain.

## Token service and simulator rules (TS)

- `generateDaysToken(device, currentCount, days)` → `new Server({ key: keyFromHex(device.keyHex), startingCode: device.startingCode, startingCount: currentCount }).generateTokenForValue(days, constants.TOKEN_TYPE_ADD_TIME)` → `{ token, count: server.count }`.
- `generateOwnershipToken(device, currentCount)` → same with `constants.PAYG_DISABLE_VALUE` and `constants.TOKEN_TYPE_SET_TIME`.
- Use `constants.*`; never hardcode token type numbers. Token is a 9-character string (`/^\d{9}$/`). The wrapper keeps no counter: `currentCount` always comes from the chain. Never log key or token.
- `startingCodeFor(keyHex)` uses `generateStartingCode(keyFromHex(keyHex))` (store as 9-digit string). `deviceHash(serial)` = SHA-256(serial), 32 bytes.
- `createSimulator(device)` → `new Meter({ key: keyFromHex(device.keyHex), startingCode: device.startingCode, startingCount: device.startCount })` (default waiting period). `enterToken` → `meter.enterToken(token)`: `-2` used, `null` invalid, `count !== null` accepted.
- `simulatorView(meter, result)` → `paygEnabled`, `lastCount`, `daysLeft` (max 0, 2 dp), `usedCounts`, `result`, `value`, `count`, `type`. **No key field.**
- Server keeps one live `Meter` per device. Rebuild after restart by replaying `devices.entered_tokens` in order. Store only accepted tokens.
- Golden fixtures (`token.golden.json`) are generated by the library in S1. Never type token strings by hand.
- `verify-tokens.ts` runs the 80 vectors, the lifecycle scenario and the fixtures. A failure is a stop-and-ask event.

## Web, API and demo rules

- Every money/token page: **"Testnet — test funds only. [Asset label] has no value."** Every simulator screen: **"Simulated hardware — official OpenPAYGO decoder."**
- Show tokens as the exact 9 digits in monospace. Plain-word errors ("old token: this code was already used").
- `/operator` and the issue API use the server operator key (`OPERATOR_SECRET`) for the demo; label it ("Demo operator key is held by the server"). The customer's `pay` is signed in the browser (Stellar Wallets Kit). The server never signs for a real customer. `DEMO_CUSTOMER_SECRET` is only for the hosted `/demo` run.
- `POST /api/leases/[id]/issue`: read the lease from the chain first. `days` kind: `credit = paid_days - token_days` (refuse 0; refuse > 995). `ownership` kind: Active + `paid_days == total_days`. Generate → simulate → on `InvalidTokenCount`/`CreditExceeded`/`NotFullyPaid` re-read once → sign, send, poll → return `{ seq, kind, value, count, token, txHash }`. One in-process lock per lease.
- `/api/demo/run`: lock, 30 s cooldown, `DEMO_DAILY_RUNS`, low-funds check (demo customer ≥ 7.00, operator ≥ 1 XLM); fresh device + 14-day lease per run; the 9 steps in `ARCHITECTURE.md` §6.4; return `202` and poll `/api/demo/state`.
- API routes are thin: zod → SDK/lib → JSON. No contract rule lives only in a route. Never return a key, a signed XDR or an env secret.
- Read-only pages work with no wallet. `/demo` needs no wallet.
- Hosting: one Node process with a persistent disk. **No serverless host with ephemeral disk.** `HOSTED_DEMO=1` enables the button. No `DEPLOY_SECRET` on the host.
- Clear messages for rate limits and low funds ("demo paused: low test funds").

## Spikes, asset and reset rules

- Run **S1** first: library on the pinned Node, 80 vectors + scenario, parity/count/998 confirmed, Python cross-check. Record in `docs/interop.md`. If tokens do not interoperate, stop.
- **S2:** real `pay` with the testnet USDC SAC (nested token auth). If auth assembly fails, fix the SDK flow; no contract change.
- **S3:** primary = testnet USDC. If it cannot be sourced repeatably, use `TMUSDC` (`deploy --test-dollar`, label everywhere, `isTestDollar: true`). Record the exact recipe in `docs/spikes.md`.
- After a Stellar reset: `deploy → fund → seed → doctor → e2e`; update deployments, host, README links, video.
- Keep the demo customer ≥ 7.00 USDC (warn < 14). `fund` recycles USDC from operator to demo customer.
- Never use mainnet keys or funds.

## Build order (with gates)

0. Read docs; write the spike plan in `docs/spikes.md`.
1. **Day-1 spikes S1–S4** (`ARCHITECTURE.md` §14). Gate: S1 (token interop) and S2 (real USDC `pay` on testnet) proven; token strings + counts + a tx hash in `docs/spikes.md`; asset decision recorded. **If S1 or S2 fails, stop and ask the human.**
2. Contract + tests + deploy + scripted pay/issue. Gate: `cargo test` green; scripted pay → issue → simulator accept on testnet.
3. SDK + `verify-tokens` + golden fixtures. Gate: `npm run verify-tokens` and SDK tests green.
4. Web: operator console, pay page, simulator, `/demo` hosted run, rate limits, host deploy. Gate: browser flow on testnet; hosted demo with no wallet and tx links.
5. Scripts + `doctor` + `e2e` + CI + verified contract (if supported). Gate: fresh clone → `npm run demo`; `doctor` passes.
6. `e2e` twice + evidence + interop doc + README + security note. Gate: checklist complete.
7. Rehearsals + 90-second video + stretch only if green.
8. Buffer; submit before Dec 29, 20:00 UTC.

## Stop and ask the human when

- S1 or S2 fails inside the timebox.
- A fixed number, contract interface, token rule, asset, demo lease or cap would change.
- A new dependency, service, API key, signup faucet or paid API is needed.
- The request goes beyond MVP, to mainnet, or to real funds.
- A test fails and the only way forward is to weaken an assertion.
- Anything in `ARCHITECTURE.md` is unclear in a way that affects funds, auth, token issuance or the trust model.

## Score moves to protect

- Day-1 interop + transfer spike (2 h each), not day 3.
- Official library + 80 vectors + Python cross-check (`verify-tokens`, `docs/interop.md`).
- No float, no escrow, no bridge: pay goes customer → operator directly.
- Hosted one-button demo (`/demo`), one-command local demo, `doctor`, `e2e` twice.
- Official-decoder simulator with replay rejection and waiting period.
- Counter parity and count jump enforced on-chain.
- Prior art disclosed; claim only what is new. Market numbers with sources; honest caps.
- Golden fixtures, verified contract, CI, security note. Do not trade Working product points for extra features.

## Recording work

- Append real testnet proofs to `docs/evidence.md` (date, flow, lease id, tx hash, link, token string, count, simulator result, what it proves). Never invent hashes, links or token strings.
- Record spike commands + output in `docs/spikes.md`; token interop details in `docs/interop.md`; trust model in `docs/security.md`.
- Update `README.md` when "what works" changes.
- Changed this file? Change `AGENTS.md` too (and the reverse).

## Never do

- No funds in the contract, no withdraw path, no payment to anyone but the lease operator.
- No non-customer payments, no non-operator tokens, no admin tokens.
- No custom token format, no copied OpenPAYGO algorithm, no hand-typed token fixtures.
- No device key on-chain, in an API response, in a page, in a log, in a doc or in the repo.
- No "hardware tested", "first PAYGo on Stellar", "trustless", "audited", "mainnet ready", "production", "non-custodial".
- No mainnet, real funds, second asset, fees, points or a token.
- No Postgres, Redis, Docker, queues, cloud functions, or serverless-hosted SQLite.
- No committing `.env`, keys, `data/`, `node_modules/`, `.next/`, `target/`.
- No hiding testnet limits, device-key custody, simulator limits, prior art, or unfinished stretch work.
- No removing a limitation from a doc; add a note instead.

## Definition of done (MVP)

- `cargo test`, `npm test`, `npm run typecheck`, `npm run build` pass. CI green.
- `npm run verify-tokens` passes (80 vectors + scenario + golden fixtures).
- `scripts/e2e.ts` passes twice: pay, issue, simulator, replay rejected, ownership 998, wrong count, overpay, non-operator, non-customer; hashes and tokens in `docs/evidence.md`.
- `npm run doctor` passes locally and with `--remote <url>` on the host. Hosted `/demo` runs a full flow with one click and Stellar Expert links.
- README has contract ID, asset, verified link (if any), 5+ tx links + tokens, interop note, prior art, trust model, honest limits. Stretch features are marked "not built" unless they work on testnet.
