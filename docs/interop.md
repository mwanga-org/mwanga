# OpenPAYGO Token Interoperability — S1 Results

**Status:** S1 complete: **GO** (2026-12-22 UTC).
**Library:** `openpayg-token-node@1.0.0` (Apache-2.0, npm tarball `https://registry.npmjs.org/openpayg-token-node/-/openpayg-token-node-1.0.0.tgz`), dependency `siphash@1.2.0`.
**Upstream source:** `https://github.com/tindNan/OPENPAYG-node` at commit `f3e8b314a21cb3af80876e79258fce7e258ae13a` (2026-10-28).
**Official Python reference:** `openpaygo 0.8.1`.
**Pinned Node chosen in S1:** `22.22.1` (`.nvmrc`).
**Spike plan and results:** `docs/spikes.md`.

## 1. Environment

| Item | Value |
|---|---|
| Pinned Node | `v22.22.1` (`process.features.typescript = false`; npm `9.2.0`) |
| Extra Node (library TS test runner) | `v26.13.0` (npm `11.20.0`) |
| Python | `3.14.4` |
| Node token library | `openpayg-token-node 1.0.0` |
| Python token library | `openpaygo 0.8.1` (in a temporary venv) |
| Official vectors | `sample_tokens.json`, 80 entries, SHA-256 `287415d1c4d043e43ad6f2633d2feb846616620f5cbcc040220dd9fab14d0dc7` |
| Network | None needed for tokens; Stellar testnet only for later spikes |

Scratch work was done in `/tmp/mwanga-s1` and `/tmp/openpayg-node`, then removed after recording results.

## 2. Commands that produced these results

```bash
# 1. Published package, pinned Node 22.22.1
mkdir -p /tmp/mwanga-s1 && cd /tmp/mwanga-s1
npm init -y
npm install openpayg-token-node@1.0.0

# 2. Official library repo (tests and vectors are not in the npm tarball)
git clone --depth 1 https://github.com/tindNan/OPENPAYG-node.git /tmp/openpayg-node
cd /tmp/openpayg-node
git rev-parse HEAD   # f3e8b314a21cb3af80876e79258fce7e258ae13a
npm ci

# 3. Library test suite on Node 26.13.0 (Node 22.22.1 build lacks TS stripping)
~/.nvm/versions/node/v26.13.0/bin/node --test \
  test/interop.test.ts test/scenario.test.ts test/openpaygo.test.ts test/api.test.ts

# 4. Plain-JS vector + lifecycle + parity check against published dist on Node 22.22.1
cd /tmp/mwanga-s1
node s1.mjs

# 5. Python cross-check
python3 -m venv /tmp/openpaygo-venv
/tmp/openpaygo-venv/bin/pip install openpaygo==0.8.1
/tmp/openpaygo-venv/bin/python crosscheck.py

# 6. Node decode of Python-generated tokens
node -  # reads /tmp/mwanga-s1/py-tokens.json, enters tokens into Meter
```

## 3. Node compatibility finding

The system Node `v22.22.1` is compiled without built-in TypeScript support:

```text
process.version = v22.22.1
process.features.typescript = false
```

The library's `npm test` runs `.ts` files directly (`node --test test/*.test.ts`). On this Node build it fails with `ERR_UNKNOWN_FILE_EXTENSION` without a flag and `ERR_NO_TYPESCRIPT` with `--experimental-strip-types`. This is a test-runner problem, not a token problem:

- The npm package ships compiled ESM in `dist/*.js`. It loads and runs on Node `22.22.1`.
- `node s1.mjs` on Node `22.22.1` used only the published `dist` entry point and passed all 80 vectors and the lifecycle scenario.
- The library's own 38 tests (11 suites) pass on Node `26.13.0`.

**Decision:** pin Node `22.22.1` in `.nvmrc`, and run project TypeScript with `tsx` / `vitest`. Do not depend on Node's built-in TypeScript stripping. Node 24 was not available on this machine (`nvm install 24` timed out); Node `26.13.0` was used for the native TS test run.

## 4. Official 80-vector corpus

Corpus source: copied verbatim from `https://github.com/tindNan/OPENPAYG-node/blob/main/test/vectors/sample_tokens.json` (same file as the official OpenPAYGO repositories). Copied to `packages/sdk/src/vectors/sample_tokens.json`; source and license note in `packages/sdk/src/vectors/NOTICE`.

| Group | Count |
|---|---|
| Total vectors | 80 |
| Extended (12-digit) tokens | 40 |
| Restricted digit set | 40 |
| Token types | `ADD_TIME`, `SET_TIME`, `DISABLE_PAYG`, `COUNTER_SYNC` |

Results on the published package, Node `22.22.1` (`node s1.mjs`):

| Check | Result |
|---|---|
| Encode every vector: exact token string and `newCount` | **80/80 pass** |
| Decode every vector: exact value, count and type | **80/80 pass** |
| Library native test suite (Node `26.13.0`) | **38/38 tests pass, 11 suites, 0 failures** |

The native suite includes the 80-vector encode/decode tests, the official scenario 1 procedure, extended tokens, restricted digit set, Meter waiting period, and counter desync.

