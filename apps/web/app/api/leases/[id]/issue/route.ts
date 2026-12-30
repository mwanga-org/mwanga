import { NextResponse } from "next/server";
import { createLeaseClient, getDeployment } from "@mwanga/sdk";
import { z } from "zod";
import { assertSameOrigin, operatorHeaderState } from "@/lib/auth";
import { HttpError, parseLeaseId, readJsonBody, routeError } from "@/lib/http";
import { issueLeaseToken, readLeaseWithRetry, verifyPaymentTx } from "@/lib/operator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const issueSchema = z.object({
  kind: z.enum(["days", "ownership", "sync"]),
  paymentTxHash: z.string().regex(/^[0-9a-fA-F]{64}$/).optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const params = await context.params;
    const leaseId = parseLeaseId(params.id);
    const body = await readJsonBody(request);
    const parsed = issueSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, "bad_input", "kind must be days, ownership or sync");
    }

    const headerState = operatorHeaderState(request);
    if (parsed.data.kind === "sync" && headerState !== "ok") {
      throw new HttpError(401, "unauthorized", "operator access key is required for counter-sync");
    }
    if (parsed.data.kind === "sync" && !getDeployment().supportsCounterSync) {
      throw new HttpError(409, "issue_failed", "counter-sync is not supported by this contract");
    }

    if (headerState === "missing") {
      const txHash = parsed.data.paymentTxHash?.toLowerCase();
      if (!txHash) {
        throw new HttpError(
          401,
          "unauthorized",
          "operator access key or payment transaction hash is required",
        );
      }
      const lease = await readLeaseWithRetry(createLeaseClient(), leaseId, 2);
      const ok = await verifyPaymentTx(txHash, leaseId, lease.customer);
      if (!ok) {
        throw new HttpError(403, "unauthorized", "payment transaction does not match this lease");
      }
    }

    const issued = await issueLeaseToken(leaseId, parsed.data.kind);
    return NextResponse.json(issued, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return routeError(error, "POST /api/leases/[id]/issue");
  }
}
