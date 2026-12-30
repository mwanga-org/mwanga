# Audit Readiness

**Not an audit. No independent audit has been done.** This file prepares the
material a third-party auditor needs. It maps the I1–I12 invariants to contract
tests and testnet `e2e` checks, freezes the contract interface, and records the
WASM hash.

## Status

- Independent audit: not done, no auditor engaged.
- Network: Stellar testnet only. No mainnet deployment.
- Contract: `CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2` (`contracts/lease`).
- Testnet asset: USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
- The deployed contract and current source both include `TokenKind::Sync` (999). `deployments/testnet.json` has `supportsCounterSync: true`. The app has a guarded 999 issue action in `/operator` that needs the operator key and appears only when `supportsCounterSync` is true and the lease is active.

## Frozen contract interface

The interface below is read from the deployed contract with
`stellar contract info interface --id <contract> --network testnet`. It matches
the deployed contract and the current source.

Constructor:
- `__constructor(owner: Address, usdc: Address)`

Writes:
- `set_paused(paused: bool) -> Result<(), Error>`
- `create_lease(operator: Address, customer: Address, device_hash: BytesN<32>, price_per_day7: i128, total_days: u32, start_count: u32) -> Result<u64, Error>`
- `pay(customer: Address, lease_id: u64, days: u32) -> Result<i128, Error>`
- `issue_token(operator: Address, lease_id: u64, kind: TokenKind, days: u32, count: u32, token: u32) -> Result<u32, Error>`
- `cancel_lease(operator: Address, lease_id: u64) -> Result<(), Error>`

Views:
- `get_config() -> Config`
- `get_lease(lease_id: u64) -> Result<Lease, Error>`
- `get_token(lease_id: u64, seq: u32) -> Result<TokenRecord, Error>`
- `list_tokens(lease_id: u64) -> Result<Vec<TokenRecord>, Error>`
- `list_operator_leases(operator: Address) -> Vec<u64>`
- `list_customer_leases(customer: Address) -> Vec<u64>`
- `lease_count() -> u64`

Types: `Config { owner, usdc, paused }`, `Lease` (13 fields), `TokenRecord`
(7 fields), `Status { Active, Owned, Cancelled }`, `TokenKind { Days, Ownership, Sync }`.

Errors: `NotOwner` (1), `NotOperator` (2), `NotCustomer` (3), `Paused` (4),
`LeaseNotFound` (5), `LeaseNotActive` (6), `LeaseHasPayments` (7), `InvalidDays`
(8), `ExceedsLease` (9), `InvalidTotalDays` (10), `InvalidPrice` (11),
`InvalidStartCount` (12), `InvalidDevice` (13), `CreditExceeded` (14),
`InvalidTokenCount` (15), `InvalidToken` (16), `NotFullyPaid` (17),
`MathOverflow` (18).

Events: `lease_created`, `payment_recorded`, `token_issued`, `lease_owned`,
`lease_cancelled`, `paused_changed`.

Freeze rule: any change to a function name or signature, a type field, an error
code or an event field is an interface change. It needs a new contract deploy,
fresh testnet evidence and an update to this file. The current source matches
the deployed interface, including `TokenKind::Sync` (999).

## Frozen WASM

- Deployed contract: `CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2`
- Deployed WASM fetched with `stellar contract fetch --id CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2 --network testnet`:
  SHA-256 `c476e00a38d66fbc440da658dc664b2ada779a84daaff87def28a09fd9b174b7`
- Current source build artifact: `contracts/target/wasm32v1-none/release/mwanga_lease.wasm`
- Current source build SHA-256 (2026-12-30, includes `TokenKind::Sync`): `c476e00a38d66fbc440da658dc664b2ada779a84daaff87def28a09fd9b174b7`
- The deployed hash matches the current source build hash. Build toolchain:
  Stellar CLI `30.0.1`, `contracts/rust-toolchain.toml`.
- `stellar contract verify` is not supported by Stellar CLI `30.0.1`, so the
  deployed hash match against the fetched deployed WASM is the check used. No
  source-verification claim is made.

## Invariant to test map

Contract tests are in `contracts/lease/src/test.rs` (28 tests). The testnet
flow is `scripts/e2e.ts`; negative checks there are simulation-only and spend no
fees unless stated. `e2e` does not cover the 999 sync path; a fresh testnet 999
flow on lease #1 is recorded in `docs/evidence.md`.

