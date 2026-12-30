# Hardware Path and Adapter Notes

Status: no physical device, firmware, keypad or display was tested. No date or
owner is set for the first real hardware test. The device in the product is
still a server-side simulator that runs the official `openpayg-token-node`
`Meter`. This document includes a test with the official OpenPAYGO C device
implementation (a desktop keypad simulation, not hardware) and the steps for
the first real hardware test.

## What is tested

| Decoder | Source | Test result |
|---|---|---|
| Official Node `Meter` (`openpayg-token-node@1.0.0`) | npm dependency | Used by the simulator. Accepts days and 998 tokens, replay returns `value = -2`. 80/80 official vectors pass. |
| Official Python `openpaygo 0.8.1` | pip package | Cross-check in `docs/interop.md`: Node tokens decode in Python and Python tokens decode in Node. |
| Official C device implementation | `https://github.com/EnAccess/OpenPAYGO-HW` at commit `7982cc76db5feed073cbcd496cb8f520be83789b`, `examples/neutral_example_implentation`, built with `gcc` | Tested on 2026-12-29 with testnet lease #22 tokens and on 2026-12-30 with 999 counter-sync tokens. See below. |

### C device implementation test (2026-12-29)

The neutral C example was built on Linux with its built-in `DEBUG` output. A
temporary copy of `unix_device/device_functions.c` (outside the repository) was
set to the local test lease #22 device key, starting code `959478777` and start
count `0`. The key was read from the local encrypted SQLite row for the test
only and was not printed, logged or committed. The run used:

```bash
printf '*144037791#*133885775#*144037791#' | timeout 2 stdbuf -o0 -e0 ./opaygo.bin
```

Lease #22 tokens are testnet lease tokens: `144037791` (days 14, count 2) and
`133885775` (ownership 998, count 3). Results:

| Entered token | C device result | Meaning |
|---|---|---|
| `144037791` | value `14`, count `2`, max count `2`, 1,209,600 s left (14 days), green LED 2 | Days token accepted in Add Time mode. |
| `133885775` | value `998`, count `3`, max count `3`, green LED 5, time left unchanged | Ownership accepted; PAYGo disabled. |
| `144037791` (replay) | value `-2`, count stays `3` | Replay rejected as used; no days added. |

A second run with the public fixture key (`a29ab82edc5fbbc41ec9530f6dac86b1`,
starting code `123456789`, start count 0) accepted the golden fixture tokens
`016609796` (value 7, count 2), `490583792` (value 3, count 4) and `129635787`
(value 998, count 5), then rejected the replay of `016609796` with `-2`.

What this proves: an independent official C device decoder accepts the same
Mwanga testnet tokens as the Node `Meter` and the simulator.

What this does not prove: no physical hardware, MCU firmware build, keypad,
display, secure key storage, real-time clock, power-loss behavior, waiting
period on hardware, or radio link was tested. The C example is a desktop
device-logic simulation, not hardware. Do not claim hardware support.

## Hardware path (how a real device connects)

1. **Provision the device.** Give the device a 16-byte OpenPAYGO key, a 9-digit
   starting code and a start count (Mwanga uses 0 for new leases). Store the
   key in device secure storage. Mwanga stores only `device_hash` =
   SHA-256(serial) on-chain and keeps the device key off-chain with the
   operator.
2. **Issue the token.** The server uses the official library. Days tokens are
   Add Time (even count); the ownership token is 998 in Set Time (odd count).
   Each count is `last + 1` or `last + 2`. The 9-digit token is zero-padded on
   display. The contract enforces credit, status, parity and count order.
3. **Deliver the token.** The customer reads the 9 digits and enters them on
   the device keypad. A phone app, SMS or Bluetooth link is a delivery option
   for later; Mwanga does not send tokens over SMS or Bluetooth.
