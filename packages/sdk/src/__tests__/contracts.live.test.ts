import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ContractCallError,
  createLeaseClient,
  deviceHash,
  getDeployment,
} from "../index";

const live = process.env.MWANGA_LIVE_TESTNET === "1";

async function retry<T>(fn: () => Promise<T>, attempts = 4): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      if (error instanceof ContractCallError) throw error;
      lastError = error;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
  }
  throw lastError;
}

describe.skipIf(!live)("live mwanga-lease deployment (Step 2 evidence)", () => {
  it(
    "reads the deployed contract and matches docs/evidence.md and deployments/testnet.json",
    async () => {
      const deployment = getDeployment();
      const evidence = readFileSync(
        new URL("../../../../docs/evidence.md", import.meta.url),
        "utf8",
      );
      expect(evidence).toContain(deployment.contract);

      const client = createLeaseClient();
      const config = await retry(() => client.getConfig());
      expect(config).toEqual({
        owner: deployment.owner,
        usdc: deployment.asset.sac,
        paused: false,
      });

      expect(await retry(() => client.leaseCount())).toBeGreaterThanOrEqual(1);

      const lease = await retry(() => client.getLease(1));
      expect(lease).toEqual({
        id: 1,
        operator: deployment.operator,
        customer: deployment.demoCustomer,
        deviceHash: "4d4ffa83ed818f215011cc81215f4372044669887d0afd2f5a0b854fe869266a",
        pricePerDay7: 5_000_000n,
        totalDays: 14,
        paidDays: 14,
        tokenDays: 14,
        startCount: 0,
        lastTokenCount: 4,
        tokenSeq: 3,
        status: "active",
        createdAt: 1_798_627_717,
      });
      expect(evidence).toContain(lease.deviceHash);

      const tokens = await retry(() => client.listTokens(1));
      expect(tokens.map(({ kind, value, count, token }) => ({ kind, value, count, token }))).toEqual([
        { kind: "days", value: 7, count: 2, token: "430993250" },
        { kind: "sync", value: 999, count: 3, token: "297109242" },
        { kind: "days", value: 7, count: 4, token: "285988250" },
      ]);
      for (const row of tokens) {
        expect(evidence).toContain(row.token);
      }
      for (const hash of [
        "22e583c409da9d64f000084de2e4c0b7e9d94e89f06dc47c2e79441498026d13",
        "37ac123d90304f9d4572574d09858be8c74a3745546d3e300af71ba903ca0d55",
        "8287a6f5b630b365d55706fd9e7d2bd1832e20ca6b575ca411dc3a21baf71a40",
        "69724bad3a27c553bc572607ba8386ac36c0ae254888934a096fd0b1efe7a2b4",
        "7d4effe4b0ce2bda4e227111fd2ab19d65d80b3591ef87fa5c614f0cdd3befa2",
        "f0103c52aa340e7c7e91023d172cdf7f2436faee8a10ba97f56c4f5ba57dc00e",
      ]) {
        expect(evidence).toContain(hash);
      }

      const firstToken = await retry(() => client.getToken(1, 1));
      expect(firstToken).toMatchObject({
        leaseId: 1,
        seq: 1,
        kind: "days",
        value: 7,
        count: 2,
        token: "430993250",
      });
      const syncToken = await retry(() => client.getToken(1, 2));
      expect(syncToken).toMatchObject({
        leaseId: 1,
        seq: 2,
        kind: "sync",
        value: 999,
        count: 3,
        token: "297109242",
      });
      expect(await retry(() => client.listOperatorLeases(deployment.operator))).toContain(1);
      expect(await retry(() => client.listCustomerLeases(deployment.demoCustomer))).toContain(1);

      await expect(retry(() => client.getLease(999999))).rejects.toMatchObject({
        contractError: "LeaseNotFound",
        code: 5,
      });

      // Simulation-only write checks: no transaction is signed or sent.
      const simulatedCreate = await retry(() =>
        client.createLease(deployment.operator, {
          customer: deployment.demoCustomer,
          deviceHash: deviceHash("MWANGA-LIVE-SIM-ONLY"),
          pricePerDay7: 5_000_000n,
          totalDays: 14,
          startCount: 0,
        }),
      );
      expect(simulatedCreate.operations).toHaveLength(1);

      await expect(retry(() => client.pay(deployment.demoCustomer, 1, 1))).rejects.toMatchObject({
        contractError: "ExceedsLease",
        code: 9,
      });
    },
    120_000,
  );
});
