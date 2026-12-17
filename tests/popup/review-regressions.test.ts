import { describe, expect, it } from "vitest";
import {
  buildGmailFilterQuery,
  filterAliases,
  formatAliasesCsv,
  generateDotVariations,
  generateRandomAliases,
  isGmailDomain,
  mergeFavoriteAliases,
  resolveActiveAccountEmail,
  sanitizeTag,
  validateEmail,
} from "../../entrypoints/popup/utils";

describe("PR review regressions", () => {
  it("accepts plus-addressed Gmail usernames", () => {
    expect(validateEmail("user+shopping@gmail.com")).toMatchObject({
      isValid: true,
    });
  });

  it("trims and normalizes a search query before filtering", () => {
    const aliases = [
      { email: "user+shopping@gmail.com", timestamp: 3000 },
      { email: "user+work@gmail.com", timestamp: 2000 },
    ];

    const result = filterAliases(aliases, {
      viewMode: "all",
      favorites: [],
      searchQuery: "  WORK  ",
      filterTag: "all",
      sortBy: "recent",
    });

    expect(result).toEqual([{ email: "user+work@gmail.com", timestamp: 2000 }]);
  });

  it("matches website and note metadata during alias search", () => {
    const aliases = [
      {
        email: "user+abc1@gmail.com",
        timestamp: 2000,
        website: "github",
        note: "OSS billing",
      },
      {
        email: "user+xyz2@gmail.com",
        timestamp: 1000,
        website: "shopee",
        note: "Personal",
      },
    ];

    expect(
      filterAliases(aliases, {
        viewMode: "all",
        favorites: [],
        searchQuery: "billing",
        filterTag: "all",
        sortBy: "recent",
      }),
    ).toHaveLength(1);

    expect(
      filterAliases(aliases, {
        viewMode: "all",
        favorites: [],
        searchQuery: "shopee",
        filterTag: "all",
        sortBy: "recent",
      })[0].email,
    ).toBe("user+xyz2@gmail.com");
  });

  it("never produces consecutive, leading, or trailing dots for dotted usernames", () => {
    const sequential = generateDotVariations("first.last", 20, false);
    const randomized = generateDotVariations("first.last", 15, true);

    expect(sequential.length).toBeGreaterThan(0);
    expect(randomized.length).toBeGreaterThan(0);

    for (const candidate of [...sequential, ...randomized]) {
      expect(candidate).not.toContain("..");
      expect(candidate.startsWith(".")).toBe(false);
      expect(candidate.endsWith(".")).toBe(false);
      expect(candidate.replace(/\./g, "")).toBe("firstlast");
    }
  });

  it("rejects malformed dot placements in email validation", () => {
    expect(validateEmail("user..name@gmail.com").isValid).toBe(false);
    expect(validateEmail(".user@gmail.com").isValid).toBe(false);
    expect(validateEmail("user@.gmail.com").isValid).toBe(false);
    expect(validateEmail("user@gmail.com.").isValid).toBe(false);
  });

  it("recognizes Gmail and Googlemail domains case-insensitively", () => {
    expect(isGmailDomain("user@Gmail.com")).toBe(true);
    expect(isGmailDomain("user@GOOGLEMAIL.COM")).toBe(true);
    expect(isGmailDomain("user@company.com")).toBe(false);
  });

  it("resolves active account email safely with fallbacks", () => {
    expect(
      resolveActiveAccountEmail({
        email_accounts: [
          { email: "first@gmail.com", isActive: false },
          { email: "second@company.com", isActive: true },
        ],
      }),
    ).toBe("second@company.com");
    expect(resolveActiveAccountEmail({ base_email: "  me@gmail.com " })).toBe(
      "me@gmail.com",
    );
  });

  it("sanitizes custom tags safely", () => {
    expect(sanitizeTag("  My Shop @2026  ")).toBe("My-Shop-2026");
    expect(sanitizeTag("---")).toBe("");
    expect(sanitizeTag("..v1..2..")).toBe("v1.2");
    expect(sanitizeTag("a\x00b\x1fc")).toBe("abc");
  });

  it("deduplicates non-timestamp random alias batches", () => {
    const aliases = generateRandomAliases("user@gmail.com", "alphanumeric", 15);
    expect(aliases).toHaveLength(15);
    expect(new Set(aliases).size).toBe(15);
  });

  it("keeps starred aliases visible after recent history rotates", () => {
    const recent = [{ email: "user+new@gmail.com", timestamp: 5000 }];
    const favorites = [
      { email: "user+old@gmail.com", addedAt: 1000 },
      { email: "user+new@gmail.com", addedAt: 4000 },
    ];

    const merged = mergeFavoriteAliases(recent, favorites);
    const filtered = filterAliases(merged, {
      viewMode: "favorites",
      favorites: ["user+old@gmail.com", "user+new@gmail.com"],
      searchQuery: "",
      filterTag: "all",
      sortBy: "recent",
    });

    expect(filtered.map((a) => a.email)).toEqual([
      "user+new@gmail.com",
      "user+old@gmail.com",
    ]);
  });

  it("escapes CSV quotes and handles invalid timestamps gracefully", () => {
    const csv = formatAliasesCsv([
      {
        email: 'user+"test"@gmail.com',
        timestamp: Number.NaN,
        website: "github",
        note: 'Quote "here"',
      },
    ]);

    expect(csv).toContain("Email,Created At,Website,Note");
    expect(csv).toContain(
      '"user+""test""@gmail.com","","github","Quote ""here"""',
    );
  });

  it("filters by lifecycle status and formats Gmail filter queries", () => {
    const aliases = [
      { email: "user+active@gmail.com", timestamp: 3000 },
      {
        email: "user+promo@gmail.com",
        timestamp: 2000,
        status: "burned" as const,
      },
      {
        email: "user+old@gmail.com",
        timestamp: 1000,
        status: "archived" as const,
      },
    ];

    expect(
      filterAliases(aliases, {
        viewMode: "all",
        favorites: [],
        searchQuery: "",
        filterTag: "all",
        filterStatus: "burned",
        sortBy: "recent",
      }).map((item) => item.email),
    ).toEqual(["user+promo@gmail.com"]);

    expect(buildGmailFilterQuery(" user+promo@gmail.com ")).toBe(
      "to:(user+promo@gmail.com)",
    );
  });
});
