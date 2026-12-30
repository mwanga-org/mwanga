# Mwanga — Testnet Evidence

All entries are Stellar testnet only. Testnet USDC has no value. Never record a secret, device key or signed XDR in this file.

## 2026-12-30 — Current deployment: contract redeployed with TokenKind::Sync (999)

- Contract ID: `CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2`
- Stellar Expert: https://stellar.expert/explorer/testnet/contract/CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2
- WASM: `mwanga-lease` built with Stellar CLI `30.0.1` and `soroban-sdk 30.0.0`; SHA-256 `c476e00a38d66fbc440da658dc664b2ada779a84daaff87def28a09fd9b174b7` (15,321 bytes; 13 exported functions).
- Upload WASM tx: `e27f02ac28896cbc9eafa74b8ef19602f6159acfeba3e4740b190bba3a11e8ff` (ledger `6520780`, `2026-12-30T10:46:02Z`).
  - https://stellar.expert/explorer/testnet/tx/e27f02ac28896cbc9eafa74b8ef19602f6159acfeba3e4740b190bba3a11e8ff
- Deploy tx: `874ff8de645868f8081e16d9b0ba0b476b95225ab45c162e881383fdd86f2d17` (ledger `6520781`, `2026-12-30T10:46:07Z`).
  - https://stellar.expert/explorer/testnet/tx/874ff8de645868f8081e16d9b0ba0b476b95225ab45c162e881383fdd86f2d17
- Constructor: `__constructor(owner, usdc)` with owner `GAUBRHRMA2OTS2SL2IVHJXFA5KHUZNXHCWMLOXDUP3Y7SWFRW7XGDTVT` and USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
- Config read back: owner matches, USDC matches asset SAC, `paused = false`. `stellar contract info interface` on the deployed contract shows `TokenKind { Days, Ownership, Sync }`. Fetched deployed WASM SHA-256 matches the source build: `c476e00a38d66fbc440da658dc664b2ada779a84daaff87def28a09fd9b174b7`. `deployments/testnet.json` now points to this contract, `deployedAtLedger: 6520781`, and `supportsCounterSync: true`.
- Fresh testnet 999 flow on this contract (lease `#1`, fresh device serial `MWANGA-999-1798627714223-BFF67B`, `device_hash` `4d4ffa83ed818f215011cc81215f4372044669887d0afd2f5a0b854fe869266a`; device key never printed or stored in this file):

| Step | Tx hash | Result / proves |
|---|---|---|
| `create_lease` | `22e583c409da9d64f000084de2e4c0b7e9d94e89f06dc47c2e79441498026d13` | Lease #1 Active; 14 days at 0.50 USDC/day; start_count 0 |
| `pay` 7 days | `37ac123d90304f9d4572574d09858be8c74a3745546d3e300af71ba903ca0d55` | Customer −3.50 USDC; operator +3.50 USDC; paid_days 7; contract USDC 0 |
| `issue_token` Days 7 | `8287a6f5b630b365d55706fd9e7d2bd1832e20ca6b575ca411dc3a21baf71a40` | seq 1; token `430993250`; count 2; value 7 |
| `issue_token` Sync 999 | `69724bad3a27c553bc572607ba8386ac36c0ae254888934a096fd0b1efe7a2b4` | seq 2; token `297109242`; count 3; value 999; paid_days 7; token_days 7; last_token_count 3; status Active |
| `pay` 7 days | `7d4effe4b0ce2bda4e227111fd2ab19d65d80b3591ef87fa5c614f0cdd3befa2` | Customer −3.50 USDC; operator +3.50 USDC; paid_days 14; contract USDC 0 |
| `issue_token` Days 7 (after sync) | `f0103c52aa340e7c7e91023d172cdf7f2436faee8a10ba97f56c4f5ba57dc00e` | seq 3; token `285988250`; count 4; value 7; next count accepted after sync |

- Tx links: https://stellar.expert/explorer/testnet/tx/22e583c409da9d64f000084de2e4c0b7e9d94e89f06dc47c2e79441498026d13 ; https://stellar.expert/explorer/testnet/tx/37ac123d90304f9d4572574d09858be8c74a3745546d3e300af71ba903ca0d55 ; https://stellar.expert/explorer/testnet/tx/8287a6f5b630b365d55706fd9e7d2bd1832e20ca6b575ca411dc3a21baf71a40 ; https://stellar.expert/explorer/testnet/tx/69724bad3a27c553bc572607ba8386ac36c0ae254888934a096fd0b1efe7a2b4 ; https://stellar.expert/explorer/testnet/tx/7d4effe4b0ce2bda4e227111fd2ab19d65d80b3591ef87fa5c614f0cdd3befa2 ; https://stellar.expert/explorer/testnet/tx/f0103c52aa340e7c7e91023d172cdf7f2436faee8a10ba97f56c4f5ba57dc00e
- On-chain record for lease #1 seq 2: kind `sync`, value `999`, count 3, token `297109242`. Final lease #1 state: Active; paid_days 14; token_days 14; last_token_count 4; token_seq 3; records: seq 1 days `430993250` count 2, seq 2 sync `297109242` count 3, seq 3 days `285988250` count 4.
- Simulator on lease #1: entered `430993250` (value 7, count 2, PAYGo on, ~7 days left); entered `297109242` (value 999, count 3, type 1, accepted; daysLeft stayed 7.00 and PAYGo stayed on); entered `285988250` (value 7, count 4, accepted; daysLeft ~14). A second simulator started at count 10 accepted `297109242` and moved to count 3 with no days added.
- Negative check (simulation only, no fee): on fresh lease #2 (create tx `2cb6e7f41069b1cb349b378b44c51433637d01dd204040e713ca0912317549cf`), `issue_token Sync` with `days = 1` returned `InvalidDays`.
- Balances: operator `17.00 → 24.00` USDC (+7.00); demo customer `36.00 → 29.00` USDC (−7.00); contract USDC 0.00.
- Read-only live check: `MWANGA_LIVE_TESTNET=1 npx vitest run packages/sdk/src/__tests__/contracts.live.test.ts` passed against this contract and matched lease #1, its three token records (including seq 2 sync `297109242`, value 999), config, and tx hashes in this file.
- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. The app has a guarded 999 issue action in `/operator` that needs the operator key and appears only when `supportsCounterSync` is true and the lease is active. Testnet only; testnet USDC has no value.

### Hosted deployment (2026-12-30)

- Railway deployment `af7a82b6-4578-49d0-9520-f0d5bd8f0633` (created `2026-12-30T11:23:36Z`) reached `SUCCESS` at https://mwanga.up.railway.app. It was deployed from the local folder and includes the 999 counter-sync issue action in `/operator`.
- `GET /api/health` returned HTTP 200 with `ok: true`, `lowFunds: false`, `errors: []`, `db.ok: true`, and contract `CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2` with `paused: false` and `matchesAsset: true`. Startup cleared the old-contract rows, so the watcher showed `checked: 0` and backup health showed `starting`.
- `GET /status` returned HTTP 200 and showed the Contract, Payment watcher and Backups panels with OK marks. The 999 action is hidden when `supportsCounterSync` is false. Testnet only; testnet USDC has no value.

## 2026-12-26 — Previous deployment: contract redeployed with index cap and view TTL

- Contract ID: `CASRX4QFNMXZIHLOB2U7GIU2DBNB63OZGQ7YA4N2J3LHQMGGBA424M6B`
- Stellar Expert: https://stellar.expert/explorer/testnet/contract/CASRX4QFNMXZIHLOB2U7GIU2DBNB63OZGQ7YA4N2J3LHQMGGBA424M6B
- WASM: `mwanga-lease` built with Stellar CLI `30.0.1` and `soroban-sdk 30.0.0`; SHA-256 `8836e9e18b4c77a203e3078d36e88c49bc556adf2e0dc2c9ee943017ae291ad6` (15,136 bytes; 13 exported functions).
- Upload WASM tx: `fd9a2604eab79d20b50cbe7196aa35e61f504a572c15f745735f4e39b34829ff` (ledger `6456148`, `2026-12-26T17:00:00Z`).
  - https://stellar.expert/explorer/testnet/tx/fd9a2604eab79d20b50cbe7196aa35e61f504a572c15f745735f4e39b34829ff
- Deploy tx: `2ad34b64890978f564daebaf59e90e6c5c3c6071cfc10ca185ee977a7fb7a9ca` (ledger `6456473`, `2026-12-26T17:27:05Z`).
  - https://stellar.expert/explorer/testnet/tx/2ad34b64890978f564daebaf59e90e6c5c3c6071cfc10ca185ee977a7fb7a9ca
- Constructor: `__constructor(owner, usdc)` with owner `GAUBRHRMA2OTS2SL2IVHJXFA5KHUZNXHCWMLOXDUP3Y7SWFRW7XGDTVT` and USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
- Config read back: owner matches, USDC matches asset SAC, `paused = false` (`npm run doctor`, 10 pass, 0 warn, 0 fail).
- Fresh evidence on this contract: `npm run e2e` passed twice in a row (leases `#1` Owned / `#2` Cancelled and `#3` Owned / `#4` Cancelled; tokens `291592805`, `914790805`, `662812796` and `459681021`, `784116021`, `518381012`); `npm run fund` restored demo customer `8.00 → 50.00` USDC and operator `42.00 → 0.00` USDC; `npm run seed` created demo lease `#5`. The full entries are below from 2026-12-26 17:29 UTC onward.
- Hosted app: Railway deployment `ae8902ce-eee8-41c6-aa06-ac0098a25515` reached `SUCCESS`. The startup contract check cleared old-contract rows from the hosted SQLite volume; hosted `GET /api/health` returned 200 with `ok: true`. Browser `/demo` run #5 (lease `#6`) completed in 29.0 s with six testnet transactions: `bb2a5e30bb41047fc6468c5f04fb6374752b6620540ba0928aad0bb02c7e6022`, `4876c24da2f754904370c4db0edc4bcdef5251b5ac37a9afd51782182a6ed82a`, `737c1ffb4dc2ff66327cad5e2b148499843c12f0abaf4b1c0abe0f39e74e857f`, `8d2c898f8a0140f40f037faa1847a377bbf87d35be2f6b19939582632e3b1a07`, `bef1ac4d8bdd8eef39535957f4a3488b4a5d863526bb03c26b81578b797b0d2d`, `230aa7e792aca1f51dec916ba5d17b1f1a6dc58d74a0fa80a25f29e344e78f9c`; tokens `984593701` (7d, count 2), `795466701` (7d, count 4), `423433692` (998, count 5); simulator showed PAYGo disabled, 14.00 days left, last count 5, accepted tokens 3; no browser console errors. After the run, `npm run fund` tx `b39fef358a59d823490628d49da5de1e67a6bec2aa0300185a8e8fab304f3fb1` restored demo customer `43.00 → 50.00` USDC and operator `7.00 → 0.00` USDC. `npm run doctor -- --remote https://mwanga.up.railway.app` passed 11/11 (`ok: true`, `lowFunds: false`, `canRun: true`). Testnet only; testnet USDC has no value.
- Fee fix: early pay attempts on testnet failed with `insufficient_refundable_fee`. The SDK now adds resource-fee headroom to the Soroban transaction data before assembly. Earlier entries and intermediate instances (`CCRLCAH5PLTD3EE34QCAPJKLESKSX6PDLYNEI6WRVVMULM7UPQGJUB2S`, `CC4ULGTIAM4QGG3ZOZHVZ2BFOMC2GYC2R6IZ4QPSNTPTMGY6OSPJHOV3`, `CBXPAGGHN63AGFDJX2UAB5KYCCAB42452UHJ7JFZJKJSMU4AC3N6HT4K`) are historical testnet attempts, not the current deployment.
- Testnet only; testnet USDC has no value. The source changes live on this contract: lease index cap (100 entries) and TTL extension on views.

## 2026-12-23 — Step 2: deploy `mwanga-lease` and run the scripted pay → issue → simulator flow (previous contract)

### Deployment

- Contract: `mwanga-lease` (`soroban-sdk 30.0.0`), built with Stellar CLI `30.0.1`.
- Contract ID: `CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK`
- Stellar Expert: https://stellar.expert/explorer/testnet/contract/CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK
- WASM hash: `4527bfdc0d4ef309053a52c3e0702a4ebf2387672030ca7753160989f14266bc` (14,809 bytes; 13 exported functions).
- Constructor: `__constructor(owner, usdc)` with owner `GAUBRHRMA2OTS2SL2IVHJXFA5KHUZNXHCWMLOXDUP3Y7SWFRW7XGDTVT` and USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
- Upload WASM tx: `7958616d9988fd006692ab291fc08879ae99dcfa2a8034a4edac67024d6cecfe` (ledger `6392265`, `2026-12-23T00:16:22Z`).
  - https://stellar.expert/explorer/testnet/tx/7958616d9988fd006692ab291fc08879ae99dcfa2a8034a4edac67024d6cecfe
- Deploy tx: `42bc0f32c307c3f4d58eba49503010573e781d4f17797e8466abffd799eaa767` (ledger `6392266`, `2026-12-23T00:16:27Z`).
  - https://stellar.expert/explorer/testnet/tx/42bc0f32c307c3f4d58eba49503010573e781d4f17797e8466abffd799eaa767
- Config read back: owner `GAUBRHRMA2OTS2SL2IVHJXFA5KHUZNXHCWMLOXDUP3Y7SWFRW7XGDTVT`, USDC `CBIELTK6...`, `paused = false`.
- Public testnet accounts (no secrets in the repo):
  - owner/deployer: `GAUBRHRMA2OTS2SL2IVHJXFA5KHUZNXHCWMLOXDUP3Y7SWFRW7XGDTVT`
  - operator: `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH`
  - demo customer: `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`

### USDC funding for the flow (S3 recipe)

- Operator USDC trustline tx: `fe0b7d0f491f73d4707c28ec06c4451e9b57a2ca6aaaea725e8c1f8fb13f3d9f` (ledger `6392311`, source operator).
  - https://stellar.expert/explorer/testnet/tx/fe0b7d0f491f73d4707c28ec06c4451e9b57a2ca6aaaea725e8c1f8fb13f3d9f
- Customer USDC trustline tx: `8de720effefaa6585d03d8e1b644c62ab79c191c6697d3b5a09e0e62392bd764` (ledger `6392312`, source customer).
  - https://stellar.expert/explorer/testnet/tx/8de720effefaa6585d03d8e1b644c62ab79c191c6697d3b5a09e0e62392bd764
- Horizon `/paths` quote for 50 USDC: `23.6015190` XLM; `sendMax` `50` XLM; path `[]`.
- Customer XLM → USDC swap (`pathPaymentStrictReceive`, destination operator helper): `4777dd2c14ae3b4aca33360169f6844ebc15e3abac50ab70940b4f6a3bf8fda4` (ledger `6392313`).
  - https://stellar.expert/explorer/testnet/tx/4777dd2c14ae3b4aca33360169f6844ebc15e3abac50ab70940b4f6a3bf8fda4
- Operator → customer 50 USDC payment: `59e8ed230fb5a7edafdbbbf22babc4d26bafa144148e5249063e0553a4cb2458` (ledger `6392314`).
  - https://stellar.expert/explorer/testnet/tx/59e8ed230fb5a7edafdbbbf22babc4d26bafa144148e5249063e0553a4cb2458
- Customer USDC after setup: `50.0000000`; operator USDC: `0.0000000`.

### Scripted flow, lease 1

- Device: test device serial `MWANGA-STEP2-20261223-001`, `device_hash = SHA-256(serial) = 4ce23a057b55fb2cec063c3c676e4d126ee8b8c0196d6e36855c7290b0f81f62`.
- The device test key and starting code were generated for this flow with `openpayg-token-node 1.0.0` and kept only in a temporary local file (mode `600`, deleted after recording). They are not in the repo, this file or the logs. The contract stores only `device_hash`.
- Lease 1 terms: price `5_000_000` raw/day (`0.50` USDC), `total_days = 14`, `start_count = 0`.

| Step | Tx hash | Ledger (UTC) | Source account | Result / state | Proves |
|---|---|---|---|---|---|
| `create_lease` | `25ea5bc272b09a5eb58565d8487ee9c490a04e649bd7505dcd732d371a0eb674` | `6392344` (`2026-12-23T00:22:57Z`) | operator `GCPBJUL...` | Returned lease id `1`; status `Active`; `paid_days = 0`, `token_days = 0`, `last_token_count = 0`, `token_seq = 0`; `lease_count = 1` | Operator-signed lease creation with the fixed terms and device hash. |
| `pay` 7 days | `d17961b2a86ec45f2fb2df1e079ae65afb29218d757b510942cd2f035b4a0862` | `6392345` (`2026-12-23T00:23:02Z`) | customer `GC5OOOP...` | Returned `35_000_000` raw; `paid_days = 7`; customer USDC `50.0000000 → 46.5000000`; operator USDC `0.0000000 → 3.5000000`; contract USDC `0` | Customer-as-transaction-source `pay` moves testnet USDC directly from customer to operator. Nested SAC `transfer` auth is authorized by the customer envelope signature. Contract holds no funds. |
| `issue_token` Days 7 | `d8b8b24e30b377201debb46b3ff774052ee9ae13f6b1c23189839fe238074e3e` | `6392346` (`2026-12-23T00:23:07Z`) | operator `GCPBJUL...` | Returned seq `1`; token `261836890`, count `2` (even), value `7`; lease `token_days = 7`, `last_token_count = 2`, `token_seq = 1` | Operator-signed days token at an even count; token record stored on-chain. |
| Simulator enter `261836890` | local only | — | simulator | `accepted`; value `7`, count `2`, type `2` (`TOKEN_TYPE_ADD_TIME`); `paygEnabled = true`; `daysLeft ≈ 7` | Official OpenPAYGO `Meter` accepts the days token and adds 7 days. |
| `pay` 7 more days | `5bc68de8a3a90ca9576bc56774123e29d23eead5ffcf7a880fd646342ee49add` | `6392347` (`2026-12-23T00:23:12Z`) | customer `GC5OOOP...` | Returned `35_000_000` raw; `paid_days = 14`; customer USDC `46.5000000 → 43.0000000`; operator USDC `3.5000000 → 7.0000000`; contract USDC `0` | Second customer-source payment moves the remaining 3.50 USDC directly to the operator. |
| `issue_token` Days 7 | `698774f26225e6916924e6f2b02b1cec4b4b45625cebbb5abe01b0642b254ed4` | `6392349` (`2026-12-23T00:23:22Z`) | operator `GCPBJUL...` | Returned seq `2`; token `944564890`, count `4` (even), value `7`; lease `token_days = 14`, `last_token_count = 4`, `token_seq = 2` | Second days token follows count `2 → 4` (+2) and does not exceed `paid_days`. |
| Simulator enter `944564890` | local only | — | simulator | `accepted`; value `7`, count `4`, type `2`; `paygEnabled = true`; `daysLeft ≈ 14` | Official `Meter` accepts the second days token; total 14 days on the simulated device. |
| `issue_token` Ownership | `364b241029d6bc4802bf4c7a6d40e112c354610db081dbedbf55e2aa785b5ac0` | `6392350` (`2026-12-23T00:23:27Z`) | operator `GCPBJUL...` | Returned seq `3`; token `524430881`, count `5` (odd), value `998`; status `Owned`; `token_days = 14 = paid_days = total_days`; `last_token_count = 5`, `token_seq = 3` | Ownership token at odd count `4 → 5` (+1), only after full payment; lease ends `Owned`. |
| Simulator enter `524430881` | local only | — | simulator | `accepted`; value `998`, count `5`, type `1` (`TOKEN_TYPE_SET_TIME`); `paygEnabled = false` | Official `Meter` accepts the 998 ownership token and disables PAYGo; device stays on. |

- Tx links:
  - create_lease: https://stellar.expert/explorer/testnet/tx/25ea5bc272b09a5eb58565d8487ee9c490a04e649bd7505dcd732d371a0eb674
  - pay 7: https://stellar.expert/explorer/testnet/tx/d17961b2a86ec45f2fb2df1e079ae65afb29218d757b510942cd2f035b4a0862
  - issue Days 7: https://stellar.expert/explorer/testnet/tx/d8b8b24e30b377201debb46b3ff774052ee9ae13f6b1c23189839fe238074e3e
  - pay 7 more: https://stellar.expert/explorer/testnet/tx/5bc68de8a3a90ca9576bc56774123e29d23eead5ffcf7a880fd646342ee49add
  - issue Days 7 more: https://stellar.expert/explorer/testnet/tx/698774f26225e6916924e6f2b02b1cec4b4b45625cebbb5abe01b0642b254ed4
  - issue Ownership 998: https://stellar.expert/explorer/testnet/tx/364b241029d6bc4802bf4c7a6d40e112c354610db081dbedbf55e2aa785b5ac0
- On-chain token records (`list_tokens(1)`): 3 records, seq `1` (`Days`, value `7`, count `2`, token `261836890`), seq `2` (`Days`, value `7`, count `4`, token `944564890`), seq `3` (`Ownership`, value `998`, count `5`, token `524430881`).
- Final state: `lease_count = 1`; lease `1` status `Owned`; `token_days ≤ paid_days ≤ total_days` = `14 ≤ 14 ≤ 14`; contract USDC balance `0` at every check (initial, after each payment, final).
- Checks passed: lease creation, both customer-source payments, all three issue paths, simulator acceptance of all tokens, replay-free count order `2 → 4 → 5`, ownership status and PAYGo disable, on-chain token record count `3`.
- What this does **not** prove: the contract does not check token digits (no device key on-chain). Token digits are checked by the simulated device using the official OpenPAYGO `Meter`. This is a testnet flow, not a hardware test.

## 2026-12-23 — Step 4: web app demo runs on local and hosted Node with SQLite

All entries below are Stellar testnet only. Testnet USDC has no value. Device keys and operator/customer secrets are not recorded here. The simulator uses the official OpenPAYGO `Meter`; it is simulated hardware, not a hardware test.

### Hosted deployment

- Host: Railway project `mwanga-s4`, service `web`, one Node process with persistent volume `web-volume` at `/data`; SQLite at `/data/mwanga.db`.
- Public URL: `https://web-production-3ea42785.up.railway.app`
- Deployment `7a0c34f6-cbd0-4860-bea3-261bb4d49f96` `SUCCESS`; `railway.json` runs `npm run build` then `npm run start`.
- Host env names: `DATA_DIR=/data`, `HOSTED_DEMO=1`, `HOST=0.0.0.0`, `PUBLIC_URL`, `DEMO_DAILY_RUNS=20`, `DEMO_COOLDOWN_MS=30000`, `STELLAR_NETWORK=testnet`, `RPC_URL`, `HORIZON_URL`, and server-only `OPERATOR_SECRET` / `DEMO_CUSTOMER_SECRET` for the deployed operator and demo customer. `DEPLOY_SECRET` is not set.
- Hosted `GET /api/health` returned `ok: true`, `hostedDemo: true`, `contract.paused: false`, `contract.matchesAsset: true`, `db.ok: true`, both secrets configured, real testnet operator and demo customer balances, and no errors.

### Local run (lease 5, run 3)

- Local dev server at `http://127.0.0.1:3000`; run started `2026-12-23T14:20:38Z`; duration `28,583 ms`; 9 pipeline steps, 6 testnet transactions.

| Step | Tx hash | Result |
|---|---|---|
| `create_lease` | `e5c775073eab430177cf7e16deeb8be096ffe7ae82c439d23b2bce4eb3a7a25c` | Lease `5` created (14 days at 0.50 USDC/day). |
| `pay_7` | `d8a271a48725f801d2e4423e3ab7b0d65e7ec639c3515fb54b460e12edaaa6fb` | Customer paid 7 days; USDC moved directly customer → operator. |
| `issue_7` | `0984f3aec1011b9e3b752e1ca1646e3c4960b365d2a6b65db885a49cbd0218a4` | Days token `751631083`, count `2`, value `7`. |
| `device_enter_7` | local simulator | Accepted; 7 days added. |
| `pay_7_more` | `172638838163172476c8033640794d691a98882029e005b0a7ec8612da5389c8` | Customer paid 7 more days; USDC moved directly customer → operator. |
| `issue_7_more` | `460d6c944be1032a126b2bf73d1873e360b1c3c5afa3406581f946b45c506bfc` | Days token `467045083`, count `4`, value `7`. |
| `device_enter_7_more` | local simulator | Accepted; total 14 days added. |
| `issue_998` | `d3d850bbaf2b5238ec29cd649c83889a7ed7ddee4e8ea5383acbbf179efb1c18` | Ownership token `449946074`, count `5`, value `998`; lease `owned`. |
| `device_enter_998` | local simulator | Accepted; `paygEnabled = false`, `daysLeft = 14`. |

- Local browser checks: `/`, `/demo`, `/operator`, `/pay/5`, `/simulator/5` returned HTTP 200; `/demo` showed run 1 success and the full pipeline; `/operator` listed lease rows and tokens; `/pay/5` showed owned state with disabled pay buttons and three token cards; `/simulator/5` showed `Simulated hardware — official OpenPAYGO decoder`, `paygEnabled = false`, and the three entered tokens. Entering replay token `751631083` in the simulator UI returned `old token: this code was already used.` with no console errors.

### Hosted run (lease 6, run 1)

- Hosted `POST /api/demo/run` returned HTTP `202 {"runId": 1}`; run started `2026-12-23T14:30:49Z`; duration `28,663 ms`; 9 pipeline steps, 6 testnet transactions, no wallet needed.

