# Mwanga — Architecture

**Status:** Architecture v1.1 — December 29, 2026
**Related:** `PRD.md`, `README.md`, `docs/`.

---

## 1. Overview and principles

Mwanga has four parts:

1. **On-chain lease ledger.** One Soroban contract, `mwanga-lease`, stores leases, paid days, token days and every token issued. It checks the rules and moves USDC **directly from the customer to the operator** in `pay`. It never holds funds.
2. **Token service (server-side).** Turns paid credit into real 9-digit OpenPAYGO tokens with `openpayg-token-node`. It holds the device keys (test keys in the demo). It calls the contract's `issue_token`.
3. **Device simulator (server-side).** Runs the library's official `Meter` on tokens a user enters. It shows days left, the token count and PAYGo state. It is not hardware.
4. **Web app and SDK.** One Next.js app: landing, hosted one-button demo, operator console, customer pay page and simulator page. `@mwanga/sdk` holds the contract clients, the token service wrapper, the simulator wrapper, pure policy helpers and types.

### Design principles

- **The contract holds no money.** There is no vault, no float, no escrow, no bridge. The only token call is the customer → operator transfer in `pay`.
- **The contract enforces credit and counter order.** Token days can never exceed paid days. A token count must follow the OpenPAYGO library's rules (parity plus a jump of 1 or 2). The contract does not trust the operator's server to keep the books straight.
- **Token digits belong to the standard.** We do not invent a code format. The service uses `openpayg-token-node` and must pass the 80 official test vectors. The simulator uses the same library's `Meter` to decode.
- **Device keys stay off-chain.** The chain stores a hash of the device serial. The contract never sees a key.
- **No clock on-chain.** The device counts time. The chain counts paid days and token order. No oracle, no due dates, no timestamp rules.
- **Fail closed.** Any failed check reverts. No partial payment, no partial token.
- **Honest demo.** Testnet only. Test USDC (or a labelled test dollar). The device is a simulator. Prior art is cited. No mock is called real.
- **Boring tech.** Rust/Soroban for the contract, TypeScript/Node for everything else, SQLite for the app. No extra services.

---

## 2. Tech stack

| Layer | Choice | Version / notes |
|---|---|---|
| Contract | Rust + `soroban-sdk` | `soroban-sdk = 30.0.0`; target `wasm32v1-none` |
| Contract tooling | Stellar CLI | `30.0.1` |
| Stellar client | `@stellar/stellar-sdk` | `17.4.0` (parses Protocol 30) |
| Token standard | `openpayg-token-node` | `1.0.0` (Apache-2.0, ESM, Node 22.18+). For tokens only. |
| Runtime | Node.js | `22.18+`; test Node 24 in spike S1 and pin one version |
| Web | Next.js (App Router) + React + TypeScript | Latest stable that supports the pinned Node |
| Styles | Tailwind CSS | Utility classes only; no UI kit |
| Wallet | Stellar Wallets Kit (`stellarwalletskit.dev`) | Varial (formerly Freighter), xBull, Lobstr, Albedo, Hana |
| Index | SQLite via `better-sqlite3` | Single file `data/mwanga.db`; WAL mode |
| Validation | `zod` | Env, API input, token string |
| Tests | `cargo test`, `vitest` | Contract tests are mandatory; Playwright optional |
| Scripts | `tsx` scripts under `scripts/` | `deploy`, `fund`, `seed`, `doctor`, `e2e`, `demo`, `verify-tokens` |
| Asset (primary) | Stellar testnet USDC SAC | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` (7 dp) |
| Asset (fallback) | Team test dollar `TMUSDC` | Only if spike S3 cannot source testnet USDC repeatably. Labelled everywhere. |

Pinned versions are fixed for this repository. Do not upgrade dependencies without updating tests and evidence.

---

## 3. System diagram

```
                            +----------------------------------------------------+
                            |              Next.js app (one Node host)           |
  Visitor (no wallet)        |  /            landing                              |
  ------------------------->|  /demo        one-button full demo                 |
                            |  /operator    create lease, issue tokens           |
  Customer (wallet) ------->|  /pay/[id]    pay 1/3/7 days, get token            |
  ------------------------->|  /simulator/[id]  enter token (device simulator)   |
                            +----+---------------------+----------------+--------+
                                 |                     |                |
                     operator key (server)      device keys (server)  SQLite
                                 |                     |            data/mwanga.db
                                 v                     v            (leases, devices,
                       +-------------------+   +-----------------+  demo_runs, kv)
                       |   Token service   |   | Device simulator|        |
                       | openpayg-token-   |   | official Meter  |        |
                       | node (Server)     |   | (decoder)       |        |
                       +---------+---------+   +-----------------+        |
                                 | issue_token                             |
                                 v                                         |
+--------------------------------+-----------------------------------------+---------+
|                         Stellar testnet (Soroban RPC)                              |
|                                                                                   |
|   +---------------------------+          +-----------------------------------+    |
|   |  mwanga-lease contract    |  pay --> | USDC SAC (7 dp)                   |    |
|   |  leases, paid days,       |          | customer  --->  operator (direct) |    |
|   |  token days, token count, |          +-----------------------------------+    |
|   |  token records            |                                                   |
|   |  holds NO funds           |                                                   |
|   +---------------------------+                                                   |
+-----------------------------------------------------------------------------------+
                                 ^
                                 | customer wallet signs pay(customer, lease_id, days)
                                 |
                       +-------------------+
                       | Customer wallet   |
                       | (Stellar Wallets  |
                       |  Kit)             |
                       +-------------------+
```

**Key point:** money goes customer → operator in one transfer. The contract and the app never hold customer funds. The token service and simulator run on the server; the device key never leaves it.

---

## 4. On-chain design (`mwanga-lease`)

### 4.1 Role and crate

- One Soroban crate: `contracts/lease`, package name `mwanga-lease`.
- One deployed instance holds all leases. No factory. `lease_id` is a global counter starting at 1.
- Two roles: **owner** (admin; can only pause) and **operator** (per lease; the address that created it and receives payments).
- No admin access to funds or tokens. The owner has no function other than `set_paused`.

### 4.2 Constants

| Name | Value | Note |
|---|---|---|
| `MIN_PRICE_PER_DAY7` | `1` | raw unit (10^-7 USDC) |
| `MAX_PRICE_PER_DAY7` | `100_000_000_000` | 10,000 USDC per day (7 dp) |
| `MIN_TOTAL_DAYS` | `1` | |
| `MAX_TOTAL_DAYS` | `365` | |
| `MIN_DAYS_PER_PAYMENT` | `1` | |
| `MAX_DAYS_PER_PAYMENT` | `7` | customer pays 1, 3 or 7 days |
| `MIN_TOKEN_DAYS` | `1` | days token value |
| `MAX_TOKEN_DAYS` | `995` | OpenPAYGO activation limit |
| `OWNERSHIP_VALUE` | `998` | OpenPAYGO "disable PAYGo" |
| `MAX_TOKEN_VALUE` | `999_999_999` | 9-digit token as a number |
| `MAX_START_COUNT` | `1_000_000` | device start count |

### 4.3 Storage model

```rust
enum DataKey {
    Config,
    NextLeaseId,
    Lease(u64),
    Token(u64, u32),              // (lease_id, seq) -> TokenRecord
    OperatorLeases(Address),      // Vec<u64>
    CustomerLeases(Address),      // Vec<u64>
}

struct Config {
    owner: Address,               // admin: pause only
    usdc: Address,                // USDC SAC (fixed at deploy)
    paused: bool,
}

enum Status { Active, Owned, Cancelled }
enum TokenKind { Days, Ownership }

struct Lease {
    id: u64,
    operator: Address,            // receives payments; creates lease; issues tokens
    customer: Address,            // pays
    device_hash: BytesN<32>,      // SHA-256 of the device serial; non-zero
    price_per_day7: i128,         // USDC raw units (7 dp) per day
    total_days: u32,              // 1..=365
    paid_days: u32,               // days paid by the customer
    token_days: u32,              // paid days already issued as days tokens
    start_count: u32,             // device initial OpenPAYGO count (0..=1,000,000)
    last_token_count: u32,        // OpenPAYGO count of the last issued token
    token_seq: u32,               // number of tokens issued so far
    status: Status,
    created_at: u64,              // unix seconds (ledger time)
}

struct TokenRecord {
    lease_id: u64,
    seq: u32,                     // 1-based
    kind: TokenKind,
    value: u16,                   // days (1..=995) or 998
    count: u32,                   // OpenPAYGO count embedded in the token
    token: u32,                   // 9-digit token as a number (0..=999,999,999)
    issued_at: u64,
}
```

Notes:
- Use seconds everywhere (`env.ledger().timestamp()`). Timestamps are display data only. No rule depends on time.
- Persistent storage for `Config`, `NextLeaseId`, `Lease(u64)`, `Token(u64, u32)`, and the two index lists. Extend TTL on every write (bump by ~30 days in ledgers; confirm the testnet ledger close time in spike S2).
- Index lists grow with the number of leases per address. That is fine for the demo (tens of leases). Note it as a scale limit in §11.
- All amounts are `i128` raw units. Use `checked_mul` / `checked_add` and return `MathOverflow` on failure.
- The contract stores no device key, no serial and no customer personal data. `device_hash` is a hash.

### 4.4 Public functions

Owner (admin):

```rust
set_paused(paused: bool)                                        // config.owner.require_auth()
```

Operator (actor args are explicit because Soroban has no `msg.sender`):

```rust
create_lease(operator: Address, customer: Address, device_hash: BytesN<32>,
             price_per_day7: i128, total_days: u32, start_count: u32) -> u64
    // operator.require_auth()

cancel_lease(operator: Address, lease_id: u64)
    // operator.require_auth(); operator == lease.operator

issue_token(operator: Address, lease_id: u64, kind: TokenKind, days: u32,
            count: u32, token: u32) -> u32
    // operator.require_auth(); operator == lease.operator
```

Customer:

```rust
pay(customer: Address, lease_id: u64, days: u32) -> i128
    // customer.require_auth(); customer == lease.customer
```

Views:

```rust
get_config() -> Config
get_lease(lease_id: u64) -> Lease
get_token(lease_id: u64, seq: u32) -> TokenRecord
list_tokens(lease_id: u64) -> Vec<TokenRecord>
list_operator_leases(operator: Address) -> Vec<u64>
list_customer_leases(customer: Address) -> Vec<u64>
lease_count() -> u64
```

Constructor:

```rust
__constructor(owner: Address, usdc: Address)
```

### 4.5 `create_lease` and `cancel_lease`

`create_lease`:
1. Require not paused (`Paused`).
2. `operator.require_auth()`.
3. Require `price_per_day7` in `MIN_PRICE_PER_DAY7..=MAX_PRICE_PER_DAY7` (`InvalidPrice`).
4. Require `total_days` in `1..=MAX_TOTAL_DAYS` (`InvalidTotalDays`).
5. Require `start_count <= MAX_START_COUNT` (`InvalidStartCount`).
6. Require `device_hash != [0u8; 32]` (`InvalidDevice`).
7. `id = next_lease_id` (start at 1). Store `Lease { operator, customer, device_hash, price_per_day7, total_days, paid_days: 0, token_days: 0, start_count, last_token_count: start_count, token_seq: 0, status: Active, created_at: now }`.
8. Push `id` to `OperatorLeases(operator)` and `CustomerLeases(customer)`. Emit `lease_created`. Return `id`.

Any address can create a lease and become the operator of that lease. The operator does not need approval from the owner. Only pause can stop new leases.

`cancel_lease`:
1. Load the lease (`LeaseNotFound`). `operator.require_auth()`; require `operator == lease.operator` (`NotOperator`).
2. Require `status == Active` (`LeaseNotActive`).
3. Require `paid_days == 0` (`LeaseHasPayments`). A lease with any payment cannot be cancelled. This keeps customer money from being stranded.
4. Set `status = Cancelled`. Emit `lease_cancelled`. Allowed while paused.

### 4.6 `pay`

```
1. Load Config and Lease (LeaseNotFound). Require not paused (Paused).
2. customer.require_auth(); require customer == lease.customer (NotCustomer).
3. Require lease.status == Active (LeaseNotActive).
4. Require days >= 1 && days <= MAX_DAYS_PER_PAYMENT (InvalidDays).
5. Require paid_days + days <= total_days (ExceedsLease).
6. amount7 = price_per_day7.checked_mul(days as i128) (MathOverflow).
7. usdc.transfer(&lease.customer, &lease.operator, &amount7).
8. lease.paid_days += days. Extend TTL. Emit payment_recorded. Return amount7.
```

- The contract's USDC balance is never changed by `pay` except as a pass-through of the token contract; the contract is not the sender or the receiver. Test that its balance is zero.
- The Soroban token client requires the customer's auth entry for the nested `transfer`. The SDK simulates the call, assembles the auth entries for the customer, and the wallet signs. Spike S2 must prove this with the real testnet USDC SAC.
- `days` is a whole number. There is no partial day, no discount and no fee.

### 4.7 `issue_token` (the heart)

```
1. Load Config and Lease (LeaseNotFound). Require not paused (Paused).
2. operator.require_auth(); require operator == lease.operator (NotOperator).
3. Require lease.status == Active (LeaseNotActive).
4. Require token <= MAX_TOKEN_VALUE (InvalidToken).
5. Require count == lease.last_token_count + 1 || count == lease.last_token_count + 2
   (InvalidTokenCount). Use checked_add.
6. Match kind:
   Days:
     a. Require days >= MIN_TOKEN_DAYS && days <= MAX_TOKEN_DAYS (InvalidDays).
     b. Require count % 2 == 0 (InvalidTokenCount).   // Add Time uses even counts
     c. Require token_days + days <= paid_days (CreditExceeded).
     d. lease.token_days += days. value = days as u16.
   Ownership:
     a. Require days == 0 (InvalidDays).
     b. Require count % 2 == 1 (InvalidTokenCount).   // Set Time / Disable uses odd counts
     c. Require paid_days == total_days (NotFullyPaid).
     d. lease.status = Owned. value = OWNERSHIP_VALUE (998).
   Sync (on testnet since 2026-12-30):
     a. Require days == 0 (InvalidDays).
     b. Require count % 2 == 1 (InvalidTokenCount).   // Set Time / Counter Sync uses odd counts
     c. value = SYNC_VALUE (999). No credit or status change.
7. lease.token_seq += 1; lease.last_token_count = count.
   seq = lease.token_seq.
   Store TokenRecord { lease_id, seq, kind, value, count, token, issued_at: now }.
8. Emit token_issued { lease_id, seq, kind, value, count, token }.
   If Ownership: emit lease_owned { lease_id, seq, count, token }.
9. Extend TTL. Return seq.
```

Why these rules (confirmed from the `openpayg-token-node` 1.0.0 source in spike S1):
- `getNextCount(count, mode)` gives an **even** new count for Add Time and an **odd** new count for Set Time. For Add Time: odd count → `count + 1`, even count → `count + 2`. For Set Time: even count → `count + 1`, odd count → `count + 2`. So a same-type next token jumps by 2, a type switch jumps by 1, and every valid next count is `last + 1` or `last + 2`.
- The library's own lifecycle scenario generates the disable token with `generateTokenForValue(998, TOKEN_TYPE_SET_TIME)`. The value 998 is the OpenPAYGO `PAYG_DISABLE_VALUE`.
- The value carried by a days token must be in 1..=995 (OpenPAYGO activation limit). The contract does not allow 0, 996, 997, 998 or 999 as a days token. 998 is allowed only as an Ownership token. 999 is allowed only as a Sync token (on testnet since 2026-12-30).

What the contract does **not** verify: the token digits. The contract has no device key and must not have one. The digits are checked by the device (the simulator in the demo) with the official decoder. The contract verifies credit, status, parity and count order. This is stated in the README.

### 4.8 Events (`#[contractevent]`)

| Event | Fields |
|---|---|
| `lease_created` | `lease_id`, `operator`, `customer`, `device_hash`, `price_per_day7`, `total_days`, `start_count` |
| `payment_recorded` | `lease_id`, `customer`, `days`, `amount7`, `paid_days` |
| `token_issued` | `lease_id`, `seq`, `kind`, `value`, `count`, `token` |
| `lease_owned` | `lease_id`, `seq`, `count`, `token` |
| `lease_cancelled` | `lease_id` |
| `paused_changed` | `paused` |

### 4.9 Errors

`NotOwner`, `NotOperator`, `NotCustomer`, `Paused`, `LeaseNotFound`, `LeaseNotActive`, `LeaseHasPayments`, `InvalidDays`, `ExceedsLease`, `InvalidTotalDays`, `InvalidPrice`, `InvalidStartCount`, `InvalidDevice`, `CreditExceeded`, `InvalidTokenCount`, `InvalidToken`, `NotFullyPaid`, `MathOverflow`.

### 4.10 Security model and invariants

| # | Invariant | Enforced by |
|---|---|---|
| I1 | The contract holds no USDC and has no withdraw path. Its only token call moves USDC from the lease customer to the lease operator. | No deposit/withdraw function; one `usdc.transfer` call in `pay` |
| I2 | Only the lease customer can pay for the lease. | `customer.require_auth()` + equality check |
| I3 | Only the lease operator can issue tokens or cancel the lease. | `operator.require_auth()` + equality check |
| I4 | `token_days <= paid_days <= total_days` always. | `pay` and `issue_token` checks; `token_days` grows only in a Days token |
| I5 | Token counts follow the library rule: Days = even count, Ownership = odd count, count = `last_token_count + 1` or `+ 2`. | `issue_token` checks |
| I6 | The ownership token (998) is issued at most once, only when `paid_days == total_days`, and ends the lease (`Owned`). | Status checks + status change |
| I7 | An Owned or Cancelled lease accepts no payment and no token. | `LeaseNotActive` |
| I8 | A cancelled lease has no payments. | `cancel_lease` requires `paid_days == 0` |
| I9 | Token records are append-only and numbered 1, 2, 3, … | `token_seq` + `Token(lease_id, seq)` |
| I10 | The admin (owner) cannot move funds, issue tokens or change a lease. It can only pause. | Separate owner role; only `set_paused` checks it |
| I11 | No device key is ever on-chain. | Only `device_hash` is stored; the key exists off-chain |
| I12 | A paused contract accepts no new lease, payment or token. Cancel and views still work. | `Config.paused` checks |

Other notes:
- Reentrancy: the USDC SAC is a trusted token contract. State is updated after the transfer checks; Soroban reverts atomically on failure. `pay` makes one external call.
- Concurrency: two `issue_token` transactions from the same operator are serialized by Soroban. The second sees the new `last_token_count` and reverts with `InvalidTokenCount` if it reused the old count. The service re-reads and retries once.
- Stale reads: the token service computes a token from a lease snapshot. If another token landed first, the count check fails and nothing is stored. No double issue.
- Admin key: the deployer key is a testnet key. Store it only in `.env` (gitignored).

---

## 5. OpenPAYGO token design

### 5.1 What a token is

An OpenPAYGO token is a 9-digit code. It encodes an activation value (days, or a special value), a token count and check digits. A device with the same 16-byte key and the same 9-digit starting code decodes it locally. Tokens for one device do not work on another device.

Library facts (from `openpayg-token-node` 1.0.0, Apache-2.0):
- `generateToken` / `decodeToken`: pure functions. `Server` / `Meter`: stateful classes.
- `Server({ key, startingCode, startingCount })`; `generateTokenForValue(value, mode)` returns the 9-digit token string and updates `server.count` to the new count.
- `Meter({ key, startingCode, startingCount })`; `enterToken(token)` returns `{ value, count, type }`. `value` is `-2` for an already-used token and `null` for an invalid token. `meter.paygEnabled`, `meter.expirationDate`, `meter.count` and `meter.usedCounts` hold the state.
- `TOKEN_TYPE_ADD_TIME` for days; `TOKEN_TYPE_SET_TIME` for disable-PAYGo (998). Constants come from `constants`; never hardcode their numbers.
- Values: 0–995 = days, **998 = disable PAYGo**, 999 = counter sync. 996 and 997 are reserved.
- Count parity (current ecosystem): **Add Time on even counts**; Set Time, Disable and Sync on odd counts. Next count is `count + 1` or `count + 2` (see §4.7).
- Interop: 80 official test vectors (in the repository at `test/vectors/sample_tokens.json`, copied from the official repos) plus lifecycle and counter-desync scenarios.
- Node.js 22.18 or later. ESM. `npm test` in a scratch copy runs the vectors and scenarios (spike S1).

### 5.2 Token kinds and mapping

| Mwanga kind | OpenPAYGO value | Server mode | Count parity | Meaning on the device |
|---|---|---|---|---|
| `Days` | `days` (1..=995) | `TOKEN_TYPE_ADD_TIME` | even | Adds `days` to the device's expiration date. |
| `Ownership` | `998` (`PAYG_DISABLE_VALUE`) | `TOKEN_TYPE_SET_TIME` | odd | Sets `paygEnabled = false`: the device stays on forever. |

Demo sequence (start count 0, lease 14 days × 0.50 USDC):

| Step | Token kind | Value | Count | Device after entry |
|---|---|---|---|---|
| 1 | Days | 7 | 2 | 7 days, PAYGo on |
| 2 | Days | 7 | 4 | 14 days, PAYGo on |
| 3 | Ownership | 998 | 5 | PAYGo off (owned) |

Other valid examples:
- Start count 1, first token is a days token → count 2 (odd + 1 → even). Same sequence as start 0.
- Start count 2, next days token → count 4 (+2).
- Any days token followed by an ownership token → even + 1 = odd.

The contract rule in §4.7 matches all of these. The library is the source of truth; if spike S1 finds a different rule, change the contract constants, the tests and the docs together.

### 5.3 Token service (`packages/sdk/src/token.ts`)

```ts
export interface DeviceTokenConfig {
  keyHex: string;        // 32 hex chars (16 bytes) — secret, server-side only
  startingCode: number;  // 9-digit code derived from the key at device creation
  startCount: number;    // device initial count (demo 0)
}

generateDaysToken(device, currentCount: number, days: number): { token: string; count: number }
// new Server({ key: keyFromHex(device.keyHex), startingCode: device.startingCode,
//              startingCount: currentCount })
//   .generateTokenForValue(days, constants.TOKEN_TYPE_ADD_TIME)

generateOwnershipToken(device, currentCount: number): { token: string; count: number }
// same, with generateTokenForValue(constants.PAYG_DISABLE_VALUE, constants.TOKEN_TYPE_SET_TIME)
```

Rules:
- The token is a **string of 9 digits** (zero-padded, as the library returns it). The contract takes `Number(token)`; the UI always shows the zero-padded string. An entered token is validated as exactly 9 digits.
- `currentCount` is always `lease.last_token_count` read from the chain. The wrapper does not keep its own counter.
- The wrapper returns `{ token, count: server.count }`. The caller sends `issue_token(..., count, Number(token))`.
- The wrapper never logs the key or the token. Errors are short strings without key material.
- The wrapper needs no network and no database. Tests call it directly.

### 5.4 Issue flow (server, per request)

