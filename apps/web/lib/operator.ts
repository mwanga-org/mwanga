import {
  Address,
  BASE_FEE,
  Contract,
  Horizon,
  Keypair,
  nativeToScVal,
  rpc,
  scValToNative,
  StrKey,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import type { Transaction, xdr } from "@stellar/stellar-sdk";
import {
  ContractCallError,
  COUNTER_SYNC_VALUE,
  canIssueDays,
  canIssueOwnership,
  createLeaseClient,
  generateCounterSyncToken,
  generateDaysToken,
  generateOwnershipToken,
  getDeployment,
  OWNERSHIP_VALUE,
} from "@mwanga/sdk";
import type { DeviceTokenConfig, Lease, TokenKind, TokenRecord } from "@mwanga/sdk";
import type {
  DevicePublicDto,
  IssueResponseDto,
  LeaseDto,
  TokenDto,
} from "./api";
import { acquireLeaseLock, getDeviceByLeaseId, parseEnteredTokens, releaseLeaseLock } from "./db";
import type { DeviceRow } from "./db";
import { getEnv } from "./env";
import { HttpError } from "./http";

const ISSUE_RETRY_ERRORS = new Set(["InvalidTokenCount", "CreditExceeded", "NotFullyPaid"]);
const SEND_ATTEMPTS = 3;

let cachedOperator: { secret: string; keypair: Keypair } | null = null;
let cachedDemoCustomer: { secret: string; keypair: Keypair } | null = null;
let rpcServer: rpc.Server | null = null;

export function getRpcServer(): rpc.Server {
  if (!rpcServer) rpcServer = new rpc.Server(getDeployment().rpcUrl);
  return rpcServer;
}

export function getOperatorKeypair(): Keypair {
  const secret = getEnv().operatorSecret;
  if (!secret) {
    throw new HttpError(503, "issue_failed", "server operator key is not configured");
  }
  if (cachedOperator?.secret === secret) return cachedOperator.keypair;
  let keypair: Keypair;
  try {
    if (!StrKey.isValidEd25519SecretSeed(secret)) throw new Error("invalid seed");
    keypair = Keypair.fromSecret(secret);
  } catch {
    throw new HttpError(503, "issue_failed", "server operator key is not valid");
  }
  if (keypair.publicKey() !== getDeployment().operator) {
    throw new HttpError(503, "issue_failed", "server operator key does not match deployments/testnet.json");
  }
  cachedOperator = { secret, keypair };
  return keypair;
}

export function getDemoCustomerKeypair(): Keypair {
  const secret = getEnv().demoCustomerSecret;
  if (!secret) {
    throw new HttpError(503, "low_funds", "demo paused: low test funds");
  }
  if (cachedDemoCustomer?.secret === secret) return cachedDemoCustomer.keypair;
  let keypair: Keypair;
  try {
    if (!StrKey.isValidEd25519SecretSeed(secret)) throw new Error("invalid seed");
    keypair = Keypair.fromSecret(secret);
  } catch {
    throw new HttpError(503, "low_funds", "demo paused: low test funds");
  }
  if (keypair.publicKey() !== getDeployment().demoCustomer) {
    throw new HttpError(503, "low_funds", "demo customer key does not match deployments/testnet.json");
  }
  cachedDemoCustomer = { secret, keypair };
  return keypair;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function submitSigned(
  tx: Transaction,
  signer: Keypair,
  timeoutMs = 60_000,
): Promise<{ hash: string; returnValue: unknown }> {
  const server = getRpcServer();
  tx.sign(signer);
  let sent: Awaited<ReturnType<rpc.Server["sendTransaction"]>> | null = null;
  for (let attempt = 0; attempt < SEND_ATTEMPTS; attempt += 1) {
    try {
      const candidate = await server.sendTransaction(tx);
      if (candidate.status === "ERROR") {
        throw new HttpError(502, "rpc_error", "testnet rejected the transaction. Try again.");
      }
      if (candidate.status === "TRY_AGAIN_LATER") {
        if (attempt < SEND_ATTEMPTS - 1) {
          await sleep(1000 * (attempt + 1));
          continue;
        }
        throw new HttpError(502, "rpc_error", "testnet is busy. Try again.");
      }
      sent = candidate;
      break;
    } catch (error) {
      if (error instanceof HttpError) throw error;
      if (attempt === SEND_ATTEMPTS - 1) {
        throw new HttpError(502, "rpc_error", "could not send the transaction to testnet. Try again.");
      }
      await sleep(1000 * (attempt + 1));
    }
  }
  if (!sent) {
    throw new HttpError(502, "rpc_error", "testnet did not accept the transaction. Try again.");
  }
  const hash = sent.hash;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    let got: Awaited<ReturnType<rpc.Server["getTransaction"]>> | null = null;
    try {
      got = await server.getTransaction(hash);
    } catch {
      got = null;
    }
    if (got?.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      return {
        hash,
        returnValue: got.returnValue ? scValToNative(got.returnValue) : undefined,
      };
    }
    if (got?.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new HttpError(502, "issue_failed", "the transaction failed on testnet.", { txHash: hash });
    }
    await sleep(1000);
  }
  throw new HttpError(502, "rpc_error", "the transaction was sent but not confirmed in time. Check Stellar Expert before retrying.", {
    txHash: hash,
  });
}

/**
 * Check that a transaction hash is a successful `pay` call on this contract,
 * for this lease, from the lease customer.
 */
export async function verifyPaymentTx(
  txHash: string,
  leaseId: number,
  customer: string,
): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/.test(txHash)) return false;
  const deployment = getDeployment();
  let got: Awaited<ReturnType<rpc.Server["getTransaction"]>>;
  try {
    got = await getRpcServer().getTransaction(txHash);
  } catch {
    return false;
  }
  if (got.status !== rpc.Api.GetTransactionStatus.SUCCESS) return false;
  let tx: Transaction;
  try {
    const parsed = TransactionBuilder.fromXDR(
      got.envelopeXdr.toXDR("base64"),
      deployment.networkPassphrase,
    );
    tx = "innerTransaction" in parsed ? parsed.innerTransaction : (parsed as Transaction);
  } catch {
    return false;
  }
  if (tx.operations.length !== 1) return false;
  const op = tx.operations[0] as unknown as {
    type?: string;
    func?: {
      value?: {
        functionName?: { toString(): string };
        contractAddress?: xdr.ScAddress;
        args?: xdr.ScVal[];
      };
    };
  };
  if (op.type !== "invokeHostFunction" || !op.func?.value) return false;
  if (String(op.func.value.functionName ?? "") !== "pay") return false;
  try {
    const scAddress = op.func.value.contractAddress;
    if (!scAddress) return false;
    const contractAddress = Address.fromScAddress(scAddress).toString();
    if (contractAddress !== deployment.contract) return false;
    const args = op.func.value.args ?? [];
    if (args.length !== 3) return false;
    const payer = String(scValToNative(args[0] as xdr.ScVal));
    const leaseArg = Number(scValToNative(args[1] as xdr.ScVal));
    return payer === customer && leaseArg === leaseId;
  } catch {
    return false;
  }
}

