# AGENTS.md — Working agreement for coding agents

This file tells any coding agent how to work in the **Mwanga** repo. Read it fully before you edit code.

## 0. Read order

1. `ARCHITECTURE_ESSENTIALS.md` — short outline, must-know decisions.
2. `PRD.md` — what we build, for whom, acceptance criteria, score moves, timeline.
3. `project_structure.md` — where files go.
4. `ARCHITECTURE.md` — full design. Read the section for the task at hand.
5. `docs/spikes.md`, `docs/interop.md`, `docs/evidence.md` — what is already proven on testnet.

If two docs disagree, follow `ARCHITECTURE.md` and tell the human.

## 1. Project in one minute

- **Mwanga** = PAYGo lease software on Stellar for light and energy devices (solar home systems, solar water pumps, fridges, clean cookstoves, power banks, swap batteries, portable power stations; demo device = solar home system). Operator creates a lease. Customer pays 1, 3 or 7 days in USDC **directly to the operator**. A Soroban contract (`mwanga-lease`) records paid days, token days and every token. A token service issues **real 9-digit OpenPAYGO tokens** with `openpayg-token-node`. A device simulator runs the official OpenPAYGO `Meter`. When fully paid, the operator issues the ownership token (**998**, disable PAYGo) and the device stays on.
- **Money:** `pay(customer, lease_id, days)` moves USDC customer → operator in one transfer. The contract holds no funds. No vault, no escrow, no float, no bridge.
- **Stack:** Rust/Soroban contract; `@mwanga/sdk` (contract clients, token wrapper, simulator wrapper, policy); one Next.js app (landing, `/demo`, `/operator`, `/pay/[id]`, `/simulator/[id]`); SQLite; one hosted Node process with a persistent disk.
- **Asset:** primary = Stellar testnet USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` (7 dp). Fallback (spike S3 only) = clearly-labelled team test dollar `TMUSDC`. Fixed in the contract at deploy.
- **Event:** Stellar Hacks: Full Orbit. **Deadline: Dec 29, 2026, 20:00 UTC.** Today: Dec 21, 2026.
- **Target score:** ~93/100 (Working 27, Innovation 24, Market fit 23, Code 19). Ties go to Working product. Only work in the submission period counts. Claims judges cannot confirm count as not done.
- **Prior art (cite, do not hide):** FRED Energy 2022 (USDC → PAYGO tokens on Stellar) and arkreen 2026 blog. Never say "first PAYGo on Stellar".

## 2. Golden rules

1. **The contract holds no funds.** Never add a deposit, a withdraw, a vault or a fee. The only token call is `pay`'s direct transfer from the lease customer to the lease operator.
2. **The chain enforces credit and counter order.** `token_days <= paid_days <= total_days`. Token count follows the library rule: **days = even count, ownership = odd count, count = `last_token_count + 1` or `+ 2`**. Never trust the server to keep the books straight.
3. **Real OpenPAYGO tokens only.** Generate and decode with `openpayg-token-node` 1.0.0. Never write your own token algorithm. The wrapper must pass the 80 official vectors and the lifecycle scenario.
4. **The device is a simulator.** Use the library's `Meter` (official decoder). Never call it hardware. Never claim hardware tests.
5. **Device keys stay off-chain and server-side.** No key on-chain, in an API response, in a page, in a log, in a doc or in the repo. `devices.device_key_hex` is a test key in the local SQLite file. Production needs a KMS/HSM; say so.
6. **Fail closed, atomically.** Any failed check reverts. No partial payment, no partial token. Wrong count → revert, service re-reads once.
7. **MVP first.** No stretch code (counter sync 999, payment watcher, portfolio view, hardware notes) until every MVP acceptance criterion passes, `e2e` passes twice and the hosted demo works.
8. **Testnet only.** No mainnet. No real funds.
9. **Be honest.** Never say "trustless", "audited", "mainnet ready", "production", "non-custodial", "hardware tested" or "first PAYGo on Stellar". The contract verifies credit, status, parity and count order; the device verifies the token digits. Label TMUSDC if the fallback is used.
10. **Small, verified steps.** One concern per change. Run the smallest check that proves the change works before moving on.
11. **Follow the structure.** Use `project_structure.md`. Ask before a new dependency, folder, service or asset.
12. **No secrets in git, logs, docs, errors or screenshots.** Never print `DEPLOY_SECRET`, `OPERATOR_SECRET`, `DEMO_CUSTOMER_SECRET`, a device key or a signed XDR.

## 3. Fixed numbers (do not change without asking)

| Item | Value |
|---|---|
| Asset (primary) | Testnet USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` (7 dp), issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` |
| Asset (fallback) | `TMUSDC` team test dollar, clearly labelled, `isTestDollar: true` |
| Demo lease | 14 days × 0.50 USDC/day (5,000,000 raw) = 7.00 USDC (70,000,000 raw) |
| Payment sizes | 1, 3, 7 days (contract accepts 1..=7) |
| Price per day | 1 raw .. 100,000,000,000 raw (10,000 USDC) |
| Total days | 1..=365 |
| Days per token | 1..=995 |
| Start count | 0..=1,000,000 (demo 0) |
| Ownership value | 998 (`constants.PAYG_DISABLE_VALUE`) |
| Token digits | 9 (numeric 0..=999,999,999; display zero-padded) |
| Count rule | days token: even count; ownership token: odd count; count = last + 1 or last + 2 |
| Token modes | days: `TOKEN_TYPE_ADD_TIME`; ownership: `TOKEN_TYPE_SET_TIME` with 998 |
| Device identity | `device_hash` = SHA-256(serial), 32 bytes, non-zero |
| Demo customer float | target 50 USDC; warn < 14; one run = 7.00 |
| Operator XLM | ≥ 5 XLM |
| Hosted demo | 1 run at a time; 30 s cooldown; `DEMO_DAILY_RUNS=20` |

Pinned versions: `soroban-sdk = 30.0.0`, Stellar CLI `30.0.1`, `@stellar/stellar-sdk = 17.4.0`, Node `22.18+` (pin one version in `.nvmrc`; test Node 24 in S1), `openpayg-token-node = 1.0.0`, `@stellar/stellar-sdk = 17.4.0`. Do not upgrade.

## 4. Commands (target; create them in Step 1 of the build)

```bash
npm install
npm run build:contracts      # stellar contract build
npm test                     # vitest (sdk) + cargo test
npm run verify-tokens        # 80 vectors + lifecycle scenario + golden fixtures
npm run deploy               # contract + deployments/testnet.json (--test-dollar for fallback)
npm run fund                 # XLM (Friendbot, testnet only) + demo customer USDC top-up
npm run seed                 # demo 14-day lease + device (idempotent)
npm run doctor               # health checks; exit 1 on failure; --remote <url>
npm run dev                  # web only
npm run demo                 # starts web, prints URL (judges' one command)
npm run e2e                  # full testnet flow + negative checks + evidence
npm run typecheck
npm run build
```

After changes, run only the smallest check that covers them:
- Contract change → `cd contracts && cargo test --workspace` (plus `stellar contract build` if the ABI changed).
- Token wrapper / simulator / policy → `npx vitest run <file>`.
- Token library or fixture change → `npm run verify-tokens` and the token + simulator tests.
- Web → `npm run typecheck` (and `npm run build -w web` when routes change).
- Issue flow / deploy / seed / env → `npm run doctor`, then `npm run e2e` when the flow is complete.

Do not run the full e2e for a typo fix. Do run it before calling the MVP done.

## 5. Build order and gates

| Step | Work | Gate to pass before next step |
|---|---|---|
| 0 | Read docs. Write the spike plan in `docs/spikes.md`. | — |
| 1 | **Day-1 spikes S1–S4 (ARCHITECTURE.md §14).** S1: library on pinned Node, 80 vectors + scenario, parity + count + 998 confirmed, Python cross-check. S2: real `pay` with testnet USDC SAC on testnet. S3: USDC source recipe (or TMUSDC decision). S4: hosting check. | S1 and S2 proven: token strings + counts + a tx hash in `docs/spikes.md`; asset decision recorded. **If S1 or S2 fails, stop and ask the human.** |
| 2 | `contracts/lease`: all functions, events, errors, rules; unit tests; deploy; scripted pay + issue on testnet. | `cargo test` covers auth, credit, count/parity, cancel, pause, views, invariant. Scripted pay → issue → simulator accept works on testnet. |
| 3 | `packages/sdk`: token wrapper, simulator wrapper, contract clients, policy; golden fixtures; vitest; `verify-tokens`. | `npm run verify-tokens` passes; SDK tests green. |
| 4 | `apps/web`: operator console, pay page, simulator page, `/demo` hosted run, rate limits; hosted deploy. | Full browser flow on testnet; hosted `/demo` runs with no wallet and shows tx links + tokens. |
| 5 | Scripts (`fund`, `seed`, `doctor`, `e2e`, `demo`), CI, `stellar contract verify` if supported. | Fresh clone → `npm run demo` works; `doctor` passes. |
| 6 | `e2e` twice; `docs/evidence.md`; `docs/interop.md`; README + `docs/security.md`; hosted smoke test on a clean browser. | Submission checklist in `PRD.md` §12 complete. |
| 7 | Two rehearsals; 90-second video; stretch only if everything is green. | Video done; stretch marked built or not built. |
| 8 | Buffer. Submit early. | Submitted before Dec 29, 20:00 UTC. |

## 6. Contract rules (Rust)

- One crate: `contracts/lease` (`mwanga-lease`). One deployed instance. `lease_id` starts at 1.
- Roles: `owner` (admin; `set_paused` only), `operator` (lease creator; receives payments; issues tokens), `customer` (pays). Explicit actor args + `require_auth()` + equality checks: `NotOperator`, `NotCustomer`.
- `create_lease`: not paused; validate price (`1..=MAX_PRICE_PER_DAY7`), total days (`1..=365`), start count (`<= 1_000_000`), non-zero `device_hash`; `last_token_count = start_count`; status Active; add to both index lists; emit `lease_created`.
- `pay`: not paused; Active; `1 <= days <= 7`; `paid_days + days <= total_days` (`ExceedsLease`); `amount7 = price_per_day7 * days` (checked); `usdc.transfer(customer, operator, amount7)`; `paid_days += days`; emit `payment_recorded`. **Never send USDC anywhere else. Never make the contract a receiver.**
- `issue_token`: not paused; Active; operator auth + equality; `token <= 999_999_999`; `count == last_token_count + 1 || count == last_token_count + 2`.
  - `Days`: `1 <= days <= 995`; **even** count; `token_days + days <= paid_days` (`CreditExceeded`); `token_days += days`; value = days.
  - `Ownership`: `days == 0`; **odd** count; `paid_days == total_days` (`NotFullyPaid`); value = 998; status = Owned.
  - `token_seq += 1`; `last_token_count = count`; store `TokenRecord(lease_id, seq, kind, value, count, token, now)`; emit `token_issued` (+ `lease_owned` for Ownership); return seq.
- `cancel_lease`: operator auth + equality; Active; `paid_days == 0` (`LeaseHasPayments`); status = Cancelled; emit `lease_cancelled`. Allowed while paused.
- `set_paused`: `config.owner.require_auth()`; blocks create, pay, issue; cancel and views still work; emit `paused_changed`.
- Use `checked_mul` / `checked_add` and the `Error` enum. No `panic!` for user input. Extend persistent TTL on writes.
- Typed events via `#[contractevent]` (names in `ARCHITECTURE.md` §4.8). Views: unknown lease → `LeaseNotFound`.
- Tests use the real test token contract (`env.register_stellar_asset_contract_v2`). Cover every rule and auth path, the counter sequences from start 0/1/2, the contract USDC balance staying 0, and `token_days <= paid_days <= total_days`.
- **Do not add a token-digit check to the contract.** The contract has no device key and must never have one.

