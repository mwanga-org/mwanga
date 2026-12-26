import { NextResponse } from "next/server";
import { ContractCallError } from "@mwanga/sdk";

const MAX_JSON_BODY_BYTES = 8 * 1024;

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly extra: Record<string, unknown>;

  constructor(status: number, code: string, message: string, extra: Record<string, unknown> = {}) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {},
): NextResponse {
  return NextResponse.json({ error: code, message, ...extra }, { status });
}

export function parseLeaseId(raw: string): number {
  if (!/^\d+$/.test(raw)) {
    throw new HttpError(400, "bad_input", "lease id must be a positive integer");
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, "bad_input", "lease id must be a positive integer");
  }
  return id;
}

export function routeError(error: unknown, context: string): NextResponse {
  if (error instanceof HttpError) {
    const headers: Record<string, string> = {};
    const retryAfterS = error.extra.retryAfterS;
    if (typeof retryAfterS === "number" && Number.isFinite(retryAfterS)) {
      headers["retry-after"] = String(Math.max(1, Math.ceil(retryAfterS)));
    }
    return NextResponse.json(
      { error: error.code, message: error.message, ...error.extra },
      { status: error.status, headers },
    );
  }
  if (error instanceof ContractCallError) {
    switch (error.contractError) {
      case "Paused":
        return jsonError(409, "paused", "the contract is paused. Try again later.");
      case "LeaseNotFound":
        return jsonError(404, "not_found", "lease not found.");
      case "LeaseNotActive":
        return jsonError(409, "issue_failed", "the lease is not active.");
      case "NotOperator":
        return jsonError(403, "issue_failed", "the operator key is not the lease operator.");
      case "CreditExceeded":
        return jsonError(409, "credit_too_large", "token days cannot exceed paid days. Refresh and try again.");
      case "NotFullyPaid":
        return jsonError(409, "not_fully_paid", "the ownership token needs full payment first.");
      case "InvalidTokenCount":
        return jsonError(409, "issue_failed", "the token count changed. Refresh and try again.");
      case "InvalidPrice":
      case "InvalidTotalDays":
      case "InvalidStartCount":
      case "InvalidDevice":
      case "InvalidDays":
      case "InvalidToken":
        return jsonError(400, "bad_input", error.message);
      default:
        return jsonError(502, "rpc_error", "the contract call failed. Try again.");
    }
  }
  console.error(`[mwanga] ${context}: ${error instanceof Error ? error.message : "unknown error"}`);
  return jsonError(500, "rpc_error", "server error. Try again.");
}

export async function readJsonBody(request: Request): Promise<unknown> {
  const lengthHeader = request.headers.get("content-length");
  if (lengthHeader && Number(lengthHeader) > MAX_JSON_BODY_BYTES) {
    throw new HttpError(413, "bad_input", "request body is too large");
  }
  let text: string;
  try {
    text = await request.text();
  } catch {
    throw new HttpError(400, "bad_input", "request body must be JSON");
  }
  if (Buffer.byteLength(text, "utf8") > MAX_JSON_BODY_BYTES) {
    throw new HttpError(413, "bad_input", "request body is too large");
  }
  if (!text.trim()) {
    throw new HttpError(400, "bad_input", "request body must be JSON");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "bad_input", "request body must be JSON");
  }
}
