# Wallet Tests

Status: Albedo web wallet tested; browser extension wallet not tested yet. On 2026-12-27 the Freighter test could not run because no Freighter extension is installed on the test machine (see `docs/evidence.md`).

The pay page uses Stellar Wallets Kit with `defaultModules()`, which wires Freighter
(Varial), xBull, Lobstr, Albedo and Hana. The pay flow was proven with the Albedo web wallet
in a browser. A browser extension wallet such as Freighter is wired in code but has not
been run with an installed extension.

## Freighter extension test plan

1. Install the Freighter extension and switch it to Stellar testnet.
2. Add a testnet customer account with testnet USDC and a trustline.
3. Create a lease for that customer on `/operator` (or via `POST /api/leases`).
4. Open `/pay/<leaseId>`, connect Freighter, pay 1 day, and approve the transaction.
5. Confirm the page shows the 9-digit token and the transaction link.
6. Open `/simulator/<leaseId>` and enter the token; confirm it is accepted.

## What to record

- Wallet name and version, browser and version.
- Lease id, payment tx hash, token (9 digits), count, and simulator result.
- Any rejection or error message, in plain words.

Blocker: this needs an installed browser extension and a browser profile on the test
machine. It was not possible in the current headless environment. Until it runs, keep the
honest limit in the README.
