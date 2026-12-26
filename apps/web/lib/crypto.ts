import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { getEnv } from "./env";

const ENC_PREFIX = "enc:v1:";
const PLAIN_KEY_RE = /^[0-9a-fA-F]{32}$/;

function deriveKey(label: string, secret: string): Buffer {
  return createHash("sha256").update(label).update(secret).digest();
}

function encryptionKey(): Buffer | null {
  const env = getEnv();
  if (env.deviceKeyEncKey) return Buffer.from(env.deviceKeyEncKey, "hex");
  if (env.operatorSecret) return deriveKey("mwanga-device-key-v1", env.operatorSecret);
  return null;
}

export function canEncryptDeviceKeys(): boolean {
  return encryptionKey() !== null;
}

export function isPlainDeviceKey(value: string): boolean {
  return PLAIN_KEY_RE.test(value);
}

export function isEncryptedDeviceKey(value: string): boolean {
  return value.startsWith(ENC_PREFIX);
}

export function encryptDeviceKey(keyHex: string): string {
  const key = encryptionKey();
  if (!key) {
    throw new Error("device key encryption is not configured");
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(keyHex, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString("hex")}:${tag.toString("hex")}:${ciphertext.toString("hex")}`;
}

export function decryptDeviceKey(value: string): string {
  if (!isEncryptedDeviceKey(value)) return value;
  const key = encryptionKey();
  if (!key) {
    throw new Error("device key encryption key is not configured");
  }
  const parts = value.slice(ENC_PREFIX.length).split(":");
  if (parts.length !== 3) {
    throw new Error("device key ciphertext is invalid");
  }
  const [ivHex, tagHex, dataHex] = parts as [string, string, string];
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const plain = Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]);
  return plain.toString("utf8");
}
