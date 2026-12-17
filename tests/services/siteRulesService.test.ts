import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteWebsiteRule,
  extractRuleSiteKey,
  getWebsiteRuleForUrl,
  getWebsiteRules,
  matchWebsiteRule,
  parseWebsiteRules,
  saveWebsiteRule,
  WEBSITE_RULES_KEY,
  type WebsiteRule,
} from "../../src/services/siteRulesService";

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

describe("siteRulesService", () => {
  beforeEach(() => {
    for (const key of Object.keys(mockStorage)) {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete mockStorage[key];
    }
    vi.clearAllMocks();
  });

  it("extracts normalized site rule keys from URLs and hostnames", () => {
    expect(extractRuleSiteKey("https://www.github.com/login")).toBe(
      "github.com",
    );
    expect(extractRuleSiteKey("api.github.com")).toBe("api.github.com");
    expect(extractRuleSiteKey("not a valid host")).toBeNull();
  });

  it("sanitizes invalid rules and normalizes tags", () => {
    const parsed = parseWebsiteRules([
      null,
      { site: "https://WWW.GitHub.com", tag: "  dev team  ", mode: "new" },
      { site: "", tag: "ignored" },
      { site: "amazon.com", tag: "   " },
    ]);

    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      site: "github.com",
      tag: "dev-team",
      mode: "new",
    });
  });

  it("matches exact domain, closest parent domain, and keyword fallback", () => {
    const rules: WebsiteRule[] = [
      { site: "github.com", tag: "github-root", mode: "reuse", updatedAt: 1 },
      {
        site: "gist.github.com",
        tag: "gists",
        mode: "reuse",
        updatedAt: 2,
      },
      { site: "amazon", tag: "shopping", mode: "reuse", updatedAt: 3 },
    ];

    expect(matchWebsiteRule(rules, "https://gist.github.com/user")?.tag).toBe(
      "gists",
    );
    expect(matchWebsiteRule(rules, "https://api.github.com/v3")?.tag).toBe(
      "github-root",
    );
    expect(matchWebsiteRule(rules, "https://amazon.co.jp/dp/1")?.tag).toBe(
      "shopping",
    );
    expect(matchWebsiteRule(rules, "https://example.org")).toBeNull();
  });

  it("saves, reads, and deletes site rules in storage", async () => {
    const saved = await saveWebsiteRule({
      site: "https://www.shopee.vn/cart",
      tag: "shopping",
      accountEmail: "me@gmail.com",
      mode: "new",
    });

    expect(saved).toMatchObject({
      site: "shopee.vn",
      tag: "shopping",
      accountEmail: "me@gmail.com",
      mode: "new",
    });
    expect(mockStorage[WEBSITE_RULES_KEY]).toHaveLength(1);

    const matched = await getWebsiteRuleForUrl("https://mall.shopee.vn");
    expect(matched?.tag).toBe("shopping");

    const remaining = await deleteWebsiteRule("shopee.vn");
    expect(remaining).toEqual([]);
    expect(await getWebsiteRules()).toEqual([]);

    const formatRule = await saveWebsiteRule({
      site: "booking.com",
      tag: "travel",
      mode: "new",
      randomFormat: "words",
    });
    expect(formatRule?.randomFormat).toBe("words");
  });
});
