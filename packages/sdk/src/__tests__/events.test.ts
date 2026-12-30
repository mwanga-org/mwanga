import { describe, expect, it } from "vitest";
import { Address, nativeToScVal, xdr } from "@stellar/stellar-sdk";
import { deployment } from "../addresses";
import { decodeLeaseEvents, type LeaseEventRecord } from "../events";

const operator = deployment.operator;
const customer = deployment.demoCustomer;
const deviceHashHex = "4ce23a057b55fb2cec063c3c676e4d126ee8b8c0196d6e36855c7290b0f81f62";

function mapVal(entries: Record<string, xdr.ScVal>): xdr.ScVal {
  return xdr.ScVal.scvMap(
    Object.entries(entries).map(
      ([key, val]) => new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(key), val }),
    ),
  );
}

function addressVal(address: string): xdr.ScVal {
  return new Address(address).toScVal();
}

function record(
  name: string,
  value: xdr.ScVal,
  options: Partial<LeaseEventRecord> = {},
): LeaseEventRecord {
  return {
    topic: [xdr.ScVal.scvSymbol(name)],
    value,
    contractId: deployment.contract,
    txHash: "tx-hash",
    ledger: 6392344,
    ...options,
  };
}

describe("lease event decoder", () => {
  it("decodes all six lease event types with camelCase fields", () => {
    const records: LeaseEventRecord[] = [
      record(
        "lease_created",
        mapVal({
          lease_id: nativeToScVal(1n, { type: "u64" }),
          operator: addressVal(operator),
          customer: addressVal(customer),
          device_hash: nativeToScVal(Buffer.from(deviceHashHex, "hex"), { type: "bytes" }),
          price_per_day7: nativeToScVal(5_000_000n, { type: "i128" }),
          total_days: nativeToScVal(14, { type: "u32" }),
          start_count: nativeToScVal(0, { type: "u32" }),
        }),
        { txHash: "create-tx", ledger: 6392344 },
      ),
      record(
        "payment_recorded",
        mapVal({
          lease_id: nativeToScVal(1n, { type: "u64" }),
          customer: addressVal(customer),
          days: nativeToScVal(7, { type: "u32" }),
          amount7: nativeToScVal(35_000_000n, { type: "i128" }),
          paid_days: nativeToScVal(7, { type: "u32" }),
        }),
        { txHash: "pay-tx", ledger: 6392345 },
      ),
      record(
        "token_issued",
        mapVal({
          lease_id: nativeToScVal(1n, { type: "u64" }),
          seq: nativeToScVal(1, { type: "u32" }),
          kind: xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Days")]),
          value: nativeToScVal(7, { type: "u32" }),
          count: nativeToScVal(2, { type: "u32" }),
          token: nativeToScVal(16_609_796, { type: "u32" }),
        }),
        { txHash: "issue-tx", ledger: 6392346 },
      ),
      record(
        "lease_owned",
        mapVal({
          lease_id: nativeToScVal(1n, { type: "u64" }),
          seq: nativeToScVal(3, { type: "u32" }),
          count: nativeToScVal(5, { type: "u32" }),
          token: nativeToScVal(524_430_881, { type: "u32" }),
        }),
        { txHash: "own-tx", ledger: 6392350 },
      ),
      record(
        "lease_cancelled",
        mapVal({ lease_id: nativeToScVal(2n, { type: "u64" }) }),
      ),
      record("paused_changed", mapVal({ paused: nativeToScVal(true, { type: "bool" }) })),
    ];

    const events = decodeLeaseEvents(records);
    expect(events).toHaveLength(6);
    expect(events[0]).toEqual({
      type: "lease_created",
      txHash: "create-tx",
      ledger: 6392344,
      leaseId: 1,
      operator,
      customer,
      deviceHash: deviceHashHex,
      pricePerDay7: 5_000_000n,
      totalDays: 14,
      startCount: 0,
    });
    expect(events[1]).toEqual({
      type: "payment_recorded",
      txHash: "pay-tx",
      ledger: 6392345,
      leaseId: 1,
      customer,
      days: 7,
      amount7: 35_000_000n,
      paidDays: 7,
    });
    expect(events[2]).toEqual({
      type: "token_issued",
      txHash: "issue-tx",
      ledger: 6392346,
      leaseId: 1,
      seq: 1,
      kind: "days",
      value: 7,
      count: 2,
      token: "016609796",
    });
    expect(events[3]).toEqual({
      type: "lease_owned",
      txHash: "own-tx",
      ledger: 6392350,
      leaseId: 1,
      seq: 3,
      count: 5,
      token: "524430881",
    });
    expect(events[4]).toMatchObject({ type: "lease_cancelled", leaseId: 2 });
    expect(events[5]).toMatchObject({ type: "paused_changed", paused: true });
  });

  it("decodes a sync token event", () => {
    const records: LeaseEventRecord[] = [
      record(
        "token_issued",
        mapVal({
          lease_id: nativeToScVal(1n, { type: "u64" }),
          seq: nativeToScVal(2, { type: "u32" }),
          kind: xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Sync")]),
          value: nativeToScVal(999, { type: "u32" }),
          count: nativeToScVal(3, { type: "u32" }),
          token: nativeToScVal(74_712_788, { type: "u32" }),
        }),
      ),
    ];
    expect(decodeLeaseEvents(records)).toEqual([
      {
        type: "token_issued",
        txHash: "tx-hash",
        ledger: 6392344,
        leaseId: 1,
        seq: 2,
        kind: "sync",
        value: 999,
        count: 3,
        token: "074712788",
      },
    ]);
  });

  it("filters other contracts and ignores unknown event names", () => {
    const records: LeaseEventRecord[] = [
      record(
        "token_issued",
        mapVal({
          lease_id: nativeToScVal(1n, { type: "u64" }),
          seq: nativeToScVal(2, { type: "u32" }),
          kind: xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Ownership")]),
          value: nativeToScVal(998, { type: "u32" }),
          count: nativeToScVal(5, { type: "u32" }),
          token: nativeToScVal(129_635_787, { type: "u32" }),
        }),
        { contractId: "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA" },
      ),
      record("unknown_event", mapVal({})),
      record(
        "token_issued",
        mapVal({
          lease_id: nativeToScVal(1n, { type: "u64" }),
          seq: nativeToScVal(3, { type: "u32" }),
          kind: xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Ownership")]),
          value: nativeToScVal(998, { type: "u32" }),
          count: nativeToScVal(5, { type: "u32" }),
          token: nativeToScVal(129_635_787, { type: "u32" }),
        }),
        { contractId: undefined },
      ),
    ];
    const events = decodeLeaseEvents(records);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      type: "token_issued",
      kind: "ownership",
      value: 998,
      count: 5,
      token: "129635787",
    });
  });
});
