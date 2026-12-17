import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAccountStorageKey } from "../../entrypoints/popup/utils";
import {
  applyBackupImport,
  DEFAULT_APP_SETTINGS,
  exportFullBackup,
  parseBackupFile,
  sanitizeAppSettings,
} from "../../src/services/backupService";
import { INLINE_DISABLED_SITES_KEY } from "../../src/utils/inlineSiteSettings";
import { WEBSITE_RULES_KEY } from "../../src/services/siteRulesService";

const mockStorage: Record<string, unknown> = {};

vi.stubGlobal("browser", {
  storage: {
    local: {
      get: vi.fn((keys: string | string[]) => {
        const list = Array.isArray(keys) ? keys : [keys];
        const result: Record<string, unknown> = {};
        for (const key of list) {
          if (key in mockStorage) result[key] = mockStorage[key];
        }
        return Promise.resolve(result);
      }),
      set: vi.fn((data: Record<string, unknown>) => {
        Object.assign(mockStorage, data);
        return Promise.resolve();
      }),
      remove: vi.fn((keys: string[]) => {
        for (const key of keys) {
          // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
          delete mockStorage[key];
        }
        return Promise.resolve();
      }),
    },
  },
});

describe("backupService", () => {
  beforeEach(() => {
    for (const key of Object.keys(mockStorage)) {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete mockStorage[key];
    }
    vi.clearAllMocks();
  });

  it("sanitizes corrupted settings values safely", () => {
    const sanitized = sanitizeAppSettings({
      customPresets: [
        null,
        { label: " Work ", tag: "work dev" },
        { label: "Work", tag: "work-dev" },
        { label: "", tag: "bad" },
      ],
      maxHistory: 99999,
      theme: "neon",
      badgeDisplay: "invalid",
      randomFormat: "bogus",
      showNotifications: "yes",
    });

    expect(sanitized.maxHistory).toBe(500);
    expect(sanitized.theme).toBe(DEFAULT_APP_SETTINGS.theme);
    expect(sanitized.badgeDisplay).toBe(DEFAULT_APP_SETTINGS.badgeDisplay);
    expect(sanitized.randomFormat).toBe(DEFAULT_APP_SETTINGS.randomFormat);
    expect(sanitized.showNotifications).toBe(true);
    expect(sanitized.customPresets).toHaveLength(1);
    expect(sanitized.customPresets[0]).toMatchObject({
      label: "Work",
      tag: "work-dev",
    });
  });

  it("rejects non-object and unrecognized JSON files", () => {
    expect(() => parseBackupFile("null")).toThrow();
    expect(() => parseBackupFile("[]")).toThrow();
    expect(() => parseBackupFile('{"foo": "bar"}')).toThrow();
  });

  it("parses legacy settings-only JSON exports", () => {
    const parsed = parseBackupFile(
      JSON.stringify({
        customPresets: [{ id: "1", label: "Shop", tag: "shop" }],
        maxHistory: 50,
      }),
    );

    expect(parsed.summary.isLegacySettingsOnly).toBe(true);
    expect(parsed.summary.presetsCount).toBe(1);
    expect(parsed.payload.settings.maxHistory).toBe(50);
  });

  it("exports and imports a full v2 backup in merge and replace modes", async () => {
    const accountEmail = "me@gmail.com";
    mockStorage.app_settings = {
      ...DEFAULT_APP_SETTINGS,
      customPresets: [{ id: "1", label: "Work", tag: "work" }],
      maxHistory: 50,
    };
    mockStorage.email_accounts = [
      { id: "acc-1", email: accountEmail, label: "Main", isActive: true },
    ];
    mockStorage[INLINE_DISABLED_SITES_KEY] = ["example.com"];
    mockStorage[WEBSITE_RULES_KEY] = [
      { site: "github.com", tag: "dev", mode: "reuse", updatedAt: 10 },
    ];
    mockStorage[getAccountStorageKey(accountEmail, "gmail_alias_recent")] = [
      {
        email: "me+dev@gmail.com",
        timestamp: 100,
        website: "github",
        note: "Main repo",
      },
    ];
    mockStorage[getAccountStorageKey(accountEmail, "favorites")] = [
      { id: "fav-1", email: "me+dev@gmail.com", addedAt: 100 },
    ];
    mockStorage[getAccountStorageKey(accountEmail, "alias_stats")] = {
      total: 3,
      tags: { dev: 3 },
    };

    const backup = await exportFullBackup();
    const parsed = parseBackupFile(JSON.stringify(backup));

    expect(parsed.summary).toEqual({
      isLegacySettingsOnly: false,
      accountsCount: 1,
      aliasesCount: 1,
      favoritesCount: 1,
      presetsCount: 1,
      siteRulesCount: 1,
      disabledSitesCount: 1,
    });

    // Replace into a fresh state with a different existing account
    mockStorage.email_accounts = [
      { id: "old", email: "old@gmail.com", label: "Old", isActive: true },
    ];
    mockStorage[getAccountStorageKey("old@gmail.com", "gmail_alias_recent")] = [
      { email: "old+test@gmail.com", timestamp: 50 },
    ];

    await applyBackupImport(parsed, "replace");
    expect(
      mockStorage[getAccountStorageKey("old@gmail.com", "gmail_alias_recent")],
    ).toBeUndefined();
    expect(
      mockStorage[getAccountStorageKey(accountEmail, "gmail_alias_recent")],
    ).toHaveLength(1);

    // Merge an incoming second account
    const secondBackup = parseBackupFile(
      JSON.stringify({
        schemaVersion: 2,
        exportedAt: "2026-10-06T00:00:00.000Z",
        settings: {
          ...DEFAULT_APP_SETTINGS,
          customPresets: [{ id: "2", label: "Travel", tag: "travel" }],
        },
        emailAccounts: [
          {
            id: "acc-2",
            email: "work@company.com",
            label: "Work",
            isActive: true,
          },
        ],
        disabledInlineSites: ["another.org"],
        siteRules: [
          { site: "booking.com", tag: "travel", mode: "new", updatedAt: 20 },
        ],
        accountsData: {
          "work@company.com": {
            history: [{ email: "work+travel@company.com", timestamp: 200 }],
            favorites: [],
            stats: { total: 1, tags: { travel: 1 } },
            websiteAliases: {},
          },
        },
      }),
    );

    const mergedSettings = await applyBackupImport(secondBackup, "merge");
    expect(mergedSettings.customPresets).toHaveLength(2);
    expect(
      (mockStorage.email_accounts as Array<{ email: string }>).map(
        (a) => a.email,
      ),
    ).toEqual(["me@gmail.com", "work@company.com"]);
    expect(mockStorage[INLINE_DISABLED_SITES_KEY]).toEqual([
      "another.org",
      "example.com",
    ]);
    expect(mockStorage[WEBSITE_RULES_KEY]).toHaveLength(2);
  });
});