## 5. Lifecycle scenario

Scenario run on Node `22.22.1` against `openpayg-token-node@1.0.0` `dist` with the library's example device key `a29ab82edc5fbbc41ec9530f6dac86b1`, starting code `123456789`, start count `0`. This is the same device as `packages/sdk/src/token.golden.json`.

| Step | Value / mode | Token | Count | Meter result |
|---|---|---|---|---|
| Buy 30 days | 30, Add Time | `399845819` | 2 | accepted: value 30, count 2, type 2 (`ADD_TIME`) |
| Replay the same token | — | `399845819` | — | `value = -2`, `count = null`, `type = null`; days unchanged |
| Buy 7 more days | 7, Add Time | `395084796` | 4 | accepted: value 7, count 4, type 2 |
| Support correction | 10, Set Time | `867735799` | 5 | accepted: value 10, count 5, type 1 (`SET_TIME`); expiry reset to 10 days |
| Two add-time tokens generated out of order | 5 then 3, Add Time | A `751851794` (count 6), B `922643792` (count 8) | 6, 8 | enter B first: accepted, count 8; enter A after: accepted, value 5, count 6 (unused older add-time allowed) |
| Disable PAYGo | 998, Set Time | `415340787` | 9 | accepted: value 998, count 9, type 1; `paygEnabled = false` |
| Re-activate after repossession | 14, Set Time | `799278803` | 11 | accepted: value 14, count 11, type 1; `paygEnabled = true` |
| Lockstep | — | — | — | `meter.count === server.count === 11` |

## 6. Golden fixtures

Generated by the library in S1 and saved at `packages/sdk/src/token.golden.json`. Do not edit token strings by hand.

Device: key `a29ab82edc5fbbc41ec9530f6dac86b1` (the library's public example key), starting code `123456789`, start count `0`.

| Step | Kind | Value | Prev count | New count | Token |
|---|---|---|---|---|---|
| 1 | days | 7 | 0 | 2 | `016609796` |
| 2 | days | 3 | 2 | 4 | `490583792` |
| 3 | ownership | 998 | 4 | 5 | `129635787` |

`Meter` entry results on this fixture sequence:

| Token | Result | `paygEnabled` after | Meter count |
|---|---|---|---|
| `016609796` | `{ value: 7, count: 2, type: 2 }` | `true` | 2 |
| `490583792` | `{ value: 3, count: 4, type: 2 }` | `true` | 4 |
| `129635787` | `{ value: 998, count: 5, type: 1 }` | `false` | 5 |
| `129635787` again (replay) | `{ value: -2, count: null, type: null }` | `false` | 5 |
| `000000000` (invalid) | `{ value: null, count: null, type: null }` | `false` | 5 |

After the invalid token, the Meter waiting period is active (default 1 minute, doubling to a maximum of 512 minutes). An immediate valid-token entry returns `{ value: null, count: null, type: null }` until the lock expires. The lock is in memory only and resets on restart.

`daysLeft` for this fixture after the two days tokens is about 10 days (7 + 3).

## 7. Parity and count rules (confirmed)

The library's `getNextCount` (Node) / `get_new_count` (Python) uses the current ecosystem rule:

- **Add Time (`TOKEN_TYPE_ADD_TIME`)** produces an **even** new count.
- **Set Time / Disable (`TOKEN_TYPE_SET_TIME`, including value 998)** produces an **odd** new count.
- The new count is always `last + 1` or `last + 2`: a type switch jumps by 1, the same type jumps by 2.

Next count from a given `startingCount` on Node `22.22.1`:

| Starting count | Add Time next count | Set Time / Disable next count |
|---|---|---|
| 0 | 2 | 1 |
| 1 | 2 | 3 |
| 2 | 4 | 3 |
| 3 | 4 | 5 |
| 4 | 6 | 5 |
| 5 | 6 | 7 |
| 6 | 8 | 7 |
| 7 | 8 | 9 |

Ownership 998 from start count `0`: `Server.generateTokenForValue(998, constants.TOKEN_TYPE_SET_TIME)` → token `452612787`, count `1` (odd).

This matches the contract rule in `ARCHITECTURE.md` §4.7:

- Days token: even count, value `1..=995`, `TOKEN_TYPE_ADD_TIME`.
- Ownership token: odd count, value `998` (`constants.PAYG_DISABLE_VALUE`), mode `TOKEN_TYPE_SET_TIME`.
- Counter-sync token (on testnet since 2026-12-30): odd count, value `999` (`constants.COUNTER_SYNC_VALUE`), mode `TOKEN_TYPE_SET_TIME`.
- Count: `last_token_count + 1` or `+ 2`.

These rules use the library constants; the 999 rule is on the deployed testnet contract.

## 8. 998 ownership semantics

- Node: `Server.generateTokenForValue(constants.PAYG_DISABLE_VALUE, constants.TOKEN_TYPE_SET_TIME)` emits a 9-digit token with value 998 and an odd count.
- Node `Meter.enterToken(token)` returns `{ value: 998, count: <odd>, type: 1 }` (`SET_TIME = 1` in the Node library) and sets `meter.paygEnabled = false`.
- Re-entering the same 998 token returns `{ value: -2, count: null, type: null }`; PAYGo stays disabled and no time is added.
- A later Set Time token (for example 14 days) re-enables PAYGo; this is in the lifecycle scenario and is not part of the Mwanga MVP flow.
- Contract records `TokenKind::Ownership` with `value = 998` and rejects any earlier issue with `NotFullyPaid`; the contract has no device key and does not verify token digits.

Constants from `openpayg-token-node@1.0.0`:

| Constant | Value |
|---|---|
| `MAX_ACTIVATION_VALUE` | 995 |
| `PAYG_DISABLE_VALUE` | 998 |
| `COUNTER_SYNC_VALUE` | 999 (on testnet since 2026-12-30) |
| `TOKEN_TYPE_SET_TIME` | 1 |
| `TOKEN_TYPE_ADD_TIME` | 2 |

**Language note:** the Python `TokenType` enum numbers differ (`ADD_TIME = 1`, `SET_TIME = 2`, `DISABLE_PAYG = 3`, `COUNTER_SYNC = 4`). Token strings and counts are still identical. The TS wrapper must use `constants.*` and never hard-code type numbers.

## 9. Python cross-check (`openpaygo 0.8.1`)

Same device: key `a29ab82edc5fbbc41ec9530f6dac86b1`, starting code `123456789`, start count `0`. Python was installed in a temporary venv.

### 9.1 Node tokens decoded by Python

| Token | Node kind / value / count | Python result | Match |
|---|---|---|---|
| `016609796` | days, 7, count 2 | value `7.0`, `ADD_TIME`, count `2` | yes |
| `490583792` | days, 3, count 4 | value `3.0`, `ADD_TIME`, count `4` | yes |
| `129635787` | ownership, 998, count 5 | value `None`, `DISABLE_PAYG`, count `5` | yes (same 998 disable token) |

Replay of `016609796` in Python returns `(None, ALREADY_USED, None, None)`, which matches Node's `value = -2`.

### 9.2 Python tokens generated independently and decoded by Node

Python generated the identical three tokens:

| Kind | Value | Prev count | New count | Token | Node `Meter` result |
|---|---|---|---|---|---|
| days | 7 | 0 | 2 | `016609796` | `{ value: 7, count: 2, type: 2 }`, PAYGo on |
| days | 3 | 2 | 4 | `490583792` | `{ value: 3, count: 4, type: 2 }`, PAYGo on |
| ownership | 998 | 4 | 5 | `129635787` | `{ value: 998, count: 5, type: 1 }`, `paygEnabled = false` |

Node and Python also derive the same starting code from the fixture key: `573664003` (a number). Pad to 9 digits when storing or displaying.

## 10. Decision

**GO.** `openpayg-token-node@1.0.0` works on the pinned Node `22.22.1` runtime (published ESM `dist`), passes all 80 official vectors and the lifecycle scenario, matches the official Python library in both directions for the fixture tokens, and confirms the parity, count-jump and 998 rules used by the contract.

If a future check disagrees with these results, do not replace the tokens with a custom format. Fix the library version or wrapper and record the result in this file.

## 11. Project wrapper verification

Re-run on 2026-12-24 on the pinned Node `22.22.1` with `openpayg-token-node@1.0.0` and the repository wrapper in `packages/sdk/src/token.ts`.

```bash
npm run verify-tokens
npm test
```

Results:

- `npm run verify-tokens` — **PASS**. Official vectors: total `80` (expected `80`); encode `80/80`; decode `80/80`; extended `40`; restricted digit set `40`. Lifecycle scenario: all 8 step rows pass (`399845819` count 2 buy 30 days; replay returns `value = -2`; `395084796` count 4 buy 7 more days; `867735799` count 5 Set Time 10; out-of-order B `922643792` count 8 and older A `751851794` count 6 both accepted; disable 998 `415340787` count 9; re-activate `799278803` count 11). Golden fixtures: `016609796` days 7 count 2, `490583792` days 3 count 4 and `129635787` ownership 998 count 5 all match the expected token strings, counts and Meter results.
- `npm test` — **PASS**. SDK vitest: 6 test files passed, 1 live test file skipped; 20 tests passed, 1 skipped (the live read-only contract check runs only with `MWANGA_LIVE_TESTNET=1`; its earlier result is recorded in `docs/spikes.md`). Contract tests: 25 passed, 0 failed. The SDK suite covers the token wrapper against the golden fixtures, simulator replay rejection and the waiting period, policy, event decoding, address helpers and explorer links.
- The wrapper uses the library constants (`constants.TOKEN_TYPE_ADD_TIME`, `constants.TOKEN_TYPE_SET_TIME`, `constants.PAYG_DISABLE_VALUE`) and never hard-codes Node token type numbers. The S1 Python cross-check in §9 remains the independent reference check; tokens are never generated with a custom format.
- Source notice for the vendored corpus is preserved at `packages/sdk/src/vectors/NOTICE`.
