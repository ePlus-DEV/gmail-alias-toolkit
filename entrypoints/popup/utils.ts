/** Builds a collision-free, case-insensitive storage key for account-scoped data. */
export function getAccountStorageKey(email: string, suffix: string): string {
  const normalized = encodeURIComponent(email.trim().toLowerCase());
  return `${suffix}_${normalized}`;
}

/** Pre-fix (lossy, non-injective) key format kept only for one-time migration. */
export function getLegacyAccountStorageKey(
  email: string,
  suffix: string,
): string {
  const sanitized = email.replace(/[^a-zA-Z0-9]/g, "_");
  return `${suffix}_${sanitized}`;
}

/**
 * Returns the canonical mailbox identity used to decide which account owns an
 * alias. Gmail ignores dots and treats googlemail.com as gmail.com; plus tags
 * are removed for every domain because the extension generates them itself.
 */
function getMailboxIdentity(email: string): string | null {
  const parts = email.trim().toLowerCase().split("@");
  if (parts.length !== 2) return null;

  let [username, domain] = parts;
  username = username.split("+")[0];
  if (!username || !domain) return null;

  if (domain === "gmail.com" || domain === "googlemail.com") {
    username = username.replaceAll(".", "");
    domain = "gmail.com";
  }

  return `${username}@${domain}`;
}

/** Returns whether an email address belongs to consumer Gmail or Googlemail. */
export function isGmailDomain(email: string): boolean {
  const parts = email.trim().toLowerCase().split("@");
  if (parts.length !== 2) return false;
  return parts[1] === "gmail.com" || parts[1] === "googlemail.com";
}

/** Removes accidental whitespace or trailing text appended after a configured Gmail domain. */
export function normalizeConfiguredEmail(email: string): string {
  const trimmed = email.trim();
  const gmailMatch = trimmed.match(
    /^([^@\s]+)@(gmail\.com|googlemail\.com)(?:[^@\s]+)?$/i,
  );

  return gmailMatch
    ? `${gmailMatch[1]}@${gmailMatch[2].toLowerCase()}`
    : trimmed;
}

/** Resolves the active account email from stored account metadata with safe fallbacks. */
export function resolveActiveAccountEmail(
  accountData: {
    email_accounts?: Array<{ email: string; isActive?: boolean }>;
    base_email?: string;
  },
  fallback = "your.email@gmail.com",
): string {
  const accounts = Array.isArray(accountData.email_accounts)
    ? accountData.email_accounts
    : [];
  const active = accounts.find((account) => account?.isActive)?.email;
  return normalizeConfiguredEmail(
    active || accountData.base_email || accounts[0]?.email || fallback,
  );
}

/** Returns whether an alias belongs to the given configured email account. */
export function isAliasForAccount(
  aliasEmail: string,
  accountEmail: string,
): boolean {
  const aliasIdentity = getMailboxIdentity(aliasEmail);
  const accountIdentity = getMailboxIdentity(accountEmail);
  return aliasIdentity !== null && aliasIdentity === accountIdentity;
}

/** Removes history or favorite entries that belong to another account. */
export function filterAliasesForAccount<T extends { email: string }>(
  aliases: T[],
  accountEmail: string,
): T[] {
  return aliases.filter((alias) =>
    isAliasForAccount(alias.email, accountEmail),
  );
}

// Unquoted local parts, including Unicode letters and common plus-tag punctuation.
const localPartPattern =
  /^[\p{L}\p{M}\p{N}!#$%&'*+/=?^_`{|}~-]+(?:\.[\p{L}\p{M}\p{N}!#$%&'*+/=?^_`{|}~-]+)*$/u;
const domainLabelPattern =
  /^[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}-]{0,61}[\p{L}\p{N}\p{M}])?$/u;

/** Normalizes a custom plus-tag by converting whitespace to hyphens and stripping invalid characters. */
export function sanitizeTag(rawTag: string): string {
  return rawTag
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{M}\p{N}!#$%&'*+/=?^_`{|}~.-]/gu, "")
    .replace(/\.{2,}/g, ".")
    .replace(/-{2,}/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "");
}

