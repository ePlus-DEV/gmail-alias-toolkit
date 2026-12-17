import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAccountStorageKey } from "../../entrypoints/popup/utils";
import {
  getAliasesForWebsite,
  saveAliasesToAccountHistory,
  suggestRuleTagForWebsite,
  updateAliasNoteInHistory,
  updateAliasStatusInHistory,
} from "../../src/services/aliasHistoryService";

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
    },
  },
});

describe("aliasHistoryService", () => {
  const accountEmail = "me@gmail.com";

  beforeEach(() => {
    for (const key of Object.keys(mockStorage)) {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete mockStorage[key];
    }
    mockStorage.email_accounts = [
      { id: "1", email: accountEmail, label: "Primary", isActive: true },
    ];
    vi.clearAllMocks();
  });

  it("saves aliases with website metadata and updates tag stats", async () => {
    const history = await saveAliasesToAccountHistory(
      ["me+github@gmail.com", "me+work@gmail.com"],
      { maxRecent: 20, accountEmail, website: "github" },
    );

    expect(history).toHaveLength(2);
    expect(history?.[0]).toMatchObject({
      email: "me+github@gmail.com",
      website: "github",
    });

    const statsKey = getAccountStorageKey(accountEmail, "alias_stats");
    expect(mockStorage[statsKey]).toEqual({
      total: 2,
      tags: { github: 1, work: 1 },
    });
  });

  it("ignores aliases belonging to other accounts", async () => {
    const result = await saveAliasesToAccountHistory(
      ["other+tag@gmail.com"],
      { accountEmail },
    );
    expect(result).toBeNull();
  });

  it("preserves prior website and note metadata when re-saving an alias", async () => {
    await saveAliasesToAccountHistory(["me+shop@gmail.com"], {
      accountEmail,
      website: "amazon",
      note: "Prime order",
    });

    const updated = await saveAliasesToAccountHistory(["me+shop@gmail.com"], {
      accountEmail,
    });

    expect(updated?.[0]).toMatchObject({
      email: "me+shop@gmail.com",
      website: "amazon",
      note: "Prime order",
    });
  });

  it("adds, updates, and clears personal notes on aliases", async () => {
    await saveAliasesToAccountHistory(["me+dev@gmail.com"], {
      accountEmail,
      website: "github",
    });

    let history = await updateAliasNoteInHistory(
      accountEmail,
      "me+dev@gmail.com",
      "OSS account",
    );
    expect(history[0].note).toBe("OSS account");
    expect(history[0].website).toBe("github");

    history = await updateAliasNoteInHistory(
      accountEmail,
      "me+dev@gmail.com",
      "   ",
    );
    expect(history[0].note).toBeUndefined();
  });

  it("tracks useCount, updates alias status, and suggests repeated rule tags", async () => {
    await saveAliasesToAccountHistory(["me+shop@gmail.com"], {
      accountEmail,
      website: "amazon",
    });
    const reused = await saveAliasesToAccountHistory(["me+shop@gmail.com"], {
      accountEmail,
    });
    expect(reused?.[0].useCount).toBe(2);

    const siteAliases = getAliasesForWebsite(
      reused || [],
      "https://www.amazon.com/cart",
    );
    expect(siteAliases).toHaveLength(1);
    expect(
      suggestRuleTagForWebsite(reused || [], "https://www.amazon.com"),
    ).toBe("shop");

    const burned = await updateAliasStatusInHistory(
      accountEmail,
      "me+shop@gmail.com",
      "burned",
    );
    expect(burned[0].status).toBe("burned");
    expect(
      suggestRuleTagForWebsite(burned, "https://www.amazon.com"),
    ).toBeNull();
  });
});
