# Mwanga — Spike Plan and Results

**Status:** Step 0 complete. S1, S2, S3 and S4 complete: **GO** (S4 was a hosting-stub pass on Railway; Step 4 replaced the stub with the real Next.js web app). Step 2 contract deployed and testnet flow recorded in `docs/evidence.md`. Step 3 SDK complete: `verify-tokens`, typecheck and vitest pass, including a read-only check against the deployed contract and Step 2 evidence. Step 4 web app complete: typecheck/build pass, local and hosted `/demo` runs succeed on testnet with SQLite on `/data` and no wallet. Follow-up 2026-12-24: rate-limit paths tested on a local production server and browser wallet-signed `pay` exercised with the Albedo web wallet via Stellar Wallets Kit in headless Chromium; a browser extension wallet is not yet tested. Step 5 complete: `fund`, `seed`, `doctor` (local and `--remote`), `e2e` (passed twice in a row) and `demo` (clean copy builds and starts) plus CI workflow; GitHub Actions run `51574231457` passed on commit `d6a3f86` and a clean clone ran `npm ci` then `npm run demo` (see `docs/evidence.md`). `stellar contract verify` is not supported by pinned Stellar CLI `30.0.1`.
**Date:** 2026-12-23 (UTC)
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
| S2 | Does `pay(customer, lease_id, days)` work on testnet with the real testnet USDC SAC (nested token auth)? | Deploy a minimal `pay`-only contract (or the Step 2 contract if ready) with the USDC SAC fixed at deploy. Build `pay` with the customer key: simulate, assemble auth, sign, send. Check USDC moved customer → operator and the contract balance is 0. Record TTL behavior. | Tx hash on testnet; USDC balance delta matches `price_per_day7 × days`; contract USDC balance 0; lease `paid_days` updated; TTL note recorded here. | Fix auth assembly in the SDK. Do not change the contract design. If the SAC path fails entirely, stop and ask. | 2 h | **GO** (2026-12-22) |
| S3 | How do we get testnet USDC for the demo customer and operator repeatably? | Try the Circle testnet USDC faucet, a DEX swap from Friendbot XLM, or a transfer from a known holder. Record exact steps and limits. | Repeatable recipe for the demo customer (target 50 USDC, warn below 14) and the operator, or a recorded `TMUSDC` decision. Asset decision recorded here. | `TMUSDC` team test dollar via `deploy --test-dollar`: clearly labelled everywhere, `isTestDollar: true`; contract takes the asset at deploy. | 2 h | **GO** (2026-12-22) |
| S4 | Can the one-button demo run on the host inside the time limit? | Deploy a stub app to the chosen host (one Node process + persistent disk). Measure a 6-tx run. Test SQLite writes on the persistent disk. | Hosted URL needs no wallet; one run completes inside the target; SQLite writes survive a restart; clear `low_funds` path. | Local demo + 90 s video; keep `/demo` locally. | 1 h | **GO** — hosting stub pass (2026-12-22) |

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

## 4. S2 result — real `pay` with testnet USDC SAC (2026-12-22) — GO

S2 passed. A real testnet `pay(customer, lease_id, days)` moved testnet USDC from the customer to the operator through the real USDC SAC, and the contract balance stayed 0.

### 4.1 Environment and CLI upgrade

- Stellar CLI upgraded from `28.1.0` to pinned `30.0.1` using the official `stellar-cli-30.0.1-x86_64-unknown-linux-gnu.tar.gz` release.
- Release SHA-256: `48c70074020e09af0a3ebbd2bf62d53c9aec47935e49a112d3cd90fb4e37658f`, which matches the GitHub release digest.
- `stellar --version`: `stellar 30.0.1 (f2a7b74175c34585f3b30a1abf42a2d41cbcc390)`; `stellar-xdr 30.0.0`; `xdr 4f524bbac80c781c06e4fb5fc93a2d0d331d6705`.
- Contract SDK: `soroban-sdk 30.0.0`; built with `stellar contract build` for `wasm32v1-none`.
- SDK for the pay script: `@stellar/stellar-sdk 17.4.0`; Node `22.22.1`.
- Testnet: protocol 30; passphrase `Test SDF Network ; September 2015`; RPC `https://soroban-testnet.stellar.org`; Horizon `https://horizon-testnet.stellar.org`.

### 4.2 Testnet setup and contract

