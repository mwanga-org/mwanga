# Future Work — Design Starts

These items are started as notes or small local code only. None changes the contract, the
token rules, the asset or the mainnet scope. Items with a blocker need a maintainer decision first.

## Counter-sync token (999)

Status: built and deployed on testnet on 2026-12-30. Contract source, SDK and simulator
support it. Local Node/C decoder tests and a fresh testnet 999 flow pass. The app has a
guarded 999 issue action in `/operator` (operator key required; shown only when
`supportsCounterSync` is true and the lease is active).

A real device can drift out of count sync. The OpenPAYGO value `999` (counter sync) fixes
the device count. What is built:

- Contract: `TokenKind::Sync` with value `999`, odd count (Set Time mode), `days == 0`,
  operator-only, Active lease, next count jump `+1` or `+2`. It does not change credit,
  status or USDC; it stores a token record and emits `token_issued`.
- SDK: `generateCounterSyncToken(device, currentCount)` uses `openpayg-token-node`
  constants (`COUNTER_SYNC_VALUE`, `TOKEN_TYPE_SET_TIME`).
- Simulator and decoders: the official Node `Meter` accepts 999 and sets the count in
  both directions. The tested C device example accepts 999 and raises a lower count; it
  does not lower a device count that is ahead. See `docs/hardware-adapter.md`.

The `/operator` console now includes the guarded 999 issue action. The action is hidden
when `supportsCounterSync` is false.

## SMS or offline token delivery

Status: design only. Blocked on a service choice and cost.

Many customers have no data or a feature phone. Options: an SMS gateway, a USSD flow, or a
printed code from the operator. The server already returns the 9-digit token and count. A
delivery layer needs a provider, an API key, a cost cap and consent. Do not add a provider
without maintainer approval.

## Refunds and disputes

Status: operator-led flow built in the app. `/operator` has a Refunds and disputes panel and `/api/disputes` records the dispute row and resolves it with a direct testnet USDC refund or a close without refund. Cap: 20.00 USDC per lease and no more than the lease paid. No on-chain refund path exists and none is planned here.

Still to build if an operator needs it:

1. Multi-operator isolation for dispute rows and operator keys; the app has one server operator.
2. A customer-facing dispute form and independent reconciliation of refund tx hashes.

No chargeback, escrow or on-chain dispute exists. Say so clearly.

## Localization

Status: design only.

The UI is English. Start by extracting user-facing strings into a dictionary and adding
Swahili, then other local languages. Keep token digits and error codes unchanged. Show the
language switch in the header. Do not machine-translate legal or safety text without review.

## Audit readiness

Status: preparation written in `docs/audit-readiness.md`. This is not an audit and makes no audit claim.

The file maps I1–I12 to contract tests and `e2e` checks, lists the frozen contract interface, and records the source and deployed WASM hash (they match). Still open: an independent auditor and a paid scope. Trusted off-chain steps are listed in `docs/security.md`.

## Carbon or energy-credit linkage

Status: design only.

Paid days could map to verified energy use or carbon credits, as arkreen describes. This
needs a measurement method, a verifier and a credit registry. Do not make carbon or impact
claims from lease data alone. Start with a data export (lease id, paid days, device type)
and a clear note that no credit is issued.

## New ideas

- **Device transfer and resale:** the ownership token (998) could mark a device as owned and
  transferable. Needs a device identity and a transfer record off-chain first.
- **Group or shared leases:** several customers pay one device. Needs a share model and new
  contract rules, so it is out of MVP scope.
- **Pay-as-you-go credit scoring:** payment history (paid on time, missed days) could inform
  credit. Needs consent, a model and privacy review. Never sell or share raw data.
- **Insurance or warranty tied to ownership:** the 998 token could anchor a warranty record.
  Needs an insurer partner and off-chain policy data.
- **Public status page:** started at `/status`. It shows public testnet health only.
