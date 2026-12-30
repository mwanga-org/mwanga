import {
  Address,
  BASE_FEE,
  Contract,
  Horizon,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import type { Transaction } from "@stellar/stellar-sdk";
import { getDeployment } from "./addresses";
import type {
  Config,
  ContractErrorName,
  Lease,
  Status,
  TokenKind,
  TokenRecord,
} from "./types";

export const CONTRACT_ERROR_NAMES: Record<number, ContractErrorName> = {
  1: "NotOwner",
  2: "NotOperator",
  3: "NotCustomer",
  4: "Paused",
  5: "LeaseNotFound",
  6: "LeaseNotActive",
  7: "LeaseHasPayments",
  8: "InvalidDays",
  9: "ExceedsLease",
  10: "InvalidTotalDays",
  11: "InvalidPrice",
  12: "InvalidStartCount",
  13: "InvalidDevice",
  14: "CreditExceeded",
  15: "InvalidTokenCount",
  16: "InvalidToken",
  17: "NotFullyPaid",
  18: "MathOverflow",
};

export class ContractCallError extends Error {
  readonly code: number;
  readonly contractError: ContractErrorName | "UnknownContractError";
  readonly method: string;

  constructor(
    method: string,
    code: number,
    contractError: ContractErrorName | "UnknownContractError",
    message?: string,
  ) {
    super(message ?? `${method} failed with ${contractError}`);
    this.name = "ContractCallError";
    this.method = method;
    this.code = code;
    this.contractError = contractError;
  }
}

function parseContractError(method: string, simulationError: string): ContractCallError {
  const match = /Error\(Contract,\s*#(\d+)\)/.exec(simulationError);
  if (match) {
    const code = Number(match[1]);
    const name = CONTRACT_ERROR_NAMES[code];
    if (name) return new ContractCallError(method, code, name);
    return new ContractCallError(method, code, "UnknownContractError", `${method} failed with contract error #${code}`);
  }
  return new ContractCallError(method, 0, "UnknownContractError", `${method} simulation failed`);
}

export interface LeaseClientConfig {
  deployment?: ReturnType<typeof getDeployment>;
  contractId?: string;
  rpcUrl?: string;
  horizonUrl?: string;
  networkPassphrase?: string;
}

export interface CreateLeaseParams {
  customer: string;
  deviceHash: Uint8Array | string;
  pricePerDay7: bigint;
  totalDays: number;
  startCount?: number;
}

export interface IssueTokenParams {
  kind: TokenKind;
  days: number;
  count: number;
  token: number | string;
}

type Raw = Record<string, unknown>;

const u32 = (value: number) => nativeToScVal(value, { type: "u32" });
const u64 = (value: number) => nativeToScVal(BigInt(value), { type: "u64" });
const i128 = (value: bigint) => nativeToScVal(value, { type: "i128" });
const address = (value: string) => new Address(value).toScVal();
const enumValue = (name: string) => xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(name)]);

function toNumber(value: unknown, field: string): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) {
    return Number(value.trim());
  }
  throw new Error(`Invalid ${field} from contract`);
}

function toBigInt(value: unknown, field: string): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number" && Number.isInteger(value)) return BigInt(value);
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) {
    return BigInt(value.trim());
  }
  throw new Error(`Invalid ${field} from contract`);
}

function bytesToHex(value: unknown): string {
  if (typeof value === "string" && /^[0-9a-fA-F]{64}$/.test(value)) {
    return value.toLowerCase();
  }
  if (Array.isArray(value) || value instanceof Uint8Array) {
    return Array.from(value as ArrayLike<number>)
      .map((byte) => Number(byte).toString(16).padStart(2, "0"))
      .join("");
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Raw)
      .filter(([key]) => /^\d+$/.test(key))
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([, byte]) => Number(byte));
    if (entries.length === 32) {
      return entries.map((byte) => byte.toString(16).padStart(2, "0")).join("");
    }
  }
  throw new Error("Invalid device hash from contract");
}

function bytesToScVal(value: Uint8Array | string): xdr.ScVal {
  let bytes: Uint8Array;
  if (typeof value === "string") {
    if (!/^[0-9a-fA-F]{64}$/.test(value)) {
      throw new Error("deviceHash must be 32 bytes of hex");
    }
    bytes = Uint8Array.from(
      value.match(/../g)!.map((pair) => Number.parseInt(pair, 16)),
    );
  } else {
    if (value.length !== 32) throw new Error("deviceHash must be 32 bytes");
    bytes = value;
  }
  return nativeToScVal(Buffer.from(bytes), { type: "bytes" });
}

function enumName(value: unknown): string {
  if (Array.isArray(value) && value.length > 0) return String(value[0]);
  return String(value);
}

