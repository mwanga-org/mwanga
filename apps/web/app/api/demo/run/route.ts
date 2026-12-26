import { NextResponse } from "next/server";
import { assertSameOrigin, getClientIp } from "@/lib/auth";
import { startDemoRun } from "@/lib/demo";
import { routeError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const ip = getClientIp(request);
    const { runId } = await startDemoRun(ip);
    return NextResponse.json(
      { runId },
      { status: 202, headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return routeError(error, "POST /api/demo/run");
  }
}
