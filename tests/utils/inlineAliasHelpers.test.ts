import { describe, expect, it } from "vitest";
import {
  clampQuickCount,
  createCustomAlias,
  escapeHtml,
  generateQuickTricks,
} from "../../src/utils/inlineAliasHelpers";

describe("inlineAliasHelpers", () => {
  it("escapes HTML special characters safely", () => {
    expect(escapeHtml(`<img src="x" onerror='alert(1)'> & more`)).toBe(
      "&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt; &amp; more",
    );
  });

  it("clamps quick generator count between 1 and 20", () => {
    expect(clampQuickCount(undefined)).toBe(5);
    expect(clampQuickCount("-3")).toBe(1);
    expect(clampQuickCount("50")).toBe(20);
    expect(clampQuickCount("8")).toBe(8);
  });

  it("sanitizes tags in createCustomAlias while keeping complete emails", () => {
    expect(createCustomAlias("user@gmail.com", "  my shop  ")).toBe(
      "user+my-shop@gmail.com",
    );
    expect(createCustomAlias("user@gmail.com", "custom@example.com")).toBe(
      "custom@example.com",
    );
    expect(createCustomAlias("user@gmail.com", "   ")).toBe("");
  });

  it("preserves Workspace domains for googlemail trick", () => {
    expect(generateQuickTricks("alice@company.com", "googlemail", 2)).toEqual([
      "a.lice@company.com",
      "al.ice@company.com",
    ]);

    expect(generateQuickTricks("alice@gmail.com", "googlemail", 1)).toEqual([
      "a.lice@googlemail.com",
    ]);
  });
});
