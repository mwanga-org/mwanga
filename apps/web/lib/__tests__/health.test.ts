import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const deployment = {
    contract: "CTESTCONTRACT",
    operator: "GOPERATOR",
    demoCustomer: "GCUSTOMER",
    horizonUrl: "https://horizon-testnet.stellar.org",
    asset: {
      code: "USDC",
      label: "Testnet USDC",
      isTestDollar: false,
      sac: "CSAC",
      issuer: "GISSUER",
      decimals: 7,
    },
  };
  return {
    deployment,
    checkDbWritable: vi.fn(() => ({ ok: true })),
    getKvValue: vi.fn((): string | null => null),
    getEnv: vi.fn(
      (): {
        operatorSecret?: string;
        demoCustomerSecret?: string;
        hostedDemo: boolean;
      } => ({
        operatorSecret: "test-operator-secret",
        demoCustomerSecret: "test-demo-secret",
        hostedDemo: true,
      }),
    ),
  };
});

vi.mock("../db", () => ({
  checkDbWritable: mocks.checkDbWritable,
  getKvValue: mocks.getKvValue,
  getDeviceByLeaseId: vi.fn(),
  listLeaseRows: vi.fn(() => []),
  setKvValue: vi.fn(),
}));

vi.mock("../env", () => ({ getEnv: mocks.getEnv }));

vi.mock("../operator", () => ({
  issueLeaseToken: vi.fn(),
  readLeaseWithRetry: vi.fn(),
}));

vi.mock("@mwanga/sdk", () => {
  class ContractCallError extends Error {}
  return {
    ContractCallError,
    getDeployment: () => mocks.deployment,
    createLeaseClient: () => ({
      getConfig: async () => ({
        owner: "GOWNER",
        usdc: mocks.deployment.asset.sac,
        paused: false,
      }),
    }),
  };
});

vi.mock("@stellar/stellar-sdk", () => ({
  Horizon: {
    Server: class {
      async loadAccount() {
        return {
          balances: [
            { asset_type: "native", balance: "100.0000000" },
            {
              asset_type: "credit_alphanum4",
              asset_code: mocks.deployment.asset.code,
              asset_issuer: mocks.deployment.asset.issuer,
              balance: "50.0000000",
            },
          ],
        };
      }
    },
  },
}));

import { getHealthSnapshot } from "../health";
import { watcherStaleAfterSeconds } from "../watcher";

const realNow = Math.floor(Date.now() / 1000);
const staleAfter = watcherStaleAfterSeconds();

function ledger(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    at: realNow,
    checked: 10,
    maxLeaseId: 16,
    errors: 0,
    lastError: null,
    ...overrides,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.checkDbWritable.mockReturnValue({ ok: true });
  mocks.getEnv.mockReturnValue({
    operatorSecret: "test-operator-secret",
    demoCustomerSecret: "test-demo-secret",
    hostedDemo: true,
  });
  mocks.getKvValue.mockReturnValue(null);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("health snapshot watcher check", () => {
  it("passes with a fresh clean ledger", async () => {
    mocks.getKvValue.mockReturnValue(ledger());

    const snapshot = await getHealthSnapshot({ fresh: true });

    expect(snapshot.ok).toBe(true);
    expect(snapshot.watcherHealth).toEqual({ ok: true, state: "ok", message: null });
    expect(snapshot.errors).toEqual([]);
  });

  it("fails and reports the watcher when the ledger records errors", async () => {
    mocks.getKvValue.mockReturnValue(ledger({ errors: 2, lastError: "rpc down" }));

    const snapshot = await getHealthSnapshot({ fresh: true });

    expect(snapshot.ok).toBe(false);
    expect(snapshot.watcherHealth).toEqual({
      ok: false,
      state: "errors",
      message: "payment watcher had 2 errors: rpc down",
    });
    expect(snapshot.errors).toContain("payment watcher had 2 errors: rpc down");
  });

  it("stays healthy during startup when the stored ledger is stale", async () => {
    vi.useFakeTimers();
    vi.setSystemTime((realNow + 5) * 1000);
    mocks.getKvValue.mockReturnValue(ledger({ at: realNow - 500 }));

    const snapshot = await getHealthSnapshot({ fresh: true });

    expect(snapshot.ok).toBe(true);
    expect(snapshot.watcherHealth).toEqual({ ok: true, state: "starting", message: null });
    expect(snapshot.errors).toEqual([]);
  });

  it("fails health after startup grace when the ledger is stale", async () => {
    vi.useFakeTimers();
    vi.setSystemTime((realNow + staleAfter + 10) * 1000);
    mocks.getKvValue.mockReturnValue(ledger({ at: realNow - 500 }));

    const snapshot = await getHealthSnapshot({ fresh: true });

    expect(snapshot.ok).toBe(false);
    expect(snapshot.watcherHealth?.ok).toBe(false);
    expect(snapshot.watcherHealth?.state).toBe("stale");
    expect(snapshot.watcherHealth?.message).toContain("stopped updating");
    expect(snapshot.errors.some((error) => error.includes("stopped updating"))).toBe(true);
  });

  it("fails health when no valid ledger exists after startup grace", async () => {
    vi.useFakeTimers();
    vi.setSystemTime((realNow + staleAfter + 10) * 1000);
    mocks.getKvValue.mockReturnValue(null);

    const snapshot = await getHealthSnapshot({ fresh: true });

    expect(snapshot.ok).toBe(false);
    expect(snapshot.watcherHealth).toEqual({
      ok: false,
      state: "stale",
      message: "payment watcher has no valid run record",
    });
  });

  it("reports watcher off when no operator key is configured", async () => {
    vi.useFakeTimers();
    vi.setSystemTime((realNow + staleAfter + 10) * 1000);
    mocks.getEnv.mockReturnValue({
      operatorSecret: undefined,
      demoCustomerSecret: "test-demo-secret",
      hostedDemo: false,
    });

    const snapshot = await getHealthSnapshot({ fresh: true });

    expect(snapshot.ok).toBe(true);
    expect(snapshot.watcherHealth).toBeNull();
    expect(snapshot.errors).toEqual([]);
  });
});
