import {
  filterAliasesForAccount,
  getAccountStorageKey,
  isAliasForAccount,
  resolveActiveAccountEmail,
  type StoredAliasEntry,
} from "../../entrypoints/popup/utils";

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

/** Extracts valid stored alias entries while preserving optional website and note metadata. */
export function parseStoredAliases(value: unknown): StoredAliasEntry[] {
  if (!Array.isArray(value)) return [];

  const entries: StoredAliasEntry[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as {
      email?: unknown;
      timestamp?: unknown;
      website?: unknown;
      note?: unknown;
    };
    if (
      typeof candidate.email !== "string" ||
      !candidate.email.trim() ||
      typeof candidate.timestamp !== "number" ||
      !Number.isFinite(candidate.timestamp)
    ) {
      continue;
    }

    entries.push({
      email: candidate.email.trim(),
      timestamp: candidate.timestamp,
      ...(typeof candidate.website === "string" && candidate.website.trim()
        ? { website: candidate.website.trim() }
        : {}),
      ...(typeof candidate.note === "string" && candidate.note.trim()
        ? { note: candidate.note.trim() }
        : {}),
    });
  }
  return entries;
}

/** Atomically saves generated aliases to account-scoped history and increments stats. */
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
    return {
      email,
      timestamp: now - index,
      ...(website || previous?.website
        ? { website: website || previous?.website }
        : {}),
      ...(note || previous?.note ? { note: note || previous?.note } : {}),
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
      email: item.email,
      timestamp: item.timestamp,
      ...(item.website ? { website: item.website } : {}),
    };
    if (cleanedNote) next.note = cleanedNote;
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