## 7. Token service and simulator rules (TypeScript)

- `packages/sdk/src/token.ts`:
  - `generateDaysToken(device, currentCount, days)` → `new Server({ key: keyFromHex(device.keyHex), startingCode: device.startingCode, startingCount: currentCount }).generateTokenForValue(days, constants.TOKEN_TYPE_ADD_TIME)`; return `{ token, count: server.count }`.
  - `generateOwnershipToken(device, currentCount)` → same with `constants.PAYG_DISABLE_VALUE` and `constants.TOKEN_TYPE_SET_TIME`.
  - Use `constants.*`; never hardcode token type numbers. Token is a 9-character string; validate `/^\d{9}$/`.
  - `startingCodeFor(keyHex)` uses `generateStartingCode(keyFromHex(keyHex))` and stores a 9-digit string. `deviceHash(serial)` is SHA-256 of the UTF-8 serial, 32 bytes.
  - Never log the key or the token. Never keep a counter in the wrapper: `currentCount` always comes from the chain.
- `packages/sdk/src/simulator.ts`:
  - `createSimulator(device)` → `new Meter({ key: keyFromHex(device.keyHex), startingCode: device.startingCode, startingCount: device.startCount })` with the default waiting period.
  - `enterToken(meter, token)` → `meter.enterToken(token)`. `value === -2` = used; `value === null` = invalid; `count !== null` = accepted.
  - `simulatorView(meter, result)` returns `paygEnabled`, `lastCount`, `daysLeft` (max 0, 2 dp), `usedCounts`, `result`, `value`, `count`, `type`. **No key field.**
  - Server keeps one live `Meter` per device id. Rebuild after restart by replaying `devices.entered_tokens` in order. Store only accepted tokens.
