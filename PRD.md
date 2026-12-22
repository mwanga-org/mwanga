# Mwanga — Product Requirements Document (PRD)

**Status:** Draft v1.0 — December 21, 2026
**Event:** Stellar Hacks: Full Orbit (2026 Year in Review Hackathon)
**Submission deadline:** December 29, 2026, 20:00 UTC
**Team:** Solo builder or small team. Docs are written for one builder plus coding agents.

---

## 1. One-line summary

**Mwanga** is PAYGo lease software on Stellar for light and energy devices: solar home systems, solar water pumps, fridges and cold rooms, clean cookstoves, power banks, swap batteries and portable power stations. An operator creates a lease for a device. The customer pays 1, 3 or 7 days at a time in USDC. The payment goes straight to the operator. A Soroban contract records the paid days and every token issued. A token service turns paid credit into real 9-digit OpenPAYGO unlock tokens. The customer enters the token on the device. When the lease is fully paid, the operator issues the OpenPAYGO "disable PAYGo" token (998), and the device stays on for good. The demo device is a solar home system. The code is the same for any OpenPAYGO device that uses time-based credit.

"Mwanga" means "light" in Swahili.

```
Operator  --create lease-->     Mwanga contract (paid days, token count, token records)
Customer  --pay 7 days USDC-->  Operator (direct; the contract holds no funds)
Operator  --issue token-->      Mwanga contract --> 9-digit OpenPAYGO token --> Customer
Customer  --enter token-->      Device (simulator with the official OpenPAYGO decoder)
```

---

## 2. Why this product

### 2.1 Problem

Pay-as-you-go (PAYGo) started with solar home systems. The customer pays a small amount each day or week and gets an unlock code for the device. If the customer stops paying, the device locks.

The same **OpenPAYGO Token** standard now runs in more devices. One token system covers a mixed fleet:
- **Solar home systems** (Add Time, days). The largest PAYGo segment today.
- **Solar water pumps** (Add Time, days). For example, the Lorentz S1-200 PAYGo pump uses OpenPAYGO Token in Add Time (days) mode.
- **Clean cookstoves.** The ATEC eCook induction stove is PAYGo-enabled with OpenPAYGO Token.
- **Fridges, cold rooms, power banks, swap batteries and portable power stations.** PaygOps lists OpenPAYGO-certified portable power stations (for example the Bluetti P150 and E40). EnAccess says the token fits any electrically run device with two parts: a small controller and an input method (keypad, Bluetooth, GSM or WiFi). A power bank or station needs those two parts to take tokens. A rental kiosk can add them to a battery it rents by the day.

The market is large and growing:
- GOGLA reports **5.11 million PAYGo solar kits sold in 2025** (48% of solar kits, up 48% year on year) and about **149 million people served** by solar kits.
- Collection rates are weak. Acumen's April 2026 report *PAYGo at a Crossroads* and GOGLA's *Keeping the Lights On* put collections around **65–72%**.

What is broken today:
- Most PAYGo software is closed and tied to one hardware vendor, one device type or one mobile-money provider. An operator with a mixed fleet often runs two or three systems.
- The lease ledger lives in the operator's private database. When a payment is disputed, the customer and the operator cannot check one shared record.
- Collections are hard. The device is the only enforcement, and reminders cost the operator money.
- Customers who earn in dollars, or receive money from family abroad, often hold USD stablecoins. Most PAYGo software cannot take them.

What Mwanga does:
- A small, open **lease contract** on Stellar records the lease, each payment, the paid days and each token issued. Both sides read the same public record.
- Payment goes **directly from the customer's wallet to the operator** in USDC. No custodian, no float, no bridge.
- Unlock codes are **real OpenPAYGO Token codes**. They work on any device that implements the standard. The token service uses the open `openpayg-token-node` library (v1.0.0, Apache-2.0) and must pass the **80 official test vectors**.

### 2.2 The 2026 features that make it possible now

