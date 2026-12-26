import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, getClientIp } from "@/lib/auth";
import { getDeviceByLeaseId } from "@/lib/db";
import { HttpError, parseLeaseId, readJsonBody, routeError } from "@/lib/http";
import { checkRateLimit } from "@/lib/rate-limit";
import { enterSimulatorToken } from "@/lib/simulator-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const enterSchema = z.object({
  token: z.string().regex(/^\d{9}$/),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const ip = getClientIp(request);
    checkRateLimit(`sim-enter:${ip}`, 60, 60_000);
    const params = await context.params;
    const leaseId = parseLeaseId(params.id);
    const body = await readJsonBody(request);
    const parsed = enterSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, "bad_input", "token must be exactly 9 digits");
    }
    const device = getDeviceByLeaseId(leaseId);
    if (!device) {
      throw new HttpError(404, "not_found", "no simulator device for this lease");
    }
    const state = enterSimulatorToken(device.id, parsed.data.token);
    return NextResponse.json(state, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return routeError(error, "POST /api/leases/[id]/sim/enter");
  }
}