- Golden fixtures (`token.golden.json`) are generated by the library in spike S1. Never type token strings by hand.
- `verify-tokens.ts` runs the 80 vectors, the lifecycle scenario and the fixtures. A failure is a stop-and-ask event.

## 8. Web, API and demo rules

- Every page with money or tokens says: **"Testnet — test funds only. [Asset label] has no value."** Asset label comes from `deployments/testnet.json` ("Testnet USDC" or "TMUSDC (test dollar)").
- Every simulator screen says **"Simulated hardware — official OpenPAYGO decoder."**
- Show tokens in a monospace block as the exact 9 digits. Show errors in plain words ("old token: this code was already used").
- `/operator` and the issue API use the server operator key (`OPERATOR_SECRET`) for the demo; label it ("Demo operator key is held by the server. A real operator runs its own server and key.").
- `POST /api/leases/[id]/issue`: read the lease from the chain first; `days` kind uses `credit = paid_days - token_days` (refuse 0; refuse > 995); `ownership` kind needs Active + `paid_days == total_days`. Generate → simulate → on `InvalidTokenCount`/`CreditExceeded`/`NotFullyPaid` re-read once → on success sign, send, poll → return `{ seq, kind, value, count, token, txHash }`. One in-process lock per lease.
- The customer's `pay` is signed in the browser with Stellar Wallets Kit. The server never signs for a real customer. The demo customer key is only for the hosted `/demo` run.
- `/api/demo/run`: lock (one run at a time), 30 s cooldown, `DEMO_DAILY_RUNS`, low-funds check (demo customer ≥ 7.00, operator ≥ 1 XLM); fresh device + 14-day lease per run; the 9 steps in `ARCHITECTURE.md` §6.4; return `202` and let the page poll `/api/demo/state`.
- API routes stay thin: zod parse → SDK/lib call → JSON. No contract rule lives only in a route. Never return a key, a signed XDR or an env secret.
- Read-only pages work with no wallet. `/demo` needs no wallet.
- Hosting: one Node process with a persistent disk. **Never put the SQLite app on a serverless host with an ephemeral filesystem.** `HOSTED_DEMO=1` enables the button. No `DEPLOY_SECRET` on the host.
- Low funds or rate limits return clear messages ("demo paused: low test funds").

