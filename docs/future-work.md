# Future Work — Design Starts

These items are started as notes or small local code only. None changes the contract, the
token rules, the asset or the mainnet scope. Items with a blocker need a human decision first.

## Counter-sync token (999)

Status: design only. Blocked on a contract change and redeploy.

A real device can drift out of count sync. The OpenPAYGO value `999` (counter sync) fixes
the device count. To add it in Mwanga:

- Add a `Sync` token kind with value `999`, odd count, Set Time mode, operator-only.
- Add a contract check and a `TokenKind::Sync` variant. This changes the contract interface
  and token rule, so it needs a human decision, a new deploy and fresh testnet evidence.
- Add SDK generation through `openpayg-token-node` constants, not a hardcoded number.
- Add tests for parity, count jump and the device Meter accepting the token.

Do not send 999 tokens until the contract and the device support them.

## SMS or offline token delivery

Status: design only. Blocked on a service choice and cost.

Many customers have no data or a feature phone. Options: an SMS gateway, a USSD flow, or a
printed code from the operator. The server already returns the 9-digit token and count. A
delivery layer needs a provider, an API key, a cost cap and consent. Do not add a provider
without approval.

## Refunds and disputes

Status: design only. No on-chain refund path exists and none is planned here.

Off-chain process to document for operators:

1. Customer raises a dispute with the operator (receipt: tx hash, lease id).
2. Operator checks the `pay` transaction and `paid_days` on-chain.
3. Operator may refund testnet USDC by a direct transfer and record the tx.
4. Store a dispute row (lease id, customer, opened at, status, resolution tx) for traceability.
5. No chargeback, escrow or on-chain dispute exists. Say so clearly.

## Localization

Status: design only.

The UI is English. Start by extracting user-facing strings into a dictionary and adding
Swahili, then other local languages. Keep token digits and error codes unchanged. Show the
language switch in the header. Do not machine-translate legal or safety text without review.

## Audit readiness

Status: design only. This is not an audit and makes no audit claim.

`docs/security.md` lists the invariants. Before a third-party audit:

- Map each invariant I1–I12 to a contract test and an `e2e` check.
- List every trusted off-chain step (device keys, token delivery, operator key custody).
- Freeze the contract interface and record the WASM hash.
- Give the auditor the testnet evidence and the threat table.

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
