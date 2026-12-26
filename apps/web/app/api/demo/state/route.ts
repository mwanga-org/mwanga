import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/auth";
import { getDemoState } from "@/lib/demo";
import { routeError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const ip = getClientIp(request);
    const state = await getDemoState(ip);
    return NextResponse.json(state, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return routeError(error, "GET /api/demo/state");
  }
}