```
POST /api/leases/[id]/issue { kind: "days" | "ownership" }
1. Validate kind. Read the lease from chain (source of truth).
2. If kind == "days":
     credit = paid_days - token_days
     if credit <= 0 -> 409 no_credit
     if credit > 995 -> 409 credit_too_large (call again in batches; UI shows it)
     days = credit
3. If kind == "ownership":
     if status != Active or paid_days != total_days -> 409 not_fully_paid
     days = 0
4. Load the device row for this lease. Never return keyHex.
5. Compute the token:
     days      -> generateDaysToken(device, lease.last_token_count, days)
     ownership -> generateOwnershipToken(device, lease.last_token_count)
6. Build issue_token(operator, lease_id, kind, days, count, Number(token)).
   Simulate with the operator account. On simulation failure:
     InvalidTokenCount / CreditExceeded / NotFullyPaid -> re-read the lease once and go to 5
     anything else -> return the error (no tx sent)
7. Sign with OPERATOR_SECRET, send, poll getTransaction.
8. Return { seq, kind, value, days, count, token, txHash }.
```

- One in-process lock per lease prevents two issue calls in the same process. The contract still protects against races from other servers.
- The success path adds no new database row for tokens: the chain is the record. The UI reads `list_tokens(lease_id)`.

### 5.5 Device simulator (`packages/sdk/src/simulator.ts`)

```ts
createSimulator(device: DeviceTokenConfig): Meter
// new Meter({ key: keyFromHex(device.keyHex), startingCode: device.startingCode,
//             startingCount: device.startCount })   // waitingPeriodEnabled: true (default)

enterToken(meter: Meter, token: string): { value: number | null; count: number | null; type: number | null }
// meter.enterToken(token)

simulatorView(meter: Meter, result: EnterResult | null): {
  paygEnabled: boolean;
  lastCount: number;
  daysLeft: number;      // max(0, (meter.expirationDate - Date.now()) / 86_400_000), 2 dp
  usedCounts: number[];
  result: "accepted" | "used" | "invalid" | null;
  value: number | null;
  count: number | null;
  type: number | null;
}
```

Rules:
- The simulator is a stand-in for hardware. Every page that shows it says **"Device simulator — not hardware. Decodes with the official OpenPAYGO Meter."**
- Server-side state: one live `Meter` per device id in a process-local `Map`. On the first use after a restart, the server rebuilds the `Meter` by replaying `devices.entered_tokens` (the accepted tokens, in order). Only accepted tokens are stored.
- The waiting period after an invalid token (the library default: 1 minute, doubling, max 512) lives in memory. It resets on a server restart. This is a demo simplification; note it in the README.
- The simulator never returns or logs the device key. It does show token digits, counts and days left.
- The simulator trusts no input: it passes the raw 9-digit string to `meter.enterToken`. The official decoder decides.
- A token from another device key or another lease is `invalid`. A replayed accepted token is `used` (`value = -2`).
- The simulator does not model real wall-clock consumption between restarts: on a rebuild, accepted tokens add their days from "now". Replay protection, counts and PAYGo state are exact. Say so in the README.

### 5.6 Interop tests and golden vectors

