import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, requireOperator } from "@/lib/auth";
import { listDisputes, openDispute } from "@/lib/disputes";
import { HttpError, readJsonBody, routeError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const openSchema = z.object({
  leaseId: z.coerce.number().int().positive(),
  reason: z.string().trim().min(3).max(500),
});

function parseLeaseFilter(raw: string): number {
  if (!/^\d+$/.test(raw)) {
    throw new HttpError(400, "bad_input", "lease id must be a positive integer");
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, "bad_input", "lease id must be a positive integer");
  }
  return id;
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    requireOperator(request);
    const rawLeaseId = new URL(request.url).searchParams.get("leaseId");
    const leaseId = rawLeaseId === null ? undefined : parseLeaseFilter(rawLeaseId);
    return NextResponse.json(
      { disputes: listDisputes(leaseId) },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return routeError(error, "GET /api/disputes");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    requireOperator(request);
    const body = await readJsonBody(request);
    const parsed = openSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(
        400,
        "bad_input",
        parsed.error.issues[0]?.message ?? "invalid dispute input",
      );
    }
    const dispute = await openDispute(parsed.data);
    return NextResponse.json(
      { dispute },
      { status: 201, headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return routeError(error, "POST /api/disputes");
  }
}
