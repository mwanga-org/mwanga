# Refunds and Disputes (Off-Chain Process)

Testnet only. Testnet USDC has no value. Refunds are operator-led and off-chain.

## What exists

- The contract has no refund, escrow, chargeback, dispute or clawback function.
  `pay` sends testnet USDC directly from the lease customer to the lease operator. Once a payment confirms, the USDC is in the operator's wallet.
- The operator console has a **Refunds and disputes** panel (operator key
  required) and two operator-only API routes:
  - `GET /api/disputes` and `POST /api/disputes` to list or open a dispute row.
    The server checks the lease on-chain and records the lease operator and
    customer.
  - `POST /api/disputes/[id]/resolve` with `action: "refund"` or `"reject"`.
    A refund is a direct testnet USDC transfer from the operator wallet to the
    lease customer. The server records the transaction hash in the dispute row.
- The dispute record lives in the local SQLite table `disputes` (lease id,
  customer, reason, status, note, refund amount, refund tx hash, opened and
  resolved times). It is not on-chain and not public.
- Caps: one refund cannot exceed the amount paid on the lease, and total
  refunded amount per lease is capped at 20.00 USDC. A lease lock prevents two
  refunds from running at the same time for one lease.
- A refund never changes on-chain `paid_days`, `token_days`, token records or
  lease status. A refund cannot lock the device again.
- Mwanga has no third-party arbitrator and no automated customer-facing
  dispute form. The operator decides and records the decision.
- The operator still decides refunds by its own policy. This document defines
  a clear, repeatable process so a customer and an operator can resolve a problem
  and leave evidence.

## Process

### 1. Open the request

The customer contacts the operator (the contact channel the operator publishes)
and gives:

- lease id
- customer Stellar address
- payment transaction hash (from the wallet or `/pay/[leaseId]`)
- what went wrong: token not shown, wrong days, device did not accept the
  token, duplicate payment, wrong device, or another reason
- the outcome wanted: missing token, day credit, replacement lease or refund

The operator must never ask for a secret key, seed phrase or device key.

### 2. Verify the record

The operator checks public data only:

1. Read the lease on-chain (`get_lease`, token records) or open
   `/customer/[address]`.
2. Read the payment transaction on Stellar Expert or Horizon. Confirm it is a
   successful `pay` call for this contract, this lease and this customer.
3. Compare `paid_days`, `token_days`, `last_token_count` and the token records.
   Check `/operator` or `/status` for watcher errors if a token is missing.
4. Check the device simulator result or the device entry record. The device key
   is not needed for this check.

### 3. Open and resolve the dispute in the operator console

1. Sign in to `/operator` with the operator access key.
2. In **Refunds and disputes**, enter the lease id and the reason, then click
   **Record dispute**. The server reads the lease on-chain and stores the lease
   customer in the dispute row.
3. Choose a resolution:

| Case | Resolution |
|---|---|
| Payment confirmed, token issued, device accepts it | Close without refund. Explain the paid days and token. |
| Payment confirmed, days or ownership token not issued | Operator issues the missing token from `/operator` or lets the watcher run. No money moves. Close the dispute with a note. |
| Payment confirmed, token issued, customer says the device rejects it | Verify the token digits, count, device serial (hash) and start count. If the token is wrong, issue a correction through a new lease; do not edit the old one. |
| Payment confirmed, customer entered a duplicate or wrong number | Reissue only if credit is still untokenised; otherwise explain replay rejection (`value = -2`). |
| Duplicate payment or wrong amount | Enter the agreed amount and click **Refund and close**. The server sends testnet USDC from the operator wallet to the lease customer and records the transaction hash. |
| Device fault or wrong device | Replace the device with a new lease and a new device key. Do not reuse the lease or key. Close the dispute with a note. |
| Goodwill or partial refund | Enter the agreed amount and click **Refund and close**. |

Rules for a refund transfer:

- Send testnet USDC from the operator account to the lease customer address
  only. Do not send from the contract (it holds no funds).
- The server checks that the dispute customer matches the lease customer, that
  the amount is no more than the lease paid, and that prior refunds for the
  lease do not push the total over 20.00 USDC.
- The refund does not change on-chain `paid_days`, `token_days` or token
  records. Say this clearly to the customer. Do not claim the lease was
  reversed.
- If a days or 998 token was already entered, the device may stay active or
  owned. A refund cannot lock the device again. Never promise otherwise.
- Record the refund transaction hash and the date in the dispute note. The API
  stores the hash automatically.

### 4. Record the outcome

- The dispute panel and `disputes` table keep the open and resolved record:
  date opened, date closed, lease id, customer address, reason, decision, note,
  refund amount, refund tx hash and status.
- Keep the payment tx hash and evidence checked in the operator's own ticket
  system or private records.
- Do not put customer personal data on-chain. Do not publish the dispute
  record.

### 5. Reply and close

Tell the customer the decision, the transaction hash for any token or refund,
and the remaining limit. Close the request. Reopen only with new evidence.

## Response policy

The operator should publish its own response time and refund policy. Mwanga
does not set a legal refund right, does not hold funds and cannot force an
operator to refund. For this testnet demo, a request can be opened as a GitHub
issue at https://github.com/mwanga-org/mwanga/issues with no secrets and no
personal data beyond the public testnet addresses and tx hashes.

## Limits

- No escrow, no chargeback, no card or bank reversal, no mobile-money reversal.
- Refunds are operator-led only. There is no customer-facing dispute form and no
  automatic refund without the operator key.
- No on-chain dispute record, vote or arbitration. The dispute row is local
  SQLite only.
- The 20.00 USDC cap and the paid-amount check are app-level controls. They are
  not enforced by the contract and not tested against real money.
- No KYC; an operator cannot prove who is behind a wallet.
- Testnet USDC has no value. This process is for testnet demonstration and
  review.

## What a live service would need (not built)

- Per-operator published refund policy and support channel.
- Multi-operator isolation: one operator key and one dispute table per operator.
  The current app uses one server operator.
- Approval rules for goodwill refunds and independent reconciliation of refund
  tx hashes.
- Optional: a signed off-chain receipt or a public incident page.