| Step | Tx hash | Result |
|---|---|---|
| `create_lease` | `e0031190b7c6052764d86889085640b63b2e0b2e6ccfd59417c68a1a9da1a307` | Lease `6` created (14 days at 0.50 USDC/day). |
| `pay_7` | `57c8793525cd36e844e32d1d2d4698faf6fec1c3134e5d03d527b5ee778a523a` | Customer paid 7 days; USDC moved directly customer → operator. |
| `issue_7` | `6a4f543269330289e0f63c29f9b24a5cce7b2e67ad34726d00e59721598b7636` | Days token `765075400`, count `2`, value `7`. |
| `device_enter_7` | server simulator | Accepted; 7 days added. |
| `pay_7_more` | `0fbdbe565606981c4e30f709509d78ff0a03b409f92d1bed800ccb866990fc16` | Customer paid 7 more days; USDC moved directly customer → operator. |
| `issue_7_more` | `caa36d071e7083a94309fb76d9c3c1bed0744ed46cf1e24fda824c7b1efdc72b` | Days token `133466400`, count `4`, value `7`. |
| `device_enter_7_more` | server simulator | Accepted; total 14 days added. |
| `issue_998` | `e36f6c4a647d643d8b12df18416597c67134eb1c765c433dbac0656f0fcfaec0` | Ownership token `306909391`, count `5`, value `998`; lease `owned`. |
| `device_enter_998` | server simulator | Accepted; `paygEnabled = false`, `daysLeft = 14`. |

- Hosted run balances: demo customer USDC `25.50 → 18.50` (`-7.00`); operator USDC `24.50 → 31.50` (`+7.00`); contract balance remains 0 (no contract funding path).
- Hosted simulator state after run: entered tokens `["765075400", "133466400", "306909391"]`; `paygEnabled = false`; `lastCount = 5`; `daysLeft = 14`. Hosted replay `POST /api/leases/6/sim/enter` with `765075400` returned `result: "used"`, `value: -2`, and did not append the token.
- Hosted `GET /api/leases` returned lease 6 as `owned` with the three tokens above and device entries `["765075400", "133466400", "306909391"]`. Hosted `/`, `/demo`, `/operator`, `/pay/1`, `/simulator/1` returned HTTP 200; hosted `/demo` rendered the banner `Testnet — test funds only. Testnet USDC has no value.` and the run 1 steps for lease `#6`.
- Local API error checks observed during Step 4: invalid simulator token returned `200` with `lockedMinutes: 1`; issuing after owned returned `409 issue_failed`; issuing with no credit returned `409 no_credit`; a bad token body returned `400`; a missing lease returned `404`. The local run 2 failure (a device was locked by a manual invalid-token test) was recorded as a failed run with `device_enter_7` failed; run 3 above is the clean run.
- Rate-limit branches (`busy`, `cooldown`, `daily_limit`, `low_funds`) are implemented in `apps/web/lib/demo.ts` and use SQLite, but the hosted run did not explicitly exercise those branches; they remain for the Step 6 test pass. (Done on a local production test server in the 2026-12-24 follow-up below.)

### Limits of this Step 4 check

- No browser wallet extension was available, so a wallet-signed `pay` on `/pay/[leaseId]` was not completed in this browser. The read-only pay page, wallet-kit modal load and disabled owned state were checked; the SDK `pay` transaction path is proven on-chain by the Step 2 flow and by both Step 4 demo runs (server-side signing with the demo customer). Follow-up 2026-12-24: a wallet-signed `pay` on `/pay/[leaseId]` was completed with the Albedo web wallet via Stellar Wallets Kit in headless Chromium; no browser extension wallet was installed or tested (see below).
- The simulator acceptance/replay checks use the official OpenPAYGO `Meter` in software. They are not hardware tests.

### Step 4 follow-up: rate-limit pass and browser wallet pay (2026-12-24)

#### Rate-limit paths (local production server)

- Server: `npm run start` (production build) on `127.0.0.1:3000`, `DATA_DIR=/tmp/mwanga-step4-test`, `HOSTED_DEMO=1`, real testnet operator and demo customer keys; the hosted Railway app and `/data` DB were not changed. Test env overrides set `DEMO_COOLDOWN_MS` and `DEMO_DAILY_RUNS`.
- Busy: two concurrent `POST /api/demo/run` calls returned one `202 {"runId":1}` and one `409 {"error":"busy","message":"a demo run is already in progress"}`. Test run 1 (lease `7`) completed `ok` in `60,968 ms`; all 9 steps ok; simulator entered tokens `347171223` (days, count 2, value 7), `579606223` (days, count 4, value 7), `276704214` (ownership, count 5, value 998); final `paygEnabled = false`, `daysLeft = 14`. Customer USDC `18.50 → 11.50`; operator USDC `31.50 → 38.50`.
- Run 1 took 60.9 s, longer than the 30 s cooldown. An immediate retry after run 1 therefore got `202 {"runId":2}`. The cooldown in `apps/web/lib/demo.ts` starts at `last_demo_run_at` (run start), as `ARCHITECTURE.md` §6.4 specifies. With a run longer than the cooldown, a new run can start right after it finishes. The fixed 30 s value and the rule were not changed.
- Test run 2 (lease `8`) completed `ok` in `49,633 ms`; tokens `305071891` (days, count 2, value 7), `665323891` (days, count 4, value 7), `016877882` (ownership, count 5, value 998); final `paygEnabled = false`, `daysLeft = 14`; customer USDC `11.50 → 4.50`; operator USDC `38.50 → 45.50`. Run 2 tx hashes: `create_lease` `0fb61bd62fbf31aeba51e91e10403dcc8b9f4aa6c664b0148040a6b9c62acbed`; `pay_7` `546dc4f4f229897930acb74db3d92a50f1d92911f85617beacfa3976b6dc1df8`; `issue_7` `7bed99bb187b9819fa6bc1d39e406a2de707e11655aef127d5e946b7d58ab031`; `pay_7_more` `dd6d544c34d206fcf8535d876be33e4047c447db8f9826108449e7b0f224c65a`; `issue_7_more` `1da43ca6e024bf162eef21bd0d2575dfe3043394d2d23f930c36fb97c860ac5b`; `issue_998` `8844d8591c5d79c7bd4b7293ec7bad4528bb73a10a2ce8a5b31efd36da73d461`.
- Low funds: after run 2 the demo customer had `4.50` USDC (< `7.00`). `POST /api/demo/run` returned `503 {"error":"low_funds","message":"demo paused: low test funds","requiredUsdc":"7.00"}`. `GET /api/health` returned `lowFunds: true`, `demoCustomer.canRun: false`, `demoCustomer.low: true`; `/api/demo/state` returned `dailyRemaining: 18`, no new run row.
- Cooldown: test server restarted with `DEMO_COOLDOWN_MS=300000`; the temp test DB `kv.last_demo_run_at` was set to the current time as a test fixture (not a production path). `POST /api/demo/run` returned `429 {"error":"cooldown","message":"wait 300s before the next demo run","retryAfterS":300}` with `retry-after: 300` header and no new run. An earlier cooldown check returned `retryAfterS: 280` without the header; `apps/web/lib/http.ts` now sets `Retry-After` from `retryAfterS`, and the retest confirmed the header.
- Daily limit: test server restarted with `DEMO_DAILY_RUNS=2` and `DEMO_COOLDOWN_MS=0` on the same temp DB (2 runs that UTC day). `POST /api/demo/run` returned `429 {"error":"daily_limit","message":"daily demo limit reached. Try again tomorrow (UTC).","dailyLimit":2}`; `/api/demo/state` returned `dailyRemaining: 0`; no new run.
- Restored demo customer USDC from the operator with a classic testnet USDC payment, tx `722acfb874240065033e268c772b68e02857e25271187a80be14c48b58e946c7` (`45.50` USDC): customer `4.50 → 50.00`; operator `45.50 → 0.00`; `/api/health` `ok: true`, `lowFunds: false`.
- Fresh-eyes fixes in this pass: `PayClient.tsx` double-click guard, active/remaining checks, separate issue and refresh error handling; `LeaseSummary.tsx` full customer and operator addresses; `SimulatorPanel.tsx` exact simulator phrase with period; `DemoPipeline.tsx` cooldown label from state; home `/demo` link and KMS wording; `health.ts`/`HealthCards.tsx`/`demo.ts` paused-contract handling; `http.ts` `Retry-After` header. `npm run typecheck` and `npm run build` passed after the fixes.

#### Browser wallet pay flow (Albedo web wallet)

- Browser: separate headless Chromium (`chromium-1248`) driven with Playwright, because the preview browser did not show the Albedo popup. Stellar Wallets Kit `2.8.0` with the Albedo web wallet module; no browser extension was installed or tested. The Albedo account was created and imported inside the popup from a throwaway testnet key; no key or signed XDR is recorded.
- Setup: fresh throwaway customer `GDXDBNEQVEOLXWQTSHYPHBC4AGNQTMARZLJALOSFP3S6Z7WZ4XN7T6BF`, Friendbot XLM, USDC trustline tx `dc1df5be4af3ad6b6734e94ebf06ff25dd47af01b1bbc1d530e755aac18138fa`, demo customer funding `0.50` USDC tx `4b1c99465f762414865851deb11e5829b105d1653928750805ffe490b504a300`. Lease `11` created through `POST /api/leases` (1 day at `0.50` USDC/day).
- Wallet connect: modal opened and listed Albedo; Albedo asked for `View public key`; after password confirmation the pay page showed `Connected as the lease customer.` and `GDXDB…7T6BF`, with `Pay 1 day` enabled.
- Pay: clicking `Pay 1 day` opened Albedo `Sign transaction` with `Network: testnet` and `Invoke contract CCFU…LZCK pay([MyAccount] GDXD…T6BF, 11u64, 1u32)`. After password confirmation:
  - `pay` tx `24c3234039c980a355fb9b4b7deb4abbc12760235140ab0cad8f865d9c033777` (SUCCESS, ledger `6416470`), `0.50` USDC from customer to operator.
  - `issue_token` days tx `9110e12c510da72fa8e2f3bb09efbeafc4cd785bd34bd4e03162783f45af2940` (SUCCESS, ledger `6416471`): token `903823667`, count `2`, value `1`.
  - `issue_token` ownership tx `e763713b9119de76fa4348da12b1ae7429f96c94e37355e45454beaa68fdadf8` (SUCCESS, ledger `6416472`): token `274941664`, count `3`, value `998`.
- UI banners: `Payment confirmed. Days token and ownership token (998) are ready.` and `Payment confirmed: 24c3234039…`.
- On-chain lease `11`: status `owned`, paid `1/1` day, token days `1`, last token count `3`, token seq `2`; tokens `[days 903823667 count 2 value 1, ownership 274941664 count 3 value 998]`.
- Simulator for lease `11`: initial `paygEnabled: true`, `lastCount: 0`, `daysLeft: 0`; `903823667` accepted (`value: 1`, `count: 2`, `type: 2`, `daysLeft: 1`); `274941664` accepted (`value: 998`, `count: 3`, `type: 1`, `paygEnabled: false`, `daysLeft: 1`); replay `903823667` returned `used`/`value: -2` and did not append the token.
- Balances: throwaway customer `0.50 → 0.0000000`; operator `0.00 → 0.50`; demo customer `48.00` during the flow. Operator returned `0.50` USDC to the demo customer, tx `c7d849f5314ba9b8fc69f8ddf01b22a6c767464cf805ea3eca25ae1959f51f78`. Final balances: demo customer `48.50`, operator `0.00`; `/api/health` `ok: true`, `lowFunds: false`, `demoCustomer.canRun: true`.
- Final demo customer is `48.50` USDC (target `50`, warn `< 14`): `1.00` USDC from an earlier test funding tx `1cb45afe31dc8fdead2d8c61556518b7a87076ac26a118d295e49801946b58ad` and `0.50` USDC from tx `a4dae3917c39f410ecb1ebdf2818e030a846de6cda9f1bdd67fc52c8b6069882` are in throwaway accounts whose temporary keys were lost when the test runner restarted or the script stopped. Testnet funds only.
- This proves the browser wallet-signed `pay` flow with the Albedo web wallet. It does not prove a browser extension wallet such as Freighter. The simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test.


## 2026-12-24 10:22:16 UTC — Step 5: seed demo lease