export async function readLeaseWithRetry(
  client: ReturnType<typeof createLeaseClient>,
  leaseId: number,
  attempts = 3,
): Promise<Lease> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await client.getLease(leaseId);
    } catch (error) {
      if (error instanceof ContractCallError) throw error;
      lastError = error;
      if (attempt < attempts - 1) await sleep(900);
    }
  }
  void lastError;
  throw new HttpError(502, "rpc_error", "could not read the lease from testnet. Try again.");
}

export async function readTokensWithRetry(
  client: ReturnType<typeof createLeaseClient>,
  leaseId: number,
  attempts = 3,
): Promise<TokenRecord[]> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await client.listTokens(leaseId);
    } catch (error) {
      if (error instanceof ContractCallError) throw error;
      if (attempt === attempts - 1) break;
      await sleep(900);
    }
  }
  throw new HttpError(502, "rpc_error", "could not read tokens from testnet. Try again.");
}

export async function operatorRefundUsdc(to: string, amount7: bigint): Promise<{ txHash: string }> {
  if (amount7 <= 0n) {
    throw new HttpError(400, "bad_input", "refund amount must be more than 0");
  }
  if (!StrKey.isValidEd25519PublicKey(to)) {
    throw new HttpError(400, "bad_input", "refund destination is not a valid Stellar address");
  }
  const operator = getOperatorKeypair();
  const deployment = getDeployment();
  const server = getRpcServer();
  const horizon = new Horizon.Server(deployment.horizonUrl);
  let account: Awaited<ReturnType<Horizon.Server["loadAccount"]>>;
  try {
    account = await horizon.loadAccount(operator.publicKey());
  } catch {
    throw new HttpError(502, "rpc_error", "could not read the operator account. Try again.");
  }
  const sac = new Contract(deployment.asset.sac);
  let tx: Transaction;
  try {
    tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: deployment.networkPassphrase,
    })
      .addOperation(
        sac.call(
          "transfer",
          new Address(operator.publicKey()).toScVal(),
          new Address(to).toScVal(),
          nativeToScVal(amount7, { type: "i128" }),
        ),
      )
      .setTimeout(180)
      .build();
  } catch {
    throw new HttpError(500, "issue_failed", "could not build the refund transaction");
  }
  let sim: Awaited<ReturnType<rpc.Server["simulateTransaction"]>>;
  try {
    sim = await server.simulateTransaction(tx);
  } catch {
    throw new HttpError(502, "rpc_error", "could not simulate the refund. Try again.");
  }
  if (rpc.Api.isSimulationError(sim)) {
    throw new HttpError(409, "low_funds", "operator USDC balance is too low for this refund");
  }
  const minResourceFee = BigInt(sim.minResourceFee);
  sim.transactionData.setResourceFee(minResourceFee + minResourceFee / 2n + 100_000n);
  const assembled = rpc.assembleTransaction(tx, sim).build();
  const submitted = await submitSigned(assembled, operator);
  return { txHash: submitted.hash };
}

