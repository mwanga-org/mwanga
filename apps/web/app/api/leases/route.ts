import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { StrKey } from "@stellar/stellar-sdk";
import {
  canIssueDays,
  canIssueOwnership,
  createLeaseClient,
  creditOf,
  deviceHash,
  getDeployment,
  isValidPricePerDay7,
  isValidTotalDays,
  startingCodeFor,
} from "@mwanga/sdk";
import { z } from "zod";
import type { LeaseListItemDto } from "@/lib/api";
import { getDeviceByLeaseId, insertLeaseWithDevice, listLeaseRows, updateLeaseSynced } from "@/lib/db";
import { parseDecimalToRaw7 } from "@/lib/format";
import { HttpError, readJsonBody, routeError } from "@/lib/http";
import {
  deviceToPublicDto,
  leaseToDto,
  operatorCreateLease,
  readLeaseWithRetry,
  readTokensWithRetry,
  tokenToDto,
} from "@/lib/operator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  customer: z.string().trim().min(1),
  deviceSerial: z.string().trim().min(1).max(120),
  pricePerDay: z.union([z.string(), z.number()]).transform((value) => String(value)),
  totalDays: z.coerce.number().int(),
});

export async function GET(): Promise<NextResponse> {
  try {
    const rows = listLeaseRows();
    const client = createLeaseClient();
    const leases: LeaseListItemDto[] = await Promise.all(
      rows.map(async (row) => {
        const device = getDeviceByLeaseId(row.id);
        const deviceDto = device ? deviceToPublicDto(device) : null;
        const links = { pay: `/pay/${row.id}`, simulator: `/simulator/${row.id}` };
        try {
          const lease = await readLeaseWithRetry(client, row.id, 2);
          const tokens = await readTokensWithRetry(client, row.id, 2);
          updateLeaseSynced(row.id, Math.floor(Date.now() / 1000));
          return {
            id: row.id,
            operator: row.operator,
            customer: row.customer,
            pricePerDay7: row.price_per_day7,
            totalDays: row.total_days,
            createdAt: row.created_at,
            lease: leaseToDto(lease),
            tokens: tokens.map(tokenToDto),
            device: deviceDto,
            credit: creditOf(lease),
            canIssueDays: canIssueDays(lease),
            canIssueOwnership: canIssueOwnership(lease),
            links,
          };
        } catch {
          return {
            id: row.id,
            operator: row.operator,
            customer: row.customer,
            pricePerDay7: row.price_per_day7,
            totalDays: row.total_days,
            createdAt: row.created_at,
            lease: null,
            tokens: [],
            device: deviceDto,
            credit: 0,
            canIssueDays: { ok: false, days: 0, reason: "rpc_error" },
            canIssueOwnership: { ok: false, days: 0, reason: "rpc_error" },
            links,
            chainError: "chain state unavailable",
          };
        }
      }),
    );
    return NextResponse.json({ leases }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return routeError(error, "GET /api/leases");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await readJsonBody(request);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(
        400,
        "bad_input",
        parsed.error.issues[0]?.message ?? "invalid lease input",
      );
    }
    const { customer, deviceSerial, totalDays } = parsed.data;
    if (!StrKey.isValidEd25519PublicKey(customer)) {
      throw new HttpError(400, "bad_input", "customer must be a valid Stellar public key");
    }
    const pricePerDay7 = parseDecimalToRaw7(parsed.data.pricePerDay);
    if (pricePerDay7 === null) {
      throw new HttpError(400, "bad_input", "price per day must be a decimal amount with up to 7 decimals");
    }
    if (!isValidPricePerDay7(pricePerDay7)) {
      throw new HttpError(400, "bad_input", "price per day is out of range");
    }
    if (!isValidTotalDays(totalDays)) {
      throw new HttpError(400, "bad_input", "total days must be between 1 and 365");
    }
    if (deviceSerial.length === 0) {
      throw new HttpError(400, "bad_input", "device serial is required");
    }

    const deviceId = randomBytes(16).toString("hex");
    const keyHex = randomBytes(16).toString("hex");
    const startingCode = startingCodeFor(keyHex);
    const hash = deviceHash(deviceSerial);
    const created = await operatorCreateLease({
      customer,
      deviceHash: hash,
      pricePerDay7,
      totalDays,
      startCount: 0,
    });
    const createdAt = Math.floor(Date.now() / 1000);
    try {
      insertLeaseWithDevice(
        {
          id: created.leaseId,
          operator: getDeployment().operator,
          customer,
          deviceId,
          pricePerDay7: pricePerDay7.toString(),
          totalDays,
          createdAt,
        },
        {
          id: deviceId,
          serial: deviceSerial,
          keyHex,
          startingCode,
          startCount: 0,
        },
      );
    } catch {
      throw new HttpError(
        500,
        "issue_failed",
        `lease ${created.leaseId} was created on-chain, but the device record could not be saved`,
      );
    }
    return NextResponse.json(
      {
        leaseId: created.leaseId,
        deviceId,
        payUrl: `/pay/${created.leaseId}`,
        simUrl: `/simulator/${created.leaseId}`,
      },
      { status: 201, headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return routeError(error, "POST /api/leases");
  }
}
