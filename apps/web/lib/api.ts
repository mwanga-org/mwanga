import type { SimulatorView } from "@mwanga/sdk/types";

export type TokenKindDto = "days" | "ownership" | "sync";
export type LeaseStatusDto = "active" | "owned" | "cancelled";

export interface LeaseDto {
  id: number;
  operator: string;
  customer: string;
  deviceHash: string;
  pricePerDay7: string;
  totalDays: number;
  paidDays: number;
  tokenDays: number;
  startCount: number;
  lastTokenCount: number;
  tokenSeq: number;
  status: LeaseStatusDto;
  createdAt: number;
}

export interface TokenDto {
  leaseId: number;
  seq: number;
  kind: TokenKindDto;
  value: number;
  count: number;
  token: string;
  issuedAt: number;
}

export interface DevicePublicDto {
  id: string;
  serial: string;
  startingCode: string;
  startCount: number;
  enteredTokens: string[];
}

export interface IssueDecisionDto {
  ok: boolean;
  days: number;
  reason?: string;
}

export interface LeaseLinksDto {
  pay: string;
  simulator: string;
  contract: string;
}

export interface LeaseDetailDto {
  lease: LeaseDto;
  tokens: TokenDto[];
  device: DevicePublicDto | null;
  credit: number;
  canIssueDays: IssueDecisionDto;
  canIssueOwnership: IssueDecisionDto;
  links: LeaseLinksDto;
  networkPassphrase: string;
  rpcUrl: string;
  assetLabel: string;
  assetCode: string;
  assetIsTestDollar: boolean;
}

export interface LeaseListItemDto {
  id: number;
  operator: string;
  customer: string;
  pricePerDay7: string;
  totalDays: number;
  createdAt: number;
  lease: LeaseDto | null;
  tokens: TokenDto[];
  device: DevicePublicDto | null;
  credit: number;
  canIssueDays: IssueDecisionDto;
  canIssueOwnership: IssueDecisionDto;
  links: Pick<LeaseLinksDto, "pay" | "simulator">;
  chainError?: string;
}

export interface PortfolioDto {
  totalLeases: number;
  active: number;
  owned: number;
  cancelled: number;
  paidDays: number;
  totalDays: number;
  unissuedCredit: number;
  unavailable: number;
}

export interface LeaseListResponseDto {
  leases: LeaseListItemDto[];
  portfolio: PortfolioDto;
}

export interface CreateLeaseResponseDto {
  leaseId: number;
  deviceId: string;
  payUrl: string;
  simUrl: string;
}

export interface IssueResponseDto {
  seq: number;
  kind: TokenKindDto;
  value: number;
  days: number;
  count: number;
  token: string;
  txHash: string;
}

export type DisputeStatusDto = "open" | "processing" | "refunded" | "rejected";

export interface DisputeDto {
  id: number;
  leaseId: number;
  customer: string;
  reason: string;
  status: DisputeStatusDto;
  note: string;
  refundAmount7: string;
  refundTxHash: string | null;
  openedAt: number;
  resolvedAt: number | null;
}

export interface DisputeListResponseDto {
  disputes: DisputeDto[];
}

export interface WatcherLastRunDto {
  at: number;
  checked: number;
  maxLeaseId: number | null;
  errors: number;
  lastError: string | null;
}

export type WatcherHealthState = "ok" | "errors" | "stale" | "starting";

export interface WatcherHealthDto {
  ok: boolean;
  state: WatcherHealthState;
  message: string | null;
}

export interface BackupLastRunDto {
  at: number;
  ok: boolean;
  file: string | null;
  bytes: number | null;
  error: string | null;
}

export type BackupHealthState = "ok" | "errors" | "stale" | "starting";

export interface BackupHealthDto {
  ok: boolean;
  state: BackupHealthState;
  message: string | null;
  intervalHours: number;
}

