import { NextResponse } from "next/server";
import {
  canIssueDays,
  canIssueOwnership,
  createLeaseClient,
  creditOf,
  getDeployment,
} from "@mwanga/sdk";
import type { LeaseDetailDto } from "@/lib/api";
import { getDeviceByLeaseId, updateLeaseSynced } from "@/lib/db";
import { stellarExpertContract } from "@/lib/format";
import { parseLeaseId, routeError } from "@/lib/http";
import {
  deviceToPublicDto,
  leaseToDto,
  readLeaseWithRetry,
  readTokensWithRetry,
  tokenToDto,
} from "@/lib/operator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext): Promise<NextResponse> {
  try {
    const params = await context.params;
    const leaseId = parseLeaseId(params.id);
    const deployment = getDeployment();
    const client = createLeaseClient();
    const lease = await readLeaseWithRetry(client, leaseId);
    const tokens = await readTokensWithRetry(client, leaseId);
    const device = getDeviceByLeaseId(leaseId);
    updateLeaseSynced(leaseId, Math.floor(Date.now() / 1000));
    const detail: LeaseDetailDto = {
      lease: leaseToDto(lease),
      tokens: tokens.map(tokenToDto),
      device: device ? deviceToPublicDto(device) : null,
      credit: creditOf(lease),
      canIssueDays: canIssueDays(lease),
      canIssueOwnership: canIssueOwnership(lease),
      links: {
        pay: `/pay/${leaseId}`,
        simulator: `/simulator/${leaseId}`,
        contract: stellarExpertContract(deployment.contract),
      },
      networkPassphrase: deployment.networkPassphrase,
      rpcUrl: deployment.rpcUrl,
      assetLabel: deployment.asset.label,
      assetCode: deployment.asset.code,
      assetIsTestDollar: deployment.asset.isTestDollar,
    };
    return NextResponse.json(detail, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return routeError(error, "GET /api/leases/[id]");
  }
}
