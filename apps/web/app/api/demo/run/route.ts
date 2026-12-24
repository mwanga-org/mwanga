import { NextResponse } from "next/server";
import { startDemoRun } from "@/lib/demo";
import { routeError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(): Promise<NextResponse> {
  try {
    const { runId } = await startDemoRun();
    return NextResponse.json(
      { runId },
      { status: 202, headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return routeError(error, "POST /api/demo/run");
  }
}