export interface HealthSnapshot {
  ok: boolean;
  hostedDemo: boolean;
  watcher: WatcherLastRunDto | null;
  watcherHealth: WatcherHealthDto | null;
  backup: BackupLastRunDto | null;
  backupHealth: BackupHealthDto | null;
  contract: {
    id: string;
    owner: string | null;
    usdc: string | null;
    paused: boolean | null;
    matchesAsset: boolean;
    error?: string;
  };
  asset: {
    code: string;
    label: string;
    isTestDollar: boolean;
    sac: string;
    decimals: number;
  };
  operator: {
    address: string;
    xlm: string;
    usdc: string;
    xlmOk: boolean;
    error?: string;
  };
  demoCustomer: {
    address: string;
    xlm: string;
    usdc: string;
    canRun: boolean;
    low: boolean;
    error?: string;
  };
  db: { ok: boolean; error?: string };
  lowFunds: boolean;
  errors: string[];
}

export interface PublicHealthSnapshot {
  ok: boolean;
  hostedDemo: boolean;
  watcher: WatcherLastRunDto | null;
  watcherHealth: WatcherHealthDto | null;
  backup: BackupLastRunDto | null;
  backupHealth: BackupHealthDto | null;
  contract: {
    paused: boolean | null;
    matchesAsset: boolean;
    error?: string;
  };
  asset: {
    code: string;
    label: string;
    isTestDollar: boolean;
    decimals: number;
  };
  operator: {
    xlmOk: boolean;
  };
  demoCustomer: {
    canRun: boolean;
    low: boolean;
  };
  db: { ok: boolean };
  lowFunds: boolean;
  errors: string[];
}

export interface DemoStepDto {
  key: string;
  label?: string;
  status: "pending" | "running" | "ok" | "failed";
  txHash?: string;
  token?: string;
  count?: number;
  value?: number;
  days?: number;
  startedAt?: number;
  finishedAt?: number;
  error?: string;
}

export interface DemoRunDto {
  id: number;
  at: number;
  leaseId: number | null;
  status: "running" | "ok" | "failed";
  steps: DemoStepDto[];
  error: string | null;
  durationMs: number | null;
}

export interface DemoRunSummaryDto {
  id: number;
  at: number;
  leaseId: number | null;
  status: "running" | "ok" | "failed";
  error: string | null;
}

export interface TelemetryDto {
  at: number;
  daysLeft: number;
  paygEnabled: boolean;
  lastCount: number;
}

export interface SimulatorStateDto {
  view: SimulatorView;
  enteredTokens: string[];
  lockedMinutes?: number;
  telemetry: TelemetryDto | null;
}

export interface DemoStateDto {
  hostedDemo: boolean;
  cooldownMs: number;
  cooldownRemainingMs: number;
  dailyLimit: number;
  dailyRemaining: number;
  active: boolean;
  run: DemoRunDto | null;
  recent: DemoRunSummaryDto[];
  health: PublicHealthSnapshot;
  simulator: SimulatorStateDto | null;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly data: Record<string, unknown>;

  constructor(status: number, code: string, message: string, data: Record<string, unknown> = {}) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

async function parseBody(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const OPERATOR_KEY_STORAGE = "mwanga-operator-key";

export function getStoredOperatorKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.sessionStorage.getItem(OPERATOR_KEY_STORAGE);
    return value && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

export function setStoredOperatorKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    if (key.trim()) window.sessionStorage.setItem(OPERATOR_KEY_STORAGE, key.trim());
    else window.sessionStorage.removeItem(OPERATOR_KEY_STORAGE);
  } catch {
    // Session storage can be unavailable in private modes.
  }
}

function authHeaders(): Record<string, string> {
  const key = getStoredOperatorKey();
  return key ? { authorization: `Bearer ${key}` } : {};
}

