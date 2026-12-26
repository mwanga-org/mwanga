import { timingSafeEqual } from "node:crypto";
import { getEnv } from "./env";
import { HttpError } from "./http";

const MAX_IP_LENGTH = 64;

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    // Proxies append the peer address, so the last entry is the one set by the edge.
    const last = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .pop();
    if (last) return last.slice(0, MAX_IP_LENGTH);
  }
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, MAX_IP_LENGTH);
  return "unknown";
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function readOperatorToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (authorization) {
    const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
    if (match?.[1]) return match[1].trim();
  }
  const header = request.headers.get("x-operator-key");
  return header ? header.trim() : null;
}

function notConfigured(): HttpError {
  return new HttpError(
    503,
    "operator_auth_not_configured",
    "operator access key is not configured on this server",
  );
}

/**
 * Returns "ok" when a valid operator key header is present, "missing" when no
 * header is sent, and throws when a header is sent but is invalid or the server
 * has no operator key configured.
 */
export function operatorHeaderState(request: Request): "ok" | "missing" {
  const provided = readOperatorToken(request);
  if (!provided) return "missing";
  const expected = getEnv().operatorApiKey;
  if (!expected) throw notConfigured();
  if (!safeEqual(provided, expected)) {
    throw new HttpError(401, "unauthorized", "operator access key is wrong");
  }
  return "ok";
}

export function requireOperator(request: Request): void {
  const expected = getEnv().operatorApiKey;
  if (!expected) throw notConfigured();
  if (operatorHeaderState(request) !== "ok") {
    throw new HttpError(401, "unauthorized", "operator access key is required");
  }
}

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const allowed = new Set<string>();
  try {
    allowed.add(new URL(getEnv().publicUrl).origin);
  } catch {
    // Ignore an invalid PUBLIC_URL value.
  }
  try {
    allowed.add(new URL(request.url).origin);
  } catch {
    // Ignore an invalid request URL.
  }
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? "https";
  if (host) allowed.add(`${proto}://${host}`);
  if (!allowed.has(origin)) {
    throw new HttpError(403, "bad_origin", "request origin is not allowed");
  }
}
