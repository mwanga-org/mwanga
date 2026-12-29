import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const ENC_PREFIX = "enc:v1:";
const TABLES = ["leases", "devices", "demo_runs", "kv"];

export function backupKeyFromEnv(values: {
  backupKey?: string;
  operatorSecret?: string;
}): Buffer {
  const explicit = values.backupKey;
  if (explicit) {
    if (!/^[0-9a-fA-F]{64}$/.test(explicit)) {
      throw new Error("BACKUP_KEY must be 64 hex characters (32 bytes)");
    }
    return Buffer.from(explicit, "hex");
  }
  const operatorSecret = values.operatorSecret;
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

export function decryptBackupFile(backupPath: string, key: Buffer): Buffer {
  const text = readFileSync(backupPath).toString("utf8");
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

export function verifySnapshotFile(filePath: string): void {
  const db = new DatabaseSync(filePath);
  try {
    const integrity = db.prepare("PRAGMA integrity_check").get() as
      | { integrity_check?: string }
      | undefined;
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

function pruneBackups(outDir: string, keep: number): void {
  if (keep <= 0) return;
  const entries = readdirSync(outDir)
    .filter((name) => /^mwanga-.*\.db\.enc$/.test(name))
    .sort()
    .reverse();
  for (const name of entries.slice(keep)) {
    try {
      rmSync(path.join(outDir, name));
    } catch {
      // Keep old snapshots if one cannot be removed.
    }
  }
}

export function createEncryptedBackup(params: {
  dataDir: string;
  key: Buffer;
  outDir?: string;
  keep?: number;
}): { file: string; bytes: number } {
  const source = path.join(params.dataDir, "mwanga.db");
  if (!existsSync(source)) {
    throw new Error(`SQLite database not found at ${source}`);
  }
  if (params.key.length !== 32) {
    throw new Error("backup key must be 32 bytes");
  }
  const outDir = params.outDir ? path.resolve(params.outDir) : path.join(params.dataDir, "backups");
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
    const encrypted = encryptBytes(readFileSync(rawPath), params.key);
    writeFileSync(finalPath, encrypted, { mode: 0o600 });
    chmodSync(finalPath, 0o600);
    const bytes = statSync(finalPath).size;
    pruneBackups(outDir, params.keep ?? 7);
    return { file: finalPath, bytes };
  } finally {
    if (existsSync(rawPath)) rmSync(rawPath);
  }
}

export function restoreEncryptedBackup(params: {
  backupPath: string;
  targetDir: string;
  force?: boolean;
  key: Buffer;
}): string {
  const backupPath = path.resolve(params.backupPath);
  if (!existsSync(backupPath)) throw new Error(`backup file not found: ${backupPath}`);
  const targetDir = path.resolve(params.targetDir);
  mkdirSync(targetDir, { recursive: true });
  const targetPath = path.join(targetDir, "mwanga.db");
  if (existsSync(targetPath) && !params.force) {
    throw new Error(`${targetPath} exists; pass --force to overwrite it`);
  }
  if (params.force) {
    for (const suffix of ["-wal", "-shm"]) {
      const sidecar = `${targetPath}${suffix}`;
      if (existsSync(sidecar)) rmSync(sidecar);
    }
  }
  const tempPath = path.join(tmpdir(), `mwanga-restore-${randomBytes(6).toString("hex")}.db`);
  try {
    const plain = decryptBackupFile(backupPath, params.key);
    writeFileSync(tempPath, plain, { mode: 0o600 });
    verifySnapshotFile(tempPath);
    writeFileSync(targetPath, plain, { mode: 0o600 });
    chmodSync(targetPath, 0o600);
    return targetPath;
  } finally {
    if (existsSync(tempPath)) rmSync(tempPath);
  }
}