- `packages/sdk/src/vectors/sample_tokens.json`: a copy of the official 80-vector corpus (keep the Apache-2.0 notice and source link). `npm run verify-tokens` encodes and decodes every vector through `openpayg-token-node` and fails on any mismatch.
- `packages/sdk/src/token.golden.json`: fixtures generated by the library in spike S1 (never typed by hand) for one test device: key `a29ab82edc5fbbc41ec9530f6dac86b1` (the library's example key), starting code `123456789`, start count 0. Fixtures: days 7 → token, count 2; days 3 → token, count 4; ownership → token, count 5. Tests check the wrapper returns these exact strings and counts, and that the `Meter` accepts them.
- `docs/interop.md`: library version, Node version, vector result, scenario result, parity findings, and a cross-check with OpenPAYGO-python (same device key/starting code; tokens generated by the Node wrapper decode in Python and the reverse). Run the Python check once in spike S1 and record the commands and output.
- If the Python check or the vectors disagree with the library, do not replace the library with a custom token format; record the mismatch and resolve it before release.

### 5.7 Device keys and starting codes

- Each device has a 16-byte key. The starting code is derived from the key with `generateStartingCode(key)` (current ecosystem behaviour) at device creation, and stored in the device row.
- The demo operator creates a fresh test key per device/lease. Keys live in `devices.device_key_hex` in the local SQLite file and in server memory for the simulator. They are never returned by an API, never put in a page, a log, a doc, an event or the repo.
- Production would store device keys in a KMS or HSM with per-operator access. The README says this. The demo makes no security claim about key storage.

---

## 6. Off-chain design

### 6.1 Components

| Component | Path | Role |
|---|---|---|
| Web app + API | `apps/web` | Next.js UI, API routes, SQLite access, wallet connect, server demo flow. |
| SDK | `packages/sdk` | Contract clients, token service wrapper, simulator wrapper, policy helpers, links, types. No DB, no UI, no secrets. |
| Scripts | `scripts` | `deploy`, `fund`, `seed`, `doctor`, `e2e`, `demo`, `verify-tokens`. |
| Deployments | `deployments/testnet.json` | Public addresses, asset, demo settings. No secrets. |

### 6.2 Web pages

| Route | Content |
|---|---|
| `/` | Landing page: greeting heading, demo lease strip (14 days, price per day, total), "Run the 14-day demo" and "Open operator console" buttons, 3-step flow (pay, token, device), real vs simulated facts, prior-art and contract links. Shows "Testnet — test funds only" and the asset label. |
| `/demo` | Hosted one-button demo. Health cards (operator USDC, demo customer USDC, contract status, asset). **Run full demo** button. Pipeline with the 9 steps (time, tx link, token digits). Live simulator card (days left, PAYGo on/off). Recent runs. |
| `/operator` | Operator console (server demo operator key, labelled). Create-lease form (customer, serial, price/day, total days). Lease table: id, customer, paid/total days, untokenized credit, status, token count. Actions: "Issue token for N days", "Issue ownership token (998)" when eligible, "Open pay page", "Open simulator". |
| `/pay/[leaseId]` | Customer pay page. Lease summary, paid/total days, remaining days, price/day. Buttons "Pay 1 day / 3 days / 7 days" (disabled if remaining < days; read-only with no wallet). Connect wallet (Stellar Wallets Kit). After payment: auto-issue days token (and the ownership token when the lease becomes fully paid); show both 9-digit tokens, counts, tx links and a link to the simulator. |
| `/simulator/[leaseId]` | Device simulator. Device label ("simulated hardware"), entered-token keypad (9 digits), result (accepted/used/invalid, value, count, type), days left, PAYGo on/off, last count, accepted token history. "How this works" note: official OpenPAYGO Meter. |

UI rules:
- Every page with money or tokens says: **"Testnet — test funds only. [Asset label] has no value."** Asset label is "Testnet USDC" or "TMUSDC (test dollar)" from `deployments/testnet.json`.
- The simulator card says **"Simulated hardware — official OpenPAYGO decoder"**.
- Show token digits as 9 digits in a monospace block (for example `007 123 456`? No: show the exact 9-digit string with no grouping to avoid entry errors). Use `font-mono`.
- Show failure reasons in plain words: "old token: this code was already used", "invalid token: the device did not accept this code", "locked for N minutes after an invalid token".
- Read-only mode works with no wallet: `/pay/[leaseId]` and `/simulator/[leaseId]` show state; `/demo` needs no wallet at all.

### 6.3 API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Short doctor result (JSON): contract, asset, balances, paused, DB. |
| GET | `/api/demo/state` | Latest demo run (steps), recent runs, health cards. Polled every 1.5 s while a run is active. |
| POST | `/api/demo/run` | Start one full demo run (lock, cooldown, daily cap). Returns `202 { runId }`. |
| GET | `/api/leases` | Operator leases from DB, refreshed from chain (best effort). |
| POST | `/api/leases` | Create a lease + device row (server operator key). Body: `{ customer, deviceSerial, pricePerDay, totalDays }`. |
| GET | `/api/leases/[id]` | Lease from chain + tokens + device info (no key) + credit + links. |
| POST | `/api/leases/[id]/issue` | Issue the next token. Body: `{ kind: "days" \| "ownership" }`. |
| GET | `/api/leases/[id]/sim` | Simulator view (no key). |
| POST | `/api/leases/[id]/sim/enter` | Enter a token. Body: `{ token: "123456789" }`. |

Rules:
- API handlers stay thin: zod parse → SDK/lib call → JSON. No contract rules live only in a route.
- `POST /api/demo/run` and `/issue` use server env keys. Never expose a key, a signed XDR or a device key.
- The pay flow (`pay`) is signed by the customer's wallet in the browser. The server never signs for a real customer.
- Errors return `{ error: code, message }` with plain words and the right status (400/403/404/409/429/502).

### 6.4 Hosted demo run

```
POST /api/demo/run
1. If a run is active -> 409 busy. If now - last_start < 30 s -> 429 cooldown.
   If runs today >= DEMO_DAILY_RUNS -> 429 daily_limit.
   If demo customer USDC < 7.00 or operator XLM < 1 -> 503 low_funds.
2. Insert demo_runs {status: running, steps_json: []}; start the run in the background.
3. Background steps (each appends a step and updates steps_json):
   a. create_lease   : new device key + starting code + device hash; create_lease(operator, customer, ..., 0.50, 14, 0)
   b. pay_7          : pay(demoCustomer, lease_id, 7)                    -> tx
   c. issue_7        : issue_token(operator, lease_id, Days, 7, 2, tok) -> tx
   d. device_enter_7 : Meter.enterToken(token) -> value 7
   e. pay_7_more     : pay(demoCustomer, lease_id, 7)                    -> tx
   f. issue_7_more   : issue_token(operator, lease_id, Days, 7, 4, tok) -> tx
   g. device_enter_7_more : Meter.enterToken(token) -> value 7
   h. issue_998      : issue_token(operator, lease_id, Ownership, 0, 5, tok) -> tx
   i. device_enter_998 : Meter.enterToken(token) -> value 998, paygEnabled false
4. Mark the run ok (or failed with a short error). Never log keys.
```

- The demo customer is a testnet account funded with test USDC (`DEMO_CUSTOMER_SECRET`). Each run spends 7.00 USDC. The operator receives it, so `npm run fund` recycles it from the operator to the demo customer.
- Six testnet transactions per run. No transaction is retried more than once. A failed step stops the run and shows the reason.
- A fresh device key and lease per run means no state carries over between runs. Nothing needs a reset button.

### 6.5 SDK surface (`packages/sdk`)

```ts
// addresses.ts  loads deployments/testnet.json (contract, asset, operator, demoCustomer, demo settings)
// contracts.ts  typed clients: createLease, cancelLease, pay, issueToken,
//               getConfig, getLease, getToken, listTokens, listOperatorLeases, listCustomerLeases, leaseCount
// token.ts      generateDaysToken, generateOwnershipToken, startingCodeFor(keyHex), deviceHash(serial)
// simulator.ts  createSimulator, enterToken, simulatorView
// policy.ts     creditOf, canIssueDays, canIssueOwnership, expectedNextCounts (pure; mirrors contract rules for UI hints)
// links.ts      explorerTx(hash), explorerContract(id)
// events.ts     decodeLeaseEvents(records)
// types.ts      Lease, TokenRecord, TokenKind, Status, DeviceTokenConfig, DemoStep, Deployment
```

Rules:
- Amounts are `bigint` in raw units everywhere. No floating point for money.
- One function per contract call. Return the assembled transaction; signing stays in the caller.
- The SDK never reads env secrets and never opens the DB.
- `token.ts` takes the key as an argument; it does not store it.

---

## 7. Data models

### 7.1 SQLite (schema v1, `data/mwanga.db`)

```sql
CREATE TABLE IF NOT EXISTS leases (
  id INTEGER PRIMARY KEY,               -- on-chain lease id (u64 as number for the demo)
  operator TEXT NOT NULL,
  customer TEXT NOT NULL,
  device_id TEXT NOT NULL UNIQUE,
  price_per_day7 TEXT NOT NULL,         -- decimal string (raw units)
  total_days INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  last_synced_at INTEGER
);

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,                  -- random hex id
  lease_id INTEGER NOT NULL UNIQUE REFERENCES leases(id),
  serial TEXT NOT NULL,
  device_key_hex TEXT NOT NULL,         -- SECRET test key (32 hex). Never returned or logged.
  starting_code TEXT NOT NULL,          -- 9 digits
  start_count INTEGER NOT NULL DEFAULT 0,
  entered_tokens TEXT NOT NULL DEFAULT '[]',   -- JSON array of accepted token strings, in order
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS demo_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  lease_id INTEGER,
  status TEXT NOT NULL CHECK (status IN ('running','ok','failed')),
  steps_json TEXT NOT NULL DEFAULT '[]',
  error TEXT
);
CREATE INDEX IF NOT EXISTS idx_demo_runs_at ON demo_runs(at DESC);

CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

- `leases`, `devices` and `kv` hold app data; the chain is the source of truth for paid days, token days, status and tokens. A lease created directly on-chain (not through the console) still shows on-chain data if its id is known; device info (serial, key) exists only for leases created through this app.
- `devices.device_key_hex` is the only secret at rest. It is a test key. The README says production needs a KMS/HSM. Deleting `data/mwanga.db` loses device info and demo history; it does not lose funds or on-chain state.
- Store amounts as decimal strings; store token counts as integers.
- `kv` holds `last_demo_run_at` and `schema_version`.

### 7.2 `deployments/testnet.json`

```json
{
  "network": "testnet",
  "networkPassphrase": "Test SDF Network ; September 2015",
  "rpcUrl": "https://soroban-testnet.stellar.org",
  "horizonUrl": "https://horizon-testnet.stellar.org",
  "contract": "C...",
  "owner": "G...",
  "operator": "G...",
  "demoCustomer": "G...",
  "asset": {
    "code": "USDC",
    "issuer": "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
    "sac": "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA",
    "decimals": 7,
    "label": "Testnet USDC",
    "isTestDollar": false
  },
  "demo": { "pricePerDay7": "5000000", "totalDays": 14, "startCount": 0 },
  "deployedAtLedger": 0,
  "notes": "Testnet only. Test USDC has no value."
}
```

No secrets in this file. Keys for deploy, operator and demo customer live only in `.env`.

### 7.3 Environment variables (`.env.example`)

| Name | Used by | Secret? | Notes |
|---|---|---|---|
| `STELLAR_NETWORK` | all | no | `testnet` |
| `RPC_URL` | web, scripts | no | `https://soroban-testnet.stellar.org` |
| `HORIZON_URL` | web, scripts | no | `https://horizon-testnet.stellar.org` |
| `DEPLOY_SECRET` | scripts only | **yes** | testnet deployer/owner (testnet only) |
| `OPERATOR_SECRET` | web, scripts | **yes** | demo operator key: create leases, issue tokens (testnet only) |
| `DEMO_CUSTOMER_SECRET` | web (demo run), scripts | **yes** | demo customer key with test USDC (testnet only) |
| `DATA_DIR` | web, scripts | no | `./data` |
| `PORT` | web | no | `3000` |
| `PUBLIC_URL` | web, scripts | no | `http://localhost:3000` or the hosted URL |
| `HOSTED_DEMO` | web | no | `1` on the host (enables the button) |
| `DEMO_DAILY_RUNS` | web | no | `20` |
| `DEMO_COOLDOWN_MS` | web | no | `30000` |
| `E2E_TIMEOUT_MS` | scripts | no | `180000` |

- `.env`, `data/`, `node_modules/`, `target/`, `.next/` are gitignored.
- Never print secrets, signed transactions, private keys or device keys in logs or errors.

---

## 8. Flows

### 8.1 Deploy, fund, seed (once per reset)

```
npm run build:contracts        # stellar contract build
npm run deploy                 # deploy mwanga-lease(owner, usdcSAC); write deployments/testnet.json
npm run fund                   # fund operator + demo customer with XLM; top up demo customer USDC
npm run seed                   # create the demo 14-day lease + device (idempotent)
npm run doctor                 # verify everything; exit 0
```

- `deploy` needs `DEPLOY_SECRET` (or generates and funds one with Friendbot, storing it in `.env` for testnet only). Asset mode: default testnet USDC; `--test-dollar` issues the clearly-labelled `TMUSDC` (issuer account + SAC) and records `isTestDollar: true`. Spike S3 decides which mode is primary and records the exact commands in `docs/spikes.md`.
- `fund` tops up the demo customer to 50 USDC from the operator when the operator has enough; otherwise it prints the exact faucet/swap recipe from spike S3 and exits 1. In test-dollar mode it can mint. It also funds new accounts with Friendbot (testnet only).
- `seed` is idempotent: if `kv.demo_lease_id` points to an Active lease, it does nothing.
- All scripts print a short summary and append evidence lines to `docs/evidence.md` (append-only).

### 8.2 Create a lease

1. Operator opens `/operator`, fills the form. The browser calls `POST /api/leases`.
2. Server (operator key): validates input with zod; generates `deviceId` (random 16 bytes hex), `keyHex` (random 16 bytes hex), `startingCode = generateStartingCode(keyFromHex(keyHex))`, `deviceHash = sha256(serial)`; calls `create_lease(operator, customer, deviceHash, price7, totalDays, 0)`.
3. Server saves the lease row and the device row (with the key) and returns `{ leaseId, deviceId, payUrl, simUrl }`.
4. Console refreshes and shows the lease.

### 8.3 Pay and issue

1. `/pay/[leaseId]` loads lease state from the chain. Customer connects a wallet (or views read-only).
2. Customer picks 1, 3 or 7 days. The SDK builds `pay(customer, lease_id, days)`; simulation sets the customer auth entries; the wallet signs and submits; the page polls `getTransaction`.
3. On success, the page calls `POST /api/leases/[id]/issue { kind: "days" }`.
4. Server issues the token (ARCHITECTURE §5.4) and returns `{ token, count, txHash }`. If the lease is now fully paid, the page then calls `{ kind: "ownership" }` and gets the 998 token.
5. The page shows the tokens, the counts and the tx links. The simulator page is one click away.

### 8.4 Enter a token in the simulator

1. `/simulator/[leaseId]` → customer or operator types the 9-digit token.
2. `POST /api/leases/[id]/sim/enter`: get or rebuild the device `Meter`; call `meter.enterToken(token)`.
3. If `count !== null`: append the token to `devices.entered_tokens`; return state (`daysLeft`, `paygEnabled`, `lastCount`, `result: "accepted"`, `value`, `type`).
4. If `value === -2`: return `result: "used"`; do not store. If `value === null`: return `result: "invalid"`; do not store; the Meter's waiting period is now active in memory.
5. The page renders the result and the new state.

### 8.5 Payoff

1. The payment that makes `paid_days == total_days` triggers the days token for the new credit, then the ownership token (998).
2. `issue_token(..., Ownership, 0, count, token)`: the contract checks `paid_days == total_days`, odd count and the jump; sets `Owned`; stores the record; emits `token_issued` and `lease_owned`.
3. The customer enters the 998 token in the simulator: `paygEnabled` becomes `false`, "PAYGo disabled: device is owned."
4. `/pay/[id]` now shows "Owned — no more payments" and disables the pay buttons. The console shows the two tokens.

### 8.6 Testnet reset drill

Testnet resets wipe contracts and balances.

1. `doctor` fails (contract not found / asset balance zero / account missing).
2. Run `deploy` → `fund` → `seed` → `doctor`.
3. `e2e` twice; append evidence. Update the hosted deployment's `deployments/testnet.json`, env and redeploy.
4. Update README addresses and re-record the demo video if a link died.

---

## 9. Security and trust model

### 9.1 What the contract guarantees

- **Payment destination.** In `pay`, the receiver is `lease.operator`, fixed at lease creation. No caller can redirect a payment.
- **Payer identity.** Only `lease.customer` can pay. The auth check and equality check must both pass.
- **Books.** `token_days <= paid_days <= total_days`. Token days can never exceed paid days.
- **Token order.** Token counts must follow OpenPAYGO parity and the +1/+2 jump rule. Records are append-only.
- **Ownership.** The 998 token is issued only when `paid_days == total_days`, at most once, and ends the lease.
- **No custody.** The contract holds no money. The admin can only pause.

### 9.2 What is trusted (the operator and the demo)

- **Token digits.** The contract cannot verify them (no device key on-chain). The operator generates them; the device verifies them. The demo proves the format with the official library and simulator.
- **Device keys.** The operator holds the device keys, as in normal PAYGo. On the hosted demo they are test keys in a local SQLite file, held by the server. Production needs a KMS/HSM and per-operator servers.
- **Delivery.** The contract does not force the operator to issue a token after payment. The customer sees the paid days on-chain, and the operator's business depends on delivering tokens. In the demo the pay page issues the token automatically after payment.
- **Receiving address.** `pay` sends USDC to `lease.operator`. If the operator uses a hot key, that key is the operator's risk. The demo operator is a testnet key held by the server.
- **Refunds.** No refund path on-chain. Refunds are off-chain business policy.
- **Hosted demo keys.** `OPERATOR_SECRET` and `DEMO_CUSTOMER_SECRET` are testnet keys on the host, with small test balances. No deploy key on the host.

### 9.3 Threat notes

| Threat | Answer |
|---|---|
| Someone else pays for a lease to hijack it? | `pay` requires the lease customer's auth and address. A third-party payment is not possible in the MVP. |
| Operator changes the payment destination? | The operator is set at `create_lease` and never changes. A new lease is a new id. |
| Operator issues more token days than paid? | Revert `CreditExceeded`. |
| Operator reuses a token count or picks a bad parity? | Revert `InvalidTokenCount`. The device would reject such a token anyway. |
| Operator issues 998 before full payment? | Revert `NotFullyPaid`. |
| Operator cancels after taking money? | Revert `LeaseHasPayments`. |
| Admin steals funds or issues tokens? | The owner has no such function. There are no funds in the contract. |
| Fake token at the device? | The official Meter rejects it (`invalid`). An invalid entry starts the waiting period. |
| Replay of an old token? | The official Meter returns `used` (`value = -2`); no days added. |
| Stale count read by the service? | The contract rejects the count; the service re-reads once and recomputes. |
| Device key leak | The API never returns the key; logs never include it; pages never include it. The demo uses test keys. |
| Spam leases / tokens | Each lease and token costs a network fee paid by the creator. There is no subsidy. |
| Demo drained by repeated clicks | One run at a time, 30 s cooldown, daily cap, low-funds guard. |
| Phishing on `/pay/[id]` | The pay page shows the exact operator address, amount, lease id and device hash prefix. The wallet shows the receiver. Customers should check the receiver. |
| Secret leak in git | `.env` and `data/` are gitignored; no key in `deployments/testnet.json`; CI has no secrets. |

---

## 10. Failure handling

| Failure | Where handled | Result |
|---|---|---|
| Not paused / paused | Contract | Revert `Paused`; UI shows "contract is paused" |
| Pay after cancel or ownership | Contract | Revert `LeaseNotActive`; no money moves |
| Pay more days than remain | Contract | Revert `ExceedsLease`; no partial payment |
| Pay with `days` 0 or > 7 | Contract + UI | Revert `InvalidDays`; UI buttons only offer valid days |
| Wrong customer signature | Contract | Revert `NotCustomer` |
| Wrong operator for `issue_token` | Contract | Revert `NotOperator` |
| Token count stale or bad parity | Contract + service | Revert `InvalidTokenCount`; service re-reads once and recomputes |
| Token days above credit | Contract | Revert `CreditExceeded`; service reads fresh credit |
| Ownership before full payment | Contract | Revert `NotFullyPaid`; UI hides the button |
| Cancel with payments | Contract | Revert `LeaseHasPayments` |
| Token value > 9 digits | Contract + service | Rejected by zod before send; `InvalidToken` if sent |
| Token library error (bad days, bad key) | Service | 400/500 with a short message; no tx sent |
| Simulation failure | Service | Return the error; no tx sent; retry once only for count errors |
| Send timeout | Service | Record the tx hash; check `getTransaction` before any resend |
| RPC or Horizon down | Scripts / web | `doctor` fails; `e2e` fails; UI shows "RPC unavailable" |
| Simulator: invalid token | Meter | `result: "invalid"`; waiting period starts; nothing stored |
| Simulator: old token | Meter | `result: "used"`; nothing stored |
| Demo customer low on USDC | Web | 503 `low_funds`, "demo paused: low test funds"; `fund` recycles |
| Demo run failed step | Web | Run marked failed with the step and short error; next run starts fresh |
| Testnet reset | Scripts | `deploy` + `fund` + `seed` + `doctor`; re-record evidence |
| DB lost | Rebuild | On-chain leases/tokens remain; device info and demo history are lost (note in README) |

---

## 11. Performance and limits

- One payment = 1 testnet tx (customer). One token = 1 tx (operator). One hosted demo run = 6 txs + 3 local simulator entries. Target: under 60 seconds on testnet.
- Fees: the customer pays the fee for `pay`; the operator pays the fee for `create_lease` and `issue_token`. No protocol fee.
- Contract storage grows with leases, per-address lease lists and token records. Demo scale (tens of leases, < 10 tokens each) is small. Per-address lists are unbounded in theory; a production version would paginate or index off-chain. Note it.
- The simulator rebuild is O(entered tokens for that device), which is tiny (a handful).
- The UI reads SQLite and chain state; no background indexer in the MVP.
- Rate limits on the hosted demo: 1 run at a time, 30 s cooldown, 20 runs/day.
- No pagination in views in the MVP.

---

## 12. Testing strategy

### 12.1 Contract tests (required, `cargo test`)

Use `soroban-sdk` testutils with the real test token contract (`env.register_stellar_asset_contract_v2(admin)`) — no mock USDC needed. Use `env.mock_auths` for auth.

Must-have cases:
1. Constructor stores `owner`, `usdc`, `paused = false`.
2. `create_lease`: stores all fields; `last_token_count == start_count`; status Active; adds to both lists; `lease_count` grows. Rejects zero price, price over max, total days 0 or 366, start count over max, zero device hash.
3. `pay`: moves the exact USDC amount to the operator; the contract balance stays 0; `paid_days` grows; event emitted. Rejects days 0 and 8; rejects `days > remaining`; rejects a wrong customer (`NotCustomer`); rejects when paused; rejects after cancel or ownership.
4. `issue_token` (Days): operator only; rejects `days` 0 and 996; accepts 1..=995; even count only; count must be last+1 or last+2; rejects `token > 999_999_999`; rejects credit above paid days; updates `token_days`, `last_token_count`, `token_seq`; stores the `TokenRecord`; emits `token_issued`.
5. `issue_token` (Ownership): rejects before full payment; rejects `days != 0`; odd count only; sets Owned; value 998; stores the record; emits `token_issued` and `lease_owned`; a second call reverts `LeaseNotActive`; a later `pay` reverts `LeaseNotActive`.
6. Counter sequence from start 0: days → count 2; days → 4; ownership → 5. From start 1: days → 2; ownership → 3. From start 2: days → 4. (Mirrors the library scenario; see §5.2.)
7. `cancel_lease`: operator only; only with `paid_days == 0`; sets Cancelled; later `pay` reverts.
8. `set_paused`: owner only; blocks create, pay, issue; cancel still works; views still work.
9. Views: `get_lease`, `get_token`, `list_tokens`, `list_operator_leases`, `list_customer_leases`, `lease_count`; unknown lease → `LeaseNotFound`.
10. Invariant check: after a full flow, `token_days <= paid_days <= total_days` and the contract's USDC balance is 0.

### 12.2 SDK tests (`vitest`)

- `token.test.ts`: the 80 official vectors encode and decode; lifecycle scenario (days, replay, days, set time, disable 998, counter lockstep); golden fixtures (exact token strings and counts); `generateDaysToken` rejects 0 and 996; ownership token count is odd; days token count is even; count jump is 1 or 2.
- `simulator.test.ts`: valid token accepted (value, count, type, days left ≈ days); replay → `used`; invalid token → `invalid`; ownership → `paygEnabled = false`; token from a different key → invalid; rebuild from entered tokens gives the same count and PAYGo state; the key never appears in the view object.
- `policy.test.ts`: credit, can-issue-days, can-issue-ownership, expected next counts.
- `api` helpers: input validation (price string, days, token string of 9 digits), error mapping.
- `links.test.ts`: Stellar Expert URLs.

### 12.3 Local verification (`npm run verify-tokens`)

A script (not a test runner) that:
1. Reads `packages/sdk/src/vectors/sample_tokens.json` and runs every vector through the library (encode and decode).
2. Runs the lifecycle scenario through the wrapper and the simulator.
3. Checks the golden fixtures.
4. Prints a table and exits 1 on any mismatch. Run it in CI and record the output in `docs/interop.md`.

### 12.4 Testnet e2e (`scripts/e2e.ts`)

Use the operator and demo customer keys from `.env`. Create fresh leases and devices per run.

1. Create a 14-day lease at 0.50/day. Assert Active, `paid_days = 0`.
2. Pay 7 days. Assert: operator USDC +3.50; lease `paid_days = 7`; contract USDC = 0.
3. Issue the days token. Assert value 7, even count, count jump, 9-digit token; simulator enter → value 7, count matches, PAYGo on.
4. Replay the same token → `used`, no extra days.
5. Pay 7 more days; issue the days token (value 7, count 4); simulator → 14 days.
6. Issue the ownership token (998, odd count, count 5); lease status Owned; simulator → `paygEnabled = false`.
7. Negative checks (simulation only, no fees): `pay` after Owned → `LeaseNotActive`; `issue_token` after Owned → `LeaseNotActive`; new lease: wrong customer `pay` → `NotCustomer`; wrong operator `issue_token` → `NotOperator`; overpay → `ExceedsLease`; count + 3 → `InvalidTokenCount`; ownership before full payment → `NotFullyPaid`; cancel after one payment → `LeaseHasPayments`.
8. Create a second lease, cancel it, simulate `pay` → `LeaseNotActive`.
9. Append every tx hash, link, lease id, token string, count and simulator result to `docs/evidence.md`.

`e2e.ts` is the full release check. It must pass twice in a row before release.

### 12.5 CI

GitHub Actions:
- `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` in `contracts/`.
- `npm ci`, `npm run typecheck`, `npm test`, `npm run verify-tokens`, `npm run build`.
- No secrets needed (mock-free contract tests use the SDK test token; token tests are local).

---

## 13. Deployment and operations

### 13.1 Scripts (root `package.json`)

| Script | What it does |
|---|---|
| `build:contracts` | `stellar contract build` in `contracts/` |
| `test:contracts` | `cargo test --workspace` in `contracts/` |
| `test` | `vitest` (SDK) + contract tests |
| `verify-tokens` | 80 vectors + scenario + golden fixtures; exit 1 on failure |
| `deploy` | Deploy `mwanga-lease`; write/refresh `deployments/testnet.json` (`--test-dollar` for TMUSDC) |
| `fund` | Fund accounts with XLM (Friendbot, testnet only); top up demo customer USDC from operator or print the recipe |
| `seed` | Create the demo 14-day lease + device (idempotent) |
| `doctor` | Health checks; exit 1 on failure; `--remote <url>` checks hosted `/api/health` |
| `dev` | Web app only (port 3000) |
| `demo` | Build if needed, start the app, print the URL (one-command local start) |
| `e2e` | Full testnet flow + negative checks + evidence |
| `typecheck` | `tsc` for SDK + web |
| `build` | Build SDK, then web |

### 13.2 `doctor` checks

1. `deployments/testnet.json` exists and has contract, asset (`sac`, decimals 7, label), operator, demoCustomer.
2. RPC and Horizon reachable; passphrase is testnet.
3. Contract exists; `get_config()` returns `usdc == asset.sac`; report paused and owner.
4. Asset SAC exists; decimals == 7; demo customer balance ≥ 7.00 (warn < 14); operator balance shown.
5. Operator account exists and has ≥ 5 XLM; demo customer has ≥ 2 XLM.
6. DB writable; at least one device row (from `seed`) with a valid 32-hex key; report "device key present (not shown)". Never print the key.
7. Payment watcher ledger exists, is valid JSON with `at` and `checked`, and is newer than 3 watcher intervals (default 90 s). Fail if the ledger records errors (`errors > 0`); warn locally if missing, malformed or stale.
8. Token self-test: generate a days token and an ownership token with a throwaway in-memory key and decode both with the official Meter (days accepted, 998 disables PAYGo).
9. `--remote <url>`: GET `<url>/api/health`, require HTTP 200 and `ok: true`, and fail if the returned watcher ledger is missing, malformed, stale, or records any errors (`errors > 0`). The hosted `/api/health` includes `watcherHealth` and returns HTTP 503 / `ok: false` on watcher errors or a stale/missing ledger (after a startup grace period of 3 intervals, at least 90 s; recorded errors always fail); `/status` shows a red alert.

Output: a table with pass/fail per check. Exit 1 on any failure.

### 13.3 Hosting

- One Node process with a persistent disk (Railway, Fly.io, Render or a small VPS). **Do not use a serverless host with an ephemeral filesystem.** SQLite needs a disk, and a demo run takes 15–60 s.
- Host env: `HOSTED_DEMO=1`, `OPERATOR_SECRET`, `DEMO_CUSTOMER_SECRET`, `PUBLIC_URL`, `DATA_DIR`, RPC/Horizon URLs. No `DEPLOY_SECRET` on the host.
- The host holds testnet keys and test device keys only. Keep the operator and demo customer balances small; top up from the operator machine with `fund`.
- `/api/health` is used by the host and by `doctor --remote`.
- Rate limit `/api/demo/run`: lock + 30 s cooldown + `DEMO_DAILY_RUNS`. Low funds → clear "demo paused: low test funds" message.

### 13.4 Verification and evidence

- Verify the contract with `stellar contract verify` if the CLI supports the deployed build. Put the result in the README.
- `docs/evidence.md`: date, flow, lease id, tx hashes + Stellar Expert links, token strings, counts, simulator results, what each proves. Append from `e2e.ts`, `seed`, `deploy`, and the hosted run.
- `docs/spikes.md`: S1–S4 results with commands, versions, addresses and decisions.
- `docs/interop.md`: library version, Node version, vector + scenario results, parity findings, Python cross-check.
- `docs/security.md`: the trust model from §9.
- README sections: What, Who, How it works, How to run, Evidence (contract ID + tx links + tokens), Interop, Prior art, Testnet limits, What is mocked (the device), Device keys, Extra features, License (MIT).

---

## 14. Spikes and validation

### 14.1 Validation spikes (results in `docs/spikes.md` and `docs/interop.md`)

| # | Question | Method | Fallback |
|---|---|---|---|
| S1 | Does `openpayg-token-node` 1.0.0 work on our pinned Node, and what are the exact count/parity rules? | In a scratch dir: `npm i openpayg-token-node@1.0.0`; run its tests (80 vectors + scenarios); generate days and 998 tokens with `Server`; decode with `Meter`; record count sequence from start 0. Cross-check 3 tokens with `openpaygo` (Python) if available. | OpenPAYGO-python or OpenPAYGO-js as the token oracle. Do not ship a custom token format. |
| S2 | Does `pay(customer, lease, days)` work on testnet with the real USDC SAC (nested token auth)? | Deploy the contract; call `pay` from a script with the customer key (simulate, assemble auth, sign, send); check USDC moved customer → operator and contract balance is 0. Record TTL behavior. | Fix auth assembly in the SDK (no contract change). |
| S3 | How do we get testnet USDC for the demo customer and operator repeatably? | Try the Circle faucet, a DEX swap from Friendbot XLM, or a transfer from a known holder. Record exact steps. | Team test dollar `TMUSDC` via `deploy --test-dollar`: clearly labelled, `isTestDollar: true`; the contract takes the asset at deploy. |
| S4 | Can the one-button demo run reliably on the host? | Deploy a stub app to the chosen host; measure a 6-tx run; test SQLite writes on the disk. | Local demo; still keep `/demo` locally. |

S1 and S2 passed on 2026-12-22, and S3 and S4 passed on the same day. The asset decision is testnet USDC; `TMUSDC` was not used. Details are in `docs/spikes.md`.

**Contract validation:** contract tests pass and one scripted pay → issue → simulator accept runs on testnet.

### 14.2 Open questions checked during spikes

- Exact format of `sample_tokens.json` (field names) and whether the npm package ships the vectors; vendor a copy from the official repo if not.
- Exact `generateStartingCode` output (number or string) and whether it needs padding to 9 digits in the device row.
- Whether the `Meter` waiting period matters for the demo; record its default behaviour.
- Exact Stellar CLI commands for `deploy --test-dollar` (SAC deploy + mint) if S3 uses the fallback.
- Whether `stellar contract verify` supports the deployed WASM.
- Testnet transaction time for 6 txs (for the 60 s hosted demo target).

---

## 15. Future designs (not in the MVP)

- **ST1 Counter-sync token (999).** Built and deployed on testnet on 2026-12-30: `TokenKind::Sync`. Operator only; Active lease; `days == 0`; odd count (Set Time mode); `count` follows the +1/+2 jump; value = 999. No credit change, no status change; stores a record and emits `token_issued`. The SDK provides `generateCounterSyncToken`. The app has a guarded 999 issue action in `/operator` (operator key required; shown only when `supportsCounterSync` is true and the lease is active).
- **ST2 Payment watcher.** A small worker in the app polls `payment_recorded` events (or lease state) for leases with `paid_days > token_days` and issues the token automatically. Handles payments made outside the pay page (for example from a wallet CLI). Note: RPC `queryEvents` is beta; polling `getEvents` from the last seen ledger is the fallback.
- **ST3 Operator portfolio view.** SQL over leases and tokens: USDC collected per lease, days paid vs total, active vs owned, tokens issued, average days per payment. No due dates (the ledger has no clock).
- **ST4 Hardware adapter notes.** A short `docs/hardware.md`: OpenPAYGO documentation links, test vectors, what a firmware team must implement (key, starting code, count parity, 998 handling), and what we did not test. No physical hardware is part of this project.

None of these are claimed in the README unless they pass testnet tests.

---

## 16. Document map

- `PRD.md` — what, who, scope, requirements, claims and limits.
- `ARCHITECTURE.md` — this file.
- `README.md` — overview, run steps, evidence, limits and links.
- `docs/` — interop, security, evidence, operations, hardware adapter, refunds and future work.
