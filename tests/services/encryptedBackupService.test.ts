import { webcrypto } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_APP_SETTINGS,
  type FullBackupPayload,
} from "../../src/services/backupService";
import {
  decryptBackupEnvelope,
  ENCRYPTED_BACKUP_FORMAT,
  encryptBackupPayload,
  isEncryptedBackupEnvelope,
  parseEncryptedBackupText,
} from "../../src/services/encryptedBackupService";

beforeAll(() => {
  if (!globalThis.crypto?.subtle) {
    vi.stubGlobal("crypto", webcrypto);
  }
});

/** Sample portable v2 backup payload used for encryption round-trip tests. */
const samplePayload: FullBackupPayload = {
  schemaVersion: 2,
  exportedAt: "2026-12-17T08:00:00.000Z",
  settings: {
    ...DEFAULT_APP_SETTINGS,
    customPresets: [{ id: "1", label: "Work", tag: "work" }],
  },
  emailAccounts: [
    { id: "1", email: "me@gmail.com", label: "Main", isActive: true },
  ],
  disabledInlineSites: ["example.com"],
  siteRules: [
    {
      site: "github.com",
      tag: "oss",
      accountEmail: "me@gmail.com",
      mode: "reuse",
      updatedAt: 1000,
    },
  ],
  accountsData: {
    "me@gmail.com": {
      history: [
        {
          email: "me+oss@gmail.com",
          timestamp: 2000,
          website: "github",
          note: "Public OSS",
          status: "burned",
          useCount: 3,
          lastUsedAt: 2500,
        },
      ],
      favorites: [{ email: "me+oss@gmail.com", addedAt: 2000 }],
      stats: { total: 3, tags: { oss: 3 } },
      websiteAliases: {
        github: {
          alias: "me+oss@gmail.com",
          timestamp: 2000,
          generatedCount: 1,
        },
      },
    },
  },
};

describe("encryptedBackupService", () => {
  it("encrypts and decrypts a full v2 backup payload cleanly", async () => {
    const envelope = await encryptBackupPayload(
      samplePayload,
      "correct-horse-battery",
    );

    expect(envelope.format).toBe(ENCRYPTED_BACKUP_FORMAT);
    expect(envelope.schemaVersion).toBe(1);
    expect(isEncryptedBackupEnvelope(envelope)).toBe(true);

    const parsed = await decryptBackupEnvelope(
      envelope,
      "correct-horse-battery",
    );
    expect(parsed.payload.emailAccounts[0].email).toBe("me@gmail.com");
    expect(parsed.payload.siteRules[0].tag).toBe("oss");
    expect(
      parsed.payload.accountsData["me@gmail.com"].history[0],
    ).toMatchObject({
      email: "me+oss@gmail.com",
      note: "Public OSS",
      status: "burned",
      useCount: 3,
    });
  });

  it("rejects decryption with an incorrect passphrase", async () => {
    const envelope = await encryptBackupPayload(samplePayload, "secret-1");
    await expect(
      decryptBackupEnvelope(envelope, "wrong-secret"),
    ).rejects.toThrow();
  });

  it("rejects empty passphrases", async () => {
    await expect(encryptBackupPayload(samplePayload, "")).rejects.toThrow();
    const envelope = await encryptBackupPayload(samplePayload, "valid");
    await expect(decryptBackupEnvelope(envelope, "")).rejects.toThrow();
  });

  it("detects valid encrypted envelopes and ignores plain JSON backups", () => {
    expect(parseEncryptedBackupText(JSON.stringify(samplePayload))).toBeNull();
    expect(parseEncryptedBackupText("not json")).toBeNull();
    expect(
      isEncryptedBackupEnvelope({
        format: ENCRYPTED_BACKUP_FORMAT,
        schemaVersion: 1,
        kdf: "PBKDF2",
        hash: "SHA-256",
        iterations: 1000, // too low
        salt: "a",
        iv: "b",
        ciphertext: "c",
      }),
    ).toBe(false);
  });
});
