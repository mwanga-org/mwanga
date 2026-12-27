# Wallet Tests

Status: Albedo web wallet tested; browser extension wallet pay not completed. On 2026-12-27 the Freighter test could not run because no Freighter extension is installed on the test machine. The installed LOBSTR extension (`2.2.0`) was tested on 2026-12-27 and is blocked at wallet pairing: it needs the LOBSTR mobile app on a phone to scan a QR code and approve requests (see `docs/evidence.md`).

The pay page uses Stellar Wallets Kit with `defaultModules()`, which wires Freighter
(Varial), xBull, Lobstr, Albedo and Hana. The pay flow was proven with the Albedo web wallet
in a browser. The LOBSTR extension is installed on the test machine, but it is a
phone-approval bridge with no local key. In the 2026-12-27 headless Chromium test, the
connect modal listed LOBSTR as available; selecting it left no wallet connected and showed
`Something went wrong. Try again.`, because the extension was not paired with a phone.

## LOBSTR extension test result (2026-12-27)

- LOBSTR Wallet extension `2.2.0` (`ldiagbjmlmjiieclmdkagofdjcgodjle`), installed in Chrome `Profile 1`, loaded into a fresh temporary headless Chromium profile (`Google Chrome for Testing 156.0.8078.4`, Playwright `1.64.1`).
- `/pay/5`: connect modal listed LOBSTR as installed; selecting it did not connect and showed the error banner `Something went wrong. Try again.`. No payment was made.
- Extension popup: asks to scan a QR code with the LOBSTR mobile app and confirm on the phone. No local key and no import screen were found.
- Blocker: wallet pairing needs the LOBSTR mobile app on a phone. Without it the extension cannot connect or sign.

## Extension wallet test plan

1. Install the Freighter extension (or pair the LOBSTR extension with the LOBSTR mobile app on a phone and select testnet) and use Stellar testnet.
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
