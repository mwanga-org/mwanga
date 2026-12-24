import { NextResponse } from "next/server";
import { getDeviceByLeaseId } from "@/lib/db";
import { HttpError, parseLeaseId, routeError } from "@/lib/http";
import { getSimulatorState } from "@/lib/simulator-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext): Promise<NextResponse> {
  try {
    const params = await context.params;
    const leaseId = parseLeaseId(params.id);
    const device = getDeviceByLeaseId(leaseId);
    if (!device) {
      throw new HttpError(404, "not_found", "no simulator device for this lease");
    }
    const state = getSimulatorState(device);
    return NextResponse.json(state, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return routeError(error, "GET /api/leases/[id]/sim");
  }
}