/** Keep account validation and alias generation consistent without checking DNS. */
function parseMailbox(email: string) {
  const at = email.indexOf("@");
  if (at <= 0 || at !== email.lastIndexOf("@")) return null;
  const username = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (domain.length > 253 || !localPartPattern.test(username)) return null;
  const labels = domain.split(".");
  if (
    labels.length < 2 ||
    !labels.every((label) => domainLabelPattern.test(label))
  )
    return null;
  return { username, domain };
}

/** Creates a plus-addressed alias, or null for a malformed account or tag. */
export function generateAlias(baseEmail: string, tag: string): string | null {
  const normalizedTag = tag.trim();
  if (!localPartPattern.test(normalizedTag)) return null;
  const mailbox = parseMailbox(baseEmail.trim());
  return mailbox
    ? `${mailbox.username}+${normalizedTag}@${mailbox.domain}`
    : null;
}

export type RandomFormat =
  "private-mail" | "alphanumeric" | "words" | "timestamp";

/**
 * Returns a cryptographically secure integer in the range [0, maxExclusive).
 * Uses rejection sampling to avoid modulo bias.
 */
export function getSecureRandomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error("maxExclusive must be a positive integer");
  }

  const array = new Uint32Array(1);
  const maxUint32 = 0x100000000; // 2^32
  const limit = maxUint32 - (maxUint32 % maxExclusive);

  let value: number;
  do {
    crypto.getRandomValues(array);
    value = array[0];
  } while (value >= limit);

  return value % maxExclusive;
}

/** Generates a random lowercase alphanumeric string using crypto.getRandomValues. */
export function generateSecureAlphanumeric(length: number): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(getSecureRandomInt(chars.length));
  }
  return result;
}

/** Generates a random alias tag in the given format; `index` de-duplicates timestamp batches. */
export function generateRandomString(format: RandomFormat, index = 0): string {
  if (format === "private-mail") {
    return `private-mail-${generateSecureAlphanumeric(4)}`;
  }

  if (format === "timestamp") {
    return (Date.now() + index).toString(36);
  }

  if (format === "words") {
    const adjectives = [
      "happy",
      "sunny",
      "calm",
      "bright",
      "swift",
      "brave",
      "cool",
      "smart",
      "quick",
      "zen",
      "wild",
      "free",
      "bold",
      "wise",
      "pure",
      "kind",
      "fair",
      "true",
      "rare",
      "fine",
    ];
    const nouns = [
      "fox",
      "bird",
      "bear",
      "wolf",
      "deer",
      "lion",
      "hawk",
      "eagle",
      "tiger",
      "panda",
      "seal",
      "otter",
      "raven",
      "crane",
      "swan",
      "lynx",
      "coral",
      "pearl",
      "jade",
      "ruby",
    ];
    const adj = adjectives[getSecureRandomInt(adjectives.length)];
    const noun = nouns[getSecureRandomInt(nouns.length)];
    const num = getSecureRandomInt(999);
    return `${adj}-${noun}-${num}`;
  }

  // alphanumeric
  return generateSecureAlphanumeric(8);
}

/** Maximum batch size allowed by generateRandomAliases. */
export const MAX_RANDOM_ALIASES = 1000;

/** Validate once per batch and deduplicate random aliases. Built-in formats produce safe tags by construction. */
export function generateRandomAliases(
  baseEmail: string,
  format: RandomFormat,
  count: number,
): string[] {
  if (!Number.isSafeInteger(count) || count < 1 || count > MAX_RANDOM_ALIASES) {
    return [];
  }
  const mailbox = parseMailbox(baseEmail.trim());
  if (!mailbox) return [];

  if (format === "timestamp") {
    const start = Date.now();
    return Array.from({ length: count }, (_, index) => {
      const tag = (start + index).toString(36);
      return `${mailbox.username}+${tag}@${mailbox.domain}`;
    });
  }

  const seen = new Set<string>();
  const aliases: string[] = [];
  const maxAttempts = count * 3;

  for (
    let attempt = 0;
    attempt < maxAttempts && aliases.length < count;
    attempt++
  ) {
    const tag = generateRandomString(format);
    const alias = `${mailbox.username}+${tag}@${mailbox.domain}`;
    if (!seen.has(alias)) {
      seen.add(alias);
      aliases.push(alias);
    }
  }

  return aliases;
}

type ValidationResult = {
  isValid: boolean;
  error?: string;
  warning?: string;
};

/** Validates an email address; non-Gmail domains pass with a warning. */
export function validateEmail(value: string): ValidationResult {
  const email = value.trim();
  if (!email) return { isValid: false, error: "Email is required" };
  if (!email.includes("@"))
    return { isValid: false, error: "Please enter a valid email address" };

  const mailbox = parseMailbox(email);
  if (!mailbox) return { isValid: false, error: "Invalid email format" };

  if (!isGmailDomain(email)) {
    return { isValid: true, warning: "⚠️ Works best with Gmail addresses" };
  }

  return { isValid: true };
}

/** Generates valid Gmail dot-placement variations of a username without consecutive dots. */
export function generateDotVariations(
  username: string,
  count = 10,
  randomize = false,
): string[] {
  const cleanUsername = username.replace(/\./g, "");
  if (cleanUsername.length < 2 || count <= 0) return [];

  const variations: string[] = [];

  if (randomize) {
    const chars = cleanUsername.split("");
    const maxDots = Math.min(3, chars.length - 1);
    const seen = new Set<string>();
    const maxAttempts = Math.max(20, count * 6);

    for (
      let attempt = 0;
      attempt < maxAttempts && seen.size < count;
      attempt++
    ) {
      const numDots = getSecureRandomInt(maxDots) + 1;
      const positions = new Set<number>();

      while (positions.size < numDots) {
        const pos = getSecureRandomInt(chars.length - 1) + 1;
        positions.add(pos);
      }

      const sortedPositions = Array.from(positions).sort((a, b) => a - b);
      let result = "";
      let lastPos = 0;
      sortedPositions.forEach((pos) => {
        result += `${chars.slice(lastPos, pos).join("")}.`;
        lastPos = pos;
      });
      result += chars.slice(lastPos).join("");

      if (!seen.has(result)) {
        seen.add(result);
        variations.push(result);
      }
    }
  } else {
    const len = cleanUsername.length;
    for (let i = 1; i < len; i++) {
      variations.push(`${cleanUsername.slice(0, i)}.${cleanUsername.slice(i)}`);
    }

    if (cleanUsername.length >= 4) {
      for (let i = 1; i < len - 1; i++) {
        for (let j = i + 1; j < len; j++) {
          variations.push(
            `${cleanUsername.slice(0, i)}.${cleanUsername.slice(i, j)}.${cleanUsername.slice(j)}`,
          );
        }
      }
    }
  }

  const unique = [...new Set(variations)];
  const withoutOriginal = unique.filter((item) => item !== username);
  const candidates = withoutOriginal.length > 0 ? withoutOriginal : unique;
  return candidates.slice(0, count);
}

/** Returns dot variations, or the original username when dots cannot be inserted. */
export function getDotVariationCandidates(
  username: string,
  count = 10,
  randomize = false,
): string[] {
  const variations = generateDotVariations(username, count, randomize);
  return variations.length > 0 ? variations : [username];
}

export type AliasStatus = "active" | "archived" | "burned";

export interface StoredAliasEntry {
  email: string;
  timestamp: number;
  website?: string;
  note?: string;
  status?: AliasStatus;
  useCount?: number;
  lastUsedAt?: number;
}

/** Merges favorite-only entries into history so starred aliases remain visible after rotation. */
export function mergeFavoriteAliases<T extends StoredAliasEntry>(
  recentAliases: T[],
  favoriteEntries: Array<{
    email: string;
    timestamp?: number;
    addedAt?: number;
  }>,
): T[] {
  const byEmail = new Map<string, T>();
  for (const alias of recentAliases) {
    byEmail.set(alias.email, alias);
  }

  for (const fav of favoriteEntries) {
    if (!fav?.email || byEmail.has(fav.email)) continue;
    byEmail.set(fav.email, {
      email: fav.email,
      timestamp: fav.addedAt ?? fav.timestamp ?? 0,
    } as T);
  }

  return Array.from(byEmail.values());
}

/** Returns whether an alias entry matches the normalized search text across email, website, note, and status. */
function matchesAliasSearch(
  alias: StoredAliasEntry,
  normalizedQuery: string,
): boolean {
  if (!normalizedQuery) return true;
  if (alias.email.toLowerCase().includes(normalizedQuery)) return true;
  if (alias.website?.toLowerCase().includes(normalizedQuery)) return true;
  if (alias.note?.toLowerCase().includes(normalizedQuery)) return true;
  return Boolean(alias.status?.toLowerCase().includes(normalizedQuery));
}

/** Filters and sorts aliases by view mode, search query (email/website/note), tag, status, and sort order. */
export function filterAliases<T extends StoredAliasEntry>(
  aliases: T[],
  opts: {
    viewMode: "all" | "favorites";
    favorites: string[];
    searchQuery: string;
    filterTag: string;
    filterStatus?: "all" | AliasStatus;
    sortBy: "recent" | "alphabetical";
  },
): T[] {
  const normalizedSearchQuery = opts.searchQuery.trim().toLowerCase();
  const favoriteEmails = new Set(opts.favorites);
  const expectedStatus = opts.filterStatus || "all";

  return aliases
    .filter((alias) => {
      if (opts.viewMode === "favorites" && !favoriteEmails.has(alias.email)) {
        return false;
      }
      if (
        expectedStatus !== "all" &&
        (alias.status || "active") !== expectedStatus
      ) {
        return false;
      }
      if (!matchesAliasSearch(alias, normalizedSearchQuery)) return false;
      if (opts.filterTag !== "all") {
        const tagMatch = alias.email.match(/\+([^@]+)@/);
        const emailTag = tagMatch ? tagMatch[1] : null;
        if (emailTag !== opts.filterTag) return false;
      }
      return true;
    })
    .sort((a, b) =>
      opts.sortBy === "recent"
        ? (b.lastUsedAt ?? b.timestamp) - (a.lastUsedAt ?? a.timestamp)
        : a.email.localeCompare(b.email),
    );
}

/** Builds a Gmail search filter query matching recipients for the given alias address. */
export function buildGmailFilterQuery(aliasEmail: string): string {
  const trimmed = aliasEmail.trim();
  return trimmed ? `to:(${trimmed})` : "";
}

/** Escapes a single CSV field safely. */
function escapeCsvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/** Formats stored aliases into a safe CSV string with website, note, status, and use count columns. */
export function formatAliasesCsv(aliases: StoredAliasEntry[]): string {
  const rows = aliases.map((alias) => {
    const isoDate = Number.isFinite(alias.timestamp)
      ? new Date(alias.timestamp).toISOString()
      : "";
    return [
      escapeCsvCell(alias.email),
      escapeCsvCell(isoDate),
      escapeCsvCell(alias.website || ""),
      escapeCsvCell(alias.note || ""),
      escapeCsvCell(alias.status || "active"),
      escapeCsvCell(String(alias.useCount ?? 1)),
    ].join(",");
  });
  return `Email,Created At,Website,Note,Status,Uses\n${rows.join("\n")}`;
}

/** Extracts the unique plus-addressing tags used by a history collection. */
export function getAliasTags(aliases: Array<{ email: string }>): string[] {
  return [
    ...new Set(
      aliases
        .map((alias) => alias.email.match(/\+([^@]+)@/)?.[1])
        .filter((tag): tag is string => Boolean(tag)),
    ),
  ];
}

/** Returns a safe page slice and its normalized pagination metadata. */
export function paginateItems<T>(
  items: T[],
  requestedPage: number,
  itemsPerPage: number,
) {
  const safeItemsPerPage = Math.max(1, itemsPerPage);
  const totalPages = Math.max(1, Math.ceil(items.length / safeItemsPerPage));
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
  const startIndex = (currentPage - 1) * safeItemsPerPage;
  const endIndex = startIndex + safeItemsPerPage;

  return {
    items: items.slice(startIndex, endIndex),
    currentPage,
    totalPages,
    startIndex,
    endIndex,
    totalItems: items.length,
  };
}
