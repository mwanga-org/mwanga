export type TokenKind = "days" | "ownership" | "sync";

export type Status = "active" | "owned" | "cancelled";

export interface AssetConfig {
  code: string;
  issuer: string;
  sac: string;
  decimals: number;
  label: string;
  isTestDollar: boolean;
}

export interface DemoConfig {
  pricePerDay7: string;
  totalDays: number;
  startCount: number;
}

export interface Deployment {
  network: "testnet";
  networkPassphrase: string;
  rpcUrl: string;
  horizonUrl: string;
  contract: string;
  supportsCounterSync: boolean;
  owner: string;
  operator: string;
  demoCustomer: string;
  asset: AssetConfig;
  demo: DemoConfig;
  deployedAtLedger: number;
  notes?: string;
}

export interface Config {
  owner: string;
  usdc: string;
  paused: boolean;
}

export interface Lease {
  id: number;
  operator: string;
  customer: string;
  deviceHash: string;
  pricePerDay7: bigint;
  totalDays: number;
  paidDays: number;
  tokenDays: number;
  startCount: number;
  lastTokenCount: number;
  tokenSeq: number;
  status: Status;
  createdAt: number;
}

export interface TokenRecord {
  leaseId: number;
  seq: number;
  kind: TokenKind;
  value: number;
  count: number;
  token: string;
  issuedAt: number;
}

export interface DeviceTokenConfig {
  /** 32 hex characters (16 bytes). Secret; server-side only. */
  keyHex: string;
  /** 9-digit starting code derived from the key. Stored as a 9-digit string. */
  startingCode: number | string;
  /** Device initial count (demo 0). */
  startCount: number;
}

export interface EnterResult {
  value: number | null;
  count: number | null;
  type: number | null;
}

export type SimulatorResult = "accepted" | "used" | "invalid" | null;

export interface SimulatorView {
  paygEnabled: boolean;
  lastCount: number;
  daysLeft: number;
  usedCounts: number[];
  result: SimulatorResult;
  value: number | null;
  count: number | null;
  type: number | null;
}

export interface DemoStep {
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

export type ContractErrorName =
  | "NotOwner"
  | "NotOperator"
  | "NotCustomer"
  | "Paused"
  | "LeaseNotFound"
  | "LeaseNotActive"
  | "LeaseHasPayments"
  | "InvalidDays"
  | "ExceedsLease"
  | "InvalidTotalDays"
  | "InvalidPrice"
  | "InvalidStartCount"
  | "InvalidDevice"
  | "CreditExceeded"
  | "InvalidTokenCount"
  | "InvalidToken"
  | "NotFullyPaid"
  | "MathOverflow";