| Feature | What it gives Mwanga |
|---|---|
| OpenPAYGO Token standard + open libraries (Node, Python, JS) | Real 9-digit unlock tokens that hardware can decode. The Node library passes the 80 official vectors and the lifecycle scenario. |
| Soroban smart contracts + Protocol 30 | Cheap, fast ledger for leases, payments, token records and counter rules. |
| Stellar testnet USDC (SEP-41) | A real 7-decimal stablecoin rail. Customers already hold it in Stellar wallets. |
| Stellar Wallets Kit | A customer can pay from common Stellar wallets (Varial/Freighter, xBull, Lobstr, Albedo, Hana). |
| Stellar finality and low fees | A payment and a token issue confirm in seconds. No bank, no card network, no mobile-money API. |
| One Node host + SQLite | The operator server and the hosted demo run as one process, so judges can click one button. |

### 2.3 Why this idea and not the others (scan context)

We scanned all 648 submissions in the hackathon data by keyword and read the strongest matches.

| Candidate idea | Why it was dropped |
|---|---|
| Tap — one contract, many "W" deposit addresses | Taken and far ahead: **Cubby** (73 commits, mainnet USDC, tested), plus builds 8 and 48, **MuxPay**, **MuxPort**, **BellGate**, **MuxSweep**, **Docus**, **MuxFlow**. |
| PQ Safe — post-quantum smart account | Taken: **Cubby**, **Detent**, **ClearMux**, **QuantumVault**, **Strongroom**, **Lifeboat**, **STEQ**, **Qrypton** and more. |
| Agent / x402 / MPP payments | Saturated: 211 keyword hits. |
| Escrow and payment links | Crowded: ~126–134 escrow entries, ~70 invoice/link entries. |
| ROSCA / savings circles | Crowded: 30 entries. |
| Subscriptions | Taken: **Standing**, **Sidereal**. |
| Prize savings / no-loss lottery | Taken: **Aqua**, **LuckyPool**, **Lotty**, **TrustQuest**. |
| School fees | External **StellarEduPay** exists; thin lane; low price point. |
| Invoice financing / factoring | 0 entries, but strong external incumbents (**InvoFi**, **LiquiFact**, **TrusTrove**, **Kora**, **ClearLedger**, **Fist**). |
| Autopilot — set-and-forget DCA, limit sell and stop-loss | Documented fallback. Thin lane, good score, but lower originality than this pick. |
| Passport 402 — cross-chain x402 settlement | Documented alternative. Strong idea, but the day-1/day-2 LayerZero gate is a high risk for 8 days. |
| **Mwanga — PAYGo leases for light and energy devices with OpenPAYGO tokens** | **0 of 648 entries are PAYGo leases.** Two prior Stellar PAYGo items exist and we cite them: FRED Energy's 2022 demo (USDC to PAYGO tokens on Stellar) and an arkreen 2026 blog post. They are a demo and a post, not a lease product. Mwanga adds a full lease ledger, direct USDC payment, real OpenPAYGO token issuance, a simulator with the official decoder, an operator console and a hosted demo. One engine serves a mixed fleet: solar home systems, water pumps, fridges, cookstoves, power banks and power stations. |

Prior art, disclosed:
- FRED Energy, "Demonstrating USDC to PAYGO token generation using the Stellar network" (2022): https://fredenergy.org/news/demonstrating-usdc-to-paygo-token-generation-using-the-stellar-network
- arkreen, "The next generation of PAYGo: connecting onchain capital with community energy" (2026): https://www.arkreen.com/blog/the-next-generation-of-paygo-connecting-onchain-capital-with-community-energy

---

## 3. Who it is for

### 3.1 Primary users

1. **PAYGo energy operators** (small and medium). They lease solar home systems, solar water pumps, fridges, cookstoves, power banks, swap batteries or portable power stations, and need lease and collection software. They want open software that accepts stablecoins and gives a shared, verifiable ledger. They run the operator console, create leases and hold the device keys. Each lease names its own device. One operator can hold a mixed fleet.
2. **PAYGo customers** who hold a Stellar wallet with USDC. They pay 1, 3 or 7 days and receive a 9-digit token. This includes people who earn or receive money in USD, and family members abroad who pay for a relative's device.
3. **Device integrators** (secondary). They want an open lease and token backend for OpenPAYGO-compatible hardware.

