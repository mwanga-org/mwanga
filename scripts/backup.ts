import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getDataDir, loadRootEnv, mainWrapper } from "./common";

const ENC_PREFIX = "enc:v1:";
const TABLES = ["leases", "devices", "demo_runs", "kv"];

function backupKey(): Buffer {
  loadRootEnv();
  const explicit = process.env.BACKUP_KEY;
  if (explicit) {
    if (!/^[0-9a-fA-F]{64}$/.test(explicit)) {
      throw new Error("BACKUP_KEY must be 64 hex characters (32 bytes)");
    }
    return Buffer.from(explicit, "hex");
  }
  const operatorSecret = process.env.OPERATOR_SECRET;
  if (!operatorSecret) {
    throw new Error("Set BACKUP_KEY or OPERATOR_SECRET to encrypt or decrypt backups");
  }
  return createHash("sha256").update("mwanga-backup-v1").update(operatorSecret).digest();
}

function encryptBytes(plain: Buffer, key: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.from(
    `${ENC_PREFIX}${iv.toString("hex")}:${tag.toString("hex")}:${ciphertext.toString("hex")}`,
    "utf8",
  );
}

function decryptBytes(encoded: Buffer, key: Buffer): Buffer {
  const text = encoded.toString("utf8");
  if (!text.startsWith(ENC_PREFIX)) {
    throw new Error("backup file is not an encrypted Mwanga snapshot");
  }
  const parts = text.slice(ENC_PREFIX.length).split(":");
  if (parts.length !== 3) {
    throw new Error("backup file format is invalid");
  }
  const [ivHex, tagHex, dataHex] = parts as [string, string, string];
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]);
}

function parseArgs(argv: string[]): {
  out?: string;
  restore?: string;
  to?: string;
  force: boolean;
} {
  const result: { out?: string; restore?: string; to?: string; force: boolean } = { force: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "--force") {
      result.force = true;
    } else if (arg === "--out" || arg === "--restore" || arg === "--to") {
      const value = argv[i + 1];
      if (!value) throw new Error(`${arg} needs a path`);
      if (arg === "--out") result.out = value;
      if (arg === "--restore") result.restore = value;
      if (arg === "--to") result.to = value;
      i += 1;
    } else if (arg.startsWith("--out=")) {
      result.out = arg.slice("--out=".length);
    } else if (arg.startsWith("--restore=")) {
      result.restore = arg.slice("--restore=".length);
    } else if (arg.startsWith("--to=")) {
      result.to = arg.slice("--to=".length);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return result;
}

function verifySnapshotFile(filePath: string): void {
  const db = new DatabaseSync(filePath);
  try {
    const integrity = db.prepare("PRAGMA integrity_check").get() as { integrity_check?: string } | undefined;
    if (integrity?.integrity_check !== "ok") {
      throw new Error("snapshot failed SQLite integrity_check");
    }
    for (const table of TABLES) {
      db.prepare(`SELECT 1 FROM ${table} LIMIT 1`).get();
    }
  } finally {
    db.close();
  }
}

function snapshot(): void {
  const args = parseArgs(process.argv.slice(2));
  const dataDir = getDataDir();
  const source = path.join(dataDir, "mwanga.db");
  if (!existsSync(source)) {
    throw new Error(`SQLite database not found at ${source}`);
  }
  const outDir = args.out ? path.resolve(args.out) : path.join(dataDir, "backups");
  mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const rawPath = path.join(outDir, `.mwanga-${stamp}.db.tmp`);
  const finalPath = path.join(outDir, `mwanga-${stamp}.db.enc`);
  if (existsSync(rawPath)) rmSync(rawPath);
  try {
    const db = new DatabaseSync(source);
    try {
      db.exec(`VACUUM INTO '${rawPath.replaceAll("'", "''")}'`);
    } finally {
      db.close();
    }
    verifySnapshotFile(rawPath);
    const encrypted = encryptBytes(readFileSync(rawPath), backupKey());
    writeFileSync(finalPath, encrypted, { mode: 0o600 });
    chmodSync(finalPath, 0o600);
    const bytes = statSync(finalPath).size;
    console.log(`Encrypted snapshot written: ${finalPath} (${bytes} bytes).`);
  } finally {
    if (existsSync(rawPath)) rmSync(rawPath);
  }
}

function restore(): void {
  const args = parseArgs(process.argv.slice(2));
  if (!args.restore) throw new Error("--restore needs a backup file path");
  const backupPath = path.resolve(args.restore);
  if (!existsSync(backupPath)) throw new Error(`backup file not found: ${backupPath}`);
  const targetDir = args.to ? path.resolve(args.to) : getDataDir();
  mkdirSync(targetDir, { recursive: true });
  const targetPath = path.join(targetDir, "mwanga.db");
  if (existsSync(targetPath) && !args.force) {
    throw new Error(`${targetPath} exists; pass --force to overwrite it`);
  }
  if (args.force) {
    for (const suffix of ["-wal", "-shm"]) {
      const sidecar = `${targetPath}${suffix}`;
      if (existsSync(sidecar)) rmSync(sidecar);
    }
  }
  const tempPath = path.join(tmpdir(), `mwanga-restore-${randomBytes(6).toString("hex")}.db`);
  try {
    const plain = decryptBytes(readFileSync(backupPath), backupKey());
    writeFileSync(tempPath, plain, { mode: 0o600 });
    verifySnapshotFile(tempPath);
    writeFileSync(targetPath, plain, { mode: 0o600 });
    chmodSync(targetPath, 0o600);
    console.log(`Restored snapshot to ${targetPath}. SQLite integrity_check: ok.`);
  } finally {
    if (existsSync(tempPath)) rmSync(tempPath);
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (args.restore) restore();
  else snapshot();
}

void mainWrapper(main);
