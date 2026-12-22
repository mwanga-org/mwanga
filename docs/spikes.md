# Mwanga — Spike Plan and Results

**Status:** Step 0 complete. S1 complete: **GO**. S2–S4 not started.
**Date:** 2026-12-22 (UTC)
**Deadline:** 2026-12-29, 20:00 UTC
**Repo:** https://github.com/mwanga-org/mwanga
**Network:** Stellar testnet only. No mainnet. No real funds.
**Pinned toolchain:** `soroban-sdk 30.0.0`, Stellar CLI `30.0.1`, `@stellar/stellar-sdk 17.4.0`, Node `22.22.1` (satisfies `22.18+`; see the S1 Node note), `openpayg-token-node 1.0.0`.

## 1. Rules for the spikes

- Run S1 first, then S2, S3 and S4. Do not build on a guess.
- S1 (token interop) and S2 (real testnet USDC `pay`) are hard gates. If either fails, stop and ask the human.
- Record commands, versions, output and decisions in this file. Put token interop details in `docs/interop.md`. Put testnet proofs in `docs/evidence.md`.
- Never write a custom token algorithm. Use `openpayg-token-node` 1.0.0.
- Never put a device key in a doc, log, API response or the repo. The fixture key in `docs/interop.md` is the library's public example key.
- The device is a simulator. Never call it hardware.
- Timebox: 2 h per spike, except S4 (1 h).

## 2. Spike plan (S1–S4)

| # | Question | Method | Pass criteria | Fallback | Timebox | Status |
|---|---|---|---|---|---|---|
| S1 | Does `openpayg-token-node` 1.0.0 work on the pinned Node? What are the exact count and parity rules? | In a scratch dir, install `openpayg-token-node@1.0.0`. Run its 80 official vectors and lifecycle tests. Generate days and 998 tokens with `Server`; decode with `Meter`; record counts from start 0. Cross-check 3 tokens with `openpaygo` (Python). | 80/80 vectors pass; lifecycle scenario passes; parity and +1/+2 count rules confirmed; 998 disables PAYGo; Python cross-check matches. | OpenPAYGO-python or OpenPAYGO-js as the token oracle. If tokens still do not interoperate, stop and ask. | 2 h | **GO** (2026-12-22) |
| S2 | Does `pay(customer, lease_id, days)` work on testnet with the real testnet USDC SAC (nested token auth)? | Deploy a minimal `pay`-only contract (or the Step 2 contract if ready) with the USDC SAC fixed at deploy. Build `pay` with the customer key: simulate, assemble auth, sign, send. Check USDC moved customer → operator and the contract balance is 0. Record TTL behavior. | Tx hash on testnet; USDC balance delta matches `price_per_day7 × days`; contract USDC balance 0; lease `paid_days` updated; TTL note recorded here. | Fix auth assembly in the SDK. Do not change the contract design. If the SAC path fails entirely, stop and ask. | 2 h | Not started |
| S3 | How do we get testnet USDC for the demo customer and operator repeatably? | Try the Circle testnet USDC faucet, a DEX swap from Friendbot XLM, or a transfer from a known holder. Record exact steps and limits. | Repeatable recipe for the demo customer (target 50 USDC, warn below 14) and the operator, or a recorded `TMUSDC` decision. Asset decision recorded here. | `TMUSDC` team test dollar via `deploy --test-dollar`: clearly labelled everywhere, `isTestDollar: true`; contract takes the asset at deploy. | 2 h | Not started |
| S4 | Can the one-button demo run on the host inside the time limit? | Deploy a stub app to the chosen host (one Node process + persistent disk). Measure a 6-tx run. Test SQLite writes on the persistent disk. | Hosted URL needs no wallet; one run completes inside the target; SQLite writes survive a restart; clear `low_funds` path. | Local demo + 90 s video; keep `/demo` locally. | 1 h | Not started |

**Gate (end of day 1):** S1 and S2 proven. Token strings, counts and a tx hash are in this file. The asset decision is recorded. If S1 or S2 fails, stop and ask the human.

**Gate (end of day 2):** the contract is complete and `cargo test` is green. One scripted pay → issue → simulator accept runs on testnet.

## 3. S1 result — OpenPAYGO token interop (2026-12-22) — GO

S1 passed. Details, commands and outputs are in `docs/interop.md`.

### 3.1 Versions and environment

| Item | Value |
|---|---|
| Pinned Node | `v22.22.1` (npm `9.2.0`) — meets the library's `>=22.18.0` engine range |
| Extra Node used for library TS tests | `v26.13.0` (npm `11.20.0`) |
| `openpayg-token-node` | `1.0.0` (Apache-2.0; dependency `siphash 1.2.0`) |
| Library source tested | `https://github.com/tindNan/OPENPAYG-node` at commit `f3e8b314a21cb3af80876e79258fce7e258ae13a` |
| Python cross-check | Python `3.14.4`, `openpaygo 0.8.1` |
| Official 80-vector corpus | `test/vectors/sample_tokens.json`, SHA-256 `287415d1c4d043e43ad6f2633d2feb846616620f5cbcc040220dd9fab14d0dc7` |