### 3.2 Jobs to be done

- Operator: "Create a lease for a customer's device in one minute. Get paid in USDC straight to my wallet. See exactly what was paid and which unlock tokens I issued."
- Operator: "When a lease is fully paid, issue the ownership token and never think about that device again."
- Customer: "Pay for 7 days and get the unlock code now."
- Customer or family member: "Pay from my own wallet with no account and no app store."
- Judge: "Click one button and see payment → token → device unlocked, with real transactions."

### 3.3 Not for (yet)

- Real hardware. The MVP has no firmware or device driver. The device is a **simulator** that runs the official OpenPAYGO decoder.
- Mobile-money rails. No mobile-money integration in the MVP.
- Customers without a Stellar wallet. They can use the hosted demo's test customer, or a Stellar wallet.

---

## 4. Product scope

### 4.1 MVP — must ship (the judged product)

| # | Feature | Notes |
|---|---|---|
| F1 | **Lease contract** (`mwanga-lease`) | Soroban contract. Operator creates a lease (customer, device hash, price per day, total days, start count). Customer pays days. Operator issues tokens. Tracks paid days, token days, last token count and all token records. Holds no funds. |
| F2 | **Direct USDC payment** | `pay(customer, lease_id, days)` transfers `days × price_per_day` testnet USDC from the customer to the operator in one transaction. No vault, no escrow, no bridge. |
| F3 | **OpenPAYGO token service** | Server-side, uses `openpayg-token-node`. Days token = value `days`, Add Time mode. Ownership token = value `998` (disable PAYGo), Set Time mode. Keeps the count in lockstep with the lease. |
| F4 | **Counter rules on-chain** | `issue_token` accepts a token only if `count` is `last_token_count + 1` or `+ 2`, and if the parity matches the kind (days = even count; ownership = odd count). Token days never exceed paid days. |
| F5 | **Device simulator** | The official OpenPAYGO `Meter` from the library decodes entered tokens. Shows days left, PAYGo on/off, last count, and rejected or used tokens. Labelled "simulated hardware" everywhere. |
| F6 | **Operator console** | Create a lease; see leases, paid days, untokenized credit, issued tokens and status; issue the next token or the ownership token. Server-side demo operator key (labelled). |
| F7 | **Customer pay page** | `/pay/[leaseId]`: connect a testnet wallet, pay 1, 3 or 7 days, get the 9-digit token, open the simulator. |
| F8 | **Hosted one-button demo** | `/demo`: a server demo customer runs the full 14-day lease in one click (create → pay 7 → token → device → pay 7 → token → device → 998 → owned), with transaction links and a live simulator. Works with no wallet. |
| F9 | **Scripts** | `deploy`, `fund`, `seed`, `doctor`, `e2e`, `demo`, `verify-tokens`. |
| F10 | **Tests** | Rust unit tests for every rule and auth path. TS tests for the token service wrapper (80 official vectors + golden fixtures) and the simulator. `e2e` on testnet. CI. |
| F11 | **Proof docs** | README, interop note, security note, evidence file with 5+ real flows (tx hashes, token digits, simulator results), honest limits, prior-art note. |

### 4.2 Stretch — only after every MVP item is green

| # | Feature | Notes |
|---|---|---|
| S1 | **Counter-sync token (999)** | Operator can issue the OpenPAYGO counter-sync token (value 999) when a device missed tokens. Contract: new `TokenKind::Sync`, odd count, no day credit. |
| S2 | **Payment watcher** | A small worker watches `payment_recorded` events and issues the token for payments made outside the pay page (for example from a wallet CLI). |
| S3 | **Operator portfolio view** | Collection rate, overdue days, active vs owned leases, tokens issued per day. |
| S4 | **Hardware adapter notes** | A short guide and test vectors for firmware teams. No hardware in the hackathon. |

**Rule:** do not start S1–S4 until every MVP acceptance criterion passes, `e2e` passes twice, and the hosted demo works.

### 4.3 Non-goals (do not build)

