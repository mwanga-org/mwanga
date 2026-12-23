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
        deviceHash: "4ce23a057b55fb2cec063c3c676e4d126ee8b8c0196d6e36855c7290b0f81f62",
        pricePerDay7: 5_000_000n,
        totalDays: 14,
        paidDays: 14,
        tokenDays: 14,
        startCount: 0,
        lastTokenCount: 5,
        tokenSeq: 3,
        status: "owned",
        createdAt: 1_797_985_377,
      });
      expect(evidence).toContain(lease.deviceHash);

      const tokens = await retry(() => client.listTokens(1));
      expect(tokens.map(({ kind, value, count, token }) => ({ kind, value, count, token }))).toEqual([
        { kind: "days", value: 7, count: 2, token: "261836890" },
        { kind: "days", value: 7, count: 4, token: "944564890" },
        { kind: "ownership", value: 998, count: 5, token: "524430881" },
      ]);
      for (const row of tokens) {
        expect(evidence).toContain(row.token);
      }
      for (const hash of [
        "d17961b2a86ec45f2fb2df1e079ae65afb29218d757b510942cd2f035b4a0862",
        "d8b8b24e30b377201debb46b3ff774052ee9ae13f6b1c23189839fe238074e3e",
        "5bc68de8a3a90ca9576bc56774123e29d23eead5ffcf7a880fd646342ee49add",
        "698774f26225e6916924e6f2b02b1cec4b4b45625cebbb5abe01b0642b254ed4",
        "364b241029d6bc4802bf4c7a6d40e112c354610db081dbedbf55e2aa785b5ac0",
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
        token: "261836890",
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
        contractError: "LeaseNotActive",
        code: 6,
      });
    },
    120_000,
  );
});