export function leaseToDto(lease: Lease): LeaseDto {
  return {
    id: lease.id,
    operator: lease.operator,
    customer: lease.customer,
    deviceHash: lease.deviceHash,
    pricePerDay7: lease.pricePerDay7.toString(),
    totalDays: lease.totalDays,
    paidDays: lease.paidDays,
    tokenDays: lease.tokenDays,
    startCount: lease.startCount,
    lastTokenCount: lease.lastTokenCount,
    tokenSeq: lease.tokenSeq,
    status: lease.status,
    createdAt: lease.createdAt,
  };
}

export function tokenToDto(token: TokenRecord): TokenDto {
  return {
    leaseId: token.leaseId,
    seq: token.seq,
    kind: token.kind,
    value: token.value,
    count: token.count,
    token: token.token,
    issuedAt: token.issuedAt,
  };
}

export function deviceToPublicDto(device: DeviceRow): DevicePublicDto {
  return {
    id: device.id,
    serial: device.serial,
    startingCode: device.starting_code,
    startCount: device.start_count,
    enteredTokens: parseEnteredTokens(device.entered_tokens),
  };
}

export async function operatorCreateLease(params: {
  customer: string;
  deviceHash: Uint8Array;
  pricePerDay7: bigint;
  totalDays: number;
  startCount: number;
}): Promise<{ leaseId: number; txHash: string }> {
  const operator = getOperatorKeypair();
  const client = createLeaseClient();
  let tx: Transaction;
  try {
    tx = await client.createLease(operator.publicKey(), params);
  } catch (error) {
    if (error instanceof ContractCallError) throw error;
    throw new HttpError(502, "rpc_error", "could not simulate lease creation. Try again.");
  }
  const submitted = await submitSigned(tx, operator);
  const leaseId = Number(submitted.returnValue);
  if (!Number.isSafeInteger(leaseId) || leaseId <= 0) {
    throw new HttpError(502, "issue_failed", "contract did not return a lease id");
  }
  return { leaseId, txHash: submitted.hash };
}

function mapIssueContractError(error: ContractCallError): HttpError {
  switch (error.contractError) {
    case "Paused":
      return new HttpError(409, "paused", "the contract is paused. Try again later.");
    case "LeaseNotFound":
      return new HttpError(404, "not_found", "lease not found.");
    case "LeaseNotActive":
      return new HttpError(409, "issue_failed", "the lease is not active.");
    case "NotOperator":
      return new HttpError(403, "issue_failed", "the operator key is not the lease operator.");
    case "CreditExceeded":
      return new HttpError(409, "credit_too_large", "token days cannot exceed paid days. Refresh and try again.");
    case "InvalidTokenCount":
      return new HttpError(409, "issue_failed", "the token count changed. Refresh and try again.");
    case "NotFullyPaid":
      return new HttpError(409, "not_fully_paid", "the ownership token needs full payment first.");
    case "InvalidToken":
    case "InvalidDays":
      return new HttpError(400, "bad_input", "the token request is not valid.");
    default:
      return new HttpError(502, "issue_failed", "could not issue the token. Try again.");
  }
}