- Proxy, KYC, credit scoring, loans, or due-date schedules.
- A clock or due-date logic on-chain. The device counts time; the chain counts paid days.
- Mobile money, cards, or bank rails.
- Real hardware control or firmware.
- Refunds, chargebacks or disputes on-chain.
- A token, points, referrals, or protocol fee.
- Multi-asset leases, swaps, bridging, privacy, x402, agents or escrow.
- An admin who can move funds or issue tokens. The owner can only pause.
- Custom unlock algorithms. Use the OpenPAYGO standard only.

---

## 5. User flows

### 5.1 Operator creates a lease

1. Operator opens `/operator`, enters customer address, device serial, price per day (demo default 0.50 USDC) and total days (demo default 14).
2. The server creates a device row with a fresh 16-byte test key and a 9-digit starting code. It hashes the serial (`device_hash`) and calls `create_lease(operator, customer, device_hash, price_per_day7, total_days, start_count = 0)`.
3. The contract stores the lease (status Active) and emits `lease_created`. The device key and serial stay off-chain.
4. The console shows the lease with a pay link.

### 5.2 Customer pays for 7 days

1. Customer opens `/pay/[leaseId]`, connects a testnet wallet and picks 7 days. The page shows the amount (for example 3.50 USDC for 7 days at 0.50).
2. The wallet signs `pay(customer, lease_id, 7)`. The contract checks status, days (1..7), remaining days and the customer auth. Then `usdc.transfer(customer → operator, amount7)`. It adds 7 to `paid_days` and emits `payment_recorded`.
3. The page calls `POST /api/leases/[id]/issue { kind: "days" }`. The server (operator key) reads the lease, computes `credit = paid_days − token_days`, generates the next token (value 7, Add Time, count 2 for the first token) and calls `issue_token(operator, lease_id, Days, 7, count, token)`.
4. The page shows the 9-digit token and the transaction links. The customer (or the simulator) enters the token.

### 5.3 Device accepts the token

1. On `/simulator/[leaseId]`, the customer enters the 9-digit token.
2. The server rebuilds the simulator state with a fresh `Meter` (same key, starting code and start count) and replays earlier accepted tokens. Then it calls `meter.enterToken(token)`.
3. The page shows value 7, type Add Time, count 2, days left (about 7), PAYGo on. A replay shows "old token" and adds no days.

### 5.4 Payoff and ownership

1. The customer pays the remaining days (7 more in the demo). The page issues the days token (value 7, count 4). Because `paid_days == total_days`, the page then calls `{ kind: "ownership" }`.
2. The server generates the ownership token with value 998 in Set Time mode (count 5, odd) and calls `issue_token(operator, lease_id, Ownership, 0, count, token)`.
3. The contract requires `paid_days == total_days`, an odd count and the count jump rule. It sets status to Owned, stores the token and emits `token_issued` and `lease_owned`.
4. The simulator enters the token: value 998, `paygEnabled = false`, "PAYGo disabled: device is owned." No more payments or tokens are accepted for that lease.

### 5.5 Judge runs the hosted demo

1. Open `/demo`, click **Run full demo**.
2. The server creates a fresh 14-day lease and a fresh demo device. It runs: pay 7 (customer key) → issue token → simulator enter → pay 7 → issue token → simulator enter → issue ownership token (998) → simulator enter.
3. The pipeline shows each step with time, tx link and token digits. The simulator card shows days left and finally "PAYGo disabled".
4. Limits: one run at a time, 30 s cooldown, `DEMO_DAILY_RUNS` (default 20).

### 5.6 Failure paths

- **Customer pays after lease cancelled or owned:** `pay` reverts (`LeaseNotActive`). No money moves.
- **Customer tries to pay more days than remain:** revert (`ExceedsLease`). No partial payment.
- **Non-customer calls `pay`:** revert (`NotCustomer`).
- **Non-operator calls `issue_token`:** revert (`NotOperator`).
- **Operator tries to issue more token days than paid:** revert (`CreditExceeded`).
- **Wrong count (stale read or bad parity):** revert (`InvalidTokenCount`). The service re-reads and recomputes.
- **Ownership token before full payment:** revert (`NotFullyPaid`).
- **Invalid or replayed token in the simulator:** the official Meter rejects it (`null` or `-2`); no days added. After invalid entries, the Meter's waiting period applies, as on real devices.
- **Operator cancels:** only allowed while `paid_days == 0`; else (`LeaseHasPayments`).

