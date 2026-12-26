import { NextResponse } from "next/server";
import { getHealthSnapshot } from "@/lib/health";
import { routeError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  try {
    const snapshot = await getHealthSnapshot();
    return NextResponse.json(snapshot, {
      status: snapshot.ok ? 200 : 503,
      headers: { "cache-control": "no-store" },
    });
  } catch (error) {
    return routeError(error, "GET /api/health");
  }
}