function decodeStatus(value: unknown): Status {
  const name = enumName(value).toLowerCase();
  if (name === "active" || name === "owned" || name === "cancelled") return name;
  throw new Error("Invalid lease status from contract");
}

function decodeTokenKind(value: unknown): TokenKind {
  const name = enumName(value).toLowerCase();
  if (name === "days" || name === "ownership" || name === "sync") return name;
  throw new Error("Invalid token kind from contract");
}

function decodeConfig(raw: Raw): Config {
  return {
    owner: String(raw.owner),
    usdc: String(raw.usdc),
    paused: Boolean(raw.paused),
  };
}

function decodeLease(raw: Raw): Lease {
  return {
    id: toNumber(raw.id, "id"),
    operator: String(raw.operator),
    customer: String(raw.customer),
    deviceHash: bytesToHex(raw.device_hash),
    pricePerDay7: toBigInt(raw.price_per_day7, "price_per_day7"),
    totalDays: toNumber(raw.total_days, "total_days"),
    paidDays: toNumber(raw.paid_days, "paid_days"),
    tokenDays: toNumber(raw.token_days, "token_days"),
    startCount: toNumber(raw.start_count, "start_count"),
    lastTokenCount: toNumber(raw.last_token_count, "last_token_count"),
    tokenSeq: toNumber(raw.token_seq, "token_seq"),
    status: decodeStatus(raw.status),
    createdAt: toNumber(raw.created_at, "created_at"),
  };
}

function decodeTokenRecord(raw: Raw): TokenRecord {
  return {
    leaseId: toNumber(raw.lease_id, "lease_id"),
    seq: toNumber(raw.seq, "seq"),
    kind: decodeTokenKind(raw.kind),
    value: toNumber(raw.value, "value"),
    count: toNumber(raw.count, "count"),
    token: String(toNumber(raw.token, "token")).padStart(9, "0"),
    issuedAt: toNumber(raw.issued_at, "issued_at"),
  };
}

export class MwangaLeaseClient {
  readonly deployment: ReturnType<typeof getDeployment>;
  readonly contractId: string;
  readonly networkPassphrase: string;
  private readonly contract: Contract;
  private readonly server: rpc.Server;
  private readonly horizon: Horizon.Server;
  private readonly defaultViewSource: string;
  private readonly timeoutSeconds = 180;

  constructor(config: LeaseClientConfig = {}) {
    this.deployment = config.deployment ?? getDeployment();
    this.contractId = config.contractId ?? this.deployment.contract;
    this.networkPassphrase = config.networkPassphrase ?? this.deployment.networkPassphrase;
    this.contract = new Contract(this.contractId);
    this.server = new rpc.Server(config.rpcUrl ?? this.deployment.rpcUrl);
    this.horizon = new Horizon.Server(config.horizonUrl ?? this.deployment.horizonUrl);
    this.defaultViewSource = this.deployment.operator;
  }

  private async simulate(
    source: string,
    method: string,
    args: xdr.ScVal[],
  ): Promise<{ retval?: unknown; sim: rpc.Api.SimulateTransactionSuccessResponse }> {
    const account = await this.horizon.loadAccount(source);
    const tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(this.contract.call(method, ...args))
      .setTimeout(this.timeoutSeconds)
      .build();
    const sim = await this.server.simulateTransaction(tx);
    if (rpc.Api.isSimulationError(sim)) {
      throw parseContractError(method, sim.error);
    }
    return {
      sim,
      retval: sim.result?.retval ? scValToNative(sim.result.retval) : undefined,
    };
  }

  private async buildTransaction(
    source: string,
    method: string,
    args: xdr.ScVal[],
  ): Promise<Transaction> {
    const account = await this.horizon.loadAccount(source);
    const tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(this.contract.call(method, ...args))
      .setTimeout(this.timeoutSeconds)
      .build();
    const sim = await this.server.simulateTransaction(tx);
    if (rpc.Api.isSimulationError(sim)) {
      throw parseContractError(method, sim.error);
    }
    // Testnet can require a slightly higher resource fee at execution.
    const minResourceFee = BigInt(sim.minResourceFee);
    sim.transactionData.setResourceFee(minResourceFee + minResourceFee / 2n + 100_000n);
    return rpc.assembleTransaction(tx, sim).build();
  }

  private async view<T>(
    method: string,
    args: xdr.ScVal[],
    source?: string,
  ): Promise<T> {
    const { retval } = await this.simulate(
      source ?? this.defaultViewSource,
      method,
      args,
    );
    return retval as T;
  }

  async createLease(source: string, params: CreateLeaseParams): Promise<Transaction> {
    const startCount = params.startCount ?? 0;
    return this.buildTransaction(source, "create_lease", [
      address(source),
      address(params.customer),
      bytesToScVal(params.deviceHash),
      i128(params.pricePerDay7),
      u32(params.totalDays),
      u32(startCount),
    ]);
  }

