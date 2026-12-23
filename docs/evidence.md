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