---

## 6. Functional requirements and acceptance criteria

| ID | Requirement | Acceptance criteria |
|---|---|---|
| R1 | Create lease | Operator auth. Validates price (1 raw .. 10,000 USDC/day), total days (1..365), start count (≤ 1,000,000), non-zero device hash. Stores an Active lease, returns the id, emits `lease_created`. Any address can be an operator for its own leases. |
| R2 | Pay | Only the lease customer (auth + equality check). `days` in 1..=7; `paid_days + days <= total_days`. Pulls `days × price_per_day7` USDC from the customer to the operator. Adds `paid_days`. Emits `payment_recorded`. |
| R3 | Issue days token | Only the lease operator. Status Active. `days` in 1..=995 and `token_days + days <= paid_days`. `count` is even and equals `last_token_count + 1` or `+ 2`. `token <= 999,999,999`. Updates `token_days`, `last_token_count`, `token_seq`; stores a TokenRecord; emits `token_issued`. |
| R4 | Issue ownership token | Only the lease operator. Status Active. `days == 0`. `count` is odd and equals `last_token_count + 1` or `+ 2`. `paid_days == total_days`. Sets status Owned, stores a TokenRecord with value 998, emits `token_issued` and `lease_owned`. |
| R5 | Cancel | Only the operator. Status Active. `paid_days == 0`. Sets Cancelled and emits `lease_cancelled`. |
| R6 | Pause | Owner only. Paused blocks `create_lease`, `pay` and `issue_token`. `cancel_lease` still works. Views always work. |
| R7 | No funds at rest | The contract has no deposit, no withdraw and no balance. Its only token call is the direct transfer in `pay`. Test: the contract's USDC balance is zero after every flow. |
| R8 | Views | `get_config`, `get_lease`, `get_token`, `list_tokens`, `list_operator_leases`, `list_customer_leases`, `lease_count` return stored data. Unknown lease → `LeaseNotFound`. |
| R9 | Token service | `generateDaysToken` and `generateOwnershipToken` use `openpayg-token-node` only. The wrapper passes the 80 official vectors and the lifecycle scenario (days, replay, set time, disable 998, counter lockstep). Golden fixtures in `packages/sdk/src/token.golden.json`; tested in TS. |
| R10 | Simulator | Uses the library's `Meter` (default waiting period) with the device key, starting code and start count. Rebuilds state by replaying entered tokens. Never returns or logs the device key. |
| R11 | Operator console | Create a lease. List leases with paid/total days, untokenized credit, status and tokens. Issue days and ownership tokens. Links to the pay page and simulator. Clear errors. |
| R12 | Pay page | Shows lease summary, amount for 1/3/7 days, remaining days, wallet connect, pay, auto-issue, token display and simulator link. Read-only view works with no wallet. |
| R13 | Hosted demo | `/demo` button runs the full flow with the server demo customer. Pipeline with steps, token digits and Stellar Expert links. Works with no wallet. Lock + 30 s cooldown + daily cap. |
| R14 | `doctor` | Checks deployments, RPC/Horizon, contract config, asset decimals (7), demo customer USDC ≥ 7.00 (warn < 14), operator XLM ≥ 5, DB writable, token self-test. Supports `--remote <url>`. Exit 1 on failure. |
| R15 | One-command demo | `npm run demo` starts the app and prints the URL. |
| R16 | `e2e` | Runs the full flow on testnet twice-green: pay, issue, simulator, replay rejected, ownership 998, negative checks (wrong count, overpay, non-operator, non-customer). Appends evidence. |
| R17 | Honest docs | README lists what is real, test-only facts, the prior-art note, device-key custody, simulator limits, contract ID, tx links and token digits. |

---

## 7. Fixed numbers and addresses