  async cancelLease(source: string, leaseId: number): Promise<Transaction> {
    return this.buildTransaction(source, "cancel_lease", [
      address(source),
      u64(leaseId),
    ]);
  }

  async pay(source: string, leaseId: number, days: number): Promise<Transaction> {
    return this.buildTransaction(source, "pay", [
      address(source),
      u64(leaseId),
      u32(days),
    ]);
  }

  async issueToken(
    source: string,
    leaseId: number,
    params: IssueTokenParams,
  ): Promise<Transaction> {
    const tokenNumber = typeof params.token === "string" ? Number(params.token) : params.token;
    if (!Number.isInteger(tokenNumber) || tokenNumber < 0 || tokenNumber > 999_999_999) {
      throw new Error("Token must be an integer between 0 and 999999999");
    }
    const kindName =
      params.kind === "days" ? "Days" : params.kind === "ownership" ? "Ownership" : "Sync";
    return this.buildTransaction(source, "issue_token", [
      address(source),
      u64(leaseId),
      enumValue(kindName),
      u32(params.days),
      u32(params.count),
      u32(tokenNumber),
    ]);
  }

  async getConfig(source?: string): Promise<Config> {
    const raw = await this.view<Raw>("get_config", [], source);
    return decodeConfig(raw);
  }

  async getLease(leaseId: number, source?: string): Promise<Lease> {
    const raw = await this.view<Raw>("get_lease", [u64(leaseId)], source);
    return decodeLease(raw);
  }

  async getToken(leaseId: number, seq: number, source?: string): Promise<TokenRecord> {
    const raw = await this.view<Raw>("get_token", [u64(leaseId), u32(seq)], source);
    return decodeTokenRecord(raw);
  }

  async listTokens(leaseId: number, source?: string): Promise<TokenRecord[]> {
    const raw = await this.view<Raw[]>("list_tokens", [u64(leaseId)], source);
    return raw.map(decodeTokenRecord);
  }

  async listOperatorLeases(operator: string, source?: string): Promise<number[]> {
    const raw = await this.view<unknown[]>(
      "list_operator_leases",
      [address(operator)],
      source,
    );
    return raw.map((value) => toNumber(value, "lease id"));
  }

  async listCustomerLeases(customer: string, source?: string): Promise<number[]> {
    const raw = await this.view<unknown[]>(
      "list_customer_leases",
      [address(customer)],
      source,
    );
    return raw.map((value) => toNumber(value, "lease id"));
  }

  async leaseCount(source?: string): Promise<number> {
    const raw = await this.view<unknown>("lease_count", [], source);
    return toNumber(raw, "lease count");
  }
}

export function createLeaseClient(config: LeaseClientConfig = {}): MwangaLeaseClient {
  return new MwangaLeaseClient(config);
}

let defaultClient: MwangaLeaseClient | null = null;

export function getDefaultLeaseClient(): MwangaLeaseClient {
  if (!defaultClient) defaultClient = new MwangaLeaseClient();
  return defaultClient;
}

export const createLease = (source: string, params: CreateLeaseParams): Promise<Transaction> =>
  getDefaultLeaseClient().createLease(source, params);

export const cancelLease = (source: string, leaseId: number): Promise<Transaction> =>
  getDefaultLeaseClient().cancelLease(source, leaseId);

export const pay = (source: string, leaseId: number, days: number): Promise<Transaction> =>
  getDefaultLeaseClient().pay(source, leaseId, days);

export const issueToken = (
  source: string,
  leaseId: number,
  params: IssueTokenParams,
): Promise<Transaction> => getDefaultLeaseClient().issueToken(source, leaseId, params);

export const getConfig = (source?: string): Promise<Config> =>
  getDefaultLeaseClient().getConfig(source);

export const getLease = (leaseId: number, source?: string): Promise<Lease> =>
  getDefaultLeaseClient().getLease(leaseId, source);

export const getToken = (leaseId: number, seq: number, source?: string): Promise<TokenRecord> =>
  getDefaultLeaseClient().getToken(leaseId, seq, source);

export const listTokens = (leaseId: number, source?: string): Promise<TokenRecord[]> =>
  getDefaultLeaseClient().listTokens(leaseId, source);

export const listOperatorLeases = (operator: string, source?: string): Promise<number[]> =>
  getDefaultLeaseClient().listOperatorLeases(operator, source);

export const listCustomerLeases = (customer: string, source?: string): Promise<number[]> =>
  getDefaultLeaseClient().listCustomerLeases(customer, source);

export const leaseCount = (source?: string): Promise<number> =>
  getDefaultLeaseClient().leaseCount(source);
