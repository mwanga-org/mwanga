# Hardware Adapter Notes

Status: design start only. No hardware adapter is implemented and no hardware was tested.

The simulator uses the official `openpayg-token-node` `Meter`. A real OpenPAYGO meter
does the same work in firmware. This note maps the simulator calls to firmware calls so a
device integrator can plug in a real meter without changing the contract.

## Interface

`packages/sdk/src/device-adapter.ts` defines `DeviceAdapter`, `DeviceState` and
`DeviceTokenEntry`. The adapter is a design aid. It has no runtime use yet.

| Simulator call | Adapter call | Real firmware action |
|---|---|---|
| `createSimulator(device)` | adapter constructor | Load the 16-byte key, starting code and start count from secure storage. |
| `enterToken(meter, token)` | `adapter.enterToken(token)` | Read the 9-digit keypad code and decode it with the OpenPAYGO algorithm. |
| `simulatorView(meter, result)` | `adapter.state()` | Return days left, last count, PAYGo on/off and the last entry result. |
| waiting period | firmware-side lock | Lock entry for 1 minute after an invalid code, doubling to 512 minutes. |

## Rules for a real adapter

- The device key stays in device secure storage. It is never sent to the server or the chain.
- The adapter returns the same result shape as the simulator: accepted, used (`value = -2`) or
  invalid (`value = null`), plus `paygEnabled`, `lastCount` and `daysLeft`.
- The adapter does not call the contract. Payment and token issue stay on the server and chain.
- The server may store device telemetry (days left, PAYGo state, last count) but never the key.

## Not tested

- No real device, firmware, keypad, display, battery state, real-time clock or radio link.
- No key provisioning, key rotation or secure element.
- No waiting-period persistence across device power cycles.
- No timing or tamper behavior.

A hardware test needs a real meter, a test key and a recorded transaction and token flow. Do
not claim hardware support until that evidence exists.
