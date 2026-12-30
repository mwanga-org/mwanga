import rawDeployment from "../../../deployments/testnet.json";
import type { Deployment } from "./types";

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Deployment is missing ${field}`);
  }
  return value;
}

function requireNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Deployment is missing ${field}`);
  }
  return value;
}

export function parseDeployment(raw: unknown): Deployment {
  if (!raw || typeof raw !== "object") {
    throw new Error("Deployment must be an object");
  }
  const value = raw as Record<string, unknown>;
  const asset = value.asset as Record<string, unknown> | undefined;
  const demo = value.demo as Record<string, unknown> | undefined;
  if (!asset || typeof asset !== "object") {
    throw new Error("Deployment is missing asset");
  }
  if (!demo || typeof demo !== "object") {
    throw new Error("Deployment is missing demo");
  }
  const contract = requireString(value.contract, "contract");
  const owner = requireString(value.owner, "owner");
  const operator = requireString(value.operator, "operator");
  const demoCustomer = requireString(value.demoCustomer, "demoCustomer");
  const sac = requireString(asset.sac, "asset.sac");
  if (!contract.startsWith("C")) throw new Error("Deployment contract must be a contract ID");
  if (!sac.startsWith("C")) throw new Error("Deployment asset.sac must be a contract ID");
  for (const [field, address] of [
    ["owner", owner],
    ["operator", operator],
    ["demoCustomer", demoCustomer],
  ] as const) {
    if (!address.startsWith("G")) {
      throw new Error(`Deployment ${field} must be a public key`);
    }
  }
  const network = value.network;
  if (network !== "testnet") {
    throw new Error("Deployment network must be testnet");
  }
  return {
    network,
    networkPassphrase: requireString(value.networkPassphrase, "networkPassphrase"),
    rpcUrl: requireString(value.rpcUrl, "rpcUrl"),
    horizonUrl: requireString(value.horizonUrl, "horizonUrl"),
    contract,
    supportsCounterSync: value.supportsCounterSync === true,
    owner,
    operator,
    demoCustomer,
    asset: {
      code: requireString(asset.code, "asset.code"),
      issuer: requireString(asset.issuer, "asset.issuer"),
      sac,
      decimals: requireNumber(asset.decimals, "asset.decimals"),
      label: requireString(asset.label, "asset.label"),
      isTestDollar: Boolean(asset.isTestDollar),
    },
    demo: {
      pricePerDay7: requireString(demo.pricePerDay7, "demo.pricePerDay7"),
      totalDays: requireNumber(demo.totalDays, "demo.totalDays"),
      startCount: requireNumber(demo.startCount, "demo.startCount"),
    },
    deployedAtLedger: requireNumber(value.deployedAtLedger, "deployedAtLedger"),
    notes: typeof value.notes === "string" ? value.notes : undefined,
  };
}

export const deployment: Deployment = parseDeployment(rawDeployment);

export function getDeployment(): Deployment {
  return deployment;
}
