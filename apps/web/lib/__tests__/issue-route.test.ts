import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  supportsCounterSync: true,
  issueLeaseToken: vi.fn(),
  readLeaseWithRetry: vi.fn(),
  verifyPaymentTx: vi.fn(),
}));

vi.mock("next/server", () => ({
  NextResponse: {
    json: (
      body: unknown,
      init?: { status?: number; headers?: Record<string, string> },
    ) => Response.json(body, { status: init?.status ?? 200, headers: init?.headers }),
  },
}));

vi.mock("@/lib/env", () => ({
  getEnv: () => ({
    operatorApiKey: "test-operator-key-1234",
    publicUrl: "http://localhost:3000",
  }),
}));

vi.mock("@/lib/operator", () => ({
  issueLeaseToken: mocks.issueLeaseToken,
  readLeaseWithRetry: mocks.readLeaseWithRetry,
  verifyPaymentTx: mocks.verifyPaymentTx,
}));

vi.mock("@mwanga/sdk", () => {
  class ContractCallError extends Error {}
  return {
    ContractCallError,
    createLeaseClient: () => ({}),
    getDeployment: () => ({ supportsCounterSync: mocks.supportsCounterSync }),
  };
});

import { POST } from "../../app/api/leases/[id]/issue/route";

const OPERATOR_KEY = "test-operator-key-1234";
const context = { params: Promise.resolve({ id: "5" }) };

function request(headers: Record<string, string> = {}) {
  return new Request("http://localhost:3000/api/leases/5/issue", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({ kind: "sync" }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.supportsCounterSync = true;
  mocks.issueLeaseToken.mockResolvedValue({
    seq: 2,
    kind: "sync",
    value: 999,
    days: 0,
    count: 3,
    token: "297109242",
    txHash: "a".repeat(64),
  });
});

describe("POST /api/leases/[id]/issue counter-sync", () => {
  it("rejects sync without the operator key", async () => {
    const response = await POST(request(), context);

    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toBe("unauthorized");
    expect(body.message).toContain("operator access key");
    expect(mocks.issueLeaseToken).not.toHaveBeenCalled();
  });

  it("rejects sync when supportsCounterSync is false", async () => {
    mocks.supportsCounterSync = false;
    const response = await POST(request({ "x-operator-key": OPERATOR_KEY }), context);

    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body.error).toBe("issue_failed");
    expect(body.message).toContain("counter-sync is not supported");
    expect(mocks.issueLeaseToken).not.toHaveBeenCalled();
  });

  it("accepts sync with the operator key when supportsCounterSync is true", async () => {
    const response = await POST(request({ "x-operator-key": OPERATOR_KEY }), context);

    expect(response.status).toBe(200);
    expect(mocks.issueLeaseToken).toHaveBeenCalledWith(5, "sync");
    const body = await response.json();
    expect(body.kind).toBe("sync");
    expect(body.value).toBe(999);
    expect(body.token).toBe("297109242");
  });
});