## 9. Spikes, asset and reset rules

- **Always run spike S1 first.** It confirms the token library works on the pinned Node, the 80 vectors pass, and the parity/count rules match §4.7. Record results in `docs/interop.md`. If tokens do not interoperate, stop.
- **Spike S2** proves `pay` with the real testnet USDC SAC (nested token auth). If auth assembly fails, fix the SDK flow; do not change the contract design.
- **Spike S3** decides the asset. Primary = testnet USDC. If it cannot be sourced repeatably, use `TMUSDC` (`deploy --test-dollar`, label everywhere, `isTestDollar: true`). Record the exact recipe in `docs/spikes.md`.
- **Stellar testnet reset** wipes contracts and balances. Rebuild: `deploy → fund → seed → doctor → e2e`; update `deployments/testnet.json`, the host, README links and the video if links died.
- Keep the demo customer at ≥ 7.00 USDC (warn < 14). `fund` recycles USDC from the operator to the demo customer. If operator USDC is short, use the recipe from S3 and say so.
- Never use mainnet keys or funds, even "for a small test".

## 10. When to stop and ask the human

- S1 (token interop) or S2 (USDC payment) fails inside the timebox.
- Any need to change a fixed number, contract interface, token rule, asset, demo lease or cap.
- Any new dependency, external service, API key, signup faucet or paid API.
- Any request to go beyond MVP scope, to mainnet, or to real funds.
- A test fails and the only way forward is to weaken an assertion. **Do not skip, weaken, or mock around a failing check.**
- Anything in `ARCHITECTURE.md` is unclear in a way that affects funds, auth, token issuance or the trust model.

