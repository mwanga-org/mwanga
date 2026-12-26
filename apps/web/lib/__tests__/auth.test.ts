import { describe, expect, it, beforeAll, vi } from "vitest";

let auth: typeof import("../auth");

beforeAll(async () => {
  process.env.PUBLIC_URL = "http://localhost:3000";
  process.env.OPERATOR_API_KEY = "0123456789abcdef0123";
  vi.resetModules();
  auth = await import("../auth");
});

describe("auth", () => {
  it("uses the last x-forwarded-for entry", () => {
    const request = new Request("http://localhost:3000", {
      headers: { "x-forwarded-for": "1.1.1.1, 2.2.2.2" },
    });
    expect(auth.getClientIp(request)).toBe("2.2.2.2");
  });

  it("falls back to x-real-ip", () => {
    const request = new Request("http://localhost:3000", {
      headers: { "x-real-ip": "3.3.3.3" },
    });
    expect(auth.getClientIp(request)).toBe("3.3.3.3");
  });

  it("returns unknown when no IP header exists", () => {
    const request = new Request("http://localhost:3000");
    expect(auth.getClientIp(request)).toBe("unknown");
  });

  it("reads a bearer token", () => {
    const request = new Request("http://localhost:3000", {
      headers: { authorization: "Bearer secret-token" },
    });
    expect(auth.readOperatorToken(request)).toBe("secret-token");
  });

  it("reads the x-operator-key header", () => {
    const request = new Request("http://localhost:3000", {
      headers: { "x-operator-key": "header-token" },
    });
    expect(auth.readOperatorToken(request)).toBe("header-token");
  });

  it("returns missing when no operator token is sent", () => {
    const request = new Request("http://localhost:3000");
    expect(auth.operatorHeaderState(request)).toBe("missing");
  });

  it("returns ok for a valid operator token", () => {
    const request = new Request("http://localhost:3000", {
      headers: { "x-operator-key": "0123456789abcdef0123" },
    });
    expect(auth.operatorHeaderState(request)).toBe("ok");
  });

  it("throws for an invalid operator token", () => {
    const request = new Request("http://localhost:3000", {
      headers: { "x-operator-key": "wrong-token-0123456789" },
    });
    expect(() => auth.operatorHeaderState(request)).toThrow();
  });

  it("requireOperator throws when no token is sent", () => {
    const request = new Request("http://localhost:3000");
    expect(() => auth.requireOperator(request)).toThrow();
  });

  it("requireOperator accepts a valid token", () => {
    const request = new Request("http://localhost:3000", {
      headers: { "x-operator-key": "0123456789abcdef0123" },
    });
    expect(() => auth.requireOperator(request)).not.toThrow();
  });

  it("allows a request with no origin", () => {
    const request = new Request("http://localhost:3000/api/test");
    expect(() => auth.assertSameOrigin(request)).not.toThrow();
  });

  it("allows the configured origin", () => {
    const request = new Request("http://localhost:3000/api/test", {
      headers: { origin: "http://localhost:3000" },
    });
    expect(() => auth.assertSameOrigin(request)).not.toThrow();
  });

  it("rejects an unknown origin", () => {
    const request = new Request("http://localhost:3000/api/test", {
      headers: { origin: "https://evil.example" },
    });
    expect(() => auth.assertSameOrigin(request)).toThrow();
  });

  it("throws when the server has no operator key configured", async () => {
    delete process.env.OPERATOR_API_KEY;
    vi.resetModules();
    const noKeyAuth = await import("../auth");
    const request = new Request("http://localhost:3000", {
      headers: { "x-operator-key": "0123456789abcdef0123" },
    });
    expect(() => noKeyAuth.operatorHeaderState(request)).toThrow();
    process.env.OPERATOR_API_KEY = "0123456789abcdef0123";
  });
});