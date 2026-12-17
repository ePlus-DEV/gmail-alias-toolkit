import { normalizeHostname } from "../utils/hostnameNormalizer";
import { normalizeSiteHostname } from "../utils/inlineSiteSettings";
import {
  sanitizeTag,
  validateEmail,
  type RandomFormat,
} from "../../entrypoints/popup/utils";

export const WEBSITE_RULES_KEY = "website_rules";

export type WebsiteRuleMode = "reuse" | "new";
export type WebsiteRuleFormat = "tag" | RandomFormat;

const VALID_RULE_FORMATS = new Set<WebsiteRuleFormat>([
  "tag",
  "private-mail",
  "alphanumeric",
  "words",
  "timestamp",
]);

export interface WebsiteRule {
  site: string;
  tag: string;
  accountEmail?: string;
  mode?: WebsiteRuleMode;
  randomFormat?: WebsiteRuleFormat;
  updatedAt: number;
}

/** Extracts a normalized site hostname (e.g., "github.com") from an HTTP(S) URL or hostname string. */
export function extractRuleSiteKey(urlOrHostname: string): string | null {
  if (!urlOrHostname || typeof urlOrHostname !== "string") return null;
  const trimmed = urlOrHostname.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  if (
    /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) &&
    !/^https?:\/\//i.test(trimmed)
  ) {
    return null;
  }
  if (
    /^(about|blob|chrome|chrome-extension|data|edge|file|javascript|mailto|moz-extension|opera|safari-extension):/i.test(
      trimmed,
    )
  ) {
    return null;
  }

  try {
    const withScheme = /^[a-z]+:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withScheme);
    const normalized = normalizeSiteHostname(parsed.hostname);
    if (normalized) return normalized;
  } catch {
    // Fall back to hostname normalization below.
  }

  return normalizeHostname(trimmed);
}

/** Resolves an optional finite timestamp, defaulting to the current epoch time. */
function readValidTimestamp(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : Date.now();
}

/** Resolves an optional non-default random format for website rules. */
function readRuleRandomFormat(value: unknown): WebsiteRuleFormat | undefined {
  const fmt = value as WebsiteRuleFormat;
  return VALID_RULE_FORMATS.has(fmt) && fmt !== "tag" ? fmt : undefined;
}

/** Sanitizes one arbitrary website rule entry from storage or backup import. */
function sanitizeWebsiteRuleItem(item: unknown): WebsiteRule | null {
  if (!item || typeof item !== "object") return null;
  const candidate = item as Record<string, unknown>;
  const site =
    typeof candidate.site === "string"
      ? extractRuleSiteKey(candidate.site)
      : null;
  const tag =
    typeof candidate.tag === "string" ? sanitizeTag(candidate.tag) : "";
  if (!site || !tag) return null;

  const accountEmail =
    typeof candidate.accountEmail === "string" &&
    validateEmail(candidate.accountEmail).isValid
      ? candidate.accountEmail.trim()
      : undefined;
  const randomFormat = readRuleRandomFormat(candidate.randomFormat);
  const rule: WebsiteRule = {
    site,
    tag,
    mode: candidate.mode === "new" ? "new" : "reuse",
    updatedAt: readValidTimestamp(candidate.updatedAt),
  };
  if (accountEmail) rule.accountEmail = accountEmail;
  if (randomFormat) rule.randomFormat = randomFormat;
  return rule;
}

/** Sanitizes an arbitrary value from storage or backup import into valid website rules. */
export function parseWebsiteRules(value: unknown): WebsiteRule[] {
  if (!Array.isArray(value)) return [];

  const bySite = new Map<string, WebsiteRule>();
  for (const item of value) {
    const rule = sanitizeWebsiteRuleItem(item);
    if (rule) bySite.set(rule.site, rule);
  }

  return Array.from(bySite.values()).sort((a, b) =>
    a.site.localeCompare(b.site),
  );
}

/** Finds the most specific matching rule for a URL or hostname (exact, parent domain, or keyword). */
export function matchWebsiteRule(
  rules: WebsiteRule[],
  urlOrHostname: string,
): WebsiteRule | null {
  const siteKey = extractRuleSiteKey(urlOrHostname);
  const keywordKey = normalizeHostname(urlOrHostname);
  if (!siteKey && !keywordKey) return null;

  if (siteKey) {
    const exactMatch = rules.find((rule) => rule.site === siteKey);
    if (exactMatch) return exactMatch;

    const parentMatches = rules
      .filter((rule) => siteKey.endsWith(`.${rule.site}`))
      .sort((a, b) => b.site.length - a.site.length);
    if (parentMatches.length > 0) return parentMatches[0];
  }

  if (keywordKey) {
    const keywordMatch = rules.find((rule) => rule.site === keywordKey);
    if (keywordMatch) return keywordMatch;
  }

  return null;
}

/** Loads all saved per-website alias rules from extension storage. */
export async function getWebsiteRules(): Promise<WebsiteRule[]> {
  try {
    const result = await browser.storage.local.get([WEBSITE_RULES_KEY]);
    return parseWebsiteRules(result[WEBSITE_RULES_KEY]);
  } catch {
    return [];
  }
}

/** Resolves the matching website rule for the given URL or hostname, if any. */
export async function getWebsiteRuleForUrl(
  urlOrHostname: string,
): Promise<WebsiteRule | null> {
  const rules = await getWebsiteRules();
  return matchWebsiteRule(rules, urlOrHostname);
}

/** Saves or updates a per-website alias rule. Returns the normalized rule, or null if invalid. */
export async function saveWebsiteRule(input: {
  site: string;
  tag: string;
  accountEmail?: string;
  mode?: WebsiteRuleMode;
  randomFormat?: WebsiteRuleFormat;
}): Promise<WebsiteRule | null> {
  const site = extractRuleSiteKey(input.site);
  const tag = sanitizeTag(input.tag);
  if (!site || !tag) return null;

  const accountEmail =
    input.accountEmail && validateEmail(input.accountEmail).isValid
      ? input.accountEmail.trim()
      : undefined;
  const randomFormat = VALID_RULE_FORMATS.has(
    input.randomFormat as WebsiteRuleFormat,
  )
    ? (input.randomFormat as WebsiteRuleFormat)
    : undefined;

  const rules = await getWebsiteRules();
  const nextRule: WebsiteRule = {
    site,
    tag,
    ...(accountEmail ? { accountEmail } : {}),
    mode: input.mode === "new" ? "new" : "reuse",
    ...(randomFormat && randomFormat !== "tag" ? { randomFormat } : {}),
    updatedAt: Date.now(),
  };

  const nextRules = [
    ...rules.filter((rule) => rule.site !== site),
    nextRule,
  ].sort((a, b) => a.site.localeCompare(b.site));

  await browser.storage.local.set({ [WEBSITE_RULES_KEY]: nextRules });
  return nextRule;
}

/** Deletes a saved per-website alias rule by its site key. */
export async function deleteWebsiteRule(site: string): Promise<WebsiteRule[]> {
  const normalizedSite = extractRuleSiteKey(site) ?? site.trim().toLowerCase();
  const rules = await getWebsiteRules();
  const nextRules = rules.filter((rule) => rule.site !== normalizedSite);
  await browser.storage.local.set({ [WEBSITE_RULES_KEY]: nextRules });
  return nextRules;
}
