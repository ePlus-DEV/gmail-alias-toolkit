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
function getSecureRandomInt(maxExclusive: number): number {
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

/** Generates a random alias tag in the given format; `index` de-duplicates timestamp batches. */
export function generateRandomString(format: RandomFormat, index = 0): string {
  if (format === "private-mail") {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    for (let i = 0; i < 4; i++) {
      result += chars.charAt(getSecureRandomInt(chars.length));
    }
    return `private-mail-${result}`;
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
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(getSecureRandomInt(chars.length));
  }
  return result;
}

export const MAX_RANDOM_ALIASES = 1000;

/** Validate once per batch. Built-in formats produce safe tags by construction. */
export function generateRandomAliases(
  baseEmail: string,
  format: RandomFormat,
  count: number,
): string[] {
  if (!Number.isSafeInteger(count) || count < 1 || count > MAX_RANDOM_ALIASES)
    return [];
  const mailbox = parseMailbox(baseEmail.trim());
  if (!mailbox) return [];
  const prefix = mailbox.username + "+";
  const suffix = "@" + mailbox.domain;
  const start = format === "timestamp" ? Date.now() : 0;
  return Array.from({ length: count }, (_, index) => {
    const tag =
      format === "timestamp"
        ? (start + index).toString(36)
        : generateRandomString(format);
    return prefix + tag + suffix;
  });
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

  const normalizedDomain = mailbox.domain.toLowerCase();
  const isGmail =
    normalizedDomain === "gmail.com" || normalizedDomain === "googlemail.com";

  if (!isGmail) {
    return { isValid: true, warning: "⚠️ Works best with Gmail addresses" };
  }

  return { isValid: true };
}

/** Generates Gmail dot-placement variations of a username, exhaustive or randomized. */
export function generateDotVariations(
  username: string,
  count = 10,
  randomize = false,
): string[] {
  if (username.length < 2) return [];

  const variations: string[] = [];

  if (randomize) {
    for (let i = 0; i < count; i++) {
      const chars = username.split("");
      const maxDots = Math.min(3, chars.length - 1);
      const numDots = Math.floor(Math.random() * maxDots) + 1;
      const positions = new Set<number>();

      while (positions.size < numDots) {
        const pos = Math.floor(Math.random() * (chars.length - 1)) + 1;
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
      variations.push(result);
    }
  } else {
    const len = username.length;
    for (let i = 1; i < len; i++) {
      variations.push(`${username.slice(0, i)}.${username.slice(i)}`);
    }

    if (username.length >= 4) {
      for (let i = 1; i < len - 1; i++) {
        for (let j = i + 1; j < len; j++) {
          variations.push(
            `${username.slice(0, i)}.${username.slice(i, j)}.${username.slice(j)}`,
          );
        }
      }
    }
  }

  return [...new Set(variations)].slice(0, count);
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

/** Filters and sorts aliases by view mode, search query, tag, and sort order. */
export function filterAliases(
  aliases: Array<{ email: string; timestamp: number }>,
  opts: {
    viewMode: "all" | "favorites";
    favorites: string[];
    searchQuery: string;
    filterTag: string;
    sortBy: "recent" | "alphabetical";
  },
): Array<{ email: string; timestamp: number }> {
  const normalizedSearchQuery = opts.searchQuery.trim().toLowerCase();
  const favoriteEmails = new Set(opts.favorites);

  return aliases
    .filter((alias) => {
      if (opts.viewMode === "favorites" && !favoriteEmails.has(alias.email))
        return false;
      if (
        normalizedSearchQuery &&
        !alias.email.toLowerCase().includes(normalizedSearchQuery)
      )
        return false;
      if (opts.filterTag !== "all") {
        const tagMatch = alias.email.match(/\+([^@]+)@/);
        const emailTag = tagMatch ? tagMatch[1] : null;
        if (emailTag !== opts.filterTag) return false;
      }
      return true;
    })
    .sort((a, b) =>
      opts.sortBy === "recent"
        ? b.timestamp - a.timestamp
        : a.email.localeCompare(b.email),
    );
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
