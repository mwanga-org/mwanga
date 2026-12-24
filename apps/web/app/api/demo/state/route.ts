import { NextResponse } from "next/server";
import { getDemoState } from "@/lib/demo";
import { routeError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  try {
    const state = await getDemoState();
    return NextResponse.json(state, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return routeError(error, "GET /api/demo/state");
  }
}
