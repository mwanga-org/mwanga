import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import {
  createLeaseClient,
  deviceHash,
  getDeployment,
  startingCodeFor,
} from "@mwanga/sdk";
import { backupKeyFromEnv, createEncryptedBackup } from "./backup-core";
import {
  ROOT,
  assertTestnet,
  getDataDir,
  loadRootEnv,
  mainWrapper,
  openAppDb,
  readLeaseRetry,
} from "./common";

const ENC_PREFIX = "enc:v1:";
const KEY_RE = /^[0-9a-fA-F]{32}$/;

type Args = {
  leaseId?: number;
  out?: string;
  deviceKeyFile?: string;
  help: boolean;
};

type LeaseRow = {
  id: number;
  operator: string;
  customer: string;
  device_id: string;
};

type DeviceRow = {
  id: string;
  lease_id: number;
  serial: string;
  device_key_hex: string;
  starting_code: string;
  start_count: number;
  entered_tokens: string;
};

function usage(): string {
  return [
    "Usage:",
    "  npm run device-match -- --lease <id> --out <path>",
    "    Option A: write the lease device key, starting code and start count to a new",
    "    mode-600 JSON file outside the repo. The key is not printed.",
    "",
    "  npm run device-match -- --lease <id> --device-key-file <path>",
    "    Option B: read a 32-hex device key from a mode-600 file outside the repo,",
    "    check the lease has no payment or token activity, make an encrypted local",
    "    backup, and set the local device row to match the physical device. The key",
    "    is not printed.",
  ].join("\n");
}