| Item | Value |
|---|---|
| Network | Stellar testnet only. |
| Asset (primary) | Testnet USDC: code `USDC`, issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`, SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`, 7 decimals. |
| Asset (fallback) | Team test dollar `TMUSDC` if testnet USDC cannot be sourced repeatably by spike S3. Clearly labelled in the UI and README. The asset is fixed in the contract at deploy. |
| Demo lease | 14 days × 0.50 USDC/day (5,000,000 raw) = 7.00 USDC (70,000,000 raw) |
| Payment sizes | 1, 3 or 7 days (contract accepts 1..=7) |
| Price per day | 1 raw .. 10,000 USDC (100,000,000,000 raw) |
| Total days | 1..=365 |
| Days per token | 1..=995 (OpenPAYGO activation limit) |
| Start count | 0..=1,000,000; demo 0 |
| Ownership token value | 998 (OpenPAYGO "disable PAYGo") |
| Token digits | 9 (numeric 0..=999,999,999; display zero-padded) |
| Token count rule | Days token: even count. Ownership token: odd count. Count = `last_token_count + 1` or `+ 2`. |
| Token modes | Days: Add Time (`TOKEN_TYPE_ADD_TIME`). Ownership: Set Time (`TOKEN_TYPE_SET_TIME`) with value 998. |
| Device identity | `device_hash` = SHA-256 of the device serial (32 bytes). Key and starting code stay off-chain. |
| Demo customer float | target 50 USDC; warn below 14; one run needs 7.00. `fund` recycles USDC from operator to customer. |
| Operator fees | ≥ 5 XLM on the operator account. |
| Hosted demo limits | one run at a time; 30 s cooldown; `DEMO_DAILY_RUNS=20` |
| Versions | Rust `soroban-sdk` 30.0.0; Stellar CLI 30.0.1; `@stellar/stellar-sdk` 17.4.0; Node 22.18+ (pin the exact version; test Node 24 in S1); `openpayg-token-node` 1.0.0 |

---

## 8. Score target and score moves

Scoring: Working product 30, Innovation 25, Market fit 25, Code quality 20. Ties go to higher Working product. Only work done in the submission period counts. Claims judges cannot confirm count as not done.

| Criterion | Target | How Mwanga earns it |
|---|---|---|
| Working product (30) | 27 | Small contract (4 write functions), real USDC payments on testnet, real OpenPAYGO tokens, official-decoder simulator, hosted one-button demo, one-command local demo, `doctor`, `e2e` twice. |
| Innovation (25) | 24 | 0 of 648 entries are PAYGo leases. Real standard tokens + on-chain lease/counter ledger + direct USDC to the operator. Honest cap: OpenPAYGO is not ours; two prior Stellar PAYGo demos exist (FRED Energy 2022, arkreen 2026). |
| Market fit (25) | 23 | Large PAYGo market: 5.11M PAYGo solar kits in 2025, ~149M people served (GOGLA). The same OpenPAYGO token standard is used in pumps, cookstoves, fridges, batteries and power stations, so one engine serves a mixed fleet. Operators need open, cheaper collection software. Diaspora and USD earners fit USDC. Honest cap: MVP is testnet + simulated device; the customer needs USDC; the demo device is a solar home system. |
| Code quality (20) | 19 | Rust tests for every rule, auth path, count rule and invariant. TS wrapper tested against the 80 official vectors. Golden fixtures. CI. Typed SDK. Security note. |
| **Total** | **~93** | Floor if the MVP works: ~87. |

### 8.1 Score moves built into the plan

| Move | Where in the docs |
|---|---|
| Day-1 interop + transfer spike (2 h each) | PRD §11, ARCHITECTURE §14, AGENTS §5 |
| Real standard: official library + 80 vectors + Python cross-check | F3, F4, R9, ARCHITECTURE §5, docs/interop.md |
| No float, no escrow, no bridge: pay goes customer → operator | F2, R7, ARCHITECTURE §4, §9 |
| Hosted one-button demo; one-command local demo; `doctor`; `e2e` | F8, F9, R13–R16 |
| Official-decoder simulator with replay and waiting period | F5, R10, ARCHITECTURE §5.5 |
| Counter parity and count jump enforced on-chain | F4, R3, R4, ARCHITECTURE §4.6 |
| Prior art disclosed; claim only what is new | PRD §2.3, §8.2, README |
| Market numbers with sources; honest caps | PRD §2.1, §8 |
| Golden vectors, verified contract, CI and security note | F10, F11, ARCHITECTURE §12, §13 |

