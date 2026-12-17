import {
  filterAliasesForAccount,
  getAccountStorageKey,
  isAliasForAccount,
  resolveActiveAccountEmail,
  type AliasStatus,
  type StoredAliasEntry,
} from "../../entrypoints/popup/utils";
import { normalizeHostname } from "../utils/hostnameNormalizer";

export interface AliasStats {
  total: number;
  tags: Record<string, number>;
}

export interface SaveAliasesOptions {
  maxRecent?: number;
  accountEmail?: string;
  website?: string;
  note?: string;
}

const VALID_ALIAS_STATUSES = new Set<AliasStatus>([
  "active",
  "archived",
  "burned",
]);

/** Extracts a non-empty trimmed string from an unknown storage field. */
function readNonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/** Applies optional lifecycle fields (status, useCount, lastUsedAt) to a sanitized entry. */
function applyAliasLifecycleMetadata(
  entry: StoredAliasEntry,
  candidate: Record<string, unknown>,
): void {
  const status = candidate.status as AliasStatus;
  if (VALID_ALIAS_STATUSES.has(status) && status !== "active") {
    entry.status = status;
  }
  if (
    typeof candidate.useCount === "number" &&
    Number.isInteger(candidate.useCount) &&
    candidate.useCount >= 1
  ) {
    entry.useCount = candidate.useCount;
  }
  if (
    typeof candidate.lastUsedAt === "number" &&
    Number.isFinite(candidate.lastUsedAt)
  ) {
    entry.lastUsedAt = candidate.lastUsedAt;
  }
}

/** Sanitizes an arbitrary stored alias item into a validated entry with lifecycle metadata. */
function sanitizeStoredAliasItem(item: unknown): StoredAliasEntry | null {
  if (!item || typeof item !== "object") return null;
  const candidate = item as Record<string, unknown>;
  const email = readNonEmptyString(candidate.email);
  if (
    !email ||
    typeof candidate.timestamp !== "number" ||
    !Number.isFinite(candidate.timestamp)
  ) {
    return null;
  }

  const entry: StoredAliasEntry = {
    email,
    timestamp: candidate.timestamp,
  };
  const website = readNonEmptyString(candidate.website);
  const note = readNonEmptyString(candidate.note);
  if (website) entry.website = website;
  if (note) entry.note = note;
  applyAliasLifecycleMetadata(entry, candidate);
  return entry;
}

/** Extracts valid stored alias entries while preserving website, note, and lifecycle metadata. */
export function parseStoredAliases(value: unknown): StoredAliasEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(sanitizeStoredAliasItem)
    .filter((entry): entry is StoredAliasEntry => entry !== null);
}

/** Atomically saves generated aliases to account-scoped history and increments usage counts/stats. */
export async function saveAliasesToAccountHistory(
  emails: string[],
  options: SaveAliasesOptions = {},
): Promise<StoredAliasEntry[] | null> {
  const uniqueEmails = [...new Set(emails.filter(Boolean))];
  if (uniqueEmails.length === 0) return null;

  const accountResult = (await browser.storage.local.get([
    "email_accounts",
    "base_email",
  ])) as {
    email_accounts?: Array<{ email: string; isActive?: boolean }>;
    base_email?: string;
  };
  const activeEmail =
    options.accountEmail?.trim() || resolveActiveAccountEmail(accountResult);

  const scopedEmails = uniqueEmails.filter((email) =>
    isAliasForAccount(email, activeEmail),
  );
  if (scopedEmails.length === 0) return null;

  const maxRecent = Math.max(1, options.maxRecent || 20);
  const historyKey = getAccountStorageKey(activeEmail, "gmail_alias_recent");
  const statsKey = getAccountStorageKey(activeEmail, "alias_stats");

  const result = (await browser.storage.local.get([
    historyKey,
    statsKey,
  ])) as Record<string, unknown>;
  const existingHistory = filterAliasesForAccount(
    parseStoredAliases(result[historyKey]),
    activeEmail,
  );
  const existingByEmail = new Map<string, StoredAliasEntry>(
    existingHistory.map((item) => [item.email, item]),
  );

  const now = Date.now();
  const website = options.website?.trim() || undefined;
  const note = options.note?.trim() || undefined;

  const newAliases: StoredAliasEntry[] = scopedEmails.map((email, index) => {
    const previous = existingByEmail.get(email);
    const nextTimestamp = now - index;
    return {
      email,
      timestamp: nextTimestamp,
      ...(website || previous?.website
        ? { website: website || previous?.website }
        : {}),
      ...(note || previous?.note ? { note: note || previous?.note } : {}),
      ...(previous?.status ? { status: previous.status } : {}),
      useCount: (previous?.useCount ?? 1) + (previous ? 1 : 0),
      lastUsedAt: nextTimestamp,
    };
  });

  const newEmailSet = new Set(scopedEmails);
  const updatedHistory = [
    ...newAliases,
    ...existingHistory.filter((alias) => !newEmailSet.has(alias.email)),
  ].slice(0, maxRecent);

  const rawStats = result[statsKey] as Partial<AliasStats> | undefined;
  const stats: AliasStats = {
    total:
      typeof rawStats?.total === "number" && Number.isFinite(rawStats.total)
        ? rawStats.total
        : 0,
    tags:
      rawStats?.tags && typeof rawStats.tags === "object"
        ? { ...rawStats.tags }
        : {},
  };

  stats.total += scopedEmails.length;
  for (const email of scopedEmails) {
    const tagMatch = email.match(/\+([^@]+)@/);
    if (tagMatch) {
      const tag = tagMatch[1];
      stats.tags[tag] = (stats.tags[tag] || 0) + 1;
    }
  }

  await browser.storage.local.set({
    [historyKey]: updatedHistory,
    [statsKey]: stats,
  });

  return updatedHistory;
}

