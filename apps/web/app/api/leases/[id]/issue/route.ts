import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, parseLeaseId, readJsonBody, routeError } from "@/lib/http";
import { issueLeaseToken } from "@/lib/operator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const issueSchema = z.object({
  kind: z.enum(["days", "ownership"]),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
  try {
    const params = await context.params;
    const leaseId = parseLeaseId(params.id);
    const body = await readJsonBody(request);
    const parsed = issueSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, "bad_input", "kind must be days or ownership");
    }
    const issued = await issueLeaseToken(leaseId, parsed.data.kind);
    return NextResponse.json(issued, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return routeError(error, "POST /api/leases/[id]/issue");
  }
}
