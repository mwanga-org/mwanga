import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { deployment, getDeployment, parseDeployment } from "../addresses";

const raw = JSON.parse(
  readFileSync(new URL("../../../../deployments/testnet.json", import.meta.url), "utf8"),
);

describe("deployment addresses", () => {
  it("loads deployments/testnet.json and its public addresses", () => {
    expect(getDeployment()).toEqual(deployment);
    expect(deployment.network).toBe("testnet");
    expect(deployment.contract).toBe(
      "CCI3MWE2GHLOZIMYKW3ZOO6DZZD2NG2W7IBOODLU6XAOX37FMB4X4UC2",
    );
    expect(deployment.supportsCounterSync).toBe(true);
    expect(deployment.owner).toBe(raw.owner);
    expect(deployment.operator).toBe(raw.operator);
    expect(deployment.demoCustomer).toBe(raw.demoCustomer);
    expect(deployment.asset.sac).toBe(
      "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA",
    );
    expect(deployment.asset.label).toBe("Testnet USDC");
    expect(deployment.asset.isTestDollar).toBe(false);
    expect(deployment.demo).toEqual({
      pricePerDay7: "5000000",
      totalDays: 14,
      startCount: 0,
    });
    expect(deployment.deployedAtLedger).toBe(6520781);
  });

  it("rejects a malformed deployment", () => {
    expect(() => parseDeployment(null)).toThrow();
    expect(() => parseDeployment({ ...raw, network: "mainnet" })).toThrow("testnet");
    expect(() => parseDeployment({ ...raw, contract: "not-a-contract" })).toThrow();
    expect(() => parseDeployment({ ...raw, asset: { ...raw.asset, sac: undefined } })).toThrow();
    expect(() => parseDeployment({ ...raw, demoCustomer: "not-an-address" })).toThrow();
  });
});