4. **Decode on the device.** Use an official OpenPAYGO device implementation
   (the C/C++ neutral example, Arduino sketch or HDK from EnAccess). The device
   checks the token digits, adds or sets days, marks the count as used, rejects
   replay with value `-2`, and applies the waiting period after invalid codes.
   A valid 998 token disables PAYGo for good.
5. **Keep the server in sync.** The lease and token records stay on-chain. The
   payment watcher issues tokens for paid credit, including direct wallet
   payments. If the device missed tokens or drifted out of count sync, the
   deployed contract has a 999 counter-sync path (`TokenKind::Sync`).

## Counter-sync token (999)

Built in the contract source, SDK and simulator, and tested with the
official Node `Meter` and the C device implementation. The current testnet
contract `CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2` was deployed
on 2026-12-30 with `TokenKind::Sync`. `deployments/testnet.json` has
`supportsCounterSync: true`. Fresh testnet 999 evidence is in `docs/evidence.md`.

- **Contract:** `TokenKind::Sync`, value 999, `days == 0`, odd count (Set Time
  mode), next count `last + 1` or `+ 2`, operator only, Active lease. It changes
  only `last_token_count` and `token_seq` and stores a token record. It does not
  change `token_days`, `paid_days` or status.
- **SDK:** `generateCounterSyncToken(device, currentCount)` uses the
  `openpayg-token-node` constants `COUNTER_SYNC_VALUE` and `TOKEN_TYPE_SET_TIME`.
- **Simulator:** the official Node `Meter` accepts 999 and sets its count to the
  token count. It adds no days and does not change PAYGo state. A repeated 999
  token is accepted again and keeps the same count (the official libraries allow
  this for 999).

### C decoder test for 999 (2026-12-30)

Built at commit `7982cc7` with the public fixture key (`a29ab82e...`, starting
code `123456789`). Temporary source copies set the device count to `2` and `10`.
Test tokens were generated with the pinned Node library from device count 4:
`343571788` (value 999, count 5) and then `682637796` (value 7, count 6).

| Device start count | Entered token | C device result | Meaning |
|---|---|---|---|
| 2 (behind the server) | `343571788` | value 999, count 5, max count 5, green LED 3, time unchanged | Count moved to 5. Next token `682637796` accepted: value 7, count 6, max count 6, 604800 s left. |
| 10 (ahead of the server) | `343571788` | value 999, count 5, max count stays 10, green LED 3 | The C example accepts 999 but does not lower a max count that is ahead. Next token `682637796` returns -2. |

Node `Meter` results: at start count 10, `343571788` sets count 5 and
`682637796` is accepted (value 7, count 6). At start count 0, `343571788` sets
count 5 and adds no days. So the simulator can resync a device that is ahead or
behind; the tested C example only raises the count when the device is behind.
That is a limit of the C example, not a hardware result.

## Adapter interface (target)

No hardware adapter module is implemented. This is the shape a real adapter
would use if a physical device is connected to an operator machine:

| Simulator call | Adapter call | Real device action |
|---|---|---|
| `createSimulator(device)` | adapter constructor | Load the 16-byte key, starting code and start count from device secure storage. |
| `enterToken(meter, token)` | `adapter.enterToken(token)` | Send the 9-digit token to the device keypad input (or read it from the keypad). |
| `simulatorView(meter, result)` | `adapter.state()` | Read days left, last count, PAYGo on/off and the last entry result from the device. |

Target result shape for an adapter: `{ result: "accepted" | "used" | "invalid",
value, count, paygEnabled, daysLeft, lastCount }`. The adapter must not call the
contract or receive the device key from the server. Payment and token issue
stay on the server and chain. The key never goes on-chain.

## First hardware test plan (not run; no date or owner set)

No date or owner is set for this test yet. Run it on the local app, not the
hosted app: the device key and the lease must be on the same machine. The
current app cannot import or show a device key, so step 4 is manual.

1. Get one OpenPAYGO-compatible device with a documented key provisioning
   method and a test key. Record model and firmware version.
