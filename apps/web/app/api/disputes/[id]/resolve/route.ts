import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, requireOperator } from "@/lib/auth";
import { resolveDispute } from "@/lib/disputes";
import { parseDecimalToRaw7 } from "@/lib/format";
import { HttpError, readJsonBody, routeError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const resolveSchema = z.object({
  action: z.enum(["refund", "reject"]),
  amount: z.union([z.string(), z.number()]).optional(),
  note: z.string().max(500).optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

function parseDisputeId(raw: string): number {
  if (!/^\d+$/.test(raw)) {
    throw new HttpError(400, "bad_input", "dispute id must be a positive integer");
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, "bad_input", "dispute id must be a positive integer");
  }
  return id;
}

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    requireOperator(request);
    const params = await context.params;
    const id = parseDisputeId(params.id);
    const body = await readJsonBody(request);
    const parsed = resolveSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(
        400,
        "bad_input",
        parsed.error.issues[0]?.message ?? "invalid resolution input",
      );
    }
    let amount7: bigint | undefined;
    if (parsed.data.action === "refund") {
      if (parsed.data.amount === undefined) {
        throw new HttpError(400, "bad_input", "refund amount is required");
      }
      const result = parseDecimalToRaw7(String(parsed.data.amount));
      if (result === null || result <= 0n) {
        throw new HttpError(
          400,
          "bad_input",
          "refund amount must be a decimal amount with up to 7 decimals",
        );
      }
      amount7 = result;
    }
    const dispute = await resolveDispute({
      id,
      action: parsed.data.action,
      amount7,
      note: parsed.data.note,
    });
    return NextResponse.json({ dispute }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return routeError(error, "POST /api/disputes/[id]/resolve");
  }
}