### 3.2 Results

| Check | Result |
|---|---|
| Official 80 vectors — encode | **80/80 pass** (40 extended, 40 restricted digit set; types `ADD_TIME`, `SET_TIME`, `DISABLE_PAYG`, `COUNTER_SYNC`) |
| Official 80 vectors — decode | **80/80 pass** (value, count and type match the corpus) |
| Library's own test suite | **38/38 tests, 11 suites pass** on Node `26.13.0` |
| Pinned Node `22.22.1` runtime check | **Pass** against the published `dist/*.js` package: 80/80 vectors and lifecycle scenario |
| Lifecycle scenario | **Pass**: purchases, replay `-2`, corrections, reverse-order add-time, 998 disable, re-activation, server/meter count lockstep (`meter.count === server.count === 11`) |
| Golden fixtures (device key `a29ab82edc5fbbc41ec9530f6dac86b1`, starting code `123456789`, start count 0) | days 7 → `016609796`, count 2; days 3 → `490583792`, count 4; ownership → `129635787`, count 5 |
| Parity and count rules | **Confirmed**: Add Time uses even counts; Set Time / Disable uses odd counts; next count is `last + 1` or `last + 2`; type switch is +1, same type is +2 |
| 998 ownership token | **Confirmed**: value `998`, mode `TOKEN_TYPE_SET_TIME`, odd count; `Meter` sets `paygEnabled = false`; replay returns `value: -2` |
| Starting code | `generateStartingCode(keyFromHex(...))` returns a **number** (fixture key → `573664003`); pad to 9 digits for display/storage |
| Python cross-check (`openpaygo 0.8.1`) | **Pass**: 3 Node tokens decode in Python with the same value/type/count; 3 Python tokens equal the Node tokens and are accepted by the Node `Meter`; derived starting code matches (`573664003`) |

### 3.3 Node compatibility note (important)

The local Node `v22.22.1` build reports `process.features.typescript = false`. The library's `npm test` runs `.ts` source files directly and fails on this build with `ERR_UNKNOWN_FILE_EXTENSION` / `ERR_NO_TYPESCRIPT`. This is a test-runner issue, not a token interop failure:

- The published `openpayg-token-node@1.0.0` package ships plain ESM `dist/*.js`. It works on Node `22.22.1`.
- A plain-JS check on Node `22.22.1` against the published package passed all 80 vectors and the lifecycle scenario.
- The library's own TS test suite passed 38/38 on the installed Node `26.13.0`.
- Node 24 was not tested: `nvm install 24` timed out on this machine. Node `26.13.0` was used instead.