- Created demo lease #12 (14 days at 0.50 USDC/day, start_count 0) for demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH`.
- Device serial `MWANGA-DEMO-1798107728092-CD797E`; `device_hash` `b04fb11d6797db1654fc68630ebb4b1ead7cc72ce4ecedfeb53c7dcd1386e84b`; device id `6c05ace7b397ca3e370de82aa01b9eae`; device starting code `989841892`; device key stored in SQLite (not shown).
- create_lease tx: `4ba837183f46d08c6c9d85ae2f362cce74344caf9f0ca686c368ed79ffce0387` (https://stellar.expert/explorer/testnet/tx/4ba837183f46d08c6c9d85ae2f362cce74344caf9f0ca686c368ed79ffce0387).
- DB: lease row, device row, and `kv.demo_lease_id = 12` written.


## 2026-12-24 10:22:23 UTC — Step 5: seed (idempotent)

- `kv.demo_lease_id = 12`; lease #12 is Active, operator/customer match deployments/testnet.json; no transaction sent.


## 2026-12-24 10:22:29 UTC — Step 5: doctor health check

- Result: 10 pass, 0 warn, 0 fail.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 48.50 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9998.59494 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9976.3795477 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled


## 2026-12-24 10:22:38 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail; remote `https://web-production-3ea42785.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 48.50 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9998.59494 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9976.3795477 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true


## 2026-12-24 10:22:46 UTC — Step 5: fund needs operator USDC (recipe fallback)

- Operator USDC short: operator 0.00, demo customer 48.50 (deficit 1.50); no payment sent; S3 recipe printed.


## 2026-12-24 10:23:30 UTC — Step 5: fund check

- No top-up needed: demo customer has 50.00 USDC (target 50.00); operator has 0.00 USDC.


## 2026-12-24 10:24:35 UTC — Step 5: e2e testnet flow (leases #13, #14)

Fresh run using operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` and demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; fresh device serial `MWANGA-E2E-1798107822502-8CEA7A`; `device_hash = SHA-256(serial) = ec4dcaec2a99dfe766d01145687072b85b2c3e8fae328d1cd1dc66879481c42c`; device key never printed or stored in this file.
Lease #13: 14 days at 0.50 USDC/day (5,000,000 raw/day), start_count 0, total paid 14 days (7.00 USDC).

| Step | Tx hash | Result / proves |
|---|---|---|
| create_lease | `b6e5645facba753516a3df3015114819d19b32328be6b4bcb8e28a2070354769` | lease #13; Active; paid_days 0; token_days 0; total_days 14; lease_count 13 |
| pay 7 days | `d3dbd3f6602e4b198381d90fd5a97169ff64e80ec65fa4679ee700a12c539a4f` | returned 35000000 raw; paid_days 7; operator 0.00 → 3.50; customer 50.00 → 46.50; contract USDC 0 |
| issue_token Days 7 (first) | `ef547ff49379fb75c8ab7107a203e752f78dd040f5763b51abd6a66cfb115bc1` | seq 1; token 129277530; count 2 (even, jump 0→2); value 7; token_days 7; last_token_count 2 |
| pay 7 more days | `256074b23e20a2234f8ad7ef68fd6d67858b08373e6b59ce66186178cd2810b8` | returned 35000000 raw; paid_days 14; operator 3.50 → 7.00; customer 46.50 → 43.00; contract USDC 0 |
| issue_token Days 7 (second) | `2eb4a003cd1f5d1c1553fd51e68c51b627aff23782c32e17528bbe22ff71cf0c` | seq 2; token 889996530; count 4 (even, jump 2→4); value 7; token_days 14; last_token_count 4 |
| issue_token Ownership | `9e2806b5df3d79912a94ab8c18c50e0b06fe69fe4e263603fd237d0d0ab6448e` | seq 3; token 035185521; count 5 (odd, jump 4→5); value 998; status Owned; token_days 14 = paid_days 14 = total_days 14 |
| create_lease (cancel test) | `3d97bc102a4a8efaa23234e36aa6b0204d14ea3c66e91f72d624b37f76f537a9` | lease #14; Active; paid_days 0; total_days 14 |
| cancel_lease | `1160890bbd2278cb10db16ee05adc3d07d259f3b8845daaaf1b6230c84754e94` | lease #14 cancelled |

- Tx links:
  - create_lease: https://stellar.expert/explorer/testnet/tx/b6e5645facba753516a3df3015114819d19b32328be6b4bcb8e28a2070354769
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/d3dbd3f6602e4b198381d90fd5a97169ff64e80ec65fa4679ee700a12c539a4f
  - issue_token Days 7 (first): https://stellar.expert/explorer/testnet/tx/ef547ff49379fb75c8ab7107a203e752f78dd040f5763b51abd6a66cfb115bc1
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/256074b23e20a2234f8ad7ef68fd6d67858b08373e6b59ce66186178cd2810b8
  - issue_token Days 7 (second): https://stellar.expert/explorer/testnet/tx/2eb4a003cd1f5d1c1553fd51e68c51b627aff23782c32e17528bbe22ff71cf0c
  - issue_token Ownership: https://stellar.expert/explorer/testnet/tx/9e2806b5df3d79912a94ab8c18c50e0b06fe69fe4e263603fd237d0d0ab6448e
  - create_lease (cancel test): https://stellar.expert/explorer/testnet/tx/3d97bc102a4a8efaa23234e36aa6b0204d14ea3c66e91f72d624b37f76f537a9
  - cancel_lease: https://stellar.expert/explorer/testnet/tx/1160890bbd2278cb10db16ee05adc3d07d259f3b8845daaaf1b6230c84754e94

- Simulator enter `129277530`: **accepted**; value 7, count 2, type 2; PAYGo on; daysLeft ≈ 7.
- Simulator replay `129277530`: **used**; value -2, count null; meter count unchanged (2); expiration unchanged (no extra days).
- Simulator enter `889996530`: **accepted**; value 7, count 4, type 2; PAYGo on; daysLeft ≈ 14.
- Simulator enter `035185521`: **accepted**; value 998, count 5, type 1; `paygEnabled = false`; device owned.

### Negative checks (simulation only, no fees)

| Negative check | Result | How |
|---|---|---|
| wrong customer pay (operator as source): NotCustomer | `pay` simulation |
| wrong operator issue_token (customer as source): NotOperator | `issue_token` simulation |
| days token count + 3: InvalidTokenCount | `issue_token` simulation |
| ownership before full payment: NotFullyPaid | `issue_token` simulation |
| cancel after one payment: LeaseHasPayments | `cancel_lease` simulation |
| overpay after full payment: ExceedsLease | `pay` simulation |
| pay after Owned: LeaseNotActive | `pay` simulation |
| issue_token after Owned: LeaseNotActive | `issue_token` simulation |
| pay after cancel: LeaseNotActive | `pay` simulation on cancelled lease #14 |

### Simulator and balances

- Official OpenPAYGO `Meter` final state: `paygEnabled = false`, `lastCount = 5`, entered final token 998.
- Balances: operator USDC 0.00 → 7.00 (+7.00); demo customer USDC 50.00 → 43.00 (-7.00); contract USDC 0 before, after each payment, and final.
- Lease #13: status Owned; paid_days 14; token_days 14; last_token_count 5; token_seq 3; on-chain token records: 3 (`129277530` value 7 count 2; `889996530` value 7 count 4; `035185521` value 998 count 5).
- Lease #14: Active → Cancelled; simulated `pay` returned `LeaseNotActive`. `lease_count`: 12 → 14.
- What this proves: fresh leases and devices on testnet; customer-signed pay moves testnet USDC directly to the operator with contract balance 0; operator-signed days and ownership tokens follow count/parity rules; the official OpenPAYGO Meter accepts them, rejects replay, and disables PAYGo on 998; the contract enforces all negative rules in simulation.
- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. Testnet only; testnet USDC has no value.


## 2026-12-24 10:25:00 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `e7c8bf2571e93e1d58aea17cabfecc3acebadb6fa8e50823a1b8cf385a5af469` (https://stellar.expert/explorer/testnet/tx/e7c8bf2571e93e1d58aea17cabfecc3acebadb6fa8e50823a1b8cf385a5af469).
- Demo customer USDC: 43.00 → 50.00; operator USDC: 7.00 → 0.00; target 50.00.
- XLM: operator 9998.4960169, demo customer 9975.6229946.
- Testnet only; testnet USDC has no value.


## 2026-12-24 10:26:02 UTC — Step 5: e2e testnet flow (leases #15, #16)

Fresh run using operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` and demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; fresh device serial `MWANGA-E2E-1798107907004-7945B2`; `device_hash = SHA-256(serial) = 6e7a74a94ae793cbe4ae09bdb3982299a9323a88aba324d18832e0647ae0b09b`; device key never printed or stored in this file.
Lease #15: 14 days at 0.50 USDC/day (5,000,000 raw/day), start_count 0, total paid 14 days (7.00 USDC).

| Step | Tx hash | Result / proves |
|---|---|---|
| create_lease | `b8c105a1490458f95c40ee1438ae5249919c34b268effae535aae162fdca6da1` | lease #15; Active; paid_days 0; token_days 0; total_days 14; lease_count 15 |
| pay 7 days | `71e17ae35f1aa8a2d7403b1abc6e9990dd9bafc6dbe0402f5f414bfcb0149fdd` | returned 35000000 raw; paid_days 7; operator 0.00 → 3.50; customer 50.00 → 46.50; contract USDC 0 |
| issue_token Days 7 (first) | `884570b84becf579c8bf097034ee45ebec2a2f50c9b748d6992dfd1070738438` | seq 1; token 653114979; count 2 (even, jump 0→2); value 7; token_days 7; last_token_count 2 |
| pay 7 more days | `964a2aff816c96c376989821600e49c55287eb49a2e5e12cd5763c7175436758` | returned 35000000 raw; paid_days 14; operator 3.50 → 7.00; customer 46.50 → 43.00; contract USDC 0 |
| issue_token Days 7 (second) | `f54b4e0584284d256cf2bce8e3cd6ddbdb58b31aefabbeb103f563f5512a7a3b` | seq 2; token 740818979; count 4 (even, jump 2→4); value 7; token_days 14; last_token_count 4 |
| issue_token Ownership | `e2d2d40ca316558957853a7e63fe7ede541faf967078f8fb15124ef66ec07ccd` | seq 3; token 191337970; count 5 (odd, jump 4→5); value 998; status Owned; token_days 14 = paid_days 14 = total_days 14 |
| create_lease (cancel test) | `840c18feb4f447c3bc3852fb1b4045a87921af2dce1bd20631e668792b11a2b9` | lease #16; Active; paid_days 0; total_days 14 |
| cancel_lease | `c979795394168c727989dcc14f915b3293709beaf99d1a068896d05d049975f4` | lease #16 cancelled |

- Tx links:
  - create_lease: https://stellar.expert/explorer/testnet/tx/b8c105a1490458f95c40ee1438ae5249919c34b268effae535aae162fdca6da1
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/71e17ae35f1aa8a2d7403b1abc6e9990dd9bafc6dbe0402f5f414bfcb0149fdd
  - issue_token Days 7 (first): https://stellar.expert/explorer/testnet/tx/884570b84becf579c8bf097034ee45ebec2a2f50c9b748d6992dfd1070738438
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/964a2aff816c96c376989821600e49c55287eb49a2e5e12cd5763c7175436758
  - issue_token Days 7 (second): https://stellar.expert/explorer/testnet/tx/f54b4e0584284d256cf2bce8e3cd6ddbdb58b31aefabbeb103f563f5512a7a3b
  - issue_token Ownership: https://stellar.expert/explorer/testnet/tx/e2d2d40ca316558957853a7e63fe7ede541faf967078f8fb15124ef66ec07ccd
  - create_lease (cancel test): https://stellar.expert/explorer/testnet/tx/840c18feb4f447c3bc3852fb1b4045a87921af2dce1bd20631e668792b11a2b9
  - cancel_lease: https://stellar.expert/explorer/testnet/tx/c979795394168c727989dcc14f915b3293709beaf99d1a068896d05d049975f4

- Simulator enter `653114979`: **accepted**; value 7, count 2, type 2; PAYGo on; daysLeft ≈ 7.
- Simulator replay `653114979`: **used**; value -2, count null; meter count unchanged (2); expiration unchanged (no extra days).
- Simulator enter `740818979`: **accepted**; value 7, count 4, type 2; PAYGo on; daysLeft ≈ 14.
- Simulator enter `191337970`: **accepted**; value 998, count 5, type 1; `paygEnabled = false`; device owned.

### Negative checks (simulation only, no fees)

| Negative check | Result | How |
|---|---|---|
| wrong customer pay (operator as source): NotCustomer | `pay` simulation |
| wrong operator issue_token (customer as source): NotOperator | `issue_token` simulation |
| days token count + 3: InvalidTokenCount | `issue_token` simulation |
| ownership before full payment: NotFullyPaid | `issue_token` simulation |
| cancel after one payment: LeaseHasPayments | `cancel_lease` simulation |
| overpay after full payment: ExceedsLease | `pay` simulation |
| pay after Owned: LeaseNotActive | `pay` simulation |
| issue_token after Owned: LeaseNotActive | `issue_token` simulation |
| pay after cancel: LeaseNotActive | `pay` simulation on cancelled lease #16 |

### Simulator and balances

- Official OpenPAYGO `Meter` final state: `paygEnabled = false`, `lastCount = 5`, entered final token 998.
- Balances: operator USDC 0.00 → 7.00 (+7.00); demo customer USDC 50.00 → 43.00 (-7.00); contract USDC 0 before, after each payment, and final.
- Lease #15: status Owned; paid_days 14; token_days 14; last_token_count 5; token_seq 3; on-chain token records: 3 (`653114979` value 7 count 2; `740818979` value 7 count 4; `191337970` value 998 count 5).
- Lease #16: Active → Cancelled; simulated `pay` returned `LeaseNotActive`. `lease_count`: 14 → 16.
- What this proves: fresh leases and devices on testnet; customer-signed pay moves testnet USDC directly to the operator with contract balance 0; operator-signed days and ownership tokens follow count/parity rules; the official OpenPAYGO Meter accepts them, rejects replay, and disables PAYGo on 998; the contract enforces all negative rules in simulation.
- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. Testnet only; testnet USDC has no value.


## 2026-12-24 10:26:15 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `ae149b67c6956f2fe8034effbeb52af4144c539d958e4494c28d7a39da74e87d` (https://stellar.expert/explorer/testnet/tx/ae149b67c6956f2fe8034effbeb52af4144c539d958e4494c28d7a39da74e87d).
- Demo customer USDC: 43.00 → 50.00; operator USDC: 7.00 → 0.00; target 50.00.
- XLM: operator 9998.3971981, demo customer 9975.620148.
- Testnet only; testnet USDC has no value.


## 2026-12-24 10:26:22 UTC — Step 5: doctor health check

- Result: 10 pass, 0 warn, 0 fail.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9998.3971981 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.620148 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled


## 2026-12-24 10:26:31 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail; remote `https://web-production-3ea42785.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9998.3971981 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.620148 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true


## 2026-12-24 10:30:12 UTC — Step 5: local demo launcher

- `npm run demo` started the production web app at `http://127.0.0.1:3100` on 127.0.0.1:3100; `GET /` returned HTTP 200; server keys configured: yes.


## 2026-12-24 — Step 5: scripts, CI, demo launcher and verification results

### Top-up before e2e (S3 recipe)

- Before the first e2e run the demo customer had `48.50` USDC and the operator had `0.00` USDC. The S3 recipe was run manually for the `1.50` USDC shortfall: Horizon `/paths` quoted `0.7536963` XLM for `1.50` USDC; customer `pathPaymentStrictReceive` with `sendMax` `50` XLM to the operator helper, then operator `payment` of `1.50` USDC to the customer.
  - swap tx: `f24154e0b7d3befb22a8b13317765ca971a0571b938890550b666c32722071cb` — https://stellar.expert/explorer/testnet/tx/f24154e0b7d3befb22a8b13317765ca971a0571b938890550b666c32722071cb
  - transfer tx: `8d2406d7a7f2fb50994733317903a268f2330b3686ea2c9a2229558e3b78a576` — https://stellar.expert/explorer/testnet/tx/8d2406d7a7f2fb50994733317903a268f2330b3686ea2c9a2229558e3b78a576
- Demo customer USDC after top-up: `50.00`; operator `0.00`. `npm run fund` then reported no top-up needed; its recipe fallback path was tested while the operator was short (exit 1, recipe printed, no transfer sent). After each e2e run, `npm run fund` moved `7.00` USDC from the operator back to the demo customer (tx `e7c8bf2571e93e1d58aea17cabfecc3acebadb6fa8e50823a1b8cf385a5af469` and tx `ae149b67c6956f2fe8034effbeb52af4144c539d958e4494c28d7a39da74e87d`).
- `npm run e2e` passed twice in a row: leases `#13`/`#14` (tokens `129277530`, `889996530`, `035185521`) and leases `#15`/`#16` (tokens `653114979`, `740818979`, `191337970`). Each run created a fresh device key in memory only (never logged or stored in evidence), fresh leases, and checked all negative cases in simulation. Final state: demo customer `50.00` USDC, operator `0.00` USDC; lease `#15` Owned and `#16` Cancelled.

### Check results (local, 2026-12-24)

- `cd contracts && cargo fmt --check` — PASS.
- `cd contracts && cargo clippy -- -D warnings` — PASS (after formatting and idiom-only fixes: range `contains`, `is_multiple_of(2)`, and removing a needless late init; contract behavior unchanged, 25 tests pass). The deployed testnet contract was not redeployed.
- `cd contracts && cargo test --workspace` — PASS, 25 passed, 0 failed.
- `npm ci` — PASS (531 packages installed; lockfile in sync).
- `npm run typecheck` — PASS (SDK + web).
- `npm test` — PASS (vitest + 25 contract tests).
- `npm run verify-tokens` — PASS (80/80 vectors encode and decode; lifecycle scenario and golden fixtures match).
- `npm run build` — PASS (Next.js production build).
- `npm run doctor` — PASS, 10 pass / 0 warn / 0 fail. `npm run doctor -- --remote https://web-production-3ea42785.up.railway.app` — PASS, 11 pass / 0 warn / 0 fail; remote `/api/health` returned `ok: true`, `lowFunds: false`, `contract.paused: false`, `db.ok: true`, `canRun: true`.
- `npm run seed` — created demo lease `#12` (tx `4ba837183f46d08c6c9d85ae2f362cce74344caf9f0ca686c368ed79ffce0387`), wrote the lease/device rows and `kv.demo_lease_id = 12`; second run reported lease `#12` Active and sent no transaction.
- `npm run demo` in the workspace — started production server on `127.0.0.1:3100`; `/`, `/demo`, `/operator` returned HTTP 200; `/api/health` returned `ok: true`, `hostedDemo: true`, `lowFunds: false`, demo customer `50.00` USDC, operator `0.00` USDC.
- Clean-copy check (`/tmp` copy with no `.env`, no `.next`, no `data`; removed after the check): `npm ci` then `npm run demo` detected the missing build, ran `npm run build`, started on `127.0.0.1:3101`, and served `/` and `/demo` HTTP 200. `/api/health` returned `ok: true`, `hostedDemo: false`, `secrets.operatorConfigured: false`, `secrets.demoCustomerConfigured: false`, `lowFunds: true`, `errors: []`: read-only pages work without keys; one-click demo runs need testnet keys (the hosted demo has them). The launcher printed a note about this.
- `npm run fund` — PASS after recycling (txs above); recipe fallback path exited 1 with the S3 recipe and no transfer when the operator USDC was short.
- CI workflow: `.github/workflows/ci.yml` added with contract and SDK/web jobs, no secrets. Equivalent commands passed locally as listed above; a GitHub Actions run has not been observed at that time (resolved: run [51574231457](https://github.com/mwanga-org/mwanga/actions/runs/51574231457) passed on commit `d6a3f86`; see the 2026-12-24 11:28:58 UTC entry below).

### Contract verification

- `stellar contract verify --help` with pinned Stellar CLI `30.0.1` returns `error: unrecognized subcommand 'verify'`. `stellar contract verify` is not supported by this CLI version and was not run; no source/WASM verification is claimed. Deployment checks, read-only `get_config()`, balances, `doctor` and the testnet e2e runs are the verification evidence.

### Limits of this Step 5 check

- The simulator checks use the official OpenPAYGO `Meter` in software; they are not hardware tests.
- `fund` implements a test-dollar mint/trustline path for `deployment.asset.isTestDollar` using an issuer secret, but it was not exercised because the project uses primary testnet USDC and no `TMUSDC` deployment exists. The primary USDC path (existing-account balance check, trustline presence check, operator recycle, recipe fallback) was exercised; Friendbot account creation and trustline creation were not needed because the operator and demo customer already existed with trustlines.
- The clean-copy demo check excluded secrets, so it verified read-only page startup and health; the one-click server-signed run with keys is covered by the hosted demo and Step 4/5 testnet runs, not by that clean copy.
- CI-equivalent commands pass locally; the GitHub Actions workflow was not run on GitHub in this session (resolved later: run [51574231457](https://github.com/mwanga-org/mwanga/actions/runs/51574231457) passed on commit `d6a3f86`; see the 2026-12-24 11:28:58 UTC entry below).
- Never record secrets, device keys, signed XDR or private keys in this file. Device keys from seed/e2e remain only in SQLite or in memory; leak scans for existing DB device keys and `.env` secrets found none in README/spikes/evidence.


## 2026-12-24 10:37:00 UTC — Step 5: doctor health check

- Result: 10 pass, 0 warn, 0 fail.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9998.3971981 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.620148 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled


## 2026-12-24 10:37:05 UTC — Step 5: fund check

- No top-up needed: demo customer has 50.00 USDC (target 50.00); operator has 0.00 USDC.


## 2026-12-24 10:45:14 UTC — Step 5: seed (idempotent)

- `kv.demo_lease_id = 12`; lease #12 is Active, operator/customer match deployments/testnet.json; no transaction sent.


## 2026-12-24 10:45:21 UTC — Step 5: fund check

- No top-up needed: demo customer has 50.00 USDC (target 50.00); operator has 0.00 USDC.


## 2026-12-24 10:45:32 UTC — Step 5: doctor health check

- Result: 10 pass, 0 warn, 0 fail.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9998.3971981 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.620148 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled


## 2026-12-24 10:45:43 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail; remote `https://web-production-3ea42785.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9998.3971981 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.620148 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true


## 2026-12-24 10:45:52 UTC — Step 5: local demo launcher

- `npm run demo` started the production web app at `http://127.0.0.1:3102` on 127.0.0.1:3102; `GET /` returned HTTP 200; server keys configured: yes.


## 2026-12-24 10:47:16 UTC — Step 5: e2e testnet flow (leases #17, #18)

Fresh run using operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` and demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; fresh device serial `MWANGA-E2E-1798109181537-7A0F63`; `device_hash = SHA-256(serial) = d351287f74337d72724076285b95c0761ad602b791e0d7e2798e33e62d0f1f8d`; device key never printed or stored in this file.
Lease #17: 14 days at 0.50 USDC/day (5,000,000 raw/day), start_count 0, total paid 14 days (7.00 USDC).

| Step | Tx hash | Result / proves |
|---|---|---|
| create_lease | `4379aa0c2b7420b1aece2a1e1ac29ae9a068448fa31adf2625895db443406c9b` | lease #17; Active; paid_days 0; token_days 0; total_days 14; start_count 0 |
| pay 7 days | `2b2469d8edfc117745dad1fb4f7ed079650f4b1e2fb8ab86ba6e082a7cf6d57c` | returned 35000000 raw; paid_days 7; operator 0.00 → 3.50; customer 50.00 → 46.50; contract USDC 0 |
| issue_token Days 7 (first) | `8b51071739827038484e566707057dd44785ed346b7a3305beef59915fa9a6c4` | seq 1; token 201996549; count 2 (even, jump 0→2); value 7; token_days 7; last_token_count 2 |
| pay 7 more days | `ccaa30bd5686aa642dc433de238bb955161ec44d7c94d96e22a63d4a27d510c1` | returned 35000000 raw; paid_days 14; operator 3.50 → 7.00; customer 46.50 → 43.00; contract USDC 0 |
| issue_token Days 7 (second) | `b21764078bc8e88239305040dde5c496c9d65f57fea37a7f32584f28af3bcb03` | seq 2; token 150579549; count 4 (even, jump 2→4); value 7; token_days 14; last_token_count 4 |
| issue_token Ownership | `6785e53039761a0a7583e084fb49a8efa5aae780ef8465f56c132badeeb0be70` | seq 3; token 015940540; count 5 (odd, jump 4→5); value 998; status Owned; token_days 14 = paid_days 14 = total_days 14 |
| create_lease (cancel test) | `1a39613276e212a67d41463877b11a922b58d18eecdabfbaae2d65540694a5f4` | lease #18; Active; paid_days 0; total_days 14 |
| cancel_lease | `a0325662c21752a51658ff35ecebbc6e632830524f351f2050172128ad2466e6` | lease #18 cancelled |

- Tx links:
  - create_lease: https://stellar.expert/explorer/testnet/tx/4379aa0c2b7420b1aece2a1e1ac29ae9a068448fa31adf2625895db443406c9b
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/2b2469d8edfc117745dad1fb4f7ed079650f4b1e2fb8ab86ba6e082a7cf6d57c
  - issue_token Days 7 (first): https://stellar.expert/explorer/testnet/tx/8b51071739827038484e566707057dd44785ed346b7a3305beef59915fa9a6c4
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/ccaa30bd5686aa642dc433de238bb955161ec44d7c94d96e22a63d4a27d510c1
  - issue_token Days 7 (second): https://stellar.expert/explorer/testnet/tx/b21764078bc8e88239305040dde5c496c9d65f57fea37a7f32584f28af3bcb03
  - issue_token Ownership: https://stellar.expert/explorer/testnet/tx/6785e53039761a0a7583e084fb49a8efa5aae780ef8465f56c132badeeb0be70
  - create_lease (cancel test): https://stellar.expert/explorer/testnet/tx/1a39613276e212a67d41463877b11a922b58d18eecdabfbaae2d65540694a5f4
  - cancel_lease: https://stellar.expert/explorer/testnet/tx/a0325662c21752a51658ff35ecebbc6e632830524f351f2050172128ad2466e6

- Simulator enter `201996549`: **accepted**; value 7, count 2, type 2; PAYGo on; daysLeft ≈ 7.
- Simulator replay `201996549`: **used**; value -2, count null; meter count unchanged (2); expiration unchanged (no extra days).
- Simulator enter `150579549`: **accepted**; value 7, count 4, type 2; PAYGo on; daysLeft ≈ 14.
- Simulator enter `015940540`: **accepted**; value 998, count 5, type 1; `paygEnabled = false`; device owned.

### Negative checks (simulation only, no fees)

| Negative check | Result | How |
|---|---|---|
| wrong customer pay (operator as source): NotCustomer | `pay` simulation |
| wrong operator issue_token (customer as source): NotOperator | `issue_token` simulation |
| days token count + 3: InvalidTokenCount | `issue_token` simulation |
| ownership before full payment: NotFullyPaid | `issue_token` simulation |
| cancel after one payment: LeaseHasPayments | `cancel_lease` simulation |
| overpay after full payment: ExceedsLease | `pay` simulation |
| pay after Owned: LeaseNotActive | `pay` simulation |
| issue_token after Owned: LeaseNotActive | `issue_token` simulation |
| pay after cancel: LeaseNotActive | `pay` simulation on cancelled lease #18 |

### Simulator and balances

- Official OpenPAYGO `Meter` final state: `paygEnabled = false`, `lastCount = 5`, entered final token 998.
- Balances: operator USDC 0.00 → 7.00 (+7.00); demo customer USDC 50.00 → 43.00 (-7.00); contract USDC 0 before, after each payment, and final.
- Lease #17: status Owned; paid_days 14; token_days 14; last_token_count 5; token_seq 3; on-chain token records: 3 (`201996549` value 7 count 2; `150579549` value 7 count 4; `015940540` value 998 count 5).
- Lease #18: Active → Cancelled; simulated `pay` returned `LeaseNotActive`. `lease_count`: 16 → 18.
- What this proves: fresh leases and devices on testnet; customer-signed pay moves testnet USDC directly to the operator with contract balance 0; operator-signed days and ownership tokens follow count/parity rules; the official OpenPAYGO Meter accepts them, rejects replay, and disables PAYGo on 998; the contract enforces all negative rules in simulation.
- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. Testnet only; testnet USDC has no value.


## 2026-12-24 10:47:30 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `158cea75a6a8c8070967878a457bcdb3c3013c09138316685b88835add56d8f4` (https://stellar.expert/explorer/testnet/tx/158cea75a6a8c8070967878a457bcdb3c3013c09138316685b88835add56d8f4).
- Demo customer USDC: 43.00 → 50.00; operator USDC: 7.00 → 0.00; target 50.00.
- XLM: operator 9998.2962239, demo customer 9975.6172924.
- Testnet only; testnet USDC has no value.


## 2026-12-24 10:47:38 UTC — Step 5: doctor health check

- Result: 10 pass, 0 warn, 0 fail.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9998.2962239 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.6172924 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled


## 2026-12-24 10:47:46 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail; remote `https://web-production-3ea42785.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9998.2962239 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.6172924 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true


## 2026-12-24 10:48:05 UTC — Step 5: local demo launcher

- `npm run demo` started the production web app at `http://127.0.0.1:3103` on 127.0.0.1:3103; `GET /` returned HTTP 200; server keys configured: yes.


## 2026-12-24 — Step 5: fresh-eyes review fixes and recheck

- Review fixes: `scripts/demo.ts` now removes signal listeners and exits cleanly when the child server stops; a direct SIGINT test exited with code `0`, closed port `3103`, and left no `next-server` process. `scripts/fund.ts` now skips trustline setup when the demo customer is already at the 50.00 target and only requires `DEMO_CUSTOMER_SECRET` when a demo-customer trustline actually needs to be created; the recipe fallback/operator recycle flow still uses the operator key. `scripts/e2e.ts` now asserts the official Meter leaves about 7 days after the first days token and about 14 days after the second; removed the redundant cancel-row hash/link assignment and the unverified `lease_count` claim from the create row. `scripts/seed.ts` no longer reads the existing lease twice; removed unused helpers, imports, fields and assignments from the scripts.
- Rechecks after review:
  - `npm run seed` — PASS, demo lease `#12` Active; no transaction sent.
  - `npm run fund` — PASS, no-op at demo customer `50.00` USDC before e2e; after e2e it recycled `7.00` USDC (tx `158cea75a6a8c8070967878a457bcdb3c3013c09138316685b88835add56d8f4`, https://stellar.expert/explorer/testnet/tx/158cea75a6a8c8070967878a457bcdb3c3013c09138316685b88835add56d8f4); final balances demo customer `50.00`, operator `0.00`.
  - `npm run doctor` — PASS, 10 pass / 0 warn / 0 fail. `npm run doctor -- --remote https://web-production-3ea42785.up.railway.app` — PASS, 11 pass / 0 warn / 0 fail; remote health `ok: true`, `canRun: true`.
  - `npm run e2e` — PASS after the simulator-days assertions: leases `#17` (Owned) and `#18` (Cancelled); tokens `201996549` (count 2), `150579549` (count 4), `015940540` (count 5, 998); all negative simulation checks passed; contract USDC 0. Detailed hashes, links and simulator results are in the script-appended block above.
  - `npm run demo` — PASS; server served HTTP 200, stopped on SIGINT, and standalone `tsx scripts/demo.ts` exited with code `0`.
- The contract source, CI workflow and README claims were not changed by this review; the deployed testnet contract was not redeployed. Testnet only; testnet USDC has no value.


## 2026-12-24 10:54:30 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `086f334b646fbf09c9e42066ba49c10d7198b9b44b51ed5870943a39d5226c5e` (https://stellar.expert/explorer/testnet/tx/086f334b646fbf09c9e42066ba49c10d7198b9b44b51ed5870943a39d5226c5e).
- Demo customer USDC: 43.00 → 50.00; operator USDC: 7.00 → 0.00; target 50.00.
- XLM: operator 9998.2258873, demo customer 9975.6144458.
- Testnet only; testnet USDC has no value.


## 2026-12-24 10:54:44 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail; remote `https://web-production-3ea42785.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9998.2258873 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.6144458 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true


## 2026-12-24 — Step 6: interop/security docs, full README, MIT license and clean-browser hosted smoke

- Hosted clean-browser smoke test: fresh incognito Chromium tab (no wallet, no extensions, no prior site data) opened the hosted app at `https://web-production-3ea42785.up.railway.app`.
  - `/` loaded with HTTP 200, the testnet banner, contract `CCFU…LZCK` link, honest-limits block and prior-art links. `/demo` showed testnet health ready, demo customer `50.00` USDC, `20 runs left today`, and an enabled `Run full demo` button.
  - Clicked `Run full demo` with no wallet. `POST /api/demo/run` returned `202`; run #2 completed in `26,785 ms` (`26.8 s` on the page) as lease `#19`.
  - Run #2 testnet transactions: create_lease `1fd813a53ce203b5e3b8e236028a563018479a1f5102fbedf04706f0236f3c71`; pay 7 days `b00decc5903c075ac34f83c470f1f3ac2fbbb3aefa8932f4ab31828ad0385ce0`; issue 7-day token `7e48d30b0c71e1d3ff5a247b611f3cef3c64cd18a00f5dbb407bf849b64bdbe5` (token `480247085`, count 2, value 7); pay 7 more days `5cf03b74cd17145b8f66b93c713e6165490893e019a8b81b1f58056803b76e4c`; issue second 7-day token `c47bb853957bc998b93b99f2fd38e61a70a90d765da76b8269c751936d62c175` (token `774145085`, count 4, value 7); issue ownership token `80007670bf9ebfd6f70bbe7d776d9b81e2e9a6c7074868d7e873963a469cdf4f` (token `328980076`, count 5, value 998).
  - Live simulator card ended with `PAYGo disabled: device is owned.`, days left `14.00`, last count `5`, accepted tokens `3`, PAYGo enabled `No`.
  - `/simulator/19` showed the same state and history. Entering replay token `480247085` returned `old token: this code was already used.`; days left stayed `14.00`, last count stayed `5`, PAYGo stayed disabled, and accepted history stayed at 3.
  - `/pay/19` rendered read-only with no wallet: `Owned — no more payments`, 14 paid of 14 days, 0 days left, 14 token days, untokenized credit `None`, and disabled pay buttons behind `Connect testnet wallet`. `/operator` rendered with the testnet banner and the server-key note.
  - Browser logs: no console messages or errors. Network responses were 200 for pages, scripts, styles, API reads and `/api/demo/run` 202. No wallet connection was used.
  - Hosted balances after run: demo customer `43.00` USDC (from `50.00`), operator `7.00` USDC (from `0.00`). `npm run fund` recycled `7.00` USDC in tx `086f334b646fbf09c9e42066ba49c10d7198b9b44b51ed5870943a39d5226c5e`, restoring demo customer `50.00` and operator `0.00`. Hosted `/api/health`: `ok: true`, `lowFunds: false`, `canRun: true`.
  - `npm run doctor -- --remote https://web-production-3ea42785.up.railway.app`: `11 pass, 0 warn, 0 fail`.
- Docs and license updates: `docs/interop.md` now records the project wrapper verification (80/80 vectors encode/decode, lifecycle scenario, golden fixtures, 20 SDK tests + 1 skipped live test, 25 contract tests). `docs/security.md` now records the trust model, threat notes, key handling, controls and limits. README now has the required sections: What, Who, How it works, How to run, Evidence, Interop, Prior art, Testnet limits, What is mocked (the device), Device keys, Stretch status, Security, Docs and License, with 6 lease #1 tx links, hosted run #2 tx links and token digits. `LICENSE` is now MIT (Copyright 2026 Mwanga contributors); root `package.json` declares `MIT`; the vendored OpenPAYGO corpus keeps its Apache-2.0 notice at `packages/sdk/src/vectors/NOTICE`. `docs/spikes.md` records the Step 6 gate as PASS.
- Checks rerun after docs edits: `npm run verify-tokens` PASS (80/80 vectors encode and decode; lifecycle scenario and golden fixtures pass); `npm test` PASS (20 SDK tests passed, 1 live test skipped, 25 contract tests passed).
- Remaining release items at this check: the public demo video and release packaging. No contract redeploy. Testnet only; testnet USDC has no value.
- Leak scan after Step 6 edits: PASS — 123 repository files scanned, 5 device keys and 2 .env secret values checked, 0 hits; no Stellar secret-seed pattern found.


## 2026-12-24 11:28:58 UTC — GitHub Actions observation and clean-clone `npm run demo` rehearsal

- GitHub Actions run [51574231457](https://github.com/mwanga-org/mwanga/actions/runs/51574231457) on commit `d6a3f8679748afd620755752f036a419142a5806` (branch `main`, event `push`) completed with conclusion `success`.
  - Job `SDK and web` (1m6s): all steps success — install dependencies, typecheck, tests (SDK vitest + contract tests), token vectors and lifecycle, build web app.
  - Job `Contracts` (23s): all steps success — format check, clippy, contract tests.
  - Only annotation: a Node.js 20 deprecation warning for `actions/checkout@v4` (the action was forced onto Node.js 24); it did not fail the run.
- Clean-clone rehearsal: `git clone --depth 1 https://github.com/mwanga-org/mwanga.git /tmp/mwanga-clean-clone-rehearsal` checked out commit `d6a3f86` with a clean worktree and 98 files before install. `.env`, `.next`, `data` and `node_modules` were absent. The shell had no `OPERATOR_SECRET`, `DEMO_CUSTOMER_SECRET` or `DEPLOY_SECRET` set.
  - `npm ci` exited 0.
  - `PORT=3200 npm run demo` detected the missing build, ran `npm run build` (SDK typecheck + Next.js production build) and started the production server on `http://127.0.0.1:3200`.
  - HTTP checks with no wallet and no keys: `GET /` returned 200 (27,330 bytes), `GET /demo` returned 200 (15,105 bytes), `GET /operator` returned 200 (12,157 bytes), `GET /api/health` returned 200 (814 bytes).
  - `/api/health` returned `ok: true`, `hostedDemo: false`, contract `CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK` with `paused: false` and `matchesAsset: true`, `db.ok: true`, `secrets.operatorConfigured: false`, `secrets.demoCustomerConfigured: false`, `lowFunds: true`, `demoCustomer.canRun: false`, `errors: []`. The launcher printed a note that one-click demo runs are disabled without keys and read-only pages work.
  - Shutdown: sent SIGINT to the demo process group; the npm wrapper exited with code 130. Port 3200 was closed after stop and no `next-server` process remained. No testnet transaction was sent. The launcher appended its `Step 5: local demo launcher` entry to the clone's `docs/evidence.md`; that was the only worktree change.
  - Limits: the clone had no server keys, so this rehearsal proves the fresh-clone build, start and read-only pages only. Server-signed one-click demo runs are covered by the hosted demo and earlier testnet runs. The temporary clone was removed after the check. Testnet only; testnet USDC has no value.


## 2026-12-24 11:32:54 UTC — Clean-clone rehearsal: install, demo, read-only pages and doctor

- Fresh clone: `git clone --depth 1 https://github.com/mwanga-org/mwanga.git /tmp/mwanga-clean-clone-rehearsal2` checked out commit `d6a3f86` with a clean worktree and 98 files before install. `.env`, `.next`, `data` and `node_modules` were absent. The shell had no `OPERATOR_SECRET`, `DEMO_CUSTOMER_SECRET` or `DEPLOY_SECRET` set.
- Install: `npm ci` exited 0.
- `PORT=3300 npm run demo` ran the missing production build (SDK typecheck + Next.js build) and started the production server on `http://127.0.0.1:3300`. The launcher printed its note that server keys are not set, one-click demo runs are disabled and read-only pages work.
- Read-only pages with no wallet and no keys:
  - `GET /` returned 200 (27,330 bytes); `GET /demo` returned 200 (15,105 bytes); `GET /operator` returned 200 (12,157 bytes); `GET /pay/12` returned 200 (11,730 bytes); `GET /simulator/12` returned 200 (10,762 bytes); `GET /api/health` returned 200 (814 bytes).
  - `/demo` rendered `Run full demo` and the label `Simulated hardware — official OpenPAYGO decoder. Not a real device.` `/operator` rendered `Demo operator key is held by the server. A real operator runs its own server and key.` `/pay/12` contained the banner `Testnet — test funds only`.
  - `/api/health` returned `ok: true`, `hostedDemo: false`, contract `CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK` with `paused: false` and `matchesAsset: true`, `db.ok: true`, `secrets.operatorConfigured: false`, `secrets.demoCustomerConfigured: false`, `lowFunds: true`, `demoCustomer.canRun: false`, `errors: []`.
- `npm run doctor` on the fresh clone exited 1 with `9 pass, 0 warn, 1 fail`.
  - PASS: Deployment JSON (testnet; `CCFUXF…55LZCK`; Testnet USDC 7 dp); RPC / Horizon / passphrase; Contract config (`usdc == asset.sac`, `paused=false`); Asset SAC + decimals (7); Demo customer USDC (`50.00`, operator `0.00`); Operator XLM (`9998.2258873`, ≥ 5.00); Demo customer XLM (`9975.6144458`, ≥ 2.00); Database writable; Token self-test (days token accepted at value 7, count 2; 998 accepted and PAYGo disabled).
  - FAIL: `Device row (seed)` — `no device row; run npm run seed`. A fresh clone has no local seeded device row, and `npm run seed` was not run because the clone has no testnet operator key.
- Shutdown: sent SIGINT to the demo process group; the npm wrapper exited with code 130, port 3300 closed, and no server answered after stop. No testnet transaction was sent. The launcher and doctor appended entries to the clone's `docs/evidence.md`; that was the only tracked worktree change. The temporary clone was removed after the check.
- Limits: with no server keys, this rehearsal proves the fresh-clone install, build, start, read-only page responses and local doctor checks. It does not prove one-click server-signed demo runs (covered by the hosted demo and earlier testnet runs) or a passing local `doctor` before `npm run seed` with testnet keys. Testnet only; testnet USDC has no value.


## 2026-12-25 13:20:46 UTC — Step 5: e2e testnet flow (leases #20, #21)

Fresh run using operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` and demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; fresh device serial `MWANGA-E2E-1798204716606-C76977`; `device_hash = SHA-256(serial) = 1f8de032744632d669971722a1e5cbf112c7aa84284ddbe485a28e3095bbccf2`; device key never printed or stored in this file.
Lease #20: 14 days at 0.50 USDC/day (5,000,000 raw/day), start_count 0, total paid 14 days (7.00 USDC).

| Step | Tx hash | Result / proves |
|---|---|---|
| create_lease | `1f3e4177c43eab4ad55f6ddf5b88c1091746344e8527d3b787561ad0b7db9f9e` | lease #20; Active; paid_days 0; token_days 0; total_days 14; start_count 0 |
| pay 7 days | `029eb2d971188f7a7147f459311d035ab4be80e4cde1666e91ecdfa6e9f6de94` | returned 35000000 raw; paid_days 7; operator 0.00 → 3.50; customer 50.00 → 46.50; contract USDC 0 |
| issue_token Days 7 (first) | `19e83b961f306063c9a1006d4d5d2ad1ee22cb1ac82ce1cfa5d69e99363f4da6` | seq 1; token 963839727; count 2 (even, jump 0→2); value 7; token_days 7; last_token_count 2 |
| pay 7 more days | `d452aac159e4a2ec05e1f67aea3427b24883a771c9b619563bdd0ed2f981fe30` | returned 35000000 raw; paid_days 14; operator 3.50 → 7.00; customer 46.50 → 43.00; contract USDC 0 |
| issue_token Days 7 (second) | `12fff124d2a686480f3d69cdbf51e3fc466b755d13624d70e1ac95c0f023f6b8` | seq 2; token 988921727; count 4 (even, jump 2→4); value 7; token_days 14; last_token_count 4 |
| issue_token Ownership | `c768fdd07510f0dbd72dc44ad6de25a2e35324ab16594893be3c1eb5e6df9c66` | seq 3; token 433256718; count 5 (odd, jump 4→5); value 998; status Owned; token_days 14 = paid_days 14 = total_days 14 |
| create_lease (cancel test) | `4896967ade942dc9f5de1205291c8bec244e108ff037a1c028e149ef89ca9d62` | lease #21; Active; paid_days 0; total_days 14 |
| cancel_lease | `812a65ece970bc50f3e29f4293dd40b05142c53a417b52b69511258d3b903196` | lease #21 cancelled |

- Tx links:
  - create_lease: https://stellar.expert/explorer/testnet/tx/1f3e4177c43eab4ad55f6ddf5b88c1091746344e8527d3b787561ad0b7db9f9e
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/029eb2d971188f7a7147f459311d035ab4be80e4cde1666e91ecdfa6e9f6de94
  - issue_token Days 7 (first): https://stellar.expert/explorer/testnet/tx/19e83b961f306063c9a1006d4d5d2ad1ee22cb1ac82ce1cfa5d69e99363f4da6
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/d452aac159e4a2ec05e1f67aea3427b24883a771c9b619563bdd0ed2f981fe30
  - issue_token Days 7 (second): https://stellar.expert/explorer/testnet/tx/12fff124d2a686480f3d69cdbf51e3fc466b755d13624d70e1ac95c0f023f6b8
  - issue_token Ownership: https://stellar.expert/explorer/testnet/tx/c768fdd07510f0dbd72dc44ad6de25a2e35324ab16594893be3c1eb5e6df9c66
  - create_lease (cancel test): https://stellar.expert/explorer/testnet/tx/4896967ade942dc9f5de1205291c8bec244e108ff037a1c028e149ef89ca9d62
  - cancel_lease: https://stellar.expert/explorer/testnet/tx/812a65ece970bc50f3e29f4293dd40b05142c53a417b52b69511258d3b903196

- Simulator enter `963839727`: **accepted**; value 7, count 2, type 2; PAYGo on; daysLeft ≈ 7.
- Simulator replay `963839727`: **used**; value -2, count null; meter count unchanged (2); expiration unchanged (no extra days).
- Simulator enter `988921727`: **accepted**; value 7, count 4, type 2; PAYGo on; daysLeft ≈ 14.
- Simulator enter `433256718`: **accepted**; value 998, count 5, type 1; `paygEnabled = false`; device owned.

### Negative checks (simulation only, no fees)

| Negative check | Result | How |
|---|---|---|
| wrong customer pay (operator as source): NotCustomer | `pay` simulation |
| wrong operator issue_token (customer as source): NotOperator | `issue_token` simulation |
| days token count + 3: InvalidTokenCount | `issue_token` simulation |
| ownership before full payment: NotFullyPaid | `issue_token` simulation |
| cancel after one payment: LeaseHasPayments | `cancel_lease` simulation |
| overpay after full payment: ExceedsLease | `pay` simulation |
| pay after Owned: LeaseNotActive | `pay` simulation |
| issue_token after Owned: LeaseNotActive | `issue_token` simulation |
| pay after cancel: LeaseNotActive | `pay` simulation on cancelled lease #21 |

### Simulator and balances

- Official OpenPAYGO `Meter` final state: `paygEnabled = false`, `lastCount = 5`, entered final token 998.
- Balances: operator USDC 0.00 → 7.00 (+7.00); demo customer USDC 50.00 → 43.00 (-7.00); contract USDC 0 before, after each payment, and final.
- Lease #20: status Owned; paid_days 14; token_days 14; last_token_count 5; token_seq 3; on-chain token records: 3 (`963839727` value 7 count 2; `988921727` value 7 count 4; `433256718` value 998 count 5).
- Lease #21: Active → Cancelled; simulated `pay` returned `LeaseNotActive`. `lease_count`: 19 → 21.
- What this proves: fresh leases and devices on testnet; customer-signed pay moves testnet USDC directly to the operator with contract balance 0; operator-signed days and ownership tokens follow count/parity rules; the official OpenPAYGO Meter accepts them, rejects replay, and disables PAYGo on 998; the contract enforces all negative rules in simulation.
- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. Testnet only; testnet USDC has no value.


## 2026-12-25 13:23:26 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `858bc97b25f660570e9615a22f20f94ded8ffc8086756ce030f24c805d78511a` (https://stellar.expert/explorer/testnet/tx/858bc97b25f660570e9615a22f20f94ded8ffc8086756ce030f24c805d78511a).
- Demo customer USDC: 43.00 → 50.00; operator USDC: 7.00 → 0.00; target 50.00.
- XLM: operator 9997.9556155, demo customer 9975.6115722.
- Testnet only; testnet USDC has no value.


## 2026-12-25 13:30:24 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail; remote `https://web-production-3ea42785.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9997.9267882 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.6115722 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true


## 2026-12-25 13:33:00 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9997.9267882 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.6115722 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 5 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true


## 2026-12-26 15:25:15 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 29.00 USDC; operator 21.00 USDC
- Operator XLM: PASS — 9997.5511464 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.6030324 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 8 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true


## 2026-12-26 16:44:54 UTC — Step 5: doctor health check

- Result: 10 pass, 0 warn, 0 fail.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 22.00 USDC; operator 28.00 USDC
- Operator XLM: PASS — 9997.4784306 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.6001858 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 8 device row(s); device key present (not shown)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled


## 2026-12-26 16:47:17 UTC — Step 5: e2e testnet flow (leases #27, #28)

Fresh run using operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` and demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; fresh device serial `MWANGA-E2E-1798303536735-5696B7`; `device_hash = SHA-256(serial) = fc35631a6061930c5565336f4dfad0220ff2760ae0aaa77da20dd5d6b993b777`; device key never printed or stored in this file.
Lease #27: 14 days at 0.50 USDC/day (5,000,000 raw/day), start_count 0, total paid 14 days (7.00 USDC).

| Step | Tx hash | Result / proves |
|---|---|---|
| create_lease | `8c8d0d5b391c179b3b8929b832a0e10dbd36855c20184ffd2cee4857c1c6db34` | lease #27; Active; paid_days 0; token_days 0; total_days 14; start_count 0 |
| pay 7 days | `35a25142cb15a71a97aa48dbcfcf462d7772fd8476e5bbb553cbc18023443570` | returned 35000000 raw; paid_days 7; operator 28.00 → 31.50; customer 22.00 → 18.50; contract USDC 0 |
| issue_token Days 7 (first) | `128bc45adc675071459339496ddb03e331c8a70c9b39fd4a613977ea2fc0be50` | seq 1; token 723181345; count 2 (even, jump 0→2); value 7; token_days 7; last_token_count 2 |
| pay 7 more days | `3aa8279037821779dc1d19e868a5e14037cabf76f151efaf7bbf880b95a155d2` | returned 35000000 raw; paid_days 14; operator 31.50 → 35.00; customer 18.50 → 15.00; contract USDC 0 |
| issue_token Days 7 (second) | `c3692735d2eba3c9e6332725a6b41feb9ac401bd84130d20b159fb92c0652f3c` | seq 2; token 293849345; count 4 (even, jump 2→4); value 7; token_days 14; last_token_count 4 |
| issue_token Ownership | `fd1e466fb057c23926743e0465f67825193f74dbc65dcf21bcc66b4b0f988df0` | seq 3; token 015154336; count 5 (odd, jump 4→5); value 998; status Owned; token_days 14 = paid_days 14 = total_days 14 |
| create_lease (cancel test) | `70c1daf35d57dad64485dd61d3fb09f4b729ea056641d0297417ee6ef7bc0b03` | lease #28; Active; paid_days 0; total_days 14 |
| cancel_lease | `8bd72e0688069d143eaead3b8eda0a896f12104aeb75c84cc0b457f7e00e192a` | lease #28 cancelled |

- Tx links:
  - create_lease: https://stellar.expert/explorer/testnet/tx/8c8d0d5b391c179b3b8929b832a0e10dbd36855c20184ffd2cee4857c1c6db34
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/35a25142cb15a71a97aa48dbcfcf462d7772fd8476e5bbb553cbc18023443570
  - issue_token Days 7 (first): https://stellar.expert/explorer/testnet/tx/128bc45adc675071459339496ddb03e331c8a70c9b39fd4a613977ea2fc0be50
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/3aa8279037821779dc1d19e868a5e14037cabf76f151efaf7bbf880b95a155d2
  - issue_token Days 7 (second): https://stellar.expert/explorer/testnet/tx/c3692735d2eba3c9e6332725a6b41feb9ac401bd84130d20b159fb92c0652f3c
  - issue_token Ownership: https://stellar.expert/explorer/testnet/tx/fd1e466fb057c23926743e0465f67825193f74dbc65dcf21bcc66b4b0f988df0
  - create_lease (cancel test): https://stellar.expert/explorer/testnet/tx/70c1daf35d57dad64485dd61d3fb09f4b729ea056641d0297417ee6ef7bc0b03
  - cancel_lease: https://stellar.expert/explorer/testnet/tx/8bd72e0688069d143eaead3b8eda0a896f12104aeb75c84cc0b457f7e00e192a

- Simulator enter `723181345`: **accepted**; value 7, count 2, type 2; PAYGo on; daysLeft ≈ 7.
- Simulator replay `723181345`: **used**; value -2, count null; meter count unchanged (2); expiration unchanged (no extra days).
- Simulator enter `293849345`: **accepted**; value 7, count 4, type 2; PAYGo on; daysLeft ≈ 14.
- Simulator enter `015154336`: **accepted**; value 998, count 5, type 1; `paygEnabled = false`; device owned.

### Negative checks (simulation only, no fees)

| Negative check | Result | How |
|---|---|---|
| wrong customer pay (operator as source): NotCustomer | `pay` simulation |
| wrong operator issue_token (customer as source): NotOperator | `issue_token` simulation |
| days token count + 3: InvalidTokenCount | `issue_token` simulation |
| ownership before full payment: NotFullyPaid | `issue_token` simulation |
| cancel after one payment: LeaseHasPayments | `cancel_lease` simulation |
| overpay after full payment: ExceedsLease | `pay` simulation |
| pay after Owned: LeaseNotActive | `pay` simulation |
| issue_token after Owned: LeaseNotActive | `issue_token` simulation |
| pay after cancel: LeaseNotActive | `pay` simulation on cancelled lease #28 |

### Simulator and balances

- Official OpenPAYGO `Meter` final state: `paygEnabled = false`, `lastCount = 5`, entered final token 998.
- Balances: operator USDC 28.00 → 35.00 (+7.00); demo customer USDC 22.00 → 15.00 (-7.00); contract USDC 0 before, after each payment, and final.
- Lease #27: status Owned; paid_days 14; token_days 14; last_token_count 5; token_seq 3; on-chain token records: 3 (`723181345` value 7 count 2; `293849345` value 7 count 4; `015154336` value 998 count 5).
- Lease #28: Active → Cancelled; simulated `pay` returned `LeaseNotActive`. `lease_count`: 26 → 28.
- What this proves: fresh leases and devices on testnet; customer-signed pay moves testnet USDC directly to the operator with contract balance 0; operator-signed days and ownership tokens follow count/parity rules; the official OpenPAYGO Meter accepts them, rejects replay, and disables PAYGo on 998; the contract enforces all negative rules in simulation.
- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. Testnet only; testnet USDC has no value.


## 2026-12-26 16:48:01 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `b9db5c976e3e7d48e343ca5907bb4e93ffdc75ca586c3c1dc0c1e6202f72b5c5` (https://stellar.expert/explorer/testnet/tx/b9db5c976e3e7d48e343ca5907bb4e93ffdc75ca586c3c1dc0c1e6202f72b5c5).
- Demo customer USDC: 15.00 → 50.00; operator USDC: 35.00 → 0.00; target 50.00.
- XLM: operator 9997.3717923, demo customer 9975.5972942.
- Testnet only; testnet USDC has no value.


## 2026-12-26 16:48:18 UTC — Step 5: doctor health check

- Result: 10 pass, 0 warn, 0 fail.
- Deployment JSON: PASS — testnet; contract CCFUXF…55LZCK; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9997.3717923 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5972942 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 8 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled


## 2026-12-26 — Hosted Railway deploy run and access checks

- Deployed commit `13e47e5` to Railway service `web` (deployment `21eb7004-7d2f-4d54-bbc6-49218613da18`, status `SUCCESS`).
- Hosted `GET /api/health`: 200, `ok: true`, no `secrets` field; response has security headers (`x-frame-options`, `x-content-type-options`, `referrer-policy`, `permissions-policy`, HSTS).
- Hosted `GET /api/leases`: public view hides all device rows (4 leases, all `device: null`); with operator key shows 4 device rows; wrong or missing operator key gives 401. `POST /api/leases` without key gives 401; with key and bad input gives 400. `POST /api/leases/27/issue` without proof gives 401.
- Hosted browser demo Run #4 (lease #29) completed in 27.3 s: 6 testnet transactions, tokens `617351759` (7d, count 2), `961223759` (7d, count 4), `632318750` (998, count 5); simulator shows 14.00 days left and PAYGo disabled. Daily remaining count dropped to 4 for the run IP.
- Tx: `29ae9a7b64daedd5d3631bfa5eb233b7351153162ab8c012e48f9207ca37ed69`, `d3bb6eaa3e3efdab8d0efcdc9696131b47d43dd5e2bcede30be3dd50849e49e1`, `3261b2cfbb17fb13880470c478bfda5fc30be66731658f341402b4d3cf79f1f0`, `076500cf7efdf9aed28453e71586a4ae25d589fbf4d01a91c069948968edc879`, `0fbf88ac7b025712eb9b463ef44c229f2d0f1c631b2162f3a2fe408bbcc32981`, `bbcacea96eb37ad6e5180e60023d5d86d7abf0b5d87ddf8e8299f55afcf6888d`.
- Testnet only; testnet USDC has no value. The live contract was not redeployed with the new view TTL and index cap changes.


## 2026-12-26 17:04:57 UTC — Step 5: e2e testnet flow (leases #2, #3)

Fresh run using operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` and demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; fresh device serial `MWANGA-E2E-1798304607234-90042C`; `device_hash = SHA-256(serial) = 1b55e44a6e045ecc8de6cdc4f91acce08ec2937890bbc08daf899b1d453b0fbd`; device key never printed or stored in this file.
Lease #2: 14 days at 0.50 USDC/day (5,000,000 raw/day), start_count 0, total paid 14 days (7.00 USDC).

| Step | Tx hash | Result / proves |
|---|---|---|
| create_lease | `72ce05defc38a21773a39a00b395564e187e8f9fad11f612b4d02ec7df6d3fca` | lease #2; Active; paid_days 0; token_days 0; total_days 14; start_count 0 |
| pay 7 days | `0fa468a236aac7f2c37aca069ae34a0488bd32d886041aaf45e5eb057f331e52` | returned 35000000 raw; paid_days 7; operator 7.00 → 10.50; customer 43.00 → 39.50; contract USDC 0 |
| issue_token Days 7 (first) | `bff83888498e790dbfefba5572581889be40b1bff56a8247f222ba1b32fc29a8` | seq 1; token 316245241; count 2 (even, jump 0→2); value 7; token_days 7; last_token_count 2 |
| pay 7 more days | `886edbabd27a51f6e2f8dfd92733ea01d90d1c2bccf0b4b395017655c3f34a53` | returned 35000000 raw; paid_days 14; operator 10.50 → 14.00; customer 39.50 → 36.00; contract USDC 0 |
| issue_token Days 7 (second) | `efcc9796f755e04927b0765eab57ecb3db546debcd80021a9112f3c18e1236aa` | seq 2; token 356968241; count 4 (even, jump 2→4); value 7; token_days 14; last_token_count 4 |
| issue_token Ownership | `2757d5ba19f28a4925277ab9b00705d0304c575ca2d5b9bb1371f4fa7c1720d3` | seq 3; token 599253232; count 5 (odd, jump 4→5); value 998; status Owned; token_days 14 = paid_days 14 = total_days 14 |
| create_lease (cancel test) | `29b3705b66300249c04b1c610777fc8bd69acd27717122f719839e8781fd20bd` | lease #3; Active; paid_days 0; total_days 14 |
| cancel_lease | `c639c88c168f6161e0e0a89262843eca4c40a3b82f9d4e91ec235bcd6ec05d72` | lease #3 cancelled |

- Tx links:
  - create_lease: https://stellar.expert/explorer/testnet/tx/72ce05defc38a21773a39a00b395564e187e8f9fad11f612b4d02ec7df6d3fca
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/0fa468a236aac7f2c37aca069ae34a0488bd32d886041aaf45e5eb057f331e52
  - issue_token Days 7 (first): https://stellar.expert/explorer/testnet/tx/bff83888498e790dbfefba5572581889be40b1bff56a8247f222ba1b32fc29a8
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/886edbabd27a51f6e2f8dfd92733ea01d90d1c2bccf0b4b395017655c3f34a53
  - issue_token Days 7 (second): https://stellar.expert/explorer/testnet/tx/efcc9796f755e04927b0765eab57ecb3db546debcd80021a9112f3c18e1236aa
  - issue_token Ownership: https://stellar.expert/explorer/testnet/tx/2757d5ba19f28a4925277ab9b00705d0304c575ca2d5b9bb1371f4fa7c1720d3
  - create_lease (cancel test): https://stellar.expert/explorer/testnet/tx/29b3705b66300249c04b1c610777fc8bd69acd27717122f719839e8781fd20bd
  - cancel_lease: https://stellar.expert/explorer/testnet/tx/c639c88c168f6161e0e0a89262843eca4c40a3b82f9d4e91ec235bcd6ec05d72

- Simulator enter `316245241`: **accepted**; value 7, count 2, type 2; PAYGo on; daysLeft ≈ 7.
- Simulator replay `316245241`: **used**; value -2, count null; meter count unchanged (2); expiration unchanged (no extra days).
- Simulator enter `356968241`: **accepted**; value 7, count 4, type 2; PAYGo on; daysLeft ≈ 14.
- Simulator enter `599253232`: **accepted**; value 998, count 5, type 1; `paygEnabled = false`; device owned.

### Negative checks (simulation only, no fees)

| Negative check | Result | How |
|---|---|---|
| wrong customer pay (operator as source): NotCustomer | `pay` simulation |
| wrong operator issue_token (customer as source): NotOperator | `issue_token` simulation |
| days token count + 3: InvalidTokenCount | `issue_token` simulation |
| ownership before full payment: NotFullyPaid | `issue_token` simulation |
| cancel after one payment: LeaseHasPayments | `cancel_lease` simulation |
| overpay after full payment: ExceedsLease | `pay` simulation |
| pay after Owned: LeaseNotActive | `pay` simulation |
| issue_token after Owned: LeaseNotActive | `issue_token` simulation |
| pay after cancel: LeaseNotActive | `pay` simulation on cancelled lease #3 |

### Simulator and balances

- Official OpenPAYGO `Meter` final state: `paygEnabled = false`, `lastCount = 5`, entered final token 998.
- Balances: operator USDC 7.00 → 14.00 (+7.00); demo customer USDC 43.00 → 36.00 (-7.00); contract USDC 0 before, after each payment, and final.
- Lease #2: status Owned; paid_days 14; token_days 14; last_token_count 5; token_seq 3; on-chain token records: 3 (`316245241` value 7 count 2; `356968241` value 7 count 4; `599253232` value 998 count 5).
- Lease #3: Active → Cancelled; simulated `pay` returned `LeaseNotActive`. `lease_count`: 1 → 3.
- What this proves: fresh leases and devices on testnet; customer-signed pay moves testnet USDC directly to the operator with contract balance 0; operator-signed days and ownership tokens follow count/parity rules; the official OpenPAYGO Meter accepts them, rejects replay, and disables PAYGo on 998; the contract enforces all negative rules in simulation.
- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. Testnet only; testnet USDC has no value.


## 2026-12-26 17:17:11 UTC — Step 5: e2e testnet flow (leases #2, #3)

Fresh run using operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` and demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; fresh device serial `MWANGA-E2E-1798305366852-883BE7`; `device_hash = SHA-256(serial) = 932c51cc4f4b3c3a8c3cefc066f50cbeb8978700f3b49488df643a053906f684`; device key never printed or stored in this file.
Lease #2: 14 days at 0.50 USDC/day (5,000,000 raw/day), start_count 0, total paid 14 days (7.00 USDC).

| Step | Tx hash | Result / proves |
|---|---|---|
| create_lease | `c261f319373dec0b1511a01d1a8eda809aabd035e6536cec02230740f21f3a70` | lease #2; Active; paid_days 0; token_days 0; total_days 14; start_count 0 |
| pay 7 days | `50d1be2a6830dd12cfeb35c3e48f4466e2d7fc9adddabbdebb56426fd1514e6c` | returned 35000000 raw; paid_days 7; operator 14.00 → 17.50; customer 36.00 → 32.50; contract USDC 0 |
| issue_token Days 7 (first) | `2b3232510c6bb832fa3a4c15729ff4ce24dc86d9bfad405803c17a992f5400a4` | seq 1; token 357886958; count 2 (even, jump 0→2); value 7; token_days 7; last_token_count 2 |
| pay 7 more days | `5542cc20876557cdec322872efda097715ee4fe764c94ce2dc4ec8a723ef34c4` | returned 35000000 raw; paid_days 14; operator 17.50 → 21.00; customer 32.50 → 29.00; contract USDC 0 |
| issue_token Days 7 (second) | `89d806a1dd3e245e8b1b4574595d21f02adc62e6e75a4fe0f15a9706d7e0b633` | seq 2; token 164334958; count 4 (even, jump 2→4); value 7; token_days 14; last_token_count 4 |
| issue_token Ownership | `66108e5303a4d5afeaa012f2c4d709fd990b89c06151052d79087ca5db6bcece` | seq 3; token 678120949; count 5 (odd, jump 4→5); value 998; status Owned; token_days 14 = paid_days 14 = total_days 14 |
| create_lease (cancel test) | `92e318983213ff752c43982aedcf0da53f60448ed232c8bfed8d841e677fc73f` | lease #3; Active; paid_days 0; total_days 14 |
| cancel_lease | `123141cb4f84ebfd7bce2f1f627ef652ba33988093317c33abf79b61b549c132` | lease #3 cancelled |

- Tx links:
  - create_lease: https://stellar.expert/explorer/testnet/tx/c261f319373dec0b1511a01d1a8eda809aabd035e6536cec02230740f21f3a70
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/50d1be2a6830dd12cfeb35c3e48f4466e2d7fc9adddabbdebb56426fd1514e6c
  - issue_token Days 7 (first): https://stellar.expert/explorer/testnet/tx/2b3232510c6bb832fa3a4c15729ff4ce24dc86d9bfad405803c17a992f5400a4
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/5542cc20876557cdec322872efda097715ee4fe764c94ce2dc4ec8a723ef34c4
  - issue_token Days 7 (second): https://stellar.expert/explorer/testnet/tx/89d806a1dd3e245e8b1b4574595d21f02adc62e6e75a4fe0f15a9706d7e0b633
  - issue_token Ownership: https://stellar.expert/explorer/testnet/tx/66108e5303a4d5afeaa012f2c4d709fd990b89c06151052d79087ca5db6bcece
  - create_lease (cancel test): https://stellar.expert/explorer/testnet/tx/92e318983213ff752c43982aedcf0da53f60448ed232c8bfed8d841e677fc73f
  - cancel_lease: https://stellar.expert/explorer/testnet/tx/123141cb4f84ebfd7bce2f1f627ef652ba33988093317c33abf79b61b549c132

- Simulator enter `357886958`: **accepted**; value 7, count 2, type 2; PAYGo on; daysLeft ≈ 7.
- Simulator replay `357886958`: **used**; value -2, count null; meter count unchanged (2); expiration unchanged (no extra days).
- Simulator enter `164334958`: **accepted**; value 7, count 4, type 2; PAYGo on; daysLeft ≈ 14.
- Simulator enter `678120949`: **accepted**; value 998, count 5, type 1; `paygEnabled = false`; device owned.

### Negative checks (simulation only, no fees)

| Negative check | Result | How |
|---|---|---|
| wrong customer pay (operator as source): NotCustomer | `pay` simulation |
| wrong operator issue_token (customer as source): NotOperator | `issue_token` simulation |
| days token count + 3: InvalidTokenCount | `issue_token` simulation |
| ownership before full payment: NotFullyPaid | `issue_token` simulation |
| cancel after one payment: LeaseHasPayments | `cancel_lease` simulation |
| overpay after full payment: ExceedsLease | `pay` simulation |
| pay after Owned: LeaseNotActive | `pay` simulation |
| issue_token after Owned: LeaseNotActive | `issue_token` simulation |
| pay after cancel: LeaseNotActive | `pay` simulation on cancelled lease #3 |

### Simulator and balances

- Official OpenPAYGO `Meter` final state: `paygEnabled = false`, `lastCount = 5`, entered final token 998.
- Balances: operator USDC 14.00 → 21.00 (+7.00); demo customer USDC 36.00 → 29.00 (-7.00); contract USDC 0 before, after each payment, and final.
- Lease #2: status Owned; paid_days 14; token_days 14; last_token_count 5; token_seq 3; on-chain token records: 3 (`357886958` value 7 count 2; `164334958` value 7 count 4; `678120949` value 998 count 5).
- Lease #3: Active → Cancelled; simulated `pay` returned `LeaseNotActive`. `lease_count`: 1 → 3.
- What this proves: fresh leases and devices on testnet; customer-signed pay moves testnet USDC directly to the operator with contract balance 0; operator-signed days and ownership tokens follow count/parity rules; the official OpenPAYGO Meter accepts them, rejects replay, and disables PAYGo on 998; the contract enforces all negative rules in simulation.
- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. Testnet only; testnet USDC has no value.


## 2026-12-26 17:26:40 UTC — Step 5: e2e testnet flow (leases #2, #3)

Fresh run using operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` and demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; fresh device serial `MWANGA-E2E-1798305941025-840A50`; `device_hash = SHA-256(serial) = 375e83e33bfab2fe5a3b2f2ba523b51f83cc2f17f379b85c42af11077f7fb494`; device key never printed or stored in this file.
Lease #2: 14 days at 0.50 USDC/day (5,000,000 raw/day), start_count 0, total paid 14 days (7.00 USDC).

| Step | Tx hash | Result / proves |
|---|---|---|
| create_lease | `3f291322e0eec74e7787dc42ef12b0d740b22c2af469f932cd03d9d5cf445121` | lease #2; Active; paid_days 0; token_days 0; total_days 14; start_count 0 |
| pay 7 days | `b5e9ba610c5d59e87f47ab002435337d7a6c1567a4174c3643c4b68157327128` | returned 35000000 raw; paid_days 7; operator 21.00 → 24.50; customer 29.00 → 25.50; contract USDC 0 |
| issue_token Days 7 (first) | `1177eb4db995dcaef5efa320013f9261e8188ec5c2d2ac27b01ed31a0ae2be2b` | seq 1; token 708629515; count 2 (even, jump 0→2); value 7; token_days 7; last_token_count 2 |
| pay 7 more days | `87921985fc266b34ec79d323cd18d36400c1a0bde1f9df0b6de12f77b63356c7` | returned 35000000 raw; paid_days 14; operator 24.50 → 28.00; customer 25.50 → 22.00; contract USDC 0 |
| issue_token Days 7 (second) | `d35a947e1a2eef22d2a15f398baea97943a1c3e0a3f8b41da2cd9340634b99e3` | seq 2; token 245622515; count 4 (even, jump 2→4); value 7; token_days 14; last_token_count 4 |
| issue_token Ownership | `c61a90a32f73ec3b85c64388b364122e24f82d74e98104e38b31574b8fd8eeb2` | seq 3; token 888306506; count 5 (odd, jump 4→5); value 998; status Owned; token_days 14 = paid_days 14 = total_days 14 |
| create_lease (cancel test) | `01ab7b9515fbe9e049db4c79cdf258f5bcbfbb961bcf7b8b764ca0efc6621f52` | lease #3; Active; paid_days 0; total_days 14 |
| cancel_lease | `399ff02bdc7a7fea05a7c89768899a6f5cc83f7c00c9b13dda15574951e401af` | lease #3 cancelled |

- Tx links:
  - create_lease: https://stellar.expert/explorer/testnet/tx/3f291322e0eec74e7787dc42ef12b0d740b22c2af469f932cd03d9d5cf445121
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/b5e9ba610c5d59e87f47ab002435337d7a6c1567a4174c3643c4b68157327128
  - issue_token Days 7 (first): https://stellar.expert/explorer/testnet/tx/1177eb4db995dcaef5efa320013f9261e8188ec5c2d2ac27b01ed31a0ae2be2b
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/87921985fc266b34ec79d323cd18d36400c1a0bde1f9df0b6de12f77b63356c7
  - issue_token Days 7 (second): https://stellar.expert/explorer/testnet/tx/d35a947e1a2eef22d2a15f398baea97943a1c3e0a3f8b41da2cd9340634b99e3
  - issue_token Ownership: https://stellar.expert/explorer/testnet/tx/c61a90a32f73ec3b85c64388b364122e24f82d74e98104e38b31574b8fd8eeb2
  - create_lease (cancel test): https://stellar.expert/explorer/testnet/tx/01ab7b9515fbe9e049db4c79cdf258f5bcbfbb961bcf7b8b764ca0efc6621f52
  - cancel_lease: https://stellar.expert/explorer/testnet/tx/399ff02bdc7a7fea05a7c89768899a6f5cc83f7c00c9b13dda15574951e401af

- Simulator enter `708629515`: **accepted**; value 7, count 2, type 2; PAYGo on; daysLeft ≈ 7.
- Simulator replay `708629515`: **used**; value -2, count null; meter count unchanged (2); expiration unchanged (no extra days).
- Simulator enter `245622515`: **accepted**; value 7, count 4, type 2; PAYGo on; daysLeft ≈ 14.
- Simulator enter `888306506`: **accepted**; value 998, count 5, type 1; `paygEnabled = false`; device owned.

### Negative checks (simulation only, no fees)

| Negative check | Result | How |
|---|---|---|
| wrong customer pay (operator as source): NotCustomer | `pay` simulation |
| wrong operator issue_token (customer as source): NotOperator | `issue_token` simulation |
| days token count + 3: InvalidTokenCount | `issue_token` simulation |
| ownership before full payment: NotFullyPaid | `issue_token` simulation |
| cancel after one payment: LeaseHasPayments | `cancel_lease` simulation |
| overpay after full payment: ExceedsLease | `pay` simulation |
| pay after Owned: LeaseNotActive | `pay` simulation |
| issue_token after Owned: LeaseNotActive | `issue_token` simulation |
| pay after cancel: LeaseNotActive | `pay` simulation on cancelled lease #3 |

### Simulator and balances

- Official OpenPAYGO `Meter` final state: `paygEnabled = false`, `lastCount = 5`, entered final token 998.
- Balances: operator USDC 21.00 → 28.00 (+7.00); demo customer USDC 29.00 → 22.00 (-7.00); contract USDC 0 before, after each payment, and final.
- Lease #2: status Owned; paid_days 14; token_days 14; last_token_count 5; token_seq 3; on-chain token records: 3 (`708629515` value 7 count 2; `245622515` value 7 count 4; `888306506` value 998 count 5).
- Lease #3: Active → Cancelled; simulated `pay` returned `LeaseNotActive`. `lease_count`: 1 → 3.
- What this proves: fresh leases and devices on testnet; customer-signed pay moves testnet USDC directly to the operator with contract balance 0; operator-signed days and ownership tokens follow count/parity rules; the official OpenPAYGO Meter accepts them, rejects replay, and disables PAYGo on 998; the contract enforces all negative rules in simulation.
- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. Testnet only; testnet USDC has no value.


## 2026-12-26 17:29:22 UTC — Step 5: e2e testnet flow (leases #1, #2)

Fresh run using operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` and demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; fresh device serial `MWANGA-E2E-1798306088565-F062F2`; `device_hash = SHA-256(serial) = cfe4159c04e80f50cd7cfed8fae179976c4d3677ebfa44202cb6da0b85f24997`; device key never printed or stored in this file.
Lease #1: 14 days at 0.50 USDC/day (5,000,000 raw/day), start_count 0, total paid 14 days (7.00 USDC).

| Step | Tx hash | Result / proves |
|---|---|---|
| create_lease | `482cff18d23498d69023d150d966e4c0d49022d4bd7f40f69673752ef995bcf1` | lease #1; Active; paid_days 0; token_days 0; total_days 14; start_count 0 |
| pay 7 days | `e1fcfae62b72afcc675de1f97b56ae6e028ccde8f771350dc82ac747e9be6f73` | returned 35000000 raw; paid_days 7; operator 28.00 → 31.50; customer 22.00 → 18.50; contract USDC 0 |
| issue_token Days 7 (first) | `03abec64fa2d7b6f0567c878b9e9ef5ffe2e4acd84a1d35d4bd0ddbd422b1c0f` | seq 1; token 291592805; count 2 (even, jump 0→2); value 7; token_days 7; last_token_count 2 |
| pay 7 more days | `32886c3a3a29508dabc45a6040a341c5f30776f80d22ef2648549b2da8411154` | returned 35000000 raw; paid_days 14; operator 31.50 → 35.00; customer 18.50 → 15.00; contract USDC 0 |
| issue_token Days 7 (second) | `7260b7cf2136d7a00475021635085f7a8ef1dc3cea46738add5e45a774204918` | seq 2; token 914790805; count 4 (even, jump 2→4); value 7; token_days 14; last_token_count 4 |
| issue_token Ownership | `301926150f4496e7df972b26dfe34ce682312393588b52c5f3ffa7dcace41137` | seq 3; token 662812796; count 5 (odd, jump 4→5); value 998; status Owned; token_days 14 = paid_days 14 = total_days 14 |
| create_lease (cancel test) | `3af51cd98035a7a4339d3febe6b2c78b33bd261ffe876fb80b04feb98fbd818f` | lease #2; Active; paid_days 0; total_days 14 |
| cancel_lease | `bfae4adcd8c029cb966548f53fe4a8dfcb4e446bca222168dfdfc80b7a36e133` | lease #2 cancelled |

- Tx links:
  - create_lease: https://stellar.expert/explorer/testnet/tx/482cff18d23498d69023d150d966e4c0d49022d4bd7f40f69673752ef995bcf1
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/e1fcfae62b72afcc675de1f97b56ae6e028ccde8f771350dc82ac747e9be6f73
  - issue_token Days 7 (first): https://stellar.expert/explorer/testnet/tx/03abec64fa2d7b6f0567c878b9e9ef5ffe2e4acd84a1d35d4bd0ddbd422b1c0f
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/32886c3a3a29508dabc45a6040a341c5f30776f80d22ef2648549b2da8411154
  - issue_token Days 7 (second): https://stellar.expert/explorer/testnet/tx/7260b7cf2136d7a00475021635085f7a8ef1dc3cea46738add5e45a774204918
  - issue_token Ownership: https://stellar.expert/explorer/testnet/tx/301926150f4496e7df972b26dfe34ce682312393588b52c5f3ffa7dcace41137
  - create_lease (cancel test): https://stellar.expert/explorer/testnet/tx/3af51cd98035a7a4339d3febe6b2c78b33bd261ffe876fb80b04feb98fbd818f
  - cancel_lease: https://stellar.expert/explorer/testnet/tx/bfae4adcd8c029cb966548f53fe4a8dfcb4e446bca222168dfdfc80b7a36e133

- Simulator enter `291592805`: **accepted**; value 7, count 2, type 2; PAYGo on; daysLeft ≈ 7.
- Simulator replay `291592805`: **used**; value -2, count null; meter count unchanged (2); expiration unchanged (no extra days).
- Simulator enter `914790805`: **accepted**; value 7, count 4, type 2; PAYGo on; daysLeft ≈ 14.
- Simulator enter `662812796`: **accepted**; value 998, count 5, type 1; `paygEnabled = false`; device owned.

### Negative checks (simulation only, no fees)

| Negative check | Result | How |
|---|---|---|
| wrong customer pay (operator as source): NotCustomer | `pay` simulation |
| wrong operator issue_token (customer as source): NotOperator | `issue_token` simulation |
| days token count + 3: InvalidTokenCount | `issue_token` simulation |
| ownership before full payment: NotFullyPaid | `issue_token` simulation |
| cancel after one payment: LeaseHasPayments | `cancel_lease` simulation |
| overpay after full payment: ExceedsLease | `pay` simulation |
| pay after Owned: LeaseNotActive | `pay` simulation |
| issue_token after Owned: LeaseNotActive | `issue_token` simulation |
| pay after cancel: LeaseNotActive | `pay` simulation on cancelled lease #2 |

### Simulator and balances

- Official OpenPAYGO `Meter` final state: `paygEnabled = false`, `lastCount = 5`, entered final token 998.
- Balances: operator USDC 28.00 → 35.00 (+7.00); demo customer USDC 22.00 → 15.00 (-7.00); contract USDC 0 before, after each payment, and final.
- Lease #1: status Owned; paid_days 14; token_days 14; last_token_count 5; token_seq 3; on-chain token records: 3 (`291592805` value 7 count 2; `914790805` value 7 count 4; `662812796` value 998 count 5).
- Lease #2: Active → Cancelled; simulated `pay` returned `LeaseNotActive`. `lease_count`: 0 → 2.
- What this proves: fresh leases and devices on testnet; customer-signed pay moves testnet USDC directly to the operator with contract balance 0; operator-signed days and ownership tokens follow count/parity rules; the official OpenPAYGO Meter accepts them, rejects replay, and disables PAYGo on 998; the contract enforces all negative rules in simulation.
- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. Testnet only; testnet USDC has no value.


## 2026-12-26 17:30:42 UTC — Step 5: e2e testnet flow (leases #3, #4)

Fresh run using operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH` and demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; fresh device serial `MWANGA-E2E-1798306174373-DF118D`; `device_hash = SHA-256(serial) = 0e00f8ab82b8a02544f98f6ed77ae06f7dfface3c725ae291c16d4b16e89cfc9`; device key never printed or stored in this file.
Lease #3: 14 days at 0.50 USDC/day (5,000,000 raw/day), start_count 0, total paid 14 days (7.00 USDC).

| Step | Tx hash | Result / proves |
|---|---|---|
| create_lease | `58a55d87ec6ce1e55d725ccfb5006ead3e0a28ca0210c94af2e1963e676b8a40` | lease #3; Active; paid_days 0; token_days 0; total_days 14; start_count 0 |
| pay 7 days | `1f8d92303db7405ef0783a75544558dd6ef09ad03470c4a63bfbe7d957cc9f74` | returned 35000000 raw; paid_days 7; operator 35.00 → 38.50; customer 15.00 → 11.50; contract USDC 0 |
| issue_token Days 7 (first) | `c249454e440c7acec98c814888b49cd37fd5a91dd3fd5257fa762a0a81b47cf2` | seq 1; token 459681021; count 2 (even, jump 0→2); value 7; token_days 7; last_token_count 2 |
| pay 7 more days | `8f0db42bcbaeeefaf40421656ac7059185ecb6e2ec35d2e8f9a777c93022b150` | returned 35000000 raw; paid_days 14; operator 38.50 → 42.00; customer 11.50 → 8.00; contract USDC 0 |
| issue_token Days 7 (second) | `48bdd8fe65a1c775ccf5e6dc5d085325410fe7cdf7f079769a34aec922db6ca5` | seq 2; token 784116021; count 4 (even, jump 2→4); value 7; token_days 14; last_token_count 4 |
| issue_token Ownership | `3fe91e6cf4a14389b1175c1c4177947a415c65c294e2625cde59f637fdc6c696` | seq 3; token 518381012; count 5 (odd, jump 4→5); value 998; status Owned; token_days 14 = paid_days 14 = total_days 14 |
| create_lease (cancel test) | `c18966990317113d4dd9808a51f66043f481263ad0dc2ba9e906f3b2a9b15c25` | lease #4; Active; paid_days 0; total_days 14 |
| cancel_lease | `69d5ddaaf89ab52da1e4be68c879e9cf194e72ec3849e6a3595a958355fbc7c6` | lease #4 cancelled |

- Tx links:
  - create_lease: https://stellar.expert/explorer/testnet/tx/58a55d87ec6ce1e55d725ccfb5006ead3e0a28ca0210c94af2e1963e676b8a40
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/1f8d92303db7405ef0783a75544558dd6ef09ad03470c4a63bfbe7d957cc9f74
  - issue_token Days 7 (first): https://stellar.expert/explorer/testnet/tx/c249454e440c7acec98c814888b49cd37fd5a91dd3fd5257fa762a0a81b47cf2
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/8f0db42bcbaeeefaf40421656ac7059185ecb6e2ec35d2e8f9a777c93022b150
  - issue_token Days 7 (second): https://stellar.expert/explorer/testnet/tx/48bdd8fe65a1c775ccf5e6dc5d085325410fe7cdf7f079769a34aec922db6ca5
  - issue_token Ownership: https://stellar.expert/explorer/testnet/tx/3fe91e6cf4a14389b1175c1c4177947a415c65c294e2625cde59f637fdc6c696
  - create_lease (cancel test): https://stellar.expert/explorer/testnet/tx/c18966990317113d4dd9808a51f66043f481263ad0dc2ba9e906f3b2a9b15c25
  - cancel_lease: https://stellar.expert/explorer/testnet/tx/69d5ddaaf89ab52da1e4be68c879e9cf194e72ec3849e6a3595a958355fbc7c6

- Simulator enter `459681021`: **accepted**; value 7, count 2, type 2; PAYGo on; daysLeft ≈ 7.
- Simulator replay `459681021`: **used**; value -2, count null; meter count unchanged (2); expiration unchanged (no extra days).
- Simulator enter `784116021`: **accepted**; value 7, count 4, type 2; PAYGo on; daysLeft ≈ 14.
- Simulator enter `518381012`: **accepted**; value 998, count 5, type 1; `paygEnabled = false`; device owned.

### Negative checks (simulation only, no fees)

| Negative check | Result | How |
|---|---|---|
| wrong customer pay (operator as source): NotCustomer | `pay` simulation |
| wrong operator issue_token (customer as source): NotOperator | `issue_token` simulation |
| days token count + 3: InvalidTokenCount | `issue_token` simulation |
| ownership before full payment: NotFullyPaid | `issue_token` simulation |
| cancel after one payment: LeaseHasPayments | `cancel_lease` simulation |
| overpay after full payment: ExceedsLease | `pay` simulation |
| pay after Owned: LeaseNotActive | `pay` simulation |
| issue_token after Owned: LeaseNotActive | `issue_token` simulation |
| pay after cancel: LeaseNotActive | `pay` simulation on cancelled lease #4 |

### Simulator and balances

- Official OpenPAYGO `Meter` final state: `paygEnabled = false`, `lastCount = 5`, entered final token 998.
- Balances: operator USDC 35.00 → 42.00 (+7.00); demo customer USDC 15.00 → 8.00 (-7.00); contract USDC 0 before, after each payment, and final.
- Lease #3: status Owned; paid_days 14; token_days 14; last_token_count 5; token_seq 3; on-chain token records: 3 (`459681021` value 7 count 2; `784116021` value 7 count 4; `518381012` value 998 count 5).
- Lease #4: Active → Cancelled; simulated `pay` returned `LeaseNotActive`. `lease_count`: 2 → 4.
- What this proves: fresh leases and devices on testnet; customer-signed pay moves testnet USDC directly to the operator with contract balance 0; operator-signed days and ownership tokens follow count/parity rules; the official OpenPAYGO Meter accepts them, rejects replay, and disables PAYGo on 998; the contract enforces all negative rules in simulation.
- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. Testnet only; testnet USDC has no value.


## 2026-12-26 17:30:56 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `88d60d4c107c945abc85e09a93f3d18cdf0d16748e38d8ac784b5c909935ee11` (https://stellar.expert/explorer/testnet/tx/88d60d4c107c945abc85e09a93f3d18cdf0d16748e38d8ac784b5c909935ee11).
- Demo customer USDC: 8.00 → 50.00; operator USDC: 42.00 → 0.00; target 50.00.
- XLM: operator 9996.6687136, demo customer 9975.5761463.
- Testnet only; testnet USDC has no value.


## 2026-12-26 17:31:13 UTC — Step 5: seed demo lease

- Created demo lease #5 (14 days at 0.50 USDC/day, start_count 0) for demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH`.
- Device serial `MWANGA-DEMO-1798306264654-C5FDD6`; `device_hash` `734148b8b833a0f1c535aa15c6c65cd71a2007327972d85ca02b887fb5482ab4`; device id `b6ab4a5154263d828b7775977835d2e3`; device starting code `889818632`; device key stored in SQLite (not shown).
- create_lease tx: `91e40e13d7c2a0f9ae4b6c59c7af1c3a5d4bfa54fbd64982c8065ffd2dece78d` (https://stellar.expert/explorer/testnet/tx/91e40e13d7c2a0f9ae4b6c59c7af1c3a5d4bfa54fbd64982c8065ffd2dece78d).
- DB: lease row, device row, and `kv.demo_lease_id = 5` written.


## 2026-12-26 17:31:24 UTC — Step 5: doctor health check

- Result: 10 pass, 0 warn, 0 fail.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9996.6405762 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5761463 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 1 device row(s); device key present (not shown; encrypted at rest: legacy/plain)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled


## 2026-12-26 17:54:11 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `b39fef358a59d823490628d49da5de1e67a6bec2aa0300185a8e8fab304f3fb1` (https://stellar.expert/explorer/testnet/tx/b39fef358a59d823490628d49da5de1e67a6bec2aa0300185a8e8fab304f3fb1).
- Demo customer USDC: 43.00 → 50.00; operator USDC: 7.00 → 0.00; target 50.00.
- XLM: operator 9996.5679087, demo customer 9975.5730437.
- Testnet only; testnet USDC has no value.


## 2026-12-26 17:56:10 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9996.5679087 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5730437 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 1 device row(s); device key present (not shown; encrypted at rest: legacy/plain)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true


## 2026-12-26 18:40:28 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 43.00 USDC; operator 7.00 USDC
- Operator XLM: PASS — 9996.4924456 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5699411 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 1 device row(s); device key present (not shown; encrypted at rest: legacy/plain)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true


## 2026-12-27 — Freighter extension browser test (not run: extension not installed)

- Requested: browser pay flow on `/pay/[leaseId]` using the Freighter browser extension.
- Checked this machine: Chrome and Chromium profiles under `~/.config/google-chrome` and `~/.config/chromium`. No Freighter extension is installed. Only the LOBSTR extension (`ldiagbjmlmjiieclmdkagofdjcgodjle`) is present in one profile.
- Result: NOT RUN. No payment transaction was made and no token was issued for this test. No hash, token digits or wallet version is claimed.
- To run the test: install Freighter, switch it to Stellar testnet, import a testnet customer with testnet USDC, create a lease for that customer, then follow `docs/wallet-tests.md`. Record wallet and browser versions, lease id, payment tx hash, token digits, count and simulator result.
- Previous wallet evidence stays as is: browser wallet-signed `pay` passed with the Albedo web wallet via Stellar Wallets Kit on testnet (lease #11 on the previous contract instance). Freighter stays wired in code but not empirically tested.
- Testnet only; testnet USDC has no value.

## 2026-12-27 15:59 UTC — LOBSTR extension browser pay test (blocked: phone pairing required)

- Requested: browser pay flow on `/pay/[leaseId]` with the LOBSTR browser extension already installed on this machine.
- Installed extension: `LOBSTR Wallet: Stellar, XRP & Solana` `2.2.0` (`ldiagbjmlmjiieclmdkagofdjcgodjle`) in Google Chrome `Profile 1`. Its local extension storage had no account (`allAccounts` empty). The extension has no local key import.
- Browser run: separate headless Chromium (`Google Chrome for Testing 156.0.8078.4`, Playwright `1.64.1`) with a fresh temporary profile and a copy of the installed LOBSTR extension loaded; the user's Chrome profile was not changed. Opened `http://127.0.0.1:3000/pay/5` on the local dev server.
- Connect result: the Stellar Wallets Kit connect modal listed LOBSTR as installed and available (no `Install` label). Selecting LOBSTR did not connect; the pay page showed the error banner `Something went wrong. Try again.` and no wallet was connected.
- Extension popup result: the popup says `Welcome to LOBSTR — Use your LOBSTR wallet with apps in your browser. You approve every request on your phone.` After `Get started` it shows `Connect your wallet — Scan the code with the LOBSTR app.` The extension stores no key locally. It needs the LOBSTR mobile app on a phone to scan the QR code and confirm the connection, and each transaction is approved on the phone.
- Result: NOT COMPLETED (blocked at wallet pairing). No account connected, no payment transaction, no token issued and no lease created for a LOBSTR account. Tested lease `#5` stayed Active with `0 / 14` paid days and `0` tokens.
- To finish the test: pair the LOBSTR extension with the LOBSTR mobile app on a phone, use a testnet account with testnet USDC, create a lease for that account, open `/pay/[leaseId]`, connect LOBSTR, pay 1 day, approve on the phone, then confirm the payment is on testnet and record the tx hash, token digits, count and simulator result.
- Previous wallet evidence stays as is: browser wallet-signed `pay` passed with the Albedo web wallet via Stellar Wallets Kit on testnet (lease `#11` on the previous contract instance). Freighter is not installed on this machine.
- Testnet only; testnet USDC has no value.

## 2026-12-27 16:05 UTC — Hosted redeploy: payment watcher and portfolio summary live

- Railway project `mwanga-s4`, service `web`, production, URL https://mwanga.up.railway.app; deployed with `railway up --service web --detach`. Deployment `9177fc5e-25c8-4feb-bd52-d100825a62d2` reached `SUCCESS`.
- Hosted `GET /api/health` returned `watcher`: `at` `1798387478` (2026-12-27 16:04:38 UTC), `checked: 6`, `maxLeaseId: 12`, `errors: 0`, `lastError: null`.
- Hosted `GET /api/leases` returned `portfolio`: `totalLeases: 6`, `active: 0`, `owned: 6`, `cancelled: 0`, `paidDays: 84`, `totalDays: 84`, `unissuedCredit: 0`, `unavailable: 0`.
- `npm run doctor -- --remote https://mwanga.up.railway.app`: 11 pass, 0 warn, 0 fail; remote `/api/health` `ok: true`, `lowFunds: false`, `contract.paused: false`, `db.ok: true`, `canRun: true`; demo customer 14.00 USDC, operator 36.00 USDC.
- Testnet only; testnet USDC has no value.


## 2026-12-27 16:04:48 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 14.00 USDC; operator 36.00 USDC
- Operator XLM: PASS — 9996.0019169 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5542509 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Device row (seed): PASS — 2 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true


## 2026-12-27 16:16:48 UTC — Step 5: doctor health check

- Result: 10 pass, 1 warn, 0 fail.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 14.00 USDC; operator 36.00 USDC
- Operator XLM: PASS — 9996.0019169 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5542509 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Payment watcher: WARN — stale: last run 437s ago (> 90s); checked 2; errors 0
- Device row (seed): PASS — 2 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled


## 2026-12-27 16:17:20 UTC — Step 5: doctor health check

- Result: 12 pass, 1 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 14.00 USDC; operator 36.00 USDC
- Operator XLM: PASS — 9996.0019169 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5542509 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Payment watcher: WARN — stale: last run 463s ago (> 90s); checked 2; errors 0
- Device row (seed): PASS — 2 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true
- Remote payment watcher: PASS — last run 5s ago; checked 6; max lease id 12; errors 0

## 2026-12-27 — Browser check: /operator, /customer/[address] and /status (portfolio + layout fixes)

- Setup: local Next.js dev server at `http://127.0.0.1:3000`; browser check with the Freebuff local browser tab (Chromium) at `1280×900` and `600×900`; no wallet connected; no console errors on any of the three pages. All three returned HTTP 200.
- `/operator`: portfolio summary showed Leases 2, Active 1 (1 owned, 0 cancelled), Paid days 2 of 16 total days, Unissued credit 0 days, Asset Testnet USDC. The lease ledger showed lease `#11` Owned 2/2 days and lease `#5` Active 0/14 days. The API with the operator key returned device rows for both leases, and the portfolio API values matched the page (`totalLeases: 2, active: 1, owned: 1, cancelled: 0, paidDays: 2, totalDays: 16, unissuedCredit: 0, unavailable: 0`).
- `/customer/GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`: read-only view listed 11 leases from the testnet contract (rows `#1`–`#11`) with status, paid/total days, token days and price 0.50 USDC/day; for example `#1` Owned 14/14, `#2` Cancelled 0/14 and `#5` Active 0/14. Each row linked to the pay page and simulator; no operator actions were shown.
- `/status`: five health cards (Contract, Asset, Operator, Demo customer, Service) showed ready/healthy states and the page showed `All checks pass.` (The payment watcher panel was added later the same day, and the hosted status URL was redeployed after that change.)
- Layout and UI fixes found in this check (commit `0075bdd`):
  - Operator access form overlapped and was too tight at 600 px width. Added `.operator-key-form` wrap layout with gap; help text now sits below the input and button. Checked at 1280×900 and 600×900.
  - Device column showed `No device row` before unlocking, even when a device row existed (the API hides device fields without the operator key). It now shows `Unlock to view` when no operator key is stored, and `No device row` only after unlock when no row exists.
  - In the 2-column `health` grid at 760 px and below, the fifth card left an empty cell. The last card now spans both columns when the card count is odd.
- Checks after the fixes: `npm run typecheck -w web` and `npm run build -w web` passed. Dev server stopped after the check.
- Limits: this check used the local dev server and the seed/test data; it did not sign a payment or test a wallet. The simulator is simulated hardware. Testnet only; testnet USDC has no value.

## 2026-12-27 15:08–15:10 UTC — Payment watcher proof on testnet (lease #11, Stellar CLI payments)

- Context: current contract `CASRX4QFNMXZIHLOB2U7GIU2DBNB63OZGQ7YA4N2J3LHQMGGBA424M6B`; local dev server with the in-process payment watcher (`WATCHER_INTERVAL_MS` default 30 s) and local SQLite device row; the hosted app was not involved. Lease `#11` was created via `POST /api/leases` for customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS` and operator `GCPBJUL44ZCJAO5G4RQXIIWXAWWIZRM67DVLCX2F2HVDLTEXD7AHLHLH`: 2 days at `0.50` testnet USDC/day (`5000000` raw), start count `0`, device serial `MWANGA-WATCHER-TEST-1`, `device_hash` `25a5fde57e4a154bb21fecee27fd7db8b53a14b9390e53eee8191d613fe3558c`. Device key not recorded.
- Two 1-day payments were made with Stellar CLI `stellar contract invoke ... pay` signed by the demo customer key from local `.env` (not recorded), outside the pay page. No issue call was made by hand; the watcher issued all three tokens on its own.

| Step | Tx hash | Ledger (UTC) | Result |
|---|---|---|---|
| create_lease | `abbe9177e6b0f7499bb12854873935a14b3591311ca913e1d78e630f652f803b` | `6472072` (`15:07:00`) | Lease `#11` created; Active; 0 of 2 days paid |
| pay 1 day (Stellar CLI) | `7287bf0f438002910cce63e5353a9151ae0fe981a10a6ecf0717242e440d5f29` | `6472089` (`15:08:25`) | `payment_recorded`: lease 11, days 1, amount7 `5000000`, paid_days 1; USDC transfer customer → operator of `5000000` raw |
| issue_token Days (watcher) | `cd5680dfff68a92c2b558ada1c3c8b0f47315a51eacbfc0e0bcde7362e3c5bc5` | `6472096` (`15:09:00`) | seq 1; count 2; value 1; token `439086780` |
| pay 1 day (Stellar CLI) | `f0d7b536991036a8ef990f0e5b8427df52d1c74480faf59f95bd5b3bd96ac301` | `6472101` (`15:09:25`) | `payment_recorded`: lease 11, days 1, amount7 `5000000`, paid_days 2 |
| issue_token Days (watcher) | `3eb441d944f3448b517ec62e373602776f8dd99523b83ca57258b0ef20882c2e` | `6472108` (`15:10:00`) | seq 2; count 4; value 1; token `046892780` (on-chain number `46892780`) |
| issue_token Ownership (watcher) | `cd06ae02b094794511ea6e36df458c586077a1cdbfe003705f9db0c45d1a8edd` | `6472109` (`15:10:05`) | seq 3; count 5; value 998; token `052972777` (on-chain number `52972777`); `lease_owned`; status Owned |

- Tx links (Stellar Expert testnet):
  - create_lease: https://stellar.expert/explorer/testnet/tx/abbe9177e6b0f7499bb12854873935a14b3591311ca913e1d78e630f652f803b
  - pay 1 day: https://stellar.expert/explorer/testnet/tx/7287bf0f438002910cce63e5353a9151ae0fe981a10a6ecf0717242e440d5f29
  - issue_token Days seq 1: https://stellar.expert/explorer/testnet/tx/cd5680dfff68a92c2b558ada1c3c8b0f47315a51eacbfc0e0bcde7362e3c5bc5
  - pay 1 more day: https://stellar.expert/explorer/testnet/tx/f0d7b536991036a8ef990f0e5b8427df52d1c74480faf59f95bd5b3bd96ac301
  - issue_token Days seq 2: https://stellar.expert/explorer/testnet/tx/3eb441d944f3448b517ec62e373602776f8dd99523b83ca57258b0ef20882c2e
  - issue_token Ownership seq 3: https://stellar.expert/explorer/testnet/tx/cd06ae02b094794511ea6e36df458c586077a1cdbfe003705f9db0c45d1a8edd
- Server log lines from the local dev server stdout:
  - `payment-watcher: issued days token lease=11 seq=1 count=2`
  - `payment-watcher: issued days token lease=11 seq=2 count=4`
  - `payment-watcher: issued ownership token lease=11 seq=3 count=5`
- On-chain final state: lease `#11` status Owned; `paid_days = 2`, `token_days = 2`, `token_seq = 3`, `last_token_count = 5`. `list_tokens(11)` returned seq 1 Days value 1 count 2 token `439086780`, seq 2 Days value 1 count 4 token `46892780`, seq 3 Ownership value 998 count 5 token `52972777`. Count order `2 → 4 → 5` (days even, ownership odd).
- Timing: first days token issued 35 s after payment 1; second days token issued 35 s after payment 2; ownership token issued 5 s after the second days token.
- What this proves: payments sent outside the pay page (direct Stellar CLI) were detected by the payment watcher and turned into days tokens and then the 998 ownership token, with no browser wallet and no manual issue call. Limits: local dev server and local SQLite only; hosted watcher is covered by the hosted health checks above; simulator entry of these tokens was not part of this run; testnet only; testnet USDC has no value.


## 2026-12-27 16:35:42 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `3da7b6f0a2e50cc703d7be4559002f1f9a987777336c81521872d88fafe0c527` (https://stellar.expert/explorer/testnet/tx/3da7b6f0a2e50cc703d7be4559002f1f9a987777336c81521872d88fafe0c527).
- Demo customer USDC: 13.50 → 50.00; operator USDC: 36.50 → 0.00; target 50.00.
- XLM: operator 9995.9395522, demo customer 9975.5526752.
- Testnet only; testnet USDC has no value.

## 2026-12-27 16:31–16:36 UTC — Hosted deploy (main) and live payment watcher proof (lease #13)

- Railway project `mwanga-s4`, service `web`, production, https://mwanga.up.railway.app. Deployed main `f9536a3` with `railway up --service web --detach`; deployment `82c7d771-d842-4fab-b279-25d3949e1e8d` reached `SUCCESS`.
- Hosted checks after deploy:
  - `/status` returned HTTP 200; the Payment watcher panel showed `Last run clean`, last run `2026-12-27 16:34:46 UTC`, 7 leases checked, max lease id 13, errors 0; banner `All checks pass.`
  - `/customer` returned HTTP 200 (address lookup form) and `/customer/GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS` returned HTTP 200.
  - `GET /api/health` returned `ok: true`, `lowFunds: false`, `watcher`: `at` `1798389286` (2026-12-27 16:34:46 UTC), `checked: 7`, `maxLeaseId: 13`, `errors: 0`, `lastError: null`.
  - `GET /api/leases` returned `portfolio`: 6 leases before the watcher test (0 active, 6 owned, 84 of 84 days paid, 0 unissued credit) and 7 leases after lease #13 (0 active, 7 owned, 85 of 85 days paid, 0 unissued credit, 0 unavailable). A hosted browser check of `/operator` showed the portfolio cards: Leases 6, Active 0 (6 owned, 0 cancelled), Paid days 84 of 84 total days, Unissued credit 0 days, Asset Testnet USDC.
- Live watcher proof on the host (payment made outside the demo):
  - Lease `#13` was created on the hosted app through `POST /api/leases` for the demo customer: 1 day at `0.50` testnet USDC/day, device serial `MWANGA-HOSTED-WATCHER-20261227`, device id `da183e54278d5dbde1210dc892254a44`, `device_hash` `dd9233893009b74e6a1846763e5fce15945f664d099c62270c0fa59524282de9`. Device key not recorded.
  - create_lease tx `558fed957ffa3dbd6b2f212c29f8ecdb9da2084c91ddd51cbf20971a5113aab7`, ledger `6473108` (`16:33:20 UTC`).
  - Payment with Stellar CLI `stellar contract invoke ... pay` (demo customer key from local `.env`, not recorded; no browser wallet, no pay page): 1 day, tx `f246d0fc411d600c49a7ce9df3ac52be62d23254aa73af5bb51bad4d21911493`, ledger `6473112` (`16:33:40 UTC`); `payment_recorded` paid_days 1, USDC transfer `5000000` raw from customer to operator. No manual issue call was made.
  - Hosted watcher issued the days token automatically: seq 1, count 2, value 1, token `612619985`, tx `e48bbc0292c293c97f8e4670522b34b2fbb7a85b65e7b6fe4a7485b254066aa5`, ledger `6473114` (`16:33:50 UTC`, 10 s after the payment).
  - Hosted watcher issued the ownership token automatically: seq 2, count 3, value 998, token `946964982`, tx `db9f15b1a820ea19779503799b044000109d3e373aa373485970eab13c11470a`, ledger `6473115` (`16:33:55 UTC`); `lease_owned`; status Owned.
  - Hosted server logs (`railway logs --service web --lines 200`) showed:
    - `payment-watcher: issued days token lease=13 seq=1 count=2`
    - `payment-watcher: issued ownership token lease=13 seq=2 count=3`
  - Hosted `GET /api/leases` after the run: lease `#13` status `owned`, paid_days 1, token_days 1, token_seq 2, last_token_count 3, tokens `612619985` (Days, count 2, value 1) and `946964982` (Ownership, count 3, value 998).
- Links: health https://mwanga.up.railway.app/api/health ; status https://mwanga.up.railway.app/status ; transactions:
  - create_lease: https://stellar.expert/explorer/testnet/tx/558fed957ffa3dbd6b2f212c29f8ecdb9da2084c91ddd51cbf20971a5113aab7
  - pay 1 day (Stellar CLI): https://stellar.expert/explorer/testnet/tx/f246d0fc411d600c49a7ce9df3ac52be62d23254aa73af5bb51bad4d21911493
  - issue_token Days seq 1: https://stellar.expert/explorer/testnet/tx/e48bbc0292c293c97f8e4670522b34b2fbb7a85b65e7b6fe4a7485b254066aa5
  - issue_token Ownership seq 2: https://stellar.expert/explorer/testnet/tx/db9f15b1a820ea19779503799b044000109d3e373aa373485970eab13c11470a
- Top-up after the test: `npm run fund` tx `3da7b6f0a2e50cc703d7be4559002f1f9a987777336c81521872d88fafe0c527` restored demo customer `13.50 → 50.00` USDC and operator `36.50 → 0.00` USDC. Hosted health after top-up: `ok: true`, `lowFunds: false`, `canRun: true`, watcher ledger `checked: 7`, `maxLeaseId: 13`, `errors: 0`.
- What this proves: the deployed hosted app now serves `/status`, `/customer`, `/customer/[address]`, the watcher ledger and the portfolio view, and the hosted watcher turns a payment made outside the demo into the days and ownership tokens automatically. Limits: the device remains a simulator; no real hardware was tested; testnet only; testnet USDC has no value.


## 2026-12-27 16:40:52 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `430cba3e647b7c7fa1336fcac6833f00dd0ce66a18b5df7bb7386130d741f27d` (https://stellar.expert/explorer/testnet/tx/430cba3e647b7c7fa1336fcac6833f00dd0ce66a18b5df7bb7386130d741f27d).
- Demo customer USDC: 43.00 → 50.00; operator USDC: 7.00 → 0.00; target 50.00.
- XLM: operator 9995.8680532, demo customer 9975.5495724.
- Testnet only; testnet USDC has no value.

## 2026-12-27 16:39 UTC — Hosted `/demo` smoke run in a clean browser (Run #11, lease #14)

- Browser: fresh incognito window (empty storage, no prior cookies or cache) opened https://mwanga.up.railway.app/demo on the deployed production app. Clicked `Run full demo`.
- Result: Run #11 completed with status `ok` in 30.3 s for lease `#14` (14-day lease at 0.50 testnet USDC/day). The page showed all 9 steps complete: Complete, 2026-12-27 16:39:11 UTC. The browser console had no errors. Network calls: `POST /api/demo/run` → 202, then `GET /api/demo/state` → 200 until the run completed.
- Run steps and testnet transactions:
  1. Create 14-day lease — tx `8a3743035265fd94edf1984c9eac06829ed10cbd2a7f52ae79d57b710ca73cf6`
  2. Customer pays 7 days — tx `1b2eed07d7309575749d85a9786837254c2b0b05d2b8a238c6cb4cd956ffaee6`
  3. Issue 7-day token — value 7, count 2, token `854414809` — tx `dfbc5eb00b32793c0ad7ca28108b8867526fa2050fe68a703fa7dd81694de7a8`
  4. Simulator enters 7-day token — no chain tx
  5. Customer pays 7 more days — tx `a88be511d06adc43a7f28630344c4d3fde8999d0a516b44eafa6c80538d3ebcb`
  6. Issue second 7-day token — value 7, count 4, token `273832809` — tx `f9d6369d37abc31e93ac22649ee944be81b5e365c54ee7396c132f84ddaa0716`
  7. Simulator enters second token — no chain tx
  8. Issue ownership token (998) — value 998, count 5, token `756890800` — tx `99960a0620bb1b931472291211ef99e19d5f96a2abeb79a4fcfa74911d6cb989`
  9. Simulator enters 998 token — no chain tx
- Simulator after the run: entered tokens `854414809`, `273832809`, `756890800`; `paygEnabled: false`; `daysLeft: 14`; `lastCount: 5`. Lease `#14` is `owned`: paid 14 of 14 days; tokens seq 1 days 7 count 2 (`854414809`), seq 2 days 7 count 4 (`273832809`), seq 3 ownership 998 count 5 (`756890800`).
- Hosted state after the run: `ok: true`, `lowFunds: false`; demo customer 43.00 USDC, operator 7.00 USDC; watcher ledger checked 8, max lease id 14, errors 0; portfolio 8 leases, 0 active, 8 owned, 99 of 99 days paid, 0 unissued credit, 0 unavailable; `dailyRemaining: 4`.
- Links: demo https://mwanga.up.railway.app/demo ; pay https://mwanga.up.railway.app/pay/14 ; simulator https://mwanga.up.railway.app/simulator/14 ; state https://mwanga.up.railway.app/api/demo/state ; transactions:
  - create_lease: https://stellar.expert/explorer/testnet/tx/8a3743035265fd94edf1984c9eac06829ed10cbd2a7f52ae79d57b710ca73cf6
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/1b2eed07d7309575749d85a9786837254c2b0b05d2b8a238c6cb4cd956ffaee6
  - issue 7-day token (first): https://stellar.expert/explorer/testnet/tx/dfbc5eb00b32793c0ad7ca28108b8867526fa2050fe68a703fa7dd81694de7a8
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/a88be511d06adc43a7f28630344c4d3fde8999d0a516b44eafa6c80538d3ebcb
  - issue 7-day token (second): https://stellar.expert/explorer/testnet/tx/f9d6369d37abc31e93ac22649ee944be81b5e365c54ee7396c132f84ddaa0716
  - issue ownership token (998): https://stellar.expert/explorer/testnet/tx/99960a0620bb1b931472291211ef99e19d5f96a2abeb79a4fcfa74911d6cb989
- Top-up after the run: `npm run fund` tx `430cba3e647b7c7fa1336fcac6833f00dd0ce66a18b5df7bb7386130d741f27d` restored demo customer `43.00 → 50.00` USDC and operator `7.00 → 0.00` USDC. Hosted health after top-up: `ok: true`, `lowFunds: false`, `canRun: true`, demo customer 50.00 USDC, watcher checked 8, max lease id 14, errors 0.
- Limits: the device is the official OpenPAYGO decoder simulator, not real hardware. Testnet only; testnet USDC has no value.


## 2026-12-27 16:44:52 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `8aeb5d8861607e01572418aa9128860cb3c1f2e9350896898413a07bbe83b17c` (https://stellar.expert/explorer/testnet/tx/8aeb5d8861607e01572418aa9128860cb3c1f2e9350896898413a07bbe83b17c).
- Demo customer USDC: 49.50 → 50.00; operator USDC: 0.50 → 0.00; target 50.00.
- XLM: operator 9995.8107441, demo customer 9975.5479966.
- Testnet only; testnet USDC has no value.

## 2026-12-27 16:42–16:44 UTC — Hosted watcher live proof 2: fresh lease #15 paid directly with Stellar CLI (no pay page)

- Hosted state before: `ok: true`, `lowFunds: false`, demo customer 50.00 USDC, operator 0.00 USDC; watcher ledger `at` `1798389736` (16:42:16 UTC), `checked: 8`, `maxLeaseId: 14`, `errors: 0`.
- Lease `#15` created on the hosted app through `POST /api/leases` (operator key header, not printed): demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`, device serial `MWANGA-WATCHER-PROOF-2-20261227`, device id `97732f459cc9ce18c3f3ded69a8638b9`, `device_hash` `ffefbc3aa57eb94117b2363e76872d4943ce310f039699b5ce517eb8577495a9`; 1 day at `0.50` testnet USDC/day. Device key not recorded.
  - create_lease tx `e4087bc5abf91e3a88d0416d1f3e05be711c8f95316ecad150597bdda8c2c974`, ledger `6473218`, `16:42:30 UTC`.
- Paid directly with Stellar CLI `stellar contract invoke ... pay` using the demo customer key from local `.env` (not recorded). No pay page, no browser wallet, no server pay route, no manual issue call.
  - Payment tx `c9f03e0731f7bae924061b033aa36f000edf848c20def11d6cae22a66763e6f0`, ledger `6473222`, `16:42:50 UTC`; USDC transfer `5000000` raw from customer to operator; `payment_recorded` lease 15, days 1, paid_days 1.
- Hosted watcher issued the tokens automatically:
  - days token seq 1, count 2, value 1, token `894276075`, tx `62b4a011dc431d6d85adbafe8da994a2ef4b69597fd660042d4ff60a2ed26993`, ledger `6473228`, `16:43:20 UTC` (30 s after the payment).
  - ownership token seq 2, count 3, value 998, token `090035072` (event numeric `90035072`), tx `9ac162b283bc60f7591215ddc0b203332dea5f60fa8fecc82ce6e7d310a8a661`, ledger `6473229`, `16:43:25 UTC`; `lease_owned`; status Owned.
- Hosted server logs (`railway logs --service web --lines 200`) showed:
  - `payment-watcher: issued days token lease=15 seq=1 count=2`
  - `payment-watcher: issued ownership token lease=15 seq=2 count=3`
- Hosted `/api/health` after the run: `ok: true`, `lowFunds: false`, watcher `at` `1798389826` (16:43:46 UTC), `checked: 9`, `maxLeaseId: 15`, `errors: 0`, `lastError: null`; demo customer 49.50 USDC, operator 0.50 USDC. `/status` after: `Last run clean`, last run `2026-12-27 16:44:16 UTC`, 9 leases checked, max lease id 15, errors 0, banner `All checks pass.`
- Lease `#15` from `GET /api/leases`: status `owned`, paidDays 1, tokenDays 1, tokenSeq 2, credit 0; tokens `894276075` (days, count 2, value 1) and `090035072` (ownership, count 3, value 998). Portfolio: 9 leases, 0 active, 9 owned, 0 cancelled, 100 of 100 days paid, 0 unissued credit, 0 unavailable.
- Links: health https://mwanga.up.railway.app/api/health ; status https://mwanga.up.railway.app/status ; transactions:
  - create_lease: https://stellar.expert/explorer/testnet/tx/e4087bc5abf91e3a88d0416d1f3e05be711c8f95316ecad150597bdda8c2c974
  - pay 1 day (Stellar CLI): https://stellar.expert/explorer/testnet/tx/c9f03e0731f7bae924061b033aa36f000edf848c20def11d6cae22a66763e6f0
  - issue_token Days seq 1: https://stellar.expert/explorer/testnet/tx/62b4a011dc431d6d85adbafe8da994a2ef4b69597fd660042d4ff60a2ed26993
  - issue_token Ownership seq 2: https://stellar.expert/explorer/testnet/tx/9ac162b283bc60f7591215ddc0b203332dea5f60fa8fecc82ce6e7d310a8a661
- Top-up after the test: `npm run fund` tx `8aeb5d8861607e01572418aa9128860cb3c1f2e9350896898413a07bbe83b17c` restored demo customer `49.50 → 50.00` USDC and operator `0.50 → 0.00` USDC. Hosted health after top-up: `ok: true`, `lowFunds: false`, `canRun: true`, demo customer 50.00 USDC, watcher `checked: 9`, `maxLeaseId: 15`, `errors: 0`.
- What this proves: a fresh lease paid directly to the contract (not through the pay page) is found by the hosted watcher, which issues both tokens and updates the watcher ledger shown in `/api/health` and `/status`. Limits: simulator device only; no real hardware was tested; testnet only; testnet USDC has no value.


## 2026-12-27 16:47:37 UTC — Step 5: doctor health check

- Result: 12 pass, 1 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9995.8107441 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5479966 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Payment watcher: WARN — stale: last run 1106s ago (> 90s); checked 2; errors 0
- Device row (seed): PASS — 2 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true
- Remote payment watcher: PASS — last run 9s ago; checked 9; max lease id 15; errors 0

## 2026-12-27 16:47 UTC — Hosted redeploy and remote doctor check

- Redeployed the hosted app on Railway (`mwanga-s4`, service `web`, production) with `railway up --service web --detach` from main `82211b3`. Deployment `f009a745-3ff5-43af-9682-0cc339b8b3c9` reached `SUCCESS` at `16:47:13 UTC`.
- Hosted `/status` returned HTTP 200 and showed the Payment watcher ledger: `Last run clean`, last run `2026-12-27 16:46:58 UTC`, 9 leases checked, max lease id 15, errors 0, banner `All checks pass.`
- Hosted `GET /api/health`: `ok: true`, `lowFunds: false`, watcher `at` `1798390048` (16:47:28 UTC), `checked: 9`, `maxLeaseId: 15`, `errors: 0`, `lastError: null`.
- Ran `npm run doctor -- --remote https://mwanga.up.railway.app`: exit 0, `12 pass, 1 warn, 0 fail`. Remote checks passed, including `Remote /api/health` and `Remote payment watcher` (last run 9 s ago; checked 9; max lease id 15; errors 0). The single warn is the local watcher check: the laptop has no running web process, so its local watcher ledger is stale. Testnet only; testnet USDC has no value.


## 2026-12-27 16:50:31 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `354b0d2ad96594faa7958e7aaabe7103c5e69d0a4e314b0b49527cfbe7d3cf9d` (https://stellar.expert/explorer/testnet/tx/354b0d2ad96594faa7958e7aaabe7103c5e69d0a4e314b0b49527cfbe7d3cf9d).
- Demo customer USDC: 43.00 → 50.00; operator USDC: 7.00 → 0.00; target 50.00.
- XLM: operator 9995.738917, demo customer 9975.5448938.
- Testnet only; testnet USDC has no value.

## 2026-12-27 16:48–16:50 UTC — Hosted `/demo` Run #12 and watcher ledger update on `/status`

- Before the run, the hosted `/status` Payment watcher panel showed: `Last run clean`, last run `2026-12-27 16:48:28 UTC`, 9 leases checked, max lease id 15, errors 0. `/api/health` watcher: `at` `1798390108`, `checked: 9`, `maxLeaseId: 15`, `errors: 0`; demo customer 50.00 USDC, operator 0.00 USDC.
- Browser: fresh incognito window opened https://mwanga.up.railway.app/demo and clicked `Run full demo`. Run #12 completed with status `ok` in 26.8 s for lease `#16` (`2026-12-27 16:48:44 UTC`). Browser console had no errors.
- Run #12 steps and testnet transactions:
  1. Create 14-day lease — tx `ae2cca72f5304ff9ef531a7a0799507ae79e187f19be849ef55e045e235575ac`
  2. Customer pays 7 days — tx `b5577bb41496de4ca05a2e19566e056592d2f82f4ee95150ec74788446ba3eaa`
  3. Issue 7-day token — value 7, count 2, token `645072277` — tx `9f6081d196d46491611c359dbadbf35c8f07a3c0a0d354f23a7da090b9015ecd`
  4. Simulator enters 7-day token — no chain tx
  5. Customer pays 7 more days — tx `b2244bc2cf68ef0be897efba37c27385b4e78e2a62cc9ef6a06800575621bc39`
  6. Issue second 7-day token — value 7, count 4, token `980210277` — tx `85dd276336aceb1a0a325ecf321c82a1d2424a82547b4adbe20095a143bacb11`
  7. Simulator enters second token — no chain tx
  8. Issue ownership token (998) — value 998, count 5, token `790242268` — tx `ff73d7f8e1925610edb891b252d88ca431198b49f0f48a4a4658096db28329f7`
  9. Simulator enters 998 token — no chain tx
- Simulator after Run #12: entered tokens `645072277`, `980210277`, `790242268`; `paygEnabled: false`; `daysLeft: 14`; `lastCount: 5`. Lease `#16` is `owned` with tokens seq 1 days 7 count 2 (`645072277`), seq 2 days 7 count 4 (`980210277`), seq 3 ownership 998 count 5 (`790242268`).
- Watcher ledger after the run and the next watcher tick: `/status` returned HTTP 200 and showed `Last run clean`, last run `2026-12-27 16:49:58 UTC`, 10 leases checked, max lease id 16, errors 0, banner `All checks pass.` `/api/health` watcher: `at` `1798390198`, `checked: 10`, `maxLeaseId: 16`, `errors: 0`, `lastError: null`. So the checked count rose from 9 to 10 and the max lease id rose from 15 to 16.
- Portfolio after the run: 10 leases, 0 active, 10 owned, 0 cancelled, 114 of 114 days paid, 0 unissued credit, 0 unavailable.
- Run links: demo https://mwanga.up.railway.app/demo ; status https://mwanga.up.railway.app/status ; health https://mwanga.up.railway.app/api/health ; transactions:
  - create_lease: https://stellar.expert/explorer/testnet/tx/ae2cca72f5304ff9ef531a7a0799507ae79e187f19be849ef55e045e235575ac
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/b5577bb41496de4ca05a2e19566e056592d2f82f4ee95150ec74788446ba3eaa
  - issue 7-day token (first): https://stellar.expert/explorer/testnet/tx/9f6081d196d46491611c359dbadbf35c8f07a3c0a0d354f23a7da090b9015ecd
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/b2244bc2cf68ef0be897efba37c27385b4e78e2a62cc9ef6a06800575621bc39
  - issue 7-day token (second): https://stellar.expert/explorer/testnet/tx/85dd276336aceb1a0a325ecf321c82a1d2424a82547b4adbe20095a143bacb11
  - issue ownership token (998): https://stellar.expert/explorer/testnet/tx/ff73d7f8e1925610edb891b252d88ca431198b49f0f48a4a4658096db28329f7
- Top-up after the run: `npm run fund` tx `354b0d2ad96594faa7958e7aaabe7103c5e69d0a4e314b0b49527cfbe7d3cf9d` restored demo customer `43.00 → 50.00` USDC and operator `7.00 → 0.00` USDC. Hosted health after top-up: `ok: true`, `lowFunds: false`, `canRun: true`, demo customer 50.00 USDC, watcher `checked: 10`, `maxLeaseId: 16`, `errors: 0`.
- Limits: simulator device only; no real hardware was tested; testnet only; testnet USDC has no value.


## 2026-12-27 16:51:34 UTC — Step 5: doctor health check

- Result: 12 pass, 1 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9995.738917 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5448938 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Payment watcher: WARN — stale: last run 1341s ago (> 90s); checked 2; errors 0
- Device row (seed): PASS — 2 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true
- Remote payment watcher: PASS — last run 6s ago; checked 10; max lease id 16; errors 0


## 2026-12-27 17:03:42 UTC — Step 5: doctor health check

- Result: 12 pass, 1 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9995.738917 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5448938 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Payment watcher: WARN — stale: last run 2068s ago (> 90s); checked 2; errors 0
- Device row (seed): PASS — 2 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true
- Remote payment watcher: PASS — last run 14s ago; checked 10; max lease id 16; errors 0


## 2026-12-27 17:07:12 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `c88ad7daeb856ba4bd2f7809840a5e1ea88d6c2138e63b67ee58025166f5b7bf` (https://stellar.expert/explorer/testnet/tx/c88ad7daeb856ba4bd2f7809840a5e1ea88d6c2138e63b67ee58025166f5b7bf).
- Demo customer USDC: 49.50 → 50.00; operator USDC: 0.50 → 0.00; target 50.00.
- XLM: operator 9995.6796441, demo customer 9975.5433269.
- Testnet only; testnet USDC has no value.

## 2026-12-27 17:05–17:07 UTC — Hosted watcher live proof 3: fresh lease #17 paid directly with Stellar CLI (no pay page)

- Hosted state before: `ok: true`, `lowFunds: false`, demo customer 50.00 USDC, operator 0.00 USDC; watcher ledger `at` `1798391068` (17:04:28 UTC), `checked: 10`, `maxLeaseId: 16`, `errors: 0`.
- Lease `#17` created on the hosted app through `POST /api/leases` (operator key header, not printed): demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`, device serial `MWANGA-WATCHER-PROOF-3-20261227`, device id `03a5cfa62e07923a95734e04b7f6e133`, `device_hash` `ca925c1745939f3c450ea671c609174571239f949609c46b77d21dbc821def15`; 1 day at `0.50` testnet USDC/day. Device key not recorded.
  - create_lease tx `8341f55012ed8c4272647800a082ff441375762e0439048c58e1d382f9a4a2b3`, ledger `6473488`, `17:05:00 UTC`.
- Paid directly with Stellar CLI `stellar contract invoke ... pay` using the demo customer key from local `.env` (not recorded). No pay page, no browser wallet, no server pay route, no manual issue call.
  - Payment tx `521df683b01e09fe91429cbe3f2804353f9dd4e496a2276a7c220040c59d7028`, ledger `6473491`, event time `17:05:15 UTC`; USDC transfer `5000000` raw from customer to operator; `payment_recorded` lease 17, days 1, paid_days 1.
- Hosted watcher issued the tokens automatically:
  - days token seq 1, count 2, value 1, token `623216894`, tx `13916b8e4505920d285e168fb0e2a295fd42da9e317a5a0e295cc4ae5a95c94a`, ledger `6473494`, `17:05:30 UTC` (15 s after the payment).
  - ownership token seq 2, count 3, value 998, token `413589891`, tx `6404b6cbaa8a4050fca6f1fa99b47697fa5068d090cae74f019dcb8cbcbc77cd`, ledger `6473495`, `17:05:35 UTC`; `lease_owned`; status Owned.
- Hosted server logs (`railway logs --service web --lines 200`) showed:
  - `payment-watcher: issued days token lease=17 seq=1 count=2`
  - `payment-watcher: issued ownership token lease=17 seq=2 count=3`
- Hosted `/api/health` after the run: `ok: true`, `lowFunds: false`, watcher `at` `1798391158` (17:05:58 UTC), `checked: 11`, `maxLeaseId: 17`, `errors: 0`, `lastError: null`; demo customer 49.50 USDC, operator 0.50 USDC. `/status` after: `Last run clean`, last run `2026-12-27 17:05:58 UTC`, 11 leases checked, max lease id 17, errors 0, banner `All checks pass.`
- Lease `#17` from `GET /api/leases`: status `owned`, paidDays 1, tokenDays 1, tokenSeq 2, credit 0; tokens `623216894` (days, count 2, value 1) and `413589891` (ownership, count 3, value 998). Portfolio: 11 leases, 0 active, 11 owned, 0 cancelled, 115 of 115 days paid, 0 unissued credit, 0 unavailable.
- Links: health https://mwanga.up.railway.app/api/health ; status https://mwanga.up.railway.app/status ; transactions:
  - create_lease: https://stellar.expert/explorer/testnet/tx/8341f55012ed8c4272647800a082ff441375762e0439048c58e1d382f9a4a2b3
  - pay 1 day (Stellar CLI): https://stellar.expert/explorer/testnet/tx/521df683b01e09fe91429cbe3f2804353f9dd4e496a2276a7c220040c59d7028
  - issue_token Days seq 1: https://stellar.expert/explorer/testnet/tx/13916b8e4505920d285e168fb0e2a295fd42da9e317a5a0e295cc4ae5a95c94a
  - issue_token Ownership seq 2: https://stellar.expert/explorer/testnet/tx/6404b6cbaa8a4050fca6f1fa99b47697fa5068d090cae74f019dcb8cbcbc77cd
- Top-up after the test: `npm run fund` tx `c88ad7daeb856ba4bd2f7809840a5e1ea88d6c2138e63b67ee58025166f5b7bf` restored demo customer `49.50 → 50.00` USDC and operator `0.50 → 0.00` USDC. Hosted health after top-up: `ok: true`, `lowFunds: false`, `canRun: true`, demo customer 50.00 USDC, watcher `checked: 11`, `maxLeaseId: 17`, `errors: 0`.
- What this proves: a fresh lease paid directly to the contract (not through the pay page) is found by the hosted watcher, which issues both tokens and updates the watcher ledger shown in `/api/health` and `/status`. Limits: simulator device only; no real hardware was tested; testnet only; testnet USDC has no value.


## 2026-12-27 17:10:52 UTC — Step 5: fund demo customer USDC from operator

- Top-up from operator to demo customer: `4e3b252c9b81e55e553bd01fee3c8594cd9cb60a7878c7bf6c59e8053f3be6ab` (https://stellar.expert/explorer/testnet/tx/4e3b252c9b81e55e553bd01fee3c8594cd9cb60a7878c7bf6c59e8053f3be6ab).
- Demo customer USDC: 43.00 → 50.00; operator USDC: 7.00 → 0.00; target 50.00.
- XLM: operator 9995.6075266, demo customer 9975.5402239.
- Testnet only; testnet USDC has no value.

## 2026-12-27 17:08–17:10 UTC — Hosted `/demo` Run #13 (lease #18) with transaction links and tokens

- Hosted state before: `ok: true`, `lowFunds: false`, demo customer 50.00 USDC, operator 0.00 USDC; watcher ledger `at` `1798391308` (17:08:28 UTC), `checked: 11`, `maxLeaseId: 17`, `errors: 0`; last demo run #12.
- Browser: fresh incognito window opened https://mwanga.up.railway.app/demo and clicked `Run full demo`. Run #13 completed with status `ok` in 31.9 s at `2026-12-27 17:08:40 UTC` for lease `#18`. The page showed `Complete` with all 9 steps, six Stellar Expert transaction links, and three tokens. Browser console had no errors.
- Run #13 steps and testnet transactions:
  1. Create 14-day lease — tx `acb088222504b7e57fc8f1799755565f1bc6e81d0ef12906360d223c4ae1978a`
  2. Customer pays 7 days — tx `45424f8876847d466da3907c5c3152ce997ffc6a0f8416d7b82c38b0c7ee6c6a`
  3. Issue 7-day token — value 7, count 2, token `995066352` — tx `780034f45efc0844ee9753302670759888645c9f2c3696c2e998f9f9284a652a`
  4. Simulator enters 7-day token — no chain tx
  5. Customer pays 7 more days — tx `d4130a8b140cbe32750cd9de024d9d93f986321349744b440bc8a379be1cd1d5`
  6. Issue second 7-day token — value 7, count 4, token `935989352` — tx `3125c7ea4cfd5d937b87e39da6d92336fddb6c46786c4acb00a685018a3a7f35`
  7. Simulator enters second token — no chain tx
  8. Issue ownership token (998) — value 998, count 5, token `281735343` — tx `621f17467ec19ce4a3a0990f21a2731c9c61b0e556fdce602bccc77e419744c1`
  9. Simulator enters 998 token — no chain tx
- Simulator after Run #13: entered tokens `995066352`, `935989352`, `281735343`; `paygEnabled: false`; `daysLeft: 14`; `lastCount: 5`. Lease `#18` is `owned` with tokens seq 1 days 7 count 2 (`995066352`), seq 2 days 7 count 4 (`935989352`), seq 3 ownership 998 count 5 (`281735343`).
- Watcher ledger after the run and the next watcher tick: `/status` returned HTTP 200 and showed `Last run clean`, last run `2026-12-27 17:09:58 UTC`, 12 leases checked, max lease id 18, errors 0, banner `All checks pass.` `/api/health` watcher: `at` `1798391398` (17:09:58 UTC), `checked: 12`, `maxLeaseId: 18`, `errors: 0`, `lastError: null`; `ok: true`, `lowFunds: false`. Portfolio: 12 leases, 0 active, 12 owned, 0 cancelled, 129 of 129 days paid, 0 unissued credit, 0 unavailable.
- Links: demo https://mwanga.up.railway.app/demo ; pay https://mwanga.up.railway.app/pay/18 ; simulator https://mwanga.up.railway.app/simulator/18 ; status https://mwanga.up.railway.app/status ; health https://mwanga.up.railway.app/api/health ; transactions:
  - create_lease: https://stellar.expert/explorer/testnet/tx/acb088222504b7e57fc8f1799755565f1bc6e81d0ef12906360d223c4ae1978a
  - pay 7 days: https://stellar.expert/explorer/testnet/tx/45424f8876847d466da3907c5c3152ce997ffc6a0f8416d7b82c38b0c7ee6c6a
  - issue 7-day token (first): https://stellar.expert/explorer/testnet/tx/780034f45efc0844ee9753302670759888645c9f2c3696c2e998f9f9284a652a
  - pay 7 more days: https://stellar.expert/explorer/testnet/tx/d4130a8b140cbe32750cd9de024d9d93f986321349744b440bc8a379be1cd1d5
  - issue 7-day token (second): https://stellar.expert/explorer/testnet/tx/3125c7ea4cfd5d937b87e39da6d92336fddb6c46786c4acb00a685018a3a7f35
  - issue ownership token (998): https://stellar.expert/explorer/testnet/tx/621f17467ec19ce4a3a0990f21a2731c9c61b0e556fdce602bccc77e419744c1
- Top-up after the run: `npm run fund` tx `4e3b252c9b81e55e553bd01fee3c8594cd9cb60a7878c7bf6c59e8053f3be6ab` restored demo customer `43.00 → 50.00` USDC and operator `7.00 → 0.00` USDC. Hosted health after top-up: `ok: true`, `lowFunds: false`, `canRun: true`, demo customer 50.00 USDC, watcher `checked: 12`, `maxLeaseId: 18`, `errors: 0`.
- Limits: simulator device only; no real hardware was tested; testnet only; testnet USDC has no value.


## 2026-12-27 17:18:53 UTC — Step 5: doctor health check

- Result: 12 pass, 1 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9995.6075266 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5402239 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Payment watcher: WARN — stale: last run 2982s ago (> 90s); checked 2; errors 0
- Device row (seed): PASS — 2 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true
- Remote payment watcher: PASS — last run 28s ago; checked 12; max lease id 18; errors 0

## 2026-12-27 17:18 UTC — Deployed watcher health check and verified hosted health

- Commit `e4f80e2` pushed to `main`; Railway deployment `e307b7d6-875a-4c60-9f0a-d468ee727f22` reached `SUCCESS` at `17:18:12 UTC`.
- Hosted `/status` returned HTTP 200 and showed the Payment watcher panel: `Last run clean`, last run `2026-12-27 17:18:25 UTC`, 12 leases checked, max lease id 18, errors 0, banner `All checks pass.`
- Hosted `/api/health` returned `ok: true`, `lowFunds: false`, watcher `at` `1798391905` (17:18:25 UTC), `checked: 12`, `maxLeaseId: 18`, `errors: 0`, `lastError: null`; `watcherHealth`: `ok: true`, `state: ok`, `ageSeconds: 17`, `staleAfterSeconds: 90`, `message: null`; `errors: []`.
- `npm run doctor -- --remote https://mwanga.up.railway.app` exited 0: `12 pass, 1 warn, 0 fail`. Remote `/api/health` passed; remote payment watcher passed (last run 28 s ago; checked 12; max lease id 18; errors 0). The single warn is the local watcher check (no local web process). Testnet only; testnet USDC has no value.

## 2026-12-27 17:36–17:40 UTC — Lease #13 tokens entered in the hosted simulator

- Browser: fresh incognito tab opened https://mwanga.up.railway.app/simulator/13 (lease #13, the hosted watcher proof lease). Tokens from the watcher proof: days token `612619985` (count 2, value 1) and ownership token `946964982` (count 3, value 998).
- Before entry: page showed `PAYGo on`, Days left `0.00 days`, Last token count `0`, Used counts `None`. `GET /api/leases/13/sim` returned `paygEnabled: true`, `lastCount: 0`, `daysLeft: 0`, `enteredTokens: []`; telemetry snapshot `2026-12-27 17:35:55 UTC` — `0.00 days left, PAYGo on, last count 0`.
- Entered days token `612619985` in the browser (typed into the 9-digit token field and clicked `Enter token`):
  - Page result: `Token accepted. Value 1 (Add Time), count 2. 1.00 days on the device.`
  - Device state after entry: `PAYGo on`; Days left `1.00 days`; Last token count `2`; Used counts `2`; Accepted tokens `1` (`612619985`).
  - `GET /api/leases/13/sim`: `paygEnabled: true`, `lastCount: 2`, `daysLeft: 1`, `usedCounts: [2]`, `enteredTokens: ["612619985"]`; telemetry snapshot `2026-12-27 17:37:17 UTC` — `1.00 days left, PAYGo on, last count 2`.
- Entered ownership token `946964982` in the browser (typed into the same field and clicked `Enter token`):
  - Page result: `Token accepted. Value 998 (Set Time), count 3. PAYGo is now disabled.`
  - Device state after entry: `PAYGo disabled`; `Device is owned. No more tokens are needed.`; Days left `1.00 days`; Last token count `3`; Accepted tokens `2` (`612619985`, `946964982`).
  - `GET /api/leases/13/sim`: `paygEnabled: false`, `lastCount: 3`, `daysLeft: 1`, `enteredTokens: ["612619985", "946964982"]`; telemetry snapshot after reload `2026-12-27 17:40:01 UTC` — `1.00 days left, PAYGo off, last count 3`.
- Browser console had no errors.
- Links: simulator https://mwanga.up.railway.app/simulator/13 ; simulator state https://mwanga.up.railway.app/api/leases/13/sim ; lease https://mwanga.up.railway.app/api/leases/13 ; earlier lease #13 token transactions: [days token](https://stellar.expert/explorer/testnet/tx/e48bbc0292c293c97f8e4670522b34b2fbb7a85b65e7b6fe4a7485b254066aa5) and [ownership token](https://stellar.expert/explorer/testnet/tx/db9f15b1a820ea19779503799b044000109d3e373aa373485970eab13c11470a).
- What this proves: the hosted simulator, running the official OpenPAYGO decoder, accepts the two tokens that the hosted watcher issued automatically after a direct CLI payment on lease #13. The days token adds 1.00 day and puts the token count at 2; the 998 ownership token moves the count to 3, disables PAYGo and marks the device owned. Limits: simulator device only; no real hardware was tested; testnet only; testnet USDC has no value.

## 2026-12-27 18:18 UTC — Watcher health review checks (local, not deployed)

- Simplified watcher health to 4 states (`ok`, `errors`, `stale`, `starting`); `watcherHealth` is `null` when no operator key is set; the DTO is `{ ok, state, message }`. A stale or missing ledger reports `starting`/`ok: true` during the startup grace window (3 intervals, at least 90 s); recorded errors always fail.
- `npx vitest run apps/web/lib/__tests__/watcher.test.ts apps/web/lib/__tests__/health.test.ts`: 20/20 passed (14 watcher, 6 health snapshot). Covers a fresh ledger, recorded errors (also during startup grace), the stale boundary and +1 s, a missing ledger before/after grace, a stale existing ledger before/after grace, no operator key, and `snapshot.ok` false on watcher failure.
- `npm run typecheck` and `npm run build -w web` passed.
- Local production server check (`next start` on `127.0.0.1`, temp `DATA_DIR`, local SQLite, real testnet RPC reads): `/api/health` returned HTTP 200 first. A local lease row (id 999999) and device row were added (no chain tx); after the next watcher tick the ledger recorded 1 error (`get_lease failed with LeaseNotFound`) and `/api/health` returned HTTP 503 with `ok: false`, `watcherHealth: { ok: false, state: "errors", message: "payment watcher had 1 error: get_lease failed with LeaseNotFound" }`, and `/status` returned HTTP 200 with the watcher error and without `All checks pass.` Temp data was deleted. No hosted deploy or chain transaction.


## 2026-12-28 06:06:24 UTC — Step 5: doctor health check

- Result: 12 pass, 1 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 50.00 USDC; operator 0.00 USDC
- Operator XLM: PASS — 9995.6075266 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5402239 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Payment watcher: WARN — stale: last run 49033s ago (> 90s); checked 2; errors 0
- Device row (seed): PASS — 2 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true
- Remote payment watcher: PASS — last run 32s ago; checked 12; max lease id 18; errors 0

## 2026-12-28 06:06 UTC — Hosted deploy of simplified watcher health (deployment 9daee4cc)

- Railway project `mwanga-s4`, service `web`, production. Deployment `9daee4cc-1e74-4db0-889c-f63531e005ca` runs commit `b943a3e` and reached `SUCCESS` at 06:06 UTC.
- Hosted `/status` returned HTTP 200 and showed the Payment watcher panel with `Last run clean` and the banner `All checks pass.`
- Hosted `/api/health` returned HTTP 200: `ok: true`, `lowFunds: false`, `errors: []`; `watcherHealth`: `{ "ok": true, "state": "ok", "message": null }` (new `{ ok, state, message }` shape, no `ageSeconds` or `staleAfterSeconds`); watcher `at` `1798437952` (06:05:52 UTC), `checked: 12`, `maxLeaseId: 18`, `errors: 0`, `lastError: null`.
- `npm run doctor -- --remote https://mwanga.up.railway.app` exited 0: `12 pass, 1 warn, 0 fail`. Remote `/api/health` passed (HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true); remote payment watcher passed (last run 32 s ago; checked 12; max lease id 18; errors 0). The single warn is the local watcher ledger check (no local web process). Testnet only; testnet USDC has no value.

## 2026-12-28 — Mobile phone walkthrough and hosted demo run #14 (lease #19)

- The user reported completing the walkthrough on an iPhone 17: the `/status` watcher check, the `/customer` lookup, the `/demo` run, and paying for a lease with a connected wallet. They also reported completing testnet account creation and a USDC `Change trust` operation in Stellar Laboratory. The wallet name, lease id and transaction hash for the wallet payment were not captured.
- Hosted demo **run #14** (lease **#19**) details were read from the hosted APIs (`/api/demo/state`, `/api/leases/19`, `/api/leases/19/sim`) on 2026-12-28. Run #14 started at 06:47:33 UTC and finished at 06:48:17 UTC (43.6 s), status `ok`. The user reported running it on an iPhone 17; the run data below comes from the hosted APIs, not from an agent phone browser session.
- Lease #19: testnet USDC at `0.50` per day, 14 days (7.00 total); customer is the demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; device serial `MWANGA-DEMO-1798440453895-7DF3AC`; status `owned`, paid 14 / 14, token days 14, last token count 5, token seq 3.
- Testnet transactions:
  - [create_lease](https://stellar.expert/explorer/testnet/tx/1816a84889c0f03b7f69702f9d6dea9596e35f059588f32915e28cd6c868c78c) — lease #19, 14 days
  - [pay 7 days](https://stellar.expert/explorer/testnet/tx/519d536335b78087f2e006514d05411538ecc5442d2fde4830e5e137ebc48d92) — 7 days
  - [issue days token](https://stellar.expert/explorer/testnet/tx/ead1c5c21021d472a8dc9a198d9cc78d0668063c8f01569c57c7bd411f4a5875) — token `615124380`, value 7, count 2, seq 1
  - [pay 7 more days](https://stellar.expert/explorer/testnet/tx/d8e38dff6e0d072ef4d9c473a143bcee3c6648c23131952ea297d9e64a332205) — 7 days
  - [issue second days token](https://stellar.expert/explorer/testnet/tx/a3a49dcacf9c7bfb3a5cb9c318be7d4be388668639bb28039bd5b2c58967b73e) — token `155371380`, value 7, count 4, seq 2
  - [issue ownership token (998)](https://stellar.expert/explorer/testnet/tx/c58a93122201adca566be555f63d1948ff4c576c9909503a9a88d3b3345917cd) — token `485008371`, value 998, count 5, seq 3
- Simulator for lease #19: entered tokens `615124380`, `155371380`, `485008371`; `PAYGo disabled`; days left 14; last count 5; accepted tokens 3. Links: [lease API](https://mwanga.up.railway.app/api/leases/19), [simulator state](https://mwanga.up.railway.app/api/leases/19/sim), [simulator page](https://mwanga.up.railway.app/simulator/19).
- Hosted health at 06:51:22 UTC: watcher `ok`, 13 leases checked, max lease id 19, errors 0; `lowFunds: false`; `errors: []`.
- What this proves: the hosted one-button demo (server-held testnet keys, no wallet) completed all nine steps for lease #19 on testnet. It does not prove wallet payment (no details captured), real hardware or mainnet. Testnet only; testnet USDC has no value.

## 2026-12-28 — Local operator lease #21 wallet payments (testnet)

- Local dev server (`http://127.0.0.1:3000`, not the hosted deploy): the user entered the operator API key on `/operator` and created lease **#21**. The transaction and token details below were checked on testnet Horizon and the local API at about 07:13:45 UTC; the user supplied the first payment link and two token values, and the third payment/token was found on Horizon and the local API.
- Lease #21: testnet USDC at `0.10` per day, 30 days (3.00 total); customer `GBI2CXZXLWEGOG563THECFKNUV2QO5F4ADBFJSX6IQTG2WM4NOGGR4YL` (user wallet address); device serial `MWANGA-TEST-001`; status `active`, paid 17 / 30 days, token days 17, token seq 3, last token count 6. Local API: `/api/leases/21`.
- Testnet transactions (all successful, one contract operation each):
  - [create_lease](https://stellar.expert/explorer/testnet/tx/7982ace555c79ca703d0854b43fdb5971a4bf4472e370cd417302e81cde67f42) — lease #21, 30 days, at 07:02:51 UTC
  - [pay 3 days](https://stellar.expert/explorer/testnet/tx/5a6d51e0f37da2ac28a586dda172f34565f86d83014d7d408c20576cbbcf9b38) — 0.30 testnet USDC from customer to operator, at 07:09:06 UTC
  - [issue days token](https://stellar.expert/explorer/testnet/tx/a874a0c898f39d2b8543cb427981f86ed6de9edf7143088303b807bb333da876) — token `812978369`, 3 days, count 2, seq 1, at 07:09:16 UTC
  - [pay 7 days](https://stellar.expert/explorer/testnet/tx/1ccf15ae00844de96299b8402c38bab828f3c3232262754d94d8979019c40782) — 0.70 testnet USDC from customer to operator, at 07:11:01 UTC
  - [issue second days token](https://stellar.expert/explorer/testnet/tx/de917dd36818465be7950d62fb63ef639bae5bd40cd846593c747d03febdea50) — token `047553373`, 7 days, count 4, seq 2, at 07:11:11 UTC
  - [pay 7 more days](https://stellar.expert/explorer/testnet/tx/9576c43c39c6a59615917f601bbe5d0a8b6e6c045125503445986e1bbc69bc7f) — 0.70 testnet USDC from customer to operator, at 07:12:16 UTC
  - [issue third days token](https://stellar.expert/explorer/testnet/tx/fa15cd398b2e38abba556f5cae8b19228b9d3657df8e044127917fe75d13c0bb) — token `143105373`, 7 days, count 6, seq 3, at 07:12:26 UTC
- Tokens from `/api/leases/21`: `812978369` (seq 1, count 2, value 3), `047553373` (seq 2, count 4, value 7), `143105373` (seq 3, count 6, value 7).
- Simulator for lease #21: `/api/leases/21/sim` at about 07:13:45 UTC showed `paygEnabled: true`, `daysLeft: 0`, `lastCount: 0`, `enteredTokens: []`; no tokens had been entered yet.
- What this proves: the local operator server issued OpenPAYGO days tokens after three wallet payments from the customer address on testnet (17 of 30 days paid; 1.70 testnet USDC total). It does not prove simulator token entry, full lease payment or ownership (998 token not issued), real hardware, hosted behavior or mainnet. Testnet only; testnet USDC has no value.

## 2026-12-28 — Local operator lease #21: full payment, ownership token and PAYGo disabled (testnet)

- This continues the lease #21 entry above. The user reported paying in full and disabling PAYGo. Testnet Horizon and the local API (`/api/leases/21`, `/api/leases/21/sim`) were checked at about 07:21 UTC.
- Lease #21 final state from `/api/leases/21`: status `owned`, paid 30 / 30 days, token days 30, token seq 7, last token count 13, credit 0; customer `GBI2CXZXLWEGOG563THECFKNUV2QO5F4ADBFJSX6IQTG2WM4NOGGR4YL`; device serial `MWANGA-TEST-001`.
- Additional testnet transactions (all successful, one contract operation each):
  - [pay 7 days](https://stellar.expert/explorer/testnet/tx/93e8ff18138fd153ee7c47bdfd4651d052ae579fec2df4fbc0558558b3441564) — 0.70 testnet USDC from customer to operator, at 07:13:51 UTC
  - [issue fourth days token](https://stellar.expert/explorer/testnet/tx/9df30a9af88686c220400502073d5bd67565e1d864db5876bd6ab0c6306a4b3a) — token `003439373`, 7 days, count 8, seq 4, at 07:14:01 UTC
  - [pay 3 days](https://stellar.expert/explorer/testnet/tx/58648be5fa3fa3385bdc6e8c1f16a114b25a2813088375640a95cbfd3b73c30e) — 0.30 testnet USDC from customer to operator, at 07:14:51 UTC
  - [issue fifth days token](https://stellar.expert/explorer/testnet/tx/95e1bf1ab376dfcf8cd4691017c3c08dcb7582141771c906fc79dad6daa13f61) — token `312105369`, 3 days, count 10, seq 5, at 07:15:31 UTC
  - [pay 3 more days](https://stellar.expert/explorer/testnet/tx/8068d60438488b60596588a2357ba9ded6a2e61bb310cc2ad9f5cc61de07bfa6) — 0.30 testnet USDC from customer to operator, at 07:20:16 UTC
  - [issue sixth days token](https://stellar.expert/explorer/testnet/tx/82e4ac0abfc13800e5ddb0dd877ee3730043150e6ef2bd6a6abc4f634c725c92) — token `336566369`, 3 days, count 12, seq 6, at 07:20:21 UTC
  - [issue ownership token (998)](https://stellar.expert/explorer/testnet/tx/35bd5cdf61102613099b4deb9968f5ba177559bff6cd98afeeaea5440886b815) — token `860528364`, value 998, count 13, seq 7, at 07:20:26 UTC
- All tokens from `/api/leases/21`: `812978369` (seq 1, count 2, value 3), `047553373` (seq 2, count 4, value 7), `143105373` (seq 3, count 6, value 7), `003439373` (seq 4, count 8, value 7), `312105369` (seq 5, count 10, value 3), `336566369` (seq 6, count 12, value 3), `860528364` (seq 7, count 13, value 998, ownership).
- Simulator for lease #21 from `/api/leases/21/sim` (telemetry snapshot 2026-12-28 07:20:37 UTC): `paygEnabled: false`, `lastCount: 13`, `daysLeft: 0`, `usedCounts: [-3..13]`, `enteredTokens: ["860528364"]`. Only the ownership token was entered in the simulator; the six days tokens were not entered, so the simulator shows 0 days left after PAYGo is disabled.
- What this proves: the local operator server and wallet completed all 30 days of lease #21 on testnet (3.00 testnet USDC in six payments), the contract issued six OpenPAYGO days tokens and the 998 ownership token, and the official decoder simulator accepted the 998 token and disabled PAYGo. It does not prove entry of the six days tokens in the simulator (days left is 0), real hardware, hosted behavior or mainnet. Testnet only; testnet USDC has no value.

## 2026-12-28 07:32 UTC — Local test lease #22: days token entered before ownership token (testnet)

- Local dev server (`http://127.0.0.1:3000`, not the hosted deploy): new local test lease **#22**, 14 days at `0.50` testnet USDC per day (7.00 total), start count 0; customer is the test demo customer `GC5OOOP2FQ6A4OERX7W7Q27QPWM666Q6QKGF4AILQEWUK7O2RHO22CBS`; device serial `MWANGA-LOCAL-SIM-1798443045661`. The create and issue calls used the local operator key; the two payments were signed locally with the demo customer test key. Details were read from `/api/leases/22`, `/api/leases/22/sim`, testnet Horizon and the local watcher log at about 07:32 UTC.
- Testnet transactions (all successful, one contract operation each):
  - [create_lease](https://stellar.expert/explorer/testnet/tx/22060b53535566d71c4d2356da50f807608919e2d6d56b37c0b5500e21f485d4) — lease #22, 14 days, at 07:30:51 UTC
  - [pay 7 days](https://stellar.expert/explorer/testnet/tx/ca106884e0e7f9b0b77a2d422409f558511de91d8c956222f59bae8eadcdfe38) — 3.50 testnet USDC from customer to operator, at 07:30:56 UTC
  - [pay 7 more days](https://stellar.expert/explorer/testnet/tx/2465afeff692697fc9d22e0f9b6770dee67b3bf3043a095cb22db7dd7d33af41) — 3.50 testnet USDC from customer to operator, at 07:31:01 UTC
  - [issue days token](https://stellar.expert/explorer/testnet/tx/42571337e2edf6fcaf2803d00516692d020d38b041d5c2b1de44ed582ab3e80a) — seq 1, token `144037791`, value 14, count 2, at 07:31:11 UTC
  - [issue ownership token (998)](https://stellar.expert/explorer/testnet/tx/cefd00c868bb72450c2fd4df22b702399ccbb33404d069f78c6dd067017f835e) — seq 2, token `133885775`, value 998, count 3, at 07:31:41 UTC; Horizon confirmed successful. The local payment watcher auto-issued this ownership token after full payment (watcher log: `payment-watcher: issued ownership token lease=22 seq=2 count=3`).
- Payment and days token: both 7-day payments were sent before the issue call, so `/api/leases/22/issue` (`kind: days`) put all 14 paid days into one days token (`144037791`, value 14, count 2). Token `144037791` was entered in the local simulator (POST `/api/leases/22/sim/enter`) before the ownership token was entered: accepted, value 14, count 2, type 2.
- Simulator state **before the ownership token** (GET `/api/leases/22/sim`, telemetry snapshot 07:32:17 UTC): `paygEnabled: true`, `lastCount: 2`, `daysLeft: 14`, `usedCounts: [2]`, `enteredTokens: ["144037791"]`.
- Ownership token `133885775` (value 998, count 3) was entered in the local simulator (POST `/api/leases/22/sim/enter`). The simulator accepted it (value 998, count 3, type 1) and returned the view `paygEnabled: false`, `lastCount: 3`, `daysLeft: 14`. GET `/api/leases/22/sim` after entry: `paygEnabled: false`, `lastCount: 3`, `daysLeft: 14`, `usedCounts: [-13, -12, …, 3]`, `enteredTokens: ["144037791", "133885775"]`. The telemetry row refreshed to `paygEnabled: false`, `lastCount: 3`, `daysLeft: 14` at 07:33:30 UTC.
- Lease #22 final state from `/api/leases/22`: status `owned`, paid 14 / 14 days, token days 14, token seq 2, last token count 3, credit 0; tokens `144037791` (seq 1, days, value 14, count 2) and `133885775` (seq 2, ownership, value 998, count 3).
- What this proves: on a new local lease, the official decoder simulator accepted the days token first and showed 14 days left with PAYGo enabled; after the 998 ownership token it disabled PAYGo and kept 14 days left. It does not prove hardware, hosted behavior or mainnet. Limits: simulated hardware, local server, testnet only; the 14 paid days were issued as one 14-day token. Testnet only; testnet USDC has no value.

## 2026-12-29 — Official OpenPAYGO C device test (lease #22 tokens)

- Source: `https://github.com/EnAccess/OpenPAYGO-HW` at commit `7982cc76db5feed073cbcd496cb8f520be83789b`, `examples/neutral_example_implentation` (official neutral C device implementation with a Unix keypad CLI). Built on Linux with `gcc`: `make CC="gcc -DDEBUG"`.
- Test setup: a temporary copy of `unix_device/device_functions.c` outside the repository was set to the local test lease #22 device key, starting code `959478777` and start count `0`. The key was read from the local encrypted SQLite row for the test only and was not printed, logged or committed. This is the official C example logic; `StoreActivationVariables()` and `LoadActivationVariables()` are empty in the example, so state is in memory for one process.
- Command: `printf '*144037791#*133885775#*144037791#' | timeout 2 stdbuf -o0 -e0 ./opaygo.bin`.
- Results:
  - Enter `144037791` (lease #22 days token): value `14`, count `2`, max count `2`, 1,209,600 s left (14 days), green LED 2 (Add Time accepted).
  - Enter `133885775` (lease #22 ownership 998 token): value `998`, count `3`, max count `3`, green LED 5 (PAYGo disabled), time left unchanged at 1,209,600 s.
  - Replay `144037791`: value `-2`, count stays `3`, no days added.
- Second run with the public fixture key (`a29ab82edc5fbbc41ec9530f6dac86b1`, starting code `123456789`, start count 0): golden fixtures `016609796` (value 7, count 2), `490583792` (value 3, count 4) and `129635787` (value 998, count 5) were accepted, and replay of `016609796` returned `-2`.
- What this proves: an independent official OpenPAYGO C device decoder accepts the same Mwanga testnet lease tokens as the Node `Meter` and the simulator.
- What this does not prove: no physical hardware, MCU firmware build, keypad, display, secure key storage, power loss, waiting period on hardware or radio link was tested. The C example is a desktop device-logic simulation, not hardware. S1 counter-sync 999 is still not built. Testnet only; testnet USDC has no value.

## 2026-12-30 — Counter-sync 999 source build and decoder check (local only)

- Contract source adds `TokenKind::Sync` (999); SDK and simulator support it, and the app has no 999 issue path. 28 contract tests pass, 68 vitest tests pass (1 live test skipped), `npm run verify-tokens` passes, and the source WASM builds with SHA-256 `c476e00a38d66fbc440da658dc664b2ada779a84daaff87def28a09fd9b174b7`.
- Deployed testnet contract `CASRX4QFNMXZIHLOB2U7GIU2DBNB63OZGQ7YA4N2J3LHQMGGBA424M6B` was unchanged at that time (fetched WASM SHA-256 `8836e9e18b4c77a203e3078d36e88c49bc556adf2e0dc2c9ee943017ae291ad6`). It has no `TokenKind::Sync`. No testnet 999 transaction was sent in that local check. The later redeploy is recorded at the top of this file.
- SDK tokens from the public fixture key (`a29ab82e...`, starting code `123456789`, server count 4): `343571788` (value 999, count 5) and `682637796` (value 7, count 6). Node `Meter` at start count 10 accepted `343571788`, set count 5, then accepted `682637796` (value 7, count 6). At start count 0 it set count 5 and added no days.
- C decoder at commit `7982cc7` with the same public fixture key: start count 2 accepted `343571788` (value 999, count 5, max count 5, green LED 3) and then `682637796` (value 7, count 6, max count 6, 604800 s left). Start count 10 accepted `343571788` with count 5 but kept max count 10, and `682637796` returned -2. This is a decoder test, not hardware.
- No physical device was connected on 2026-12-30. The real hardware test is still not run. Testnet only; testnet USDC has no value.

## 2026-12-29 — Hosted backup scheduler (local production build check)

- Code: `apps/web/lib/backup-scheduler.ts` starts from `apps/web/instrumentation.ts`; interval from `BACKUP_INTERVAL_HOURS` (0 disables, 1..168; default 24 when `HOSTED_DEMO=1`, else 0). First snapshot 30 s after start, then every interval. Snapshots are encrypted with `BACKUP_KEY` or a key derived from `OPERATOR_SECRET`, written to `$DATA_DIR/backups/` (mode 600), and pruned to the 7 newest.
- Local check on 2026-12-29 05:53 UTC with `PORT=3101 DATA_DIR=/tmp/mwanga-scheduler-test BACKUP_INTERVAL_HOURS=1 npm run start -w web`: server log `backup: wrote mwanga-2026-12-29T05-53-33-229Z.db.enc (131137 bytes)`; file mode `-rw-------`; `/api/health` returned HTTP 200 with `ok: true`, `backup` `{ at: 1798523613, ok: true, file: "mwanga-2026-12-29T05-53-33-229Z.db.enc", bytes: 131137, error: null }`, `backupHealth` `{ ok: true, state: "ok", message: null, intervalHours: 1 }`.
- Manual `npm run backup -- --out /tmp/mwanga-backup-test` wrote a 131137-byte encrypted snapshot; `npm run backup -- --restore <file> --to /tmp/mwanga-restore-test` restored it and reported `SQLite integrity_check: ok.`
- Hosted scheduler status after deploy is recorded in the deploy section below. Testnet only; testnet USDC has no value.

## 2026-12-29 05:57 UTC — Hosted deploy 42b9ca4b with backup scheduler

- Railway project `mwanga-s4`, service `web`: deployment `42b9ca4b-d92e-45ce-9788-acf9279d317d` created 05:55:35 UTC from working tree at main `29bb212`, status `SUCCESS`. Previous deployment `d4e921d3-7b14-4986-b307-fbb2b053b18e` is `REMOVED`.
- Hosted `/api/health` returned HTTP 200 at 05:57 UTC: `ok: true`, `lowFunds: false`, `errors: []`; `backup` `{ at: 1798523827, ok: true, file: "mwanga-2026-12-29T05-57-07-632Z.db.enc", bytes: 172097, error: null }`; `backupHealth` `{ ok: true, state: "ok", message: null, intervalHours: 24 }`; watcher `{ at: 1798523858, checked: 13, maxLeaseId: 19, errors: 0, lastError: null }`; `watcherHealth` `{ ok: true, state: "ok", message: null }`.
- Hosted `/status` returned HTTP 200 and showed the Backups panel with `Last backup ok`, `Encrypted snapshot ok`, and the banner `All checks pass.`
- `npm run doctor -- --remote https://mwanga.up.railway.app`: Remote `/api/health` PASS (HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true); Remote payment watcher PASS (last run 23 s ago; checked 13; max lease id 19; errors 0). Summary 12 pass, 0 warn, 1 fail. The single fail is the local-only payment watcher ledger check (last run 75258 s ago; checked 5; errors 5; stale), not a host failure.
- What this proves: the in-process backup scheduler wrote an encrypted SQLite snapshot on the host 30 s after start, kept the scheduled interval at 24 h, and reported `ok` on `/api/health` and `/status`. It does not prove an off-host copy, KMS/HSM key custody or physical hardware. Testnet only; testnet USDC has no value.


## 2026-12-29 05:58:01 UTC — Step 5: doctor health check

- Result: 12 pass, 0 warn, 1 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 36.00 USDC; operator 17.00 USDC
- Operator XLM: PASS — 9995.0520917 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5339736 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Payment watcher: FAIL — last run 75258s ago; checked 5; errors 5; stale (> 90s); last error: could not read the lease from testnet. Try again.
- Device row (seed): PASS — 5 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true
- Remote payment watcher: PASS — last run 23s ago; checked 13; max lease id 19; errors 0

## 2026-12-29 06:17 UTC — Hosted deploy 124e6b3a with shared backup module

- Railway project `mwanga-s4`, service `web`: deployment `124e6b3a-9862-470c-9d5d-31bb5c0abf27` created 06:15:47 UTC from working tree at main `e6f51ad`, status `SUCCESS`. It replaces deployment `42b9ca4b`.
- Code: `scripts/backup-core.ts` holds the shared encryption, snapshot, integrity check and restore logic. `scripts/backup.ts` and `apps/web/lib/backup-scheduler.ts` both use it. The duplicate `apps/web/lib/backup.ts` was deleted. Local typecheck, web build, manual snapshot and restore passed before deploy.
- Hosted `/api/health` returned HTTP 200 at 06:17 UTC: `ok: true`, `lowFunds: false`, `errors: []`; `backup` `{ at: 1798525015, ok: true, file: "mwanga-2026-12-29T06-16-55-587Z.db.enc", bytes: 172097, error: null }`; `backupHealth` `{ ok: true, state: "ok", message: null, intervalHours: 24 }`; watcher `{ at: 1798525046, checked: 13, maxLeaseId: 19, errors: 0, lastError: null }`; `watcherHealth` `{ ok: true, state: "ok", message: null }`.
- Hosted `/status` returned HTTP 200.
- What this proves: the host runs the shared backup module and wrote an encrypted snapshot after the deploy started. It does not prove an off-host copy, KMS/HSM key custody or physical hardware. Testnet only; testnet USDC has no value.


## 2026-12-29 06:21:43 UTC — Step 5: doctor health check

- Result: 12 pass, 0 warn, 1 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 36.00 USDC; operator 17.00 USDC
- Operator XLM: PASS — 9995.0520917 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5339736 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Payment watcher: FAIL — last run 76680s ago; checked 5; errors 5; stale (> 90s); last error: could not read the lease from testnet. Try again.
- Device row (seed): PASS — 5 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true
- Remote payment watcher: PASS — last run 17s ago; checked 13; max lease id 19; errors 0


## 2026-12-29 06:24:37 UTC — Step 5: doctor health check

- Result: 11 pass, 0 warn, 0 fail.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 36.00 USDC; operator 17.00 USDC
- Operator XLM: PASS — 9995.0520917 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5339736 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Payment watcher: PASS — last run 35s ago; checked 5; max lease id 22; errors 0
- Device row (seed): PASS — 5 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled


## 2026-12-29 06:24:46 UTC — Step 5: doctor health check

- Result: 13 pass, 0 warn, 0 fail; remote `https://mwanga.up.railway.app/api/health`.
- Deployment JSON: PASS — testnet; contract CASRX4…424M6B; asset USDC (Testnet USDC, 7 dp)
- RPC / Horizon / passphrase: PASS — RPC healthy; Horizon reachable; passphrase is Stellar testnet
- Contract config: PASS — usdc == asset.sac; paused=false; owner GAUBRH…XGDTVT
- Asset SAC + decimals: PASS — SAC CBIELT…XQDAMA exists; decimals 7
- Demo customer USDC: PASS — demo customer 36.00 USDC; operator 17.00 USDC
- Operator XLM: PASS — 9995.0520917 XLM (≥ 5.00); account exists
- Demo customer XLM: PASS — 9975.5339736 XLM (≥ 2.00)
- Database writable: PASS — SQLite writable (BEGIN IMMEDIATE / ROLLBACK test)
- Payment watcher: PASS — last run 43s ago; checked 5; max lease id 22; errors 0
- Device row (seed): PASS — 5 device row(s); device key present (not shown; encrypted at rest: yes)
- Token self-test: PASS — throwaway key: days token accepted (value 7, count 2); 998 accepted and PAYGo disabled
- Remote /api/health: PASS — HTTP 200; ok=true; lowFunds=false; contract.paused=false; db.ok=true; canRun=true
- Remote payment watcher: PASS — last run 20s ago; checked 13; max lease id 19; errors 0
