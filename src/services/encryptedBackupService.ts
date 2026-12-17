import {
  parseBackupFile,
  type FullBackupPayload,
  type ParsedBackup,
} from "./backupService";

export const ENCRYPTED_BACKUP_FORMAT = "gmail-alias-toolkit-encrypted-backup";
export const ENCRYPTED_BACKUP_PBKDF2_ITERATIONS = 210_000;

export interface EncryptedBackupEnvelope {
  format: typeof ENCRYPTED_BACKUP_FORMAT;
  schemaVersion: 1;
  kdf: "PBKDF2";
  hash: "SHA-256";
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
}

/** Encodes raw bytes to a standard base64 string without exceeding call-stack limits. */
function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const chunk = bytes.subarray(offset, offset + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/** Decodes a standard base64 string into raw bytes. */
function base64ToBytes(encoded: string): Uint8Array {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/** Returns Web Crypto subtle API and ensures secure randomness is available. */
function getWebCrypto(): Crypto {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle || !cryptoApi?.getRandomValues) {
    throw new Error("Web Crypto API is unavailable in this environment");
  }
  return cryptoApi;
}

/** Copies bytes into an independent ArrayBuffer backed Uint8Array for SubtleCrypto DOM typing. */
function toArrayBufferView(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(bytes.byteLength);
  const view = new Uint8Array(buffer);
  view.set(bytes);
  return view;
}

/** Derives a 256-bit AES-GCM key from a user passphrase and salt using PBKDF2-SHA256. */
async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
  usage: "encrypt" | "decrypt",
): Promise<CryptoKey> {
  const cryptoApi = getWebCrypto();
  const encoder = new TextEncoder();
  const keyMaterial = await cryptoApi.subtle.importKey(
    "raw",
    toArrayBufferView(encoder.encode(passphrase)),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  return cryptoApi.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: toArrayBufferView(salt),
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    [usage],
  );
}

/** Returns whether an arbitrary parsed JSON value is a valid encrypted backup envelope. */
export function isEncryptedBackupEnvelope(
  value: unknown,
): value is EncryptedBackupEnvelope {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    candidate.format === ENCRYPTED_BACKUP_FORMAT &&
    candidate.schemaVersion === 1 &&
    candidate.kdf === "PBKDF2" &&
    candidate.hash === "SHA-256" &&
    typeof candidate.iterations === "number" &&
    Number.isInteger(candidate.iterations) &&
    candidate.iterations >= 100_000 &&
    typeof candidate.salt === "string" &&
    candidate.salt.length > 0 &&
    typeof candidate.iv === "string" &&
    candidate.iv.length > 0 &&
    typeof candidate.ciphertext === "string" &&
    candidate.ciphertext.length > 0
  );
}

/** Parses raw file text as an encrypted backup envelope, or returns null for plain JSON backups. */
export function parseEncryptedBackupText(
  rawText: string,
): EncryptedBackupEnvelope | null {
  try {
    const parsed = JSON.parse(rawText);
    return isEncryptedBackupEnvelope(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Encrypts a portable full backup payload with a user passphrase using AES-256-GCM. */
export async function encryptBackupPayload(
  payload: FullBackupPayload,
  passphrase: string,
): Promise<EncryptedBackupEnvelope> {
  if (!passphrase) {
    throw new Error("Passphrase is required to encrypt backup");
  }

  const cryptoApi = getWebCrypto();
  const salt = cryptoApi.getRandomValues(new Uint8Array(16));
  const iv = cryptoApi.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(
    passphrase,
    salt,
    ENCRYPTED_BACKUP_PBKDF2_ITERATIONS,
    "encrypt",
  );

  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const encryptedBuffer = await cryptoApi.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBufferView(iv) },
    key,
    toArrayBufferView(plaintext),
  );

  return {
    format: ENCRYPTED_BACKUP_FORMAT,
    schemaVersion: 1,
    kdf: "PBKDF2",
    hash: "SHA-256",
    iterations: ENCRYPTED_BACKUP_PBKDF2_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
  };
}

/** Decrypts an encrypted backup envelope with a user passphrase and validates its contents. */
export async function decryptBackupEnvelope(
  envelope: EncryptedBackupEnvelope,
  passphrase: string,
): Promise<ParsedBackup> {
  if (!passphrase) {
    throw new Error("Passphrase is required to decrypt backup");
  }

  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ciphertext);
  const key = await deriveAesKey(
    passphrase,
    salt,
    envelope.iterations,
    "decrypt",
  );

  const decryptedBuffer = await getWebCrypto().subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBufferView(iv) },
    key,
    toArrayBufferView(ciphertext),
  );
  const jsonText = new TextDecoder().decode(decryptedBuffer);
  return parseBackupFile(jsonText);
}