- Minimal scratch `s2-pay` contract (S2 only, not the Step 2 `mwanga-lease` contract): constructor takes the USDC SAC; functions `create_lease`, `pay`, `get_lease`, `usdc_balance`; `pay` calls the SAC `transfer(customer → operator)` and stores `paid_days`. It has no event, no token logic, and lease id is fixed to 1. Scratch source was removed after recording results.
- Real testnet USDC SAC fixed at deploy: `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` (7 dp, issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`).
- **Contract ID:** `CAVFW7CLZQ4YAWBG7EOII66CE5NK2523THXWKXCUFRFMNPB5MX65OBFL`
- **WASM hash:** `649ff3d568de8eca4183f639759d0ee93caa1344ba92830118603c0dd9c9a860`
- Upload tx: `1116cc07f482e1fbe9edeca4990e5b7df3fc3c16d1885797980c44a76e738146`; deploy tx: `8f475372f8d5920c204c49b872133bca00d191a29e57b2f5ea2abdce4984bc8d`.
- Testnet accounts (public keys only; secrets were scratch and are not in the repo or docs):
  - deployer/owner: `GDVXH3JXAGDYCF2Z2WLNUPMHFTCOTY6TVDVH4DZIRDAQUQKJETWT7HE5`
  - operator: `GC6XINRU3QBB7YDYF3KHUSAFMDCRQEPAEFMMX57FAONI3SKLB6JIXXLY`
  - customer: `GC4OTG2XOZPYHENSMXXSHU5A625S4KVA5LXVDHIOK53TGTZY2IBNTH4V`
- Lease 1: price `5_000_000` raw/day (0.50 USDC), total days `14`, start count `0`. Created by the operator in tx `1143aed6dc6b9d07ce6aa2a2ffc05d5314368160152a62035f58f7888b80fdb6`.
- USDC source: DEX swap from Friendbot XLM (see S3 result in §5). The customer held `20.0000000` USDC before `pay`.

### 4.3 Pay transaction and proof

- Flow: build `pay(customer, lease_id = 1, days = 7)` with `@stellar/stellar-sdk 17.4.0`; `simulateTransaction`; `rpc.assembleTransaction`; sign with the customer key; `sendTransaction`; poll `getTransaction`.
- **Tx hash:** `af941315dec368f9ae00f198e80d883cb1e207c21aacc742b4f2205b450b61bc`
- **Stellar Expert:** https://stellar.expert/explorer/testnet/tx/af941315dec368f9ae00f198e80d883cb1e207c21aacc742b4f2205b450b61bc (HTTP 200 checked)
- **Ledger:** `6388817`, closed `2026-12-22T19:29:02Z`; Horizon reports `successful: true`, `operation_count: 1`, `fee_charged: 24631` stroops (max fee `31606`).
- **Return value:** `35_000_000` raw = 3.50 USDC.
- **USDC balance change:**

| Account | USDC before | USDC after | Delta |
|---|---|---|---|
| Customer | `20.0000000` | `16.5000000` | `-3.5000000` (`-35_000_000` raw) |
| Operator | `0.0000000` | `3.5000000` | `+3.5000000` (`+35_000_000` raw) |
| Contract | `0` raw | `0` raw | `0` |

- Customer XLM: `9990.5750029` → `9990.5725398` (`-0.0024631` XLM = `-24_631` stroops fee). Operator XLM: `9992.4008283` → `9992.4008283`.
- **Lease state:** `paid_days` `0` → `7`; `total_days` `14`; `price_per_day7` `5000000`; operator and customer unchanged.
- **Contract USDC balance:** `usdc_balance()` returned `0` before and `0` after. The contract never held funds.
- The scratch contract does not emit `payment_recorded`; event tests belong to the Step 2 `mwanga-lease` contract.

### 4.4 Nested token auth finding

- Simulation returned one auth entry with `sorobanCredentialsSourceAccount`. Its root invocation was contract `pay`, with a sub-invocation to the USDC SAC `CBIELTK...` calling `transfer(customer, operator, 35000000)`. No separate auth-entry signature was needed because the customer is the transaction source; signing the envelope with the customer key authorized both `customer.require_auth()` and the nested SAC `transfer`.
- `rpc.assembleTransaction(tx, sim)` attached the footprint, `sorobanData` and resource fee (`minResourceFee 31506` stroops; assembled max fee `31606`; actual `fee_charged 24631`).
- Step 3 SDK note: the customer wallet flow can use the customer as transaction source and only sign the envelope. If a relayer or a different fee source is ever used, the auth entry becomes address credentials and needs the customer's auth-entry signature (`authorizeEntry` / `signAuthEntry`); do not assume source-account auth then.

### 4.5 TTL result

- Testnet ledger close time is about **5 seconds** (Horizon ledgers `6388639`–`6388643` closed at 5-second intervals; RPC `closeTime` agrees).
- 30 days at 5 s per ledger = `30 * 24 * 60 * 60 / 5` = **518,400 ledgers**.
- The scratch contract used `extend_ttl(key, 518_400, 518_400)` for `DataKey::Lease(id)` and for the contract instance on create and pay.
- Lease entry TTL read with RPC `getContractData` using key `ScVal::Vec([Symbol("Lease"), U64(1)])`, durability persistent:

| Point | lastModified ledger | liveUntil ledger | TTL at latest ledger | Note |
|---|---|---|---|---|
| Before pay (after create) | `6388757` | `6907157` | `518,343` (latest `6388814`) | `6388757 + 518400 = 6907157` |
| After pay | `6388817` | `6907217` | `518,394` (latest `6388823`) | `6388817 + 518400 = 6907217` |

- The pay write moved `liveUntilLedgerSeq` forward by 60 ledgers, from `6907157` to `6907217`, matching the write ledger difference `6388817 - 6388757 = 60`.
- **Rule for the real contract:** `extend_ttl(key, threshold, extend_to)` extends only when the current TTL is **below** `threshold`. Setting `threshold = extend_to = 518_400` makes every write bump back to 30 days. A lower threshold (for example `100_000`) would not refresh the TTL on a write while the TTL is above the threshold. Apply the same to the instance TTL on every write.
- Note: `env.storage().persistent().get_ttl()` exists only behind `testutils` in `soroban-sdk 30.0.0`; scripts should read TTL with RPC `getContractData` (`liveUntilLedgerSeq - latestLedger`).

### 4.6 Decision

- **GO** for S2. Real testnet USDC SAC payment works with nested token auth, and the contract holds no funds.
- No stop-and-ask event for S2.
- Use the customer as transaction source for the browser pay flow. Fix SDK auth assembly if the flow changes; do not change the contract design.

## 5. S3 result — testnet USDC source recipe (2026-12-22) — GO

S3 passed. The DEX swap recipe gave two fresh testnet accounts `50.0000000` USDC each, with no Circle faucet and no `TMUSDC`.

### 5.1 Repeatable 50 USDC top-up recipe

1. Create the customer account and a helper account (the app's operator account can be the helper). Fund each with Friendbot: `GET https://friendbot.stellar.org/?addr=<G...>` (10,000 XLM on testnet).
2. Add a USDC trustline to `USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` on both accounts with `Operation.changeTrust`.
3. Ask Horizon for the quote: `GET https://horizon-testnet.stellar.org/paths?source_account=<customer>&destination_asset_type=credit_alphanum4&destination_asset_code=USDC&destination_asset_issuer=GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5&destination_amount=50`. At test time the direct path quoted `23.5670413` XLM then `23.5670659` XLM.
4. Customer `Operation.pathPaymentStrictReceive`: send `XLM` (native), `sendMax` `50` XLM, destination helper, `destAsset` USDC, `destAmount` `50`, `path` `[]`. The `50` XLM max gives about 2x headroom over the quote.
5. Helper `Operation.payment`: send `50` USDC to the customer.
6. Verify the customer USDC balance is `50.0000000`. The helper returns to `0` USDC and can be reused for the next top-up.

- Circle faucet (`https://faucet.circle.com`) is a manual web form. It was not automated and is not required by the recipe.
- Testnet DEX liquidity can change or reset. Query `/paths` before each top-up, keep `sendMax` headroom, and retry after a testnet reset.
- For the demo float: target `50` USDC, warn below `14` USDC, one hosted run costs `7.00` USDC. The operator receives payments, so the `fund` script can recycle USDC from the operator to the demo customer with a classic USDC payment when the operator has enough. Otherwise run the swap recipe.

### 5.2 Repeatability proof (two fresh accounts, same recipe)

| Run | Customer | Quote XLM for 50 USDC | Swap tx | Transfer tx | Customer XLM after | Customer USDC after |
|---|---|---|---|---|---|---|
| 1 | `GB34SQJILWLLOZ5NTYRICLOSQLSNXUIH4BQOEUX6BATL4DXQHGYORSBX` | `23.5670413` | `3816b7ca38407297d5401d957bd7e6bde7ed7b6c448e9ab78e244de12e9619ce` | `e948b4d8ea57437205f3645c28940a73a9d8881c564312f2f994ca765eec5adb` | `9976.4329387` | `50.0000000` |
| 2 | `GA3YF2VRDVGL62BLTYW6OOWZRPAN4MAQOC3TXS3OGXUZ4SPWJDMJV5OO` | `23.5670659` | `23c1392c72d042572431f951cdcfaac596eea420e296fd4fbae01c0efc52b42b` | `55ac29e29e6661100cc60ad8b048ef25c92b5534392ef3728a514a4270159e20` | `9976.4329141` | `50.0000000` |

- Each customer started with `9999.9999900` XLM after its trustline, and spent `23.5670513` XLM (run 1) or `23.5670759` XLM (run 2) including the `0.01` XLM swap fee. The swap amount itself matched the quote.
- Helper trustline tx: `d75a8c6aef3f65c549ca53bee4e10954070059907c410eb5787a362b790f80e1`; customer trustlines: `bdb9289c8fe4b768ee08c6d9defd9147e13e99328f18658b614b5f35e122603c` and `2d3293714777c8a1843de66e387217ad378b29229ce514b5033ca8214c28b001`.
- Helper final balance: `0.0000000` USDC, `9999.9999700` XLM (only the two transfer fees).
- DEX book at test time: about `3,276` USDC on the sell-XLM side and `46,545` USDC on the buy-XLM side. The `50` USDC order is small against this depth.
- S2 also proved the reverse recycling path: operator → customer `20` USDC payment (`0c04d43e...`) and the contract `pay` then moved `3.50` USDC back to the operator.

### 5.3 Asset decision

- **Primary and chosen asset: Stellar testnet USDC SAC** `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` (7 dp, code `USDC`, issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`, label `Testnet USDC`, `isTestDollar: false`).
- No `TMUSDC` fallback is needed. `deploy --test-dollar` stays documented only as a fallback.

**Fallback (not used):** `TMUSDC` team test dollar via `deploy --test-dollar`, clearly labelled (`isTestDollar: true`), fixed at deploy. Never call it USDC.

## 6. S4 result — hosting check on Railway (2026-12-22) — GO

S4 passed on Railway with a stub app. The hosted page ran 6 sequential testnet USDC transactions with no wallet in 27.6 s server time (31.2–35.7 s total HTTP), SQLite data survived a service restart and a redeploy, and the `low_funds`, `cooldown` and `busy` responses worked.

### 6.1 Target and stub

| Item | Value |
|---|---|
| Host | Railway (trial plan), project `mwanga-s4`, service `web` |
| Public URL | `https://web-production-3ea42785.up.railway.app` |
| CLI | Railway CLI `5.91.2`; logged in by device code as WAGMI |
| Runtime | Node `v22.22.1` (one process); no build step |
| Volume | `500 MB` mounted at `/data`; SQLite at `/data/s4.sqlite` |
| Stub | Node `http` + `node:sqlite` (experimental warning only) + `@stellar/stellar-sdk 17.4.0` |
| Env (names only) | `HOSTED_DEMO=1`, `DATA_DIR=/data`, `HOST=0.0.0.0`, `PUBLIC_URL`, `DEMO_CUSTOMER_SECRET`, `OPERATOR_SECRET` |
| `DEPLOY_SECRET` | Not set; `/api/health` reports `deploy_secret_present: false` |
| Deployment IDs | first `fd144329-e402-4574-9971-e9044dc29e54`; lock-fix `89ccf29b-6ca4-47fe-9e16-57fda6e87533` (both `SUCCESS`) |

The S4 stub is a hosting check, not the full Mwanga app. It serves an HTML page with one button; `POST /api/run` does 6 sequential classic testnet USDC payments of `0.10` USDC between the stub customer and operator (net USDC change 0), writes 3 local simulator rows, and records the run in SQLite. It enforces `low_funds` below 7.00 USDC, one run at a time (`busy`), a 30 s cooldown, and 20 runs/day. S2 already proved the Soroban `pay` path; Step 6 `e2e` will measure the real 6-Soroban-tx demo run. Daily-cap code exists but was not exercised. The S4 fallback was not used.

Stub accounts (public keys only; secrets are Railway variables, not in the repo):
- customer `GCD3IPTHFYHWTBF6PBDUTSTQMMHSCCRULOASW7KY5NKXW7XF6SQE552W` (trustline tx `be3d29c27616f3771b65b72f9352655c12c334d2e33944c3579a4951cb230766`)
- operator `GATDNKI3WWJOSTIWOOAYDTY63YX4SAS4IM3LNRTDQTEPLK3KLJW2WA7C` (trustline tx `ee8646c885ff013b534d2d5ab22f8226973ef6d216322dcd891c2e377211ab85`)
- 50 USDC top-up on 2026-12-22 using the §5 recipe: swap tx `0bed1a7dc6f3f3771fcfb03a3008d6bc37e352d27bafc12a981c5c81d11f6e20`, operator→customer tx `044157697d28139f0e45ebe15771a89d3159a0c43835a4c0cccf86a4e5cb3c65`; quote `23.5674085` XLM; customer USDC `50.0000000`.

### 6.2 Checks and results

| Check | Result |
|---|---|
| Hosted page, no wallet | `GET /` HTTP 200, title `Mwanga S4 hosting stub`; `POST /api/run` HTTP 200 with JSON tx hashes |
| `HOSTED_DEMO=1` | `/api/health` → `hosted_demo: true`; `/api/run` enabled |
| `DEPLOY_SECRET` absent | `/api/health` → `deploy_secret_present: false`; variable names checked, no `DEPLOY_SECRET` |
| Persistent disk | `/api/health` → `data_dir: "/data"`, `db_file: "/data/s4.sqlite"`, `db_exists: true`; deploy log: `Mounting volume on: ...` |
| `low_funds` | Before top-up, `POST /api/run` → HTTP 503 `{"error":"low_funds","message":"demo paused: low test funds","customer_usdc":"0.0000000","required_usdc":"7.00"}` |
| 6-tx run 1 | HTTP 200; `duration_ms: 27580`; total HTTP `31.21 s`; 6 tx hashes, 3 sim entries; first tx `3247c294ba816dfa492ccaa1e477b9399a09c822fc1362302e8ee6b18cc39c4c`, last `edf7d0766f9f415da87b664d7daf36a17821f41fe1ed6fad310eb2b8eab5198d` (both Stellar Expert HTTP 200) |
| 6-tx run 4 (after lock fix) | HTTP 200; `duration_ms: 27623`; total HTTP `35.75 s`; 6 tx hashes, 3 sim entries; first tx `d774139d24c3ed693b9b6b79ac66abf65a6e7fe844e7309e0d2744645bd6355a`, last `0f31c9be5965f0f0f90bbb7af22eda56929ced8def574e885d7e60538a253432` |
| Cooldown | Immediate retry after run 1 → HTTP 429 `{"error":"cooldown","message":"wait 26s before the next demo run","retry_after_s":26}`, header `retry-after: 26` |
| One run at a time | Parallel retest after fix: second request → HTTP 409 `{"error":"busy","message":"a demo run is already in progress"}`; first request → HTTP 200 |
| Time target | Clean runs: 27.6 s server, 31.2–35.7 s total HTTP; inside the 60 s target |

### 6.3 SQLite persistence proof

- Marker written before restart: `s4-persist-2026-12-22` at `2026-12-22T20:05:01.731Z`, boot `d5a4f1a4-b056-46bd-aede-b6b41e53069f`.
- After `railway service restart --service web --yes`: new boot `00079094-eb55-4ef4-8c57-fe29622a4319`; `first_boot_at` stayed `2026-12-22T20:04:23.034Z`; run 1, 3 sim entries, marker and `last_tx_hash` persisted.
- After redeploy for the lock fix (`railway up --service web --detach`): new boot `d4603906-f6bb-47d3-8503-9e8ec1abd383`; runs 1–3, marker and `first_boot_at` persisted; run 4 then added with 3 more sim entries (total 12).
- Customer USDC stayed `50.0000000` after the alternating 0.10 USDC runs; XLM paid only network fees.

### 6.4 Lock race found and fixed

The first stub set `inFlight` after the `await` balance check. In the first parallel test, two requests both passed the check and submitted transactions at the same time; the second request timed out after 30 s and run 3 ended with a Horizon `504 Gateway Timeout` error. The lock is now set before the first `await`. After redeploy, the same parallel test returned `409 busy` for the second request while the first completed in `27,623 ms` (run 4). The failed run 3 row remains in the stub DB as evidence.

### 6.5 Decision

- **GO for S4** on the hosting stub: one Node process with a persistent Railway volume works, SQLite survives restart/redeploy, the 6-tx run fits inside 60 s, and `low_funds`, `cooldown` and `busy` paths work.
- The stub remains deployed at `https://web-production-3ea42785.up.railway.app` for inspection. Replace it with the real app in Step 4; keep the same volume rule (never ephemeral/serverless SQLite).
- No fallback to local-only demo is needed.

### 6.6 Step 4 replacement: real web app on the same Railway service (2026-12-23)

- The S4 stub was replaced by `apps/web` (Next.js 16.5.3, one Node process) on the same Railway project `mwanga-s4`, service `web`, URL `https://web-production-3ea42785.up.railway.app`, keeping volume `web-volume` at `/data`.
- Deployment `7a0c34f6-cbd0-4860-bea3-261bb4d49f96` `SUCCESS`; root `railway.json` sets `buildCommand: npm run build`, `startCommand: npm run start`, and healthcheck `/api/health`.
- Host env names: `DATA_DIR=/data`, `HOSTED_DEMO=1`, `HOST=0.0.0.0`, `PUBLIC_URL`, `DEMO_DAILY_RUNS=20`, `DEMO_COOLDOWN_MS=30000`, `STELLAR_NETWORK=testnet`, `RPC_URL`, `HORIZON_URL`, `OPERATOR_SECRET`, `DEMO_CUSTOMER_SECRET` (real testnet operator and demo customer; secrets only in Railway, not in the repo). `DEPLOY_SECRET` is absent.
- SQLite database `/data/mwanga.db` on the persistent volume; `GET /api/health` returned `ok: true`, `hostedDemo: true`, `contract.paused: false`, `contract.matchesAsset: true`, `db.ok: true`, and no errors.
- Hosted demo run 1: lease `6`, 9 steps, 6 testnet transactions, `28,663 ms` server time, no wallet; final simulator `paygEnabled = false`, `daysLeft = 14`, entered tokens `765075400`, `133466400`, `306909391`; replay of `765075400` returned `used`/`value: -2`; customer USDC `25.50 → 18.50`, operator USDC `24.50 → 31.50`.
- Local clean demo run 3: lease `5`, `28,583 ms`, tokens `751631083`, `467045083`, `449946074`; local browser checked `/demo`, `/operator`, `/pay/5`, `/simulator/5`, including simulator replay rejection `old token: this code was already used.`.
- Full tx hashes, token counts and page checks are in `docs/evidence.md` under 2026-12-23 Step 4.
- Follow-up 2026-12-24: rate-limit paths were exercised on a local production server (`busy` 409, `cooldown` 429 with `Retry-After`, `daily_limit` 429, `low_funds` 503), and a browser wallet-signed `pay` on `/pay/11` completed with the Albedo web wallet via Stellar Wallets Kit in headless Chromium (lease `owned`, tokens `903823667` and `274941664`). See `docs/evidence.md`. A browser extension wallet (e.g. Freighter) is still not exercised. The pay transaction path itself is also proven in Step 2 and in the server-signed Step 4 demo. The cooldown is measured from `last_demo_run_at` (run start) per `ARCHITECTURE.md` §6.4; a run longer than 30 s lets a new run start right after it finishes. The simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test.

## 7. Open questions from `ARCHITECTURE.md` §14.2

| Question | Answer / status |
|---|---|
| Exact format of `sample_tokens.json`, and whether the npm package ships the vectors | **Answered in S1.** It is a JSON array of 80 objects with fields `serial_number`, `starting_code`, `key`, `count`, `token_type`, `value_raw`, `restricted_digit_set`, `extended_token`, `new_count`, `token`. 40 extended and 40 restricted. The npm package ships only `dist/` and `README.md`, so the corpus is vendored from the upstream repo at commit `f3e8b314...` (SHA-256 `287415d1...`). |
| Exact `generateStartingCode` output (number or string) and padding | **Answered in S1.** It returns a **number** (`573664003` for the fixture key). Pad to 9 digits with `String(code).padStart(9, "0")` in the device row and UI. |
| Does the `Meter` waiting period matter for the demo? | **Answered in S1.** Default is enabled: 1 minute base, doubles per invalid token, caps at 512 minutes. It is in memory only. While locked, `enterToken` returns `{ value: null, count: null, type: null }`. A valid token resets the lock. Keep it on for the simulator and state honestly that the lock resets on restart. |
| Exact Stellar CLI commands for `deploy --test-dollar` | Not needed: S3 chose primary testnet USDC. Keep only as fallback. |
| Whether `stellar contract verify` supports the deployed WASM | **Answered in Step 5.** Not supported by pinned Stellar CLI `30.0.1`: `stellar contract verify --help` returns `error: unrecognized subcommand 'verify'`. No source/WASM verification claim is made; deployment, read-only `get_config()` / balances, `doctor` and e2e testnet evidence are used instead. |
| Testnet ledger close time and TTL | **Answered in S2.** About 5 s per ledger; 30 days = `518,400` ledgers; `threshold = extend_to` bumps on every write. See §4.5. |
| Testnet transaction time for 6 txs (hosted demo target) | **Answered in S4 (stub) and Step 4 (real app).** Stub: six classic testnet USDC txs in 27.6 s server time. Real app: 6 Soroban txs (create, 2 pays, 3 issues) in `28,663 ms` hosted and `28,583 ms` local, inside the 60 s target; full transaction list in `docs/evidence.md`. Step 6 `e2e` should re-measure from a clean DB. |

## 8. Notes and gaps

- **Stellar CLI version:** upgraded from `28.1.0` to pinned `30.0.1` on 2026-12-22 (official tarball, SHA-256 verified against the GitHub release digest). `stellar contract build` and `deploy` work with `wasm32v1-none`.
- **S2 scratch contract:** `CAVFW7...` is a minimal S2 spike contract, not `mwanga-lease`. It has no events, no token logic, and lease id is fixed to 1. The real contract is built in Step 2; use `threshold = extend_to` for TTL bumps and the customer as transaction source for `pay`.
- **Node 24:** not tested (`nvm install 24` timed out). Node `22.22.1` is pinned; Node `26.13.0` was used for the library's native TS tests.
- **Token type constants differ by language:** Node exports `TOKEN_TYPE_SET_TIME = 1`, `TOKEN_TYPE_ADD_TIME = 2`; the Python enum is `ADD_TIME = 1`, `SET_TIME = 2`, `DISABLE_PAYG = 3`, `COUNTER_SYNC = 4`. The token bytes and counts interoperate. The TS wrapper must always use `constants.*`, never hardcode 1 or 2.
- **998 decoding differs by library surface:** Node `Meter` returns `{ value: 998, type: SET_TIME }`; Python returns `value = None`, `type = DISABLE_PAYG`. The token and count are identical. The contract records `TokenKind::Ownership` with value `998`.
- **`usedCounts` detail:** after a Set Time token, the library stores a wide range of used counts, including negative numbers. `simulatorView` may show this list as-is or show a clearer summary; decide in Step 3 and document it.
- **S3 DEX liquidity:** testnet DEX offers can change or reset. `fund` must quote `/paths` and use `sendMax` headroom; Circle faucet is a manual fallback only. S3 scratch keys were removed after recording results.
- **S4 host stub:** Railway trial, one Node process with a 500 MB volume at `/data`; Node `22.22.1`; `node:sqlite` is experimental and prints a warning. The volume must be mounted before SQLite writes. Set the single-run lock before any `await`. Stub URL and public keys are in §6; test secrets are Railway variables only. The stub was replaced by the real app in Step 4; see §6.6.
- **Demo cooldown duration:** `DEMO_COOLDOWN_MS` defaults to 30 s measured from `last_demo_run_at` (run start), per `ARCHITECTURE.md` §6.4. Real runs took 49–61 s in the follow-up test, so an immediate retry after a long run may be accepted. The fixed number and rule were not changed.
- **Step 2 deploy:** the Step 2 contract was `CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK` (WASM hash `4527bfdc...`, ledger `6392266`). On 2026-12-26 the contract was redeployed with the index cap (100 entries) and view TTL extensions at `CASRX4QFNMXZIHLOB2U7GIU2DBNB63OZGQ7YA4N2J3LHQMGGBA424M6B` (WASM hash `8836e9e1...`, ledger `6456473`). `deployments/testnet.json` records the public addresses; current evidence is in `docs/evidence.md`.
- **Testnet reset:** if testnet resets, rerun S2/S3 proofs and refresh `docs/evidence.md` and `deployments/testnet.json`.

## 9. Gate status

| Gate | Status |
|---|---|
| S1 proven (80 vectors, scenario, parity/count, 998, Python cross-check) | **PASS** — see `docs/interop.md` |
| S2 proven (tx hash + USDC moved + contract balance 0) | **PASS** — tx `af941315...b61bc`, see §4 |
| S3 proven (repeatable 50 USDC recipe) and asset decision recorded | **PASS** — two fresh accounts got `50.0000000` USDC each via the DEX swap recipe; chosen asset is testnet USDC SAC `CBIELTK6...`; `TMUSDC` not used. See §5. |
| S4 proven (hosted stub 6-tx run, persistent SQLite, low funds, rate limits) | **PASS** — Railway stub at `https://web-production-3ea42785.up.railway.app`; 6 txs in 27.6 s server / 31.2–35.7 s HTTP; SQLite survived restart and redeploy; `low_funds` 503, `cooldown` 429, `busy` 409. See §6. |
| S4 hosting target | Human chose Railway on 2026-12-22 and approved the device-code login. |
| Step 2 gate (contract complete, `cargo test` green, scripted pay → issue → simulator accept on testnet) | **PASS** — 25 unit tests pass; contract `CCFUX...` deployed; lease 1 flow proof in `docs/evidence.md`. |
| Step 3 gate (`packages/sdk`, golden fixtures, `verify-tokens`, vitest) | **PASS** — `npm run verify-tokens` passes (80/80 vectors encode + decode, lifecycle scenario, golden fixtures); 20 offline vitest tests pass; live read-only vitest check (`MWANGA_LIVE_TESTNET=1`) matches deployed contract `CCFUX...` and Step 2 evidence; typecheck passes. |
| Step 4 gate (web app pages, API, SQLite, hosted `/demo` with no wallet) | **PASS** — typecheck and Next build pass; hosted `/demo` run 1 (lease `6`) completed 6 testnet txs in `28,663 ms` with no wallet; local `/demo` run 3 (lease `5`) completed in `28,583 ms`; SQLite on Railway volume `/data`; hosted `/api/health` `ok: true`; browser checks on `/demo`, `/operator`, `/pay/[id]`, `/simulator/[id]` and simulator replay rejection. Follow-up 2026-12-24: local production server returned `busy` 409, `cooldown` 429 with `Retry-After`, `daily_limit` 429 and `low_funds` 503; browser wallet-signed `pay` on `/pay/11` completed with the Albedo web wallet (lease `owned`, tokens `903823667`, `274941664`, simulator `paygEnabled: false`). A browser extension wallet is not tested. See §6.6 and `docs/evidence.md`. |
| Step 5 gate (scripts `fund`, `seed`, `doctor`, `e2e`, `demo`; CI; fresh clone -> `npm run demo`; `doctor`) | **PASS** — `seed` created demo lease `#12` and was idempotent on rerun; `doctor` passed locally (10 checks) and with `--remote` on `https://web-production-3ea42785.up.railway.app` (11 checks); `fund` recycled 7.00 USDC after each e2e; `e2e` passed twice in a row (leases `#13`/`#14`, tokens `129277530`/`889996530`/`035185521`; leases `#15`/`#16`, tokens `653114979`/`740818979`/`191337970`); clean copy with no `.env`/`.next`/`data` ran `npm ci` and `npm run demo`, built, and served `/` and `/demo` HTTP 200; `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test --workspace` (25 tests), `npm ci`, `npm run typecheck`, `npm test`, `npm run verify-tokens`, `npm run build` pass. GitHub Actions run `51574231457` passed on commit `d6a3f86`; clean clone `npm ci` then `npm run demo` passed (see `docs/evidence.md`). `stellar contract verify` unsupported by CLI `30.0.1`. See `docs/evidence.md`. |
| Step 6 gate (interop, security, README evidence/limits, MIT license, hosted clean-browser smoke test) | **PASS** — `docs/interop.md` has the project wrapper verification (80/80 vectors, scenario, golden fixtures, 20 SDK tests + 25 contract tests); `docs/security.md` records the trust model; README has the required sections; `LICENSE` is MIT with the OpenPAYGO Apache-2.0 notice kept in `packages/sdk/src/vectors/NOTICE`; clean incognito browser run on the hosted `/demo` completed Run #2 (lease `#19`, six txs, tokens `480247085`/`774145085`/`328980076`) with no console errors, simulator replay rejected (`old token: this code was already used.`, days unchanged), `/pay/19` read-only and `/operator` rendered, and `fund` recycled 7.00 USDC (tx `086f334b...5226c5e`) to restore demo customer 50.00 USDC. Video (Step 7) and DoraHacks submission (Step 8) are pending. See `docs/evidence.md`. |
| Stop-and-ask event | S4 was blocked until the human chose Railway; no S1/S2 failure. |