## 11. Score moves to protect

Keep these in the build; they are why this idea can score ~93:
- Day-1 interop + transfer spike (2 h each), not day 3.
- Real standard: official library + 80 vectors + Python cross-check (`verify-tokens`, `docs/interop.md`).
- No float, no escrow, no bridge: pay goes customer → operator directly.
- Hosted one-button demo (`/demo`), one-command local demo, `doctor`, `e2e` twice.
- Official-decoder simulator with replay rejection and waiting period.
- Counter parity and count jump enforced on-chain.
- Prior art disclosed (FRED Energy 2022, arkreen 2026); claim only what is new.
- Market numbers with sources; honest caps.
- Golden fixtures, verified contract, CI, security note.
- Do not trade Working product points for extra features.

## 12. Recording work

- Append testnet proofs to `docs/evidence.md`: date, flow, lease id, tx hash, link, token string, count, simulator result, what it proves. Never invent hashes, links or token strings.
- Record spike results (commands, versions, output, decision) in `docs/spikes.md`. Put token interop details in `docs/interop.md`.
- Update `README.md` whenever a claim about "what works" changes.
- Keep `CLAUDE.md` in sync with this file. If you change one, change both.

## 13. Never do

- Never let the contract hold funds, add a withdraw path, or send USDC anywhere but the lease operator.
- Never let non-customers pay, non-operators issue tokens, or the admin issue tokens.
- Never add a custom token format or copy the OpenPAYGO algorithm; use the library.
- Never put a device key on-chain, in an API response, in a page, in a log, in a doc or in the repo.
- Never call the simulator hardware. Never claim "first PAYGo on Stellar".
- Never claim "trustless", "audited", "mainnet ready", "production" or "non-custodial".
- Never add mainnet, real funds, a second asset, fees, points or a token.
- Never add Postgres, Redis, Docker, queues, cloud functions, or serverless-hosted SQLite.
- Never commit `.env`, keys, `data/`, `node_modules/`, `.next/`, `target/`.
- Never edit a doc to remove a limitation. Add a note instead.

## 14. Definition of done (MVP)

- `cargo test`, `npm test`, `npm run typecheck` and `npm run build` pass. CI green.
- `npm run verify-tokens` passes (80 official vectors + lifecycle scenario + golden fixtures).
- `scripts/e2e.ts` passes twice in a row: pay, issue, simulator, replay rejected, ownership 998, wrong count, overpay, non-operator, non-customer, cancel rules. Hashes and token digits in `docs/evidence.md`.
- `npm run doctor` passes locally and with `--remote <url>` on the host.
- Hosted `/demo` runs the full flow with one click and Stellar Expert links. `/operator`, `/pay/[id]` and `/simulator/[id]` work.
- README has the contract ID, asset, verified link (if any), 5+ tx links + tokens, interop note, prior art, trust model and honest limits.
- Stretch features are marked "not built" unless they actually work on testnet.
