# Mwanga — Testnet Evidence

All entries are Stellar testnet only. Testnet USDC has no value. Never record a secret, device key or signed XDR in this file.

## 2026-12-23 — Step 2: deploy `mwanga-lease` and run the scripted pay → issue → simulator flow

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