### 8.2 Claims we must NOT make

- Do not say "trustless". Say: "payments go directly from the customer to the operator; the contract holds no funds."
- Do not say "audited", "mainnet ready", "production", "non-custodial" or "bank-grade".
- Do not say "real device" or "hardware tested". The device is a simulator that runs the official OpenPAYGO decoder.
- Do not say "first PAYGo on Stellar". Cite FRED Energy (2022) and arkreen (2026) and say what is new.
- Do not claim device keys are secure in the demo. They are test keys in a local SQLite file. Production needs a KMS or HSM.
- Do not claim the contract verifies token digits. It verifies credit, status, parity and count order. The device verifies the digits.
- Do not claim refunds, disputes or customer protection on-chain.
- Do not present TMUSDC as USDC. If the fallback is used, label it everywhere.
- Do not claim mobile-money or hardware support.
- Do not quote market numbers without the source and year.

---

## 9. Success metrics (for the demo)

- A judge clicks one button on the hosted page and sees a full 14-day lease in under ~60 seconds: 6 testnet transactions, 3 tokens, the simulator ends "PAYGo disabled", and Stellar Expert links work.
- A new wallet can open a pay page, pay 7 days, receive a 9-digit token, and enter it in the simulator in under 3 minutes.
- A token generated by our service decodes in the official library (and in a Python reference check). A token from the official vectors decodes in our simulator.
- Replay, wrong count, overpay, non-operator and non-customer checks all fail correctly in tests and in `e2e`.
- `cargo test`, `npm test`, `npm run typecheck` and `npm run build` pass. CI is green. `npm run verify-tokens` passes.
- `docs/evidence.md` has 5+ flows with hashes and token digits. README has the contract ID, links, interop note, limits and prior art.

---

## 10. Risks and mitigations

| Risk | Level | Mitigation |
|---|---|---|
| Token library bug or Node incompatibility (needs Node 22.18+) | Medium | Spike S1 (2 h): run its 80 vectors + scenario on the pinned Node. Fallback: OpenPAYGO-python or OpenPAYGO-js as the reference. If tokens still do not interoperate, stop and ask. Never ship made-up tokens. |
| Testnet USDC is hard to source repeatably | Medium | Spike S3: record a recipe (faucet, DEX swap, or top-up). Fallback: clearly-labelled team test dollar `TMUSDC`. The asset is fixed at deploy; the UI label comes from deployments. |
| Customer auth for a USDC transfer from a contract is harder than expected | Medium | Spike S2: prove `pay` on testnet with the real SAC early. The SDK simulates, assembles auth entries for the customer, and the wallet signs. |
| Counter or parity mismatch between contract and library | Medium | Contract rule mirrors the current library behaviour (days even, ownership odd, +1/+2). Golden fixtures cover start 0 and start 1. Spike S1 confirms. Change constants, tests and docs together if needed. |
| Scope creep into hardware, watcher, counter sync | High | Stretch gate: only after all MVP criteria, `e2e` twice and the hosted demo. |
| Time (8 days) | High | Contract + token service on days 1–3. No polish before working. |
| Judges cannot run it | Medium | Hosted one-button demo + one-command local demo + `doctor`. No wallet needed for the hosted demo. |
| Hosted demo funds run out | Low | `DEMO_DAILY_RUNS=20`. `fund` recycles USDC from the operator to the demo customer. `doctor` warns below 14. The button shows "demo paused: low test funds". |
| Device key leak from the demo server | Low | Test keys only. The key is never returned by an API or logged. README says production needs a KMS or HSM. Fresh key per demo lease. |
| Confusing the demo with real collections | Medium | Testnet banner on every screen. Simulator labelled. README "what is real" section. Prior art and limits stated. |

---

## 11. Timeline (Dec 21–29, 2026)