**Decision:** pin Node `22.22.1` in `.nvmrc`. Run project TypeScript through `tsx` / `vitest` (not Node's built-in type stripping). Do not rely on `npm test` inside the library repo on Node `22.22.1`; use the project's `verify-tokens` script instead.

### 3.4 Fixtures and corpus saved

- `packages/sdk/src/token.golden.json` — generated by `openpayg-token-node@1.0.0` in S1. Do not type token strings by hand.
- `packages/sdk/src/vectors/sample_tokens.json` — verbatim copy of the official 80-vector corpus (SHA-256 above). The npm package does not ship the vectors; see `packages/sdk/src/vectors/NOTICE`.

### 3.5 Decision

- **GO** for S1. Token strings, counts, parity rules and 998 semantics interoperate between the Node library and the official Python implementation.
- No stop-and-ask event for S1.
- The contract rule in `ARCHITECTURE.md` §4.7 (days = even count, ownership = odd count, count = last + 1 or + 2, ownership value 998) matches the library.

## 4. S2 plan — real `pay` with testnet USDC SAC — NOT STARTED

**Question:** Does `pay(customer, lease_id, days)` work on testnet with the real testnet USDC SAC (nested token auth)?

**Prerequisites:**

- Upgrade Stellar CLI from `28.1.0` to pinned `30.0.1` (system install; confirm with the human).
- Testnet operator and customer accounts with XLM.
- Testnet USDC for the customer (use the S3 recipe if it is ready first).
- Testnet USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` (7 dp).

**Steps:**

1. Build and deploy a minimal `pay`-only contract (or the Step 2 `mwanga-lease` contract if ready) with the USDC SAC fixed in the constructor. Record the contract ID.
2. Create a lease: operator, customer, price `5_000_000` raw/day (0.50 USDC), total days `14`, start count `0`.
3. Build `pay(customer, lease_id, 7)` with `@stellar/stellar-sdk 17.4.0`: simulate, assemble auth entries, sign with the customer key, send, and poll `getTransaction`.
4. Check: tx succeeds; USDC moved customer → operator by `35_000_000` raw (3.50 USDC); contract USDC balance is `0`; lease `paid_days` is `7`; `payment_recorded` event is emitted.
5. Record the tx hash, Stellar Expert link, ledger close time, and TTL behavior (how much to bump on writes).

**Pass criteria:** tx hash and balance deltas in this file, contract balance 0, `paid_days == 7`, TTL note.

**Fallback:** fix auth assembly in the SDK; do not change the contract design. If the SAC path fails entirely, stop and ask.

## 5. S3 plan — testnet USDC source recipe — NOT STARTED

**Question:** How do we get testnet USDC for the demo customer and operator repeatably?

**Steps:**

1. Try the Circle testnet USDC faucet. Record the exact URL, steps and limits.
2. Try a DEX swap from Friendbot XLM. Record the exact steps, slippage and amounts.
3. Try a transfer from a known holder, if available. Record the steps.
4. Keep the demo customer at target 50 USDC; warn when below 14 USDC; one demo run spends 7.00 USDC. The operator receives the payment, so `fund` can recycle USDC from the operator.

**Pass criteria:** a repeatable recipe is written in this file and the asset decision is recorded, or the fallback is recorded.

**Fallback:** `TMUSDC` team test dollar via `deploy --test-dollar`, clearly labelled (`isTestDollar: true`), fixed at deploy. Never call it USDC.

## 6. S4 plan — hosting check — NOT STARTED

**Question:** Can the one-button demo run on the host inside the time limit?

**Steps:**

1. Deploy a stub app to the chosen host: one Node process with a persistent disk. Do not use a serverless host with an ephemeral filesystem.
2. Check that SQLite writes on the persistent disk survive a restart.
3. Measure one 6-tx demo run (create, pay, issue, enter, pay, issue, enter, 998, enter).
4. Check `HOSTED_DEMO=1` and that `DEPLOY_SECRET` is not on the host.

**Pass criteria:** hosted URL runs the demo with no wallet inside the time limit; SQLite persists; low-funds and rate-limit messages work.

**Fallback:** local demo + 90 s video; keep `/demo` locally.

## 7. Open questions from `ARCHITECTURE.md` §14.2

| Question | Answer / status |
|---|---|
| Exact format of `sample_tokens.json`, and whether the npm package ships the vectors | **Answered in S1.** It is a JSON array of 80 objects with fields `serial_number`, `starting_code`, `key`, `count`, `token_type`, `value_raw`, `restricted_digit_set`, `extended_token`, `new_count`, `token`. 40 extended and 40 restricted. The npm package ships only `dist/` and `README.md`, so the corpus is vendored from the upstream repo at commit `f3e8b314...` (SHA-256 `287415d1...`). |
| Exact `generateStartingCode` output (number or string) and padding | **Answered in S1.** It returns a **number** (`573664003` for the fixture key). Pad to 9 digits with `String(code).padStart(9, "0")` in the device row and UI. |
| Does the `Meter` waiting period matter for the demo? | **Answered in S1.** Default is enabled: 1 minute base, doubles per invalid token, caps at 512 minutes. It is in memory only. While locked, `enterToken` returns `{ value: null, count: null, type: null }`. A valid token resets the lock. Keep it on for the simulator and state honestly that the lock resets on restart. |
| Exact Stellar CLI commands for `deploy --test-dollar` | Pending S3. |
| Whether `stellar contract verify` supports the deployed WASM | Pending S2 / Step 5. |
| Testnet transaction time for 6 txs (hosted demo target) | Pending S2 / S4. |

## 8. Notes and gaps

- **Stellar CLI version:** this machine has `28.1.0`; the pinned version is `30.0.1`. Upgrade before S2 and Step 2. This is a system install and needs the human's awareness/approval.
- **Node 24:** not tested (`nvm install 24` timed out). Node `22.22.1` is pinned; Node `26.13.0` was used for the library's native TS tests.
- **Token type constants differ by language:** Node exports `TOKEN_TYPE_SET_TIME = 1`, `TOKEN_TYPE_ADD_TIME = 2`; the Python enum is `ADD_TIME = 1`, `SET_TIME = 2`, `DISABLE_PAYG = 3`, `COUNTER_SYNC = 4`. The token bytes and counts interoperate. The TS wrapper must always use `constants.*`, never hardcode 1 or 2.
- **998 decoding differs by library surface:** Node `Meter` returns `{ value: 998, type: SET_TIME }`; Python returns `value = None`, `type = DISABLE_PAYG`. The token and count are identical. The contract records `TokenKind::Ownership` with value `998`.
- **`usedCounts` detail:** after a Set Time token, the library stores a wide range of used counts, including negative numbers. `simulatorView` may show this list as-is or show a clearer summary; decide in Step 3 and document it.
- **Testnet reset:** if testnet resets, rerun S2/S3 proofs and refresh `docs/evidence.md` and `deployments/testnet.json`.

## 9. Gate status

| Gate | Status |
|---|---|
| S1 proven (80 vectors, scenario, parity/count, 998, Python cross-check) | **PASS** — see `docs/interop.md` |
| S2 proven (tx hash + USDC moved + contract balance 0) | **NOT STARTED** |
| Asset decision recorded | **NOT STARTED** (primary: testnet USDC SAC `CBIELTK6...`) |
| Stop-and-ask event | None so far |
