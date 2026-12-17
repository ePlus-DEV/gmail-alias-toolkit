import {
  getDotVariationCandidates,
  isGmailDomain,
  sanitizeTag,
} from "../../entrypoints/popup/utils";

/** Escapes HTML special characters to prevent XSS attacks when rendering inline DOM templates. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Restricts quick generator batch sizes to keep the inline popup responsive. */
export function clampQuickCount(value?: string): number {
  return Math.min(20, Math.max(1, Number.parseInt(value || "5", 10) || 5));
}

/** Converts a custom tag into an alias while preserving complete email addresses. */
export function createCustomAlias(baseEmail: string, value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.includes("@")) return trimmed;

  const cleanTag = sanitizeTag(trimmed);
  if (!cleanTag) return "";

  const atIndex = baseEmail.lastIndexOf("@");
  if (atIndex <= 0) return cleanTag;

  return `${baseEmail.slice(0, atIndex)}+${cleanTag}${baseEmail.slice(atIndex)}`;
}

/** Generates quick Gmail trick variations for the compact inline helper popup. */
export function generateQuickTricks(
  baseEmail: string,
  trick: string,
  count: number,
): string[] {
  const [username, domain] = baseEmail.trim().split("@");
  if (!username || !domain || count <= 0) return [];

  const commonTags = [
    "newsletter",
    "shop",
    "work",
    "personal",
    "test",
    "promo",
    "social",
    "finance",
    "travel",
    "spam",
  ];

  if (trick === "plus") {
    return commonTags
      .slice(0, count)
      .map((tag) => `${username}+${tag}@${domain}`);
  }

  if (trick === "nodots") {
    const noDots = username.replace(/\./g, "");
    return [
      `${noDots}@${domain}`,
      ...commonTags.map((tag) => `${noDots}+${tag}@${domain}`),
    ].slice(0, count);
  }

  const outputDomain =
    trick === "googlemail" && isGmailDomain(baseEmail)
      ? domain.toLowerCase() === "gmail.com"
        ? "googlemail.com"
        : "gmail.com"
      : domain;

  return [
    ...new Set(
      getDotVariationCandidates(username, count).map(
        (variation) => `${variation}@${outputDomain}`,
      ),
    ),
  ];
}