const ISSUE_LOCK_TTL_MS = 180_000;

export async function issueLeaseToken(
  leaseId: number,
  kind: TokenKind,
): Promise<IssueResponseDto> {
  if (kind !== "days" && kind !== "ownership" && kind !== "sync") {
    throw new HttpError(400, "bad_input", "kind must be days, ownership or sync");
  }
  if (!acquireLeaseLock(leaseId, ISSUE_LOCK_TTL_MS)) {
    throw new HttpError(409, "busy", "a token issue is already in progress for this lease");
  }
  try {
    const device = getDeviceByLeaseId(leaseId);
    if (!device) {
      throw new HttpError(404, "not_found", "no device record for this lease");
    }
    const operator = getOperatorKeypair();
    const client = createLeaseClient();
    const deviceConfig: DeviceTokenConfig = {
      keyHex: device.device_key_hex,
      startingCode: device.starting_code,
      startCount: device.start_count,
    };

    let lastContractError: ContractCallError | null = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const lease = await readLeaseWithRetry(client, leaseId);
      let days = 0;
      let value = 0;
      let generated: { token: string; count: number };

      if (kind === "days") {
        const decision = canIssueDays(lease);
        if (!decision.ok) {
          if (decision.reason === "no_credit") {
            throw new HttpError(409, "no_credit", "no paid credit is waiting for a token");
          }
          if (decision.reason === "credit_too_large") {
            throw new HttpError(409, "credit_too_large", "credit is more than 995 days. Issue tokens in batches.");
          }
          throw new HttpError(409, "issue_failed", "the lease is not active.");
        }
        days = decision.days;
        value = days;
        try {
          generated = generateDaysToken(deviceConfig, lease.lastTokenCount, days);
        } catch {
          throw new HttpError(500, "issue_failed", "token generation failed");
        }
      } else if (kind === "ownership") {
        const decision = canIssueOwnership(lease);
        if (!decision.ok) {
          throw new HttpError(409, "not_fully_paid", "the ownership token needs full payment first");
        }
        days = 0;
        value = OWNERSHIP_VALUE;
        try {
          generated = generateOwnershipToken(deviceConfig, lease.lastTokenCount);
        } catch {
          throw new HttpError(500, "issue_failed", "token generation failed");
        }
      } else {
        if (lease.status !== "active") {
          throw new HttpError(409, "issue_failed", "the lease is not active.");
        }
        days = 0;
        value = COUNTER_SYNC_VALUE;
        try {
          generated = generateCounterSyncToken(deviceConfig, lease.lastTokenCount);
        } catch {
          throw new HttpError(500, "issue_failed", "token generation failed");
        }
      }

      let tx: Transaction;
      try {
        tx = await client.issueToken(operator.publicKey(), leaseId, {
          kind,
          days,
          count: generated.count,
          token: generated.token,
        });
      } catch (error) {
        if (error instanceof ContractCallError) {
          lastContractError = error;
          if (attempt === 0 && ISSUE_RETRY_ERRORS.has(error.contractError)) {
            continue;
          }
          throw mapIssueContractError(error);
        }
        if (error instanceof HttpError) throw error;
        throw new HttpError(502, "rpc_error", "could not simulate the token issue. Try again.");
      }

      const submitted = await submitSigned(tx, operator);
      const returnedSeq = Number(submitted.returnValue);
      const seq = Number.isSafeInteger(returnedSeq) && returnedSeq > 0 ? returnedSeq : lease.tokenSeq + 1;
      return {
        seq,
        kind,
        value,
        days,
        count: generated.count,
        token: generated.token,
        txHash: submitted.hash,
      };
    }
    throw lastContractError
      ? mapIssueContractError(lastContractError)
      : new HttpError(409, "issue_failed", "could not issue the token. Refresh and try again.");
  } finally {
    releaseLeaseLock(leaseId);
  }
}
