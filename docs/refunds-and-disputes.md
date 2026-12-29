# Refunds and Disputes (Off-Chain Process)

Testnet only. Testnet USDC has no value. This is an operator runbook, not a
built-in feature.

## What exists

- The contract has no refund, escrow, chargeback, dispute or clawback function.
  `pay` sends testnet USDC directly from the lease customer to the lease
  operator. Once a payment confirms, the USDC is in the operator's wallet.
- Mwanga has no automated refund flow, no dispute form and no third-party
  arbitrator. No on-chain record of a refund or dispute exists.
- The operator decides refunds by its own policy. This document defines a
  clear, repeatable process so a customer and an operator can resolve a problem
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

### 3. Choose a resolution

| Case | Resolution |
|---|---|
| Payment confirmed, token issued, device accepts it | Explain the paid days and token. No refund. |
| Payment confirmed, days or ownership token not issued | Operator issues the missing token from `/operator` or lets the watcher run. No money moves. |
| Payment confirmed, token issued, customer says the device rejects it | Verify the token digits, count, device serial (hash) and start count. If the token is wrong, issue a correction through a new lease; do not edit the old one. |
| Payment confirmed, customer entered a duplicate or wrong number | Reissue only if credit is still untokenised; otherwise explain replay rejection (`value = -2`). |
| Duplicate payment or wrong amount | Operator may refund the agreed amount with a direct testnet USDC transfer to the customer address from the operator wallet. |
| Device fault or wrong device | Replace the device with a new lease and a new device key. Do not reuse the lease or key. |
| Goodwill or partial refund | Operator makes a direct testnet USDC transfer and records the transaction hash. |

Rules for a refund transfer:

- Send testnet USDC from the operator account to the lease customer address
  only. Do not send from the contract (it holds no funds).
- The refund does not change on-chain `paid_days`, `token_days` or token
  records. Say this clearly to the customer. Do not claim the lease was
  reversed.
- If a days or 998 token was already entered, the device may stay active or
  owned. A refund cannot lock the device again. Never promise otherwise.
- Record the refund transaction hash and the date.

### 4. Record the outcome

Keep an off-chain incident note with:

- date opened and date closed
- lease id, customer address, payment tx hash
- reason and evidence checked
- decision
- missing-token tx hash or refund tx hash, or both
- who decided

Store the note in the operator's own ticket system or private records. Do not
put customer personal data on-chain. Do not publish it.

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
- No automated refund or dispute API.
- No on-chain dispute record, vote or arbitration.
- No KYC; an operator cannot prove who is behind a wallet.
- Testnet USDC has no value. This process is for testnet demonstration and
  review.

## What a live service would need (not built)

- Per-operator published refund policy and support channel.
- A dispute row (lease id, customer, opened at, status, resolution tx) in the
  operator database for traceability.
- A cap and approval rule for goodwill refunds; operator wallet balance checks.
- Optional: a signed off-chain receipt or a public incident page.
