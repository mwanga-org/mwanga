import { getDataDir, loadRootEnv, mainWrapper } from "./common";
import {
  backupKeyFromEnv,
  createEncryptedBackup,
  restoreEncryptedBackup,
} from "./backup-core";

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

function envKey(): Buffer {
  return backupKeyFromEnv({
    backupKey: process.env.BACKUP_KEY,
    operatorSecret: process.env.OPERATOR_SECRET,
  });
}

function snapshot(): void {
  const args = parseArgs(process.argv.slice(2));
  loadRootEnv();
  const result = createEncryptedBackup({
    dataDir: getDataDir(),
    key: envKey(),
    outDir: args.out,
    keep: 0,
  });
  console.log(`Encrypted snapshot written: ${result.file} (${result.bytes} bytes).`);
}

function restore(): void {
  const args = parseArgs(process.argv.slice(2));
  if (!args.restore) throw new Error("--restore needs a backup file path");
  loadRootEnv();
  const targetPath = restoreEncryptedBackup({
    backupPath: args.restore,
    targetDir: args.to ?? getDataDir(),
    force: args.force,
    key: envKey(),
  });
  console.log(`Restored snapshot to ${targetPath}. SQLite integrity_check: ok.`);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (args.restore) restore();
  else snapshot();
}

void mainWrapper(main);