function parseArgs(argv: string[]): Args {
  const result: Args = { help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "--help" || arg === "-h") {
      result.help = true;
    } else if (arg === "--lease" || arg === "--out" || arg === "--device-key-file") {
      const value = argv[i + 1];
      if (!value) throw new Error(`${arg} needs a value`);
      if (arg === "--lease") {
        if (!/^\d+$/.test(value)) throw new Error("--lease must be a positive integer");
        const leaseId = Number(value);
        if (!Number.isSafeInteger(leaseId) || leaseId <= 0) {
          throw new Error("--lease must be a positive integer");
        }
        result.leaseId = leaseId;
      } else if (arg === "--out") {
        result.out = value;
      } else {
        result.deviceKeyFile = value;
      }
      i += 1;
    } else if (arg.startsWith("--lease=")) {
      const value = arg.slice("--lease=".length);
      if (!/^\d+$/.test(value)) throw new Error("--lease must be a positive integer");
      const leaseId = Number(value);
      if (!Number.isSafeInteger(leaseId) || leaseId <= 0) {
        throw new Error("--lease must be a positive integer");
      }
      result.leaseId = leaseId;
    } else if (arg.startsWith("--out=")) {
      result.out = arg.slice("--out=".length);
    } else if (arg.startsWith("--device-key-file=")) {
      result.deviceKeyFile = arg.slice("--device-key-file=".length);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return result;
}

function isInsideRepo(resolved: string): boolean {
  const relative = path.relative(ROOT, resolved);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function requireOutsideRepo(filePath: string, label: string): string {
  const resolved = path.resolve(filePath);
  if (isInsideRepo(resolved)) {
    throw new Error(`${label} must be outside the repository`);
  }
  return resolved;
}

function requirePrivateFile(filePath: string): void {
  const stats = statSync(filePath);
  if (!stats.isFile()) {
    throw new Error("device key file must be a regular file");
  }
  if ((stats.mode & 0o077) !== 0) {
    throw new Error("device key file must be mode 600 (owner read/write only)");
  }
  if (stats.size > 1024) {
    throw new Error("device key file is too large; it must contain only the 32-hex device key");
  }
}

function normalizeKey(raw: string, label: string): string {
  const value = raw.trim();
  if (!KEY_RE.test(value)) {
    throw new Error(`${label} must be exactly 32 hex characters`);
  }
  return value.toLowerCase();
}

function encryptionKey(): Buffer {
  const explicit = process.env.DEVICE_KEY_ENC_KEY;
  if (explicit) {
    if (!/^[0-9a-fA-F]{64}$/.test(explicit)) {
      throw new Error("DEVICE_KEY_ENC_KEY must be 64 hex characters (32 bytes)");
    }
    return Buffer.from(explicit, "hex");
  }
  const operatorSecret = process.env.OPERATOR_SECRET;
  if (!operatorSecret) {
    throw new Error("Set DEVICE_KEY_ENC_KEY or OPERATOR_SECRET to read or write device keys");
  }
  return createHash("sha256").update("mwanga-device-key-v1").update(operatorSecret).digest();
}

function encryptDeviceKey(keyHex: string): string {
  const key = encryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(keyHex, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString("hex")}:${tag.toString("hex")}:${ciphertext.toString("hex")}`;
}

function decryptDeviceKey(value: string): string {
  if (!value.startsWith(ENC_PREFIX)) return value;
  try {
    const key = encryptionKey();
    const parts = value.slice(ENC_PREFIX.length).split(":");
    if (parts.length !== 3) throw new Error("invalid ciphertext");
    const [ivHex, tagHex, dataHex] = parts as [string, string, string];
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]);
    return plain.toString("utf8");
  } catch {
    throw new Error("Could not decrypt the device key; check OPERATOR_SECRET or DEVICE_KEY_ENC_KEY");
  }
}

function openLocalDb(): DatabaseSync {
  const dbPath = path.join(getDataDir(), "mwanga.db");
  if (!existsSync(dbPath)) {
    throw new Error("local SQLite database not found; start the local app or check DATA_DIR");
  }
  return openAppDb();
}

function getLeaseAndDevice(
  db: DatabaseSync,
  leaseId: number,
): { lease: LeaseRow; device: DeviceRow } {
  const lease = db.prepare("SELECT * FROM leases WHERE id = ?").get(leaseId) as
    | LeaseRow
    | undefined;
  if (!lease) throw new Error(`lease #${leaseId} is not in the local database`);
  const device = db.prepare("SELECT * FROM devices WHERE lease_id = ?").get(leaseId) as
    | DeviceRow
    | undefined;
  if (!device) throw new Error(`lease #${leaseId} has no local device row`);
  if (lease.device_id !== device.id) {
    throw new Error(`lease #${leaseId} device row does not match the lease`);
  }
  return { lease, device };
}

function hasEnteredTokens(raw: string): boolean {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return !(Array.isArray(parsed) && parsed.length === 0);
  } catch {
    return true;
  }
}

function exportForProvisioning(leaseId: number, outPath: string): void {
  const target = requireOutsideRepo(outPath, "--out");
  if (existsSync(target)) {
    throw new Error(`output file already exists: ${target}; choose a new path`);
  }
  const parent = path.dirname(target);
  if (!existsSync(parent) || !statSync(parent).isDirectory()) {
    throw new Error(`output directory does not exist: ${parent}`);
  }

  const db = openLocalDb();
  try {
    const { device } = getLeaseAndDevice(db, leaseId);
    const keyHex = normalizeKey(decryptDeviceKey(device.device_key_hex), "stored device key");
    const startingCode = startingCodeFor(keyHex);
    if (device.starting_code !== startingCode) {
      throw new Error("stored starting code does not match the device key; fix the local device row first");
    }
    const hashHex = Buffer.from(deviceHash(device.serial)).toString("hex");
    const payload = {
      leaseId,
      deviceHash: hashHex,
      deviceKeyHex: keyHex,
      startingCode,
      startCount: device.start_count,
      warning: "Secret device key. Keep mode 600. Do not commit or share. Delete after provisioning.",
    };
    writeFileSync(target, `${JSON.stringify(payload, null, 2)}\n`, {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    });
    chmodSync(target, 0o600);

    console.log(`Lease #${leaseId} provisioning file written.`);
    console.log(`  starting code: ${startingCode}`);
    console.log(`  start count: ${device.start_count}`);
    console.log(`  device hash: ${hashHex}`);
    console.log(`  key file: ${target} (mode 600; the key was not printed)`);
    console.log("Provision the physical device from this file, then delete it.");
  } finally {
    db.close();
  }
}

async function importFromPhysicalDevice(leaseId: number, keyFilePath: string): Promise<void> {
  const source = requireOutsideRepo(keyFilePath, "--device-key-file");
  if (!existsSync(source)) {
    throw new Error("device key file not found");
  }
  requirePrivateFile(source);
  const raw = readFileSync(source, "utf8");
  const keyHex = normalizeKey(raw, "device key file");
  const startingCode = startingCodeFor(keyHex);

  const db = openLocalDb();
  try {
    const { lease: row, device } = getLeaseAndDevice(db, leaseId);
    if (device.start_count !== 0) {
      throw new Error(`lease #${leaseId} start count is not 0; use a fresh lease`);
    }
    if (hasEnteredTokens(device.entered_tokens)) {
      throw new Error(`lease #${leaseId} already has entered tokens; use a fresh lease`);
    }

    const deployment = getDeployment();
    assertTestnet(deployment);
    if (row.operator !== deployment.operator) {
      throw new Error(`lease #${leaseId} is not owned by the local operator`);
    }
    const client = createLeaseClient();
    const lease = await readLeaseRetry(client, leaseId);
    const hashHex = Buffer.from(deviceHash(device.serial)).toString("hex");
    if (lease.deviceHash !== hashHex) {
      throw new Error(`lease #${leaseId} device hash does not match the local device serial`);
    }
    if (lease.operator !== row.operator || lease.customer !== row.customer) {
      throw new Error(`lease #${leaseId} on-chain operator or customer does not match the local database`);
    }
    if (
      lease.status !== "active" ||
      lease.startCount !== 0 ||
      lease.lastTokenCount !== 0 ||
      lease.tokenSeq !== 0 ||
      lease.paidDays !== 0 ||
      lease.tokenDays !== 0
    ) {
      throw new Error(
        `lease #${leaseId} has payment or token activity or is not active; use a fresh lease before payment`,
      );
    }

    const backup = createEncryptedBackup({
      dataDir: getDataDir(),
      key: backupKeyFromEnv({
        backupKey: process.env.BACKUP_KEY,
        operatorSecret: process.env.OPERATOR_SECRET,
      }),
      keep: 0,
    });
    const storedKey = encryptDeviceKey(keyHex);

    db.exec("BEGIN IMMEDIATE");
    try {
      const result = db
        .prepare(
          "UPDATE devices SET device_key_hex = ?, starting_code = ?, start_count = 0 WHERE id = ? AND lease_id = ?",
        )
        .run(storedKey, startingCode, device.id, leaseId);
      if (Number(result.changes) !== 1) {
        throw new Error(`could not update the device row for lease #${leaseId}`);
      }
      db.exec("COMMIT");
    } catch (error) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // Keep the original error.
      }
      throw error;
    }

    console.log(`Lease #${leaseId} local device row matched to the physical device key.`);
    console.log(`  starting code: ${startingCode}`);
    console.log("  start count: 0");
    console.log(`  device hash: ${hashHex}`);
    console.log("  stored key: encrypted at rest (the key was not printed)");
    console.log(`  encrypted backup: ${backup.file}`);
    console.log("Delete the input key file if you no longer need it.");
  } finally {
    db.close();
  }
}

async function main(): Promise<void> {
  loadRootEnv();
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(usage());
    return;
  }
  if (!args.leaseId) throw new Error("--lease is required");
  if (args.out && args.deviceKeyFile) {
    throw new Error("Use --out or --device-key-file, not both");
  }
  if (args.out) {
    exportForProvisioning(args.leaseId, args.out);
  } else if (args.deviceKeyFile) {
    await importFromPhysicalDevice(args.leaseId, args.deviceKeyFile);
  } else {
    throw new Error(`Choose --out or --device-key-file\n\n${usage()}`);
  }
}

void mainWrapper(main);