/** Updates or clears a personal note attached to an alias in recent history. */
export async function updateAliasNoteInHistory(
  accountEmail: string,
  aliasEmail: string,
  note: string,
): Promise<StoredAliasEntry[]> {
  const historyKey = getAccountStorageKey(accountEmail, "gmail_alias_recent");
  const result = (await browser.storage.local.get([historyKey])) as Record<
    string,
    unknown
  >;
  const existing = filterAliasesForAccount(
    parseStoredAliases(result[historyKey]),
    accountEmail,
  );
  const cleanedNote = note.trim();

  let found = false;
  const updated = existing.map((item) => {
    if (item.email !== aliasEmail) return item;
    found = true;
    const next: StoredAliasEntry = {
      ...item,
    };
    if (cleanedNote) {
      next.note = cleanedNote;
    } else {
      delete next.note;
    }
    return next;
  });

  if (!found && cleanedNote) {
    updated.unshift({
      email: aliasEmail,
      timestamp: Date.now(),
      note: cleanedNote,
    });
  }

  await browser.storage.local.set({ [historyKey]: updated });
  return updated;
}

/** Updates the lifecycle status (`active`, `archived`, `burned`) of a stored alias. */
export async function updateAliasStatusInHistory(
  accountEmail: string,
  aliasEmail: string,
  status: AliasStatus,
): Promise<StoredAliasEntry[]> {
  const historyKey = getAccountStorageKey(accountEmail, "gmail_alias_recent");
  const result = (await browser.storage.local.get([historyKey])) as Record<
    string,
    unknown
  >;
  const existing = filterAliasesForAccount(
    parseStoredAliases(result[historyKey]),
    accountEmail,
  );

  let found = false;
  const updated = existing.map((item) => {
    if (item.email !== aliasEmail) return item;
    found = true;
    const next: StoredAliasEntry = { ...item };
    if (status === "active") {
      delete next.status;
    } else {
      next.status = status;
    }
    return next;
  });

  if (!found && status !== "active") {
    updated.unshift({
      email: aliasEmail,
      timestamp: Date.now(),
      status,
    });
  }

  await browser.storage.local.set({ [historyKey]: updated });
  return updated;
}

/** Returns account aliases associated with the given website URL or normalized keyword, newest first. */
export function getAliasesForWebsite(
  aliases: StoredAliasEntry[],
  urlOrHostname: string,
): StoredAliasEntry[] {
  const normalized = normalizeHostname(urlOrHostname);
  if (!normalized) return [];
  const baseNormalized = normalized.replace(/^www\./, "");

  return aliases
    .filter((alias) => {
      const storedSite = alias.website?.toLowerCase();
      if (storedSite) {
        const storedBase = storedSite.replace(/^www\./, "");
        if (storedSite === normalized || storedBase === baseNormalized) {
          return true;
        }
      }
      const tagMatch = alias.email.match(/\+([^@]+)@/);
      const tag = tagMatch?.[1]?.toLowerCase() || "";
      return (
        tag === normalized ||
        tag === baseNormalized ||
        tag.startsWith(`${normalized}-`) ||
        tag.startsWith(`${baseNormalized}-`)
      );
    })
    .sort(
      (a, b) => (b.lastUsedAt ?? b.timestamp) - (a.lastUsedAt ?? a.timestamp),
    );
}

/** Suggests a tag for a new website rule when the user has repeatedly used the same tag on a site. */
export function suggestRuleTagForWebsite(
  aliases: StoredAliasEntry[],
  urlOrHostname: string,
  minOccurrences = 2,
): string | null {
  const siteAliases = getAliasesForWebsite(aliases, urlOrHostname).filter(
    (item) => (item.status || "active") === "active",
  );
  const tagCounts = new Map<string, number>();

  for (const alias of siteAliases) {
    const tagMatch = alias.email.match(/\+([^@]+)@/);
    const tag = tagMatch?.[1];
    if (!tag) continue;
    const weight = alias.useCount ?? 1;
    tagCounts.set(tag, (tagCounts.get(tag) || 0) + weight);
  }

  let bestTag: string | null = null;
  let bestScore = 0;
  for (const [tag, score] of tagCounts.entries()) {
    if (score >= minOccurrences && score > bestScore) {
      bestTag = tag;
      bestScore = score;
    }
  }

  return bestTag;
}
