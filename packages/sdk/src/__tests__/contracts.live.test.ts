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
        deviceHash: "cfe4159c04e80f50cd7cfed8fae179976c4d3677ebfa44202cb6da0b85f24997",
        pricePerDay7: 5_000_000n,
        totalDays: 14,
        paidDays: 14,
        tokenDays: 14,
        startCount: 0,
        lastTokenCount: 5,
        tokenSeq: 3,
        status: "owned",
        createdAt: 1_798_306_095,
      });
      expect(evidence).toContain(lease.deviceHash);

      const tokens = await retry(() => client.listTokens(1));
      expect(tokens.map(({ kind, value, count, token }) => ({ kind, value, count, token }))).toEqual([
        { kind: "days", value: 7, count: 2, token: "291592805" },
        { kind: "days", value: 7, count: 4, token: "914790805" },
        { kind: "ownership", value: 998, count: 5, token: "662812796" },
      ]);
      for (const row of tokens) {
        expect(evidence).toContain(row.token);
      }
      for (const hash of [
        "e1fcfae62b72afcc675de1f97b56ae6e028ccde8f771350dc82ac747e9be6f73",
        "03abec64fa2d7b6f0567c878b9e9ef5ffe2e4acd84a1d35d4bd0ddbd422b1c0f",
        "32886c3a3a29508dabc45a6040a341c5f30776f80d22ef2648549b2da8411154",
        "7260b7cf2136d7a00475021635085f7a8ef1dc3cea46738add5e45a774204918",
        "301926150f4496e7df972b26dfe34ce682312393588b52c5f3ffa7dcace41137",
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
        token: "291592805",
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