2. Prepare the local app. Set the testnet keys in `.env`, including
   `OPERATOR_SECRET`, `DEMO_CUSTOMER_SECRET` and `OPERATOR_API_KEY`. Run
   `npm ci`, then `npm run fund`, then `npm run doctor`. Start the local app.
3. Create a fresh testnet lease for a testnet customer: new device serial,
   `0.50` testnet USDC per day, 14 days, start count 0. The app creates a random
   device key for the lease. Record the lease id, `device_hash` and
   `create_lease` tx hash. Do not pay yet.
4. Match the device key to the lease before any payment. Pick one option:
   - **Option A:** Read the device key and starting code from the local device
     row, then set the same key, starting code and start count 0 on the physical
     device. Run
     `npm run device-match -- --lease <id> --out /tmp/mwanga-device-<id>.json`.
     The helper writes the key, starting code and start count to a new mode-600
     JSON file outside the repo. It prints the file path and starting code, not
     the key. Provision the device from that file, then delete it.
   - **Option B:** If the device keeps its own test key, put the 32-hex key in a
     mode-600 file outside the repo with no extra text, then run
     `npm run device-match -- --lease <id> --device-key-file /path/to/device-key.txt`.
     The helper derives the starting code, checks the lease is active with no
     payment, token or entered-token activity and start count 0, makes an
     encrypted local backup, and updates the local device row with the
     encrypted key, matching starting code and start count 0. It does not print
     the key.

   Confirm the app and device use the same key, starting code and start count.
   The helper never accepts a key as a command-line argument and refuses files
   inside the repo. Never put the key in chat, docs, logs or the repository.
5. Run `npm run fund` if needed. Pay 7 days (`3.50` testnet USDC) on
   `/pay/[leaseId]` or via a wallet. Confirm the days token has value 7 and
   count 2. If the payment watcher did not issue it, issue it on `/operator`.
   Record the payment and issue tx hashes and token digits.
6. Enter the token on the physical keypad. Confirm the device accepts it and
   shows about 7 days and count 2. Record the display or output.
7. Pay the remaining 7 days. Confirm the days token has value 7 and count 4.
   Enter it; confirm about 14 days and count 4.
8. Issue the 998 ownership token (count 5) when the lease is `Owned`. Enter it;
   confirm PAYGo is disabled and the device stays on.
9. Re-enter the first token. Confirm the device rejects it as used, adds no days
   and keeps count 5.
10. If supported, power-cycle the device and confirm count, days and PAYGo state
    persist. If not supported, write "not tested".
11. Record device model, firmware, date, lease id, `device_hash`, all six tx
    hashes, token digits, counts and the observed device display/output in
    `docs/evidence.md`. Do not record the key or serial. Update the hardware
    status only after this evidence exists.

### Stop conditions

- Stop before payment if the key, starting code or start count does not match
  between the app and the device.
- Stop if a payment does not confirm, or a token value or count is not as
  expected: days tokens use value 7 and counts 2 then 4; ownership uses value
  998 and count 5.
- Stop if the device rejects a valid token, shows the wrong days or count, or
  adds days on replay. Check the key, starting code and count.
- Send a 999 counter-sync token only to fix a device count drift. The deployed contract accepts it as a sync token.
- If any step fails or is skipped, record that result and do not claim hardware
  support.

## Rules for a real adapter

- The device key stays in device secure storage. It is never sent to the server
  or the chain.
- The adapter returns the same result shape as the simulator: accepted, used
  (`value = -2`) or invalid (`value = null`), plus `paygEnabled`, `lastCount`
  and `daysLeft`.
- The adapter does not call the contract. Payment and token issue stay on the
  server and chain.
- A real device test needs a real meter, a test key and a recorded transaction
  and token flow. Do not claim hardware support until that evidence exists.

## Not tested

- No real device, firmware, keypad, display, battery state, real-time clock or
  radio link.
- No key provisioning, key rotation or secure element.
- No waiting-period persistence across device power cycles.
- No timing or tamper behavior.