| # | Invariant | Contract tests | `e2e` check |
|---|---|---|---|
| I1 | Contract holds no USDC; only `pay` moves USDC from customer to operator. | `pay_moves_usdc_directly_and_updates_state`, `demo_flow_invariant_and_zero_contract_balance`, `constructor_initializes_config_and_empty_views` (no deposit/withdraw in interface) | Contract USDC balance is checked `0` before, after each payment and at the end (`assertContractZeroBalance`). Operator and customer deltas are +7.00 / −7.00. |
| I2 | Only the lease customer can pay. | `pay_requires_customer_auth_and_equality`, `pay_accepts_all_days_1_to_7_and_rejects_other_days` | Negative: wrong customer pay (operator as source) returns `NotCustomer`. |
| I3 | Only the lease operator can issue tokens or cancel. | `issue_token_requires_operator_auth_and_equality`, `create_lease_requires_operator_auth`, `cancel_lease_rules_and_auth`, `owner_cannot_pay_issue_or_cancel_other_leases` | Negative: wrong operator `issue_token` (customer as source) returns `NotOperator`. |
| I4 | `token_days <= paid_days <= total_days` always. | `pay_rejects_exceeding_lease_without_moving_funds`, `issue_days_token_rejects_credit_exceeded_without_state_change`, `demo_flow_invariant_and_zero_contract_balance`, `issue_days_token_updates_credit_and_records` | Negative: ownership token before full payment returns `NotFullyPaid`; overpay after full payment returns `ExceedsLease`. Final lease has `token_days 14 = paid_days 14 = total_days 14`. |
| I5 | Days count even, ownership and sync count odd, next count is `last + 1` or `+ 2`. | `issue_days_token_validates_range_parity_count_and_token_value`, `counter_sequences_from_start_0_1_2`, `rules_helpers_validate_bounds_parity_and_overflow`, `issue_sync_token_fixes_count_without_changing_credit`, `issue_sync_token_requires_zero_days_and_odd_next_count` | Negative: days count `+ 3` returns `InvalidTokenCount`. Fresh testnet 999 flow in `docs/evidence.md` checks sync count 3 after days count 2, no credit change, next days count 4 accepted, and sync `days = 1` returns `InvalidDays` in simulation. |
| I6 | Ownership (998) is issued at most once, only at full payment, and ends the lease. | `issue_ownership_token_requires_full_payment_and_days_zero`, `issue_ownership_token_marks_lease_owned_and_blocks_later_actions` | Ownership issue sets `status Owned`, `value 998`, count odd; the official Meter sets `paygEnabled = false`. After Owned, `pay` and `issue_token` return `LeaseNotActive`. |
| I7 | Owned or Cancelled lease accepts no payment or token. | `pay_rejects_paused_cancelled_and_owned_leases`, `issue_token_rejects_paused_and_inactive_leases`, `issue_ownership_token_marks_lease_owned_and_blocks_later_actions` | Negative: pay and issue after Owned return `LeaseNotActive`; pay after cancel returns `LeaseNotActive`. |
| I8 | A cancelled lease has no payments. | `cancel_lease_rules_and_auth` | Negative: cancel after one payment returns `LeaseHasPayments`. A fresh unpaid lease cancels to `Cancelled`. |
| I9 | Token records are append-only and numbered 1, 2, 3, … | `issue_days_token_updates_credit_and_records`, `issue_ownership_token_marks_lease_owned_and_blocks_later_actions`, `views_return_not_found_for_unknown_lease_and_empty_lists` | `e2e` checks `token_seq` and `get_token` records for seq 1, 2 and 3, and `list_tokens` length 3. |
| I10 | Admin (owner) cannot move funds, issue tokens or change a lease; only pause. | `pause_blocks_writes_but_not_cancel_or_views_and_requires_owner_auth`, `owner_cannot_pay_issue_or_cancel_other_leases` | No owner fund or token function exists in the interface. `set_paused` requires owner auth. |
| I11 | No device key is ever on-chain. | `create_lease_stores_lease_indexes_and_event`, `create_lease_validates_inputs_and_boundaries` (only `device_hash: BytesN<32>` is stored) | `e2e` creates the lease with `deviceHash = SHA-256(serial)`; the device key is not printed or stored in evidence. |
| I12 | A paused contract accepts no new lease, payment or token; cancel and views still work. | `pay_rejects_paused_cancelled_and_owned_leases`, `issue_token_rejects_paused_and_inactive_leases`, `pause_blocks_writes_but_not_cancel_or_views_and_requires_owner_auth`, `cancel_lease_allowed_while_paused` | Pause is covered by contract tests. `e2e` checks `config.paused` is false on testnet before it runs; no testnet pause is done in `e2e`. |

## Other checks an auditor should see

- `npm test`: 71 offline tests pass (1 live read-only test skipped by default)
  and 28 contract tests.
- `npm run e2e`: full testnet flow, replay rejection and simulation-only
  negative checks. Evidence lands in `docs/evidence.md`.
- `npm run verify-tokens`: 80 official OpenPAYGO vectors, lifecycle and golden
  fixtures.
- Trust table, threat notes and key handling: `docs/security.md`.
- Token-digit trust boundary: the contract does not verify token digits. The
  operator is trusted to generate and deliver valid tokens; the device checks
  the digits (`docs/interop.md`).

## Still needed for a real audit

- An independent auditor and a paid scope.
- A mainnet deployment decision and real-asset scope. Not planned in this repo.
- Key custody outside the app (KMS or HSM), because the current demo uses
  testnet keys in host environment variables and app-encrypted device keys.