export async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      ...init,
      headers: {
        ...authHeaders(),
        ...(init?.body ? { "content-type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(503, "rpc_error", "Network unavailable. Check your connection and try again.");
  }
  const data = await parseBody(response);
  if (!response.ok) {
    const code = typeof data.error === "string" ? data.error : "request_failed";
    const message =
      typeof data.message === "string" ? data.message : "The request failed. Try again.";
    throw new ApiClientError(response.status, code, message, data);
  }
  return data as T;
}

type PreloadedEntry = { data: unknown; at: number };

const PRELOAD_TTL_MS = 15_000;
const preloaded = new Map<string, PreloadedEntry>();

export function peekPreloadedJson<T>(url: string): T | null {
  const entry = preloaded.get(url);
  if (!entry) return null;
  if (Date.now() - entry.at > PRELOAD_TTL_MS) {
    preloaded.delete(url);
    return null;
  }
  return entry.data as T;
}

function takePreloadedJson<T>(url: string): T | null {
  const data = peekPreloadedJson<T>(url);
  preloaded.delete(url);
  return data;
}

export async function preloadJson(url: string): Promise<void> {
  try {
    const response = await fetch(url, {
      cache: "no-store",
      headers: { accept: "application/json", ...authHeaders() },
    });
    if (!response.ok) return;
    const data: unknown = await response.json();
    preloaded.set(url, { data, at: Date.now() });
  } catch {
    // The page loads its own data if this early request fails.
  }
}

export function getJson<T>(url: string): Promise<T> {
  const cached = takePreloadedJson<T>(url);
  if (cached !== null) return Promise.resolve(cached);
  return requestJson<T>(url, { method: "GET" });
}

export function postJson<T>(url: string, body: unknown = {}): Promise<T> {
  return requestJson<T>(url, { method: "POST", body: JSON.stringify(body) });
}

const CONTRACT_COPY: Record<string, string> = {
  NotOwner: "Only the contract owner can do that.",
  NotOperator: "Only the lease operator can issue tokens.",
  NotCustomer: "Only the lease customer can pay for this lease. Connect the customer wallet.",
  Paused: "The contract is paused. Try again later.",
  LeaseNotFound: "Lease not found.",
  LeaseNotActive: "This lease is not active. No more payments or tokens are accepted.",
  LeaseHasPayments: "This lease already has payments and cannot be cancelled.",
  InvalidDays: "Choose 1, 3 or 7 days.",
  ExceedsLease: "This payment is more days than the lease has left.",
  InvalidTotalDays: "Total days must be between 1 and 365.",
  InvalidPrice: "The price per day is out of range.",
  InvalidStartCount: "The device start count is out of range.",
  InvalidDevice: "The device hash is not valid.",
  CreditExceeded: "Token days cannot exceed paid days.",
  InvalidTokenCount: "The token count changed. Refresh and try again.",
  InvalidToken: "The token is not valid.",
  NotFullyPaid: "The ownership token needs full payment first.",
  MathOverflow: "The amount is too large.",
};

export function contractErrorCopy(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const name = (error as { contractError?: unknown }).contractError;
    if (typeof name === "string" && CONTRACT_COPY[name]) return CONTRACT_COPY[name];
  }
  const message = error instanceof Error ? error.message : "";
  if (/failed to fetch|fetch failed|networkerror|network error/i.test(message)) {
    return "RPC unavailable. Try again.";
  }
  if (error instanceof ApiClientError) return error.message;
  return "The request failed. Try again.";
}

export function describeError(error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  if (typeof error === "object" && error !== null && "contractError" in error) {
    return contractErrorCopy(error);
  }
  if (error instanceof Error) {
    if (/user (rejected|declined|cancelled|canceled)|request (rejected|denied)/i.test(error.message)) {
      return "Wallet request was cancelled.";
    }
    if (/failed to fetch|fetch failed|networkerror|network error/i.test(error.message)) {
      return "RPC unavailable. Try again.";
    }
    if (/timeout|timed out/i.test(error.message)) {
      return "The network is slow. Try again.";
    }
    if (error.message.length > 0 && error.message.length <= 220) return error.message;
  }
  return "Something went wrong. Try again.";
}
