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
import type { Lease } from "@mwanga/sdk";
import type { LeaseListItemDto, PortfolioDto } from "@/lib/api";
import { assertSameOrigin, operatorHeaderState, requireOperator } from "@/lib/auth";
import {
  getDeviceByLeaseId,
  insertLeaseWithDevice,
  listAllLeaseRows,
  updateLeaseSynced,
} from "@/lib/db";
import type { LeaseRow } from "@/lib/db";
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

const LIST_LIMIT = 50;
const LIST_CACHE_MS = 5_000;
const PORTFOLIO_LIMIT = 500;
const PORTFOLIO_CONCURRENCY = 6;

const createSchema = z.object({
  customer: z.string().trim().min(1),
  deviceSerial: z.string().trim().min(1).max(120),
  pricePerDay: z.union([z.string(), z.number()]).transform((value) => String(value)),
  totalDays: z.coerce.number().int(),
});

type ListCache = { at: number; leases: LeaseListItemDto[]; portfolio: PortfolioDto };
const listCache: { public?: ListCache; operator?: ListCache } = {};

function clearListCache(): void {
  listCache.public = undefined;
  listCache.operator = undefined;
}

async function readLeases(
  rows: LeaseRow[],
  client: ReturnType<typeof createLeaseClient>,
): Promise<Map<number, Lease | null>> {
  const leases = new Map<number, Lease | null>();
  let index = 0;
  const workers = Array.from(
    { length: Math.min(PORTFOLIO_CONCURRENCY, rows.length) },
    async () => {
      while (index < rows.length) {
        const row = rows[index];
        index += 1;
        try {
          leases.set(row.id, await readLeaseWithRetry(client, row.id, 2));
        } catch {
          leases.set(row.id, null);
        }
      }
    },
  );
  await Promise.all(workers);
  return leases;
}

function summarizePortfolio(
  rows: LeaseRow[],
  leases: Map<number, Lease | null>,
): PortfolioDto {
  const portfolio: PortfolioDto = {
    totalLeases: rows.length,
    active: 0,
    owned: 0,
    cancelled: 0,
    paidDays: 0,
    totalDays: 0,
    unissuedCredit: 0,
    unavailable: 0,
  };
  for (const row of rows) {
    const lease = leases.get(row.id) ?? null;
    if (!lease) {
      portfolio.unavailable += 1;
      continue;
    }
    if (lease.status === "active") portfolio.active += 1;
    else if (lease.status === "owned") portfolio.owned += 1;
    else portfolio.cancelled += 1;
    portfolio.paidDays += lease.paidDays;
    portfolio.totalDays += lease.totalDays;
    portfolio.unissuedCredit += creditOf(lease);
  }
  return portfolio;
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const authorized = operatorHeaderState(request) === "ok";
    const cached = authorized ? listCache.operator : listCache.public;
    if (cached && Date.now() - cached.at < LIST_CACHE_MS) {
      return NextResponse.json(
        { leases: cached.leases, portfolio: cached.portfolio },
        { headers: { "cache-control": "no-store" } },
      );
    }
    const allRows = listAllLeaseRows(PORTFOLIO_LIMIT);
    const client = createLeaseClient();
    const leaseById = await readLeases(allRows, client);
    const portfolio = summarizePortfolio(allRows, leaseById);
    const rows = allRows.slice(0, LIST_LIMIT);
    const leases: LeaseListItemDto[] = await Promise.all(
      rows.map(async (row) => {
        const device = authorized ? getDeviceByLeaseId(row.id) : null;
        const deviceDto = device ? deviceToPublicDto(device) : null;
        const links = { pay: `/pay/${row.id}`, simulator: `/simulator/${row.id}` };
        const lease = leaseById.get(row.id) ?? null;
        if (lease) {
          try {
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
            // Fall through to the unavailable item.
          }
        }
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
      }),
    );
    if (authorized) listCache.operator = { at: Date.now(), leases, portfolio };
    else listCache.public = { at: Date.now(), leases, portfolio };
    return NextResponse.json(
      { leases, portfolio },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return routeError(error, "GET /api/leases");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    requireOperator(request);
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
    clearListCache();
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
