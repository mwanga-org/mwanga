export function parseDecimalToRaw7(value: string): bigint | null {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,7})?$/.test(trimmed)) return null;
  const [whole, fraction = ""] = trimmed.split(".");
  const padded = fraction.padEnd(7, "0");
  try {
    return BigInt(whole) * 10_000_000n + BigInt(padded || "0");
  } catch {
    return null;
  }
}

export function formatAmount7(
  value: bigint | string | number,
  options: { minFraction?: number; maxFraction?: number } = {},
): string {
  let raw: bigint;
  try {
    raw = typeof value === "bigint" ? value : BigInt(String(value));
  } catch {
    return "0";
  }
  const negative = raw < 0n;
  const abs = negative ? -raw : raw;
  const digits = abs.toString().padStart(8, "0");
  const whole = digits.slice(0, -7);
  const fullFraction = digits.slice(-7);
  const maxFraction = options.maxFraction ?? 7;
  const minFraction = Math.min(options.minFraction ?? 2, maxFraction);
  let fraction = fullFraction.slice(0, maxFraction).replace(/0+$/, "");
  if (fraction.length === 0) fraction = "0".repeat(minFraction);
  while (fraction.length < minFraction) fraction += "0";
  return `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
}

export function shortAddress(address: string, size = 4): string {
  if (address.length <= size * 2 + 1) return address;
  return `${address.slice(0, size)}…${address.slice(-size)}`;
}

export function formatUtcTime(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

export function formatClock(ms: number): string {
  const date = new Date(ms);
  return date.toISOString().slice(11, 19);
}

export function formatStepDuration(startedAt?: number, finishedAt?: number): string {
  if (!startedAt || !finishedAt || finishedAt < startedAt) return "";
  const seconds = (finishedAt - startedAt) / 1000;
  return seconds < 10 ? `${seconds.toFixed(1)}s` : `${Math.round(seconds)}s`;
}

export function statusLabel(status: string): string {
  if (status === "active") return "Active";
  if (status === "owned") return "Owned";
  if (status === "cancelled") return "Cancelled";
  return status;
}

export function tokenTypeLabel(type: number | null | undefined): string {
  if (type === 1) return "Set Time";
  if (type === 2) return "Add Time";
  return "—";
}

export function tokenKindLabel(kind: string): string {
  if (kind === "ownership") return "Ownership (998)";
  if (kind === "sync") return "Counter sync (999)";
  return "Days";
}

export function statusMessage(status: string, leaseId: string | number): string {
  if (status === "owned") return "Owned — no more payments";
  if (status === "cancelled") return "Cancelled — no more payments";
  return `Lease ${leaseId} is active`;
}

export function stellarExpertTx(hash: string): string {
  return `https://stellar.expert/explorer/testnet/tx/${hash}`;
}

export function stellarExpertContract(contractId: string): string {
  return `https://stellar.expert/explorer/testnet/contract/${contractId}`;
}