| Day | Date | Work | Exit check |
|---|---|---|---|
| 1 | Dec 21 | Spikes S1–S3 (2 h each max) and S4 (1 h): library on Node + 80 vectors + 998; real `pay` with the USDC SAC on testnet; asset recipe; hosting check. Scaffold repo; deploy the contract. | Token + tx hash in `docs/spikes.md`; asset decision recorded. If S1 or S2 fails, stop and ask. |
| 2 | Dec 22 | Finish the contract (all functions, events, errors); unit tests; deploy + seed; scripted pay + issue on testnet. | `cargo test` green; one scripted pay + issue + simulator accept on testnet. |
| 3 | Dec 23 | SDK: contract clients, token service wrapper, simulator wrapper, pure policy; `verify-tokens`; golden fixtures; vitest. | `npm run verify-tokens` passes; SDK tests green. |
| 4 | Dec 24 | Web: landing, operator console, pay page, issue API, simulator page, `/demo` button; deploy the host. | Full flow in a browser on testnet; hosted demo works with no wallet. |
| 5 | Dec 25 | Scripts: `fund`, `seed`, `doctor`, `e2e`, `demo`, reset drill; CI; `stellar contract verify` if supported. | Fresh clone → `npm run demo` works; `doctor` passes. |
| 6 | Dec 26 | `e2e` twice; `docs/evidence.md`; `docs/interop.md`; README + security note; hosted smoke test in a clean browser. | Submission checklist complete. |
| 7 | Dec 27 | Two rehearsals; 90-second video; stretch only if green (S1 counter sync first, then S2 watcher). | Video done; stretch marked built or not built. |
| 8 | Dec 28–29 | Buffer; final rehearsal; submit early (deadline 20:00 UTC Dec 29). | Submitted. |

---

## 12. Submission checklist

- [ ] Public repo with full source and an MIT license. Keep the OpenPAYGO library's Apache-2.0 notice; our code is MIT.
- [ ] README: what, who, how to run, env names (no secrets), one command, hosted link, contract ID, asset, 5+ tx links + token digits, interop note, prior art, honest limits.
- [ ] Contract deployed on testnet and verified with `stellar contract verify` if supported.
- [ ] `npm run verify-tokens` passes; `npm run doctor` passes; `e2e` passes twice.
- [ ] 90-second video: hosted button flow, simulator decoding + replay rejection, pay page with a wallet, ownership 998.
- [ ] Stretch features marked "built" only with testnet proof; otherwise "not built".
- [ ] No secrets, no private keys, no `.env`, no device keys in the repo.
- [ ] Submitted on DoraHacks before December 29, 2026, 20:00 UTC.

---

## 13. Glossary

- **PAYGo (pay-as-you-go):** the customer pays for a device (solar home system, water pump, fridge, cookstove, power bank, battery) in small steps (days or weeks) and gets an unlock code for each step.
- **OpenPAYGO Token:** an open standard for 9-digit unlock codes. A code carries an activation value, a token count and a check code. A device with the same key and starting code can decode it.
- **Device key:** a 16-byte secret that the operator and the device share. The token service uses it to generate tokens; the device uses it to decode them. It never goes on-chain.
- **Starting code:** a 9-digit base value for a device. In the current ecosystem it is derived from the key.
- **Token count:** a number carried inside each token. The device accepts only counts that follow the rules: Add Time on even counts; Set Time, Disable and Sync on odd counts.
- **Activation value:** days of credit in a token (0–995). Value **998** disables PAYGo for good. Value **999** syncs the counter.
- **Ownership token:** the value-998 token issued when a lease is fully paid. After it is entered, the device stays on.
- **Credit:** paid days that have not yet been turned into tokens (`paid_days − token_days`).
- **Operator:** the energy company or lease operator. It creates leases, receives payments and issues tokens.
- **Owner:** the contract admin (the deployer key on testnet). It can pause the contract and nothing else.
- **Customer:** the payer and device user. Only the customer can pay for a lease.
- **Device simulator:** a server-side stand-in for a device. It runs the official OpenPAYGO `Meter` decoder. It is not hardware.
- **SAC:** Stellar Asset Contract. The contract address of an asset on Soroban.
- **TMUSDC:** a test dollar we could issue on testnet if real testnet USDC cannot be sourced. It has no value. It is not USDC.
