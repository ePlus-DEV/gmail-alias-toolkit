import {
  filterAliasesForAccount,
  getAccountStorageKey,
  sanitizeTag,
  validateEmail,
  type RandomFormat,
  type StoredAliasEntry,
} from "../../entrypoints/popup/utils";
import {
  INLINE_DISABLED_SITES_KEY,
  parseDisabledInlineSites,
} from "../utils/inlineSiteSettings";
import { parseStoredAliases, type AliasStats } from "./aliasHistoryService";
import {
  parseWebsiteRules,
  WEBSITE_RULES_KEY,
  type WebsiteRule,
} from "./siteRulesService";
import type { WebsiteAliasEntry } from "./websiteAliasService";

export interface CustomPreset {
  id: string;
  label: string;
  tag: string;
}

export interface EmailAccount {
  id: string;
  email: string;
  label: string;
  isActive: boolean;
}

export interface FavoriteEntry {
  id?: string;
  email: string;
  addedAt?: number;
  timestamp?: number;
}

export type ThemeSetting = "light" | "dark" | "auto";
export type BadgeDisplaySetting =
  "none" | "total" | "today" | "week" | "all-time";

export interface AppSettings {
  customPresets: CustomPreset[];
  maxHistory: number;
  theme: ThemeSetting;
  showNotifications: boolean;
  badgeDisplay: BadgeDisplaySetting;
  randomFormat: RandomFormat;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  customPresets: [],
  maxHistory: 20,
  theme: "light",
  showNotifications: true,
  badgeDisplay: "all-time",
  randomFormat: "private-mail",
};

export interface AccountBackupData {
  history: StoredAliasEntry[];
  favorites: FavoriteEntry[];
  stats: AliasStats;
  websiteAliases: Record<string, WebsiteAliasEntry>;
}

export interface FullBackupPayload {
  schemaVersion: 2;
  exportedAt: string;
  settings: AppSettings;
  emailAccounts: EmailAccount[];
  disabledInlineSites: string[];
  siteRules: WebsiteRule[];
  accountsData: Record<string, AccountBackupData>;
}

export interface BackupImportSummary {
  isLegacySettingsOnly: boolean;
  accountsCount: number;
  aliasesCount: number;
  favoritesCount: number;
  presetsCount: number;
  siteRulesCount: number;
  disabledSitesCount: number;
}

export interface ParsedBackup {
  payload: FullBackupPayload;
  summary: BackupImportSummary;
}

const VALID_THEMES = new Set<ThemeSetting>(["light", "dark", "auto"]);
const VALID_BADGE_MODES = new Set<BadgeDisplaySetting>([
  "none",
  "total",
  "today",
  "week",
  "all-time",
]);
const VALID_RANDOM_FORMATS = new Set<RandomFormat>([
  "private-mail",
  "alphanumeric",
  "words",
  "timestamp",
]);

/** Sanitizes an arbitrary settings object against defaults and valid enums. */
export function sanitizeAppSettings(
  raw: unknown,
  fallback: AppSettings = DEFAULT_APP_SETTINGS,
): AppSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...fallback, customPresets: [...fallback.customPresets] };
  }

  const candidate = raw as Record<string, unknown>;
  const rawPresets = Array.isArray(candidate.customPresets)
    ? candidate.customPresets
    : fallback.customPresets;
  const presets: CustomPreset[] = [];
  const seenPresetKeys = new Set<string>();

  for (const [index, preset] of rawPresets.entries()) {
    if (!preset || typeof preset !== "object") continue;
    const item = preset as { id?: unknown; label?: unknown; tag?: unknown };
    const label = typeof item.label === "string" ? item.label.trim() : "";
    const tag = typeof item.tag === "string" ? sanitizeTag(item.tag) : "";
    if (!label || !tag) continue;

    const dedupeKey = `${label.toLowerCase()}::${tag.toLowerCase()}`;
    if (seenPresetKeys.has(dedupeKey)) continue;
    seenPresetKeys.add(dedupeKey);

    const id =
      typeof item.id === "string" && item.id.trim()
        ? item.id.trim()
        : `preset-${index}-${tag}`;
    presets.push({ id, label, tag });
  }

  const rawMaxHistory = Number(candidate.maxHistory);
  const maxHistory = Number.isFinite(rawMaxHistory)
    ? Math.min(500, Math.max(20, Math.round(rawMaxHistory)))
    : fallback.maxHistory;

  const theme = VALID_THEMES.has(candidate.theme as ThemeSetting)
    ? (candidate.theme as ThemeSetting)
    : fallback.theme;

  const badgeDisplay = VALID_BADGE_MODES.has(
    candidate.badgeDisplay as BadgeDisplaySetting,
  )
    ? (candidate.badgeDisplay as BadgeDisplaySetting)
    : fallback.badgeDisplay;

  const randomFormat = VALID_RANDOM_FORMATS.has(
    candidate.randomFormat as RandomFormat,
  )
    ? (candidate.randomFormat as RandomFormat)
    : fallback.randomFormat;

  const showNotifications =
    typeof candidate.showNotifications === "boolean"
      ? candidate.showNotifications
      : fallback.showNotifications;

  return {
    customPresets: presets,
    maxHistory,
    theme,
    showNotifications,
    badgeDisplay,
    randomFormat,
  };
}

/** Sanitizes an accounts array while preserving one active account when non-empty. */
function parseEmailAccounts(value: unknown): EmailAccount[] {
  if (!Array.isArray(value)) return [];
  const accounts: EmailAccount[] = [];
  const seenEmails = new Set<string>();

  for (const [index, entry] of value.entries()) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as {
      id?: unknown;
      email?: unknown;
      label?: unknown;
      isActive?: unknown;
    };
    const email = typeof item.email === "string" ? item.email.trim() : "";
    if (!email || !validateEmail(email).isValid) continue;

    const normalized = email.toLowerCase();
    if (seenEmails.has(normalized)) continue;
    seenEmails.add(normalized);

    const label =
      typeof item.label === "string" && item.label.trim()
        ? item.label.trim()
        : email.split("@")[0];
    const id =
      typeof item.id === "string" && item.id.trim()
        ? item.id.trim()
        : `account-${index}-${normalized}`;

    accounts.push({
      id,
      email,
      label,
      isActive: Boolean(item.isActive),
    });
  }

  if (accounts.length > 0 && !accounts.some((acc) => acc.isActive)) {
    accounts[0].isActive = true;
  } else if (accounts.filter((acc) => acc.isActive).length > 1) {
    let foundActive = false;
    for (const acc of accounts) {
      if (acc.isActive && !foundActive) {
        foundActive = true;
      } else {
        acc.isActive = false;
      }
    }
  }

  return accounts;
}

/** Sanitizes favorite entries from storage or backup files. */
function parseFavoriteEntries(
  value: unknown,
  accountEmail: string,
): FavoriteEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: FavoriteEntry[] = [];
  const seen = new Set<string>();

  for (const [index, entry] of value.entries()) {
    const email =
      typeof entry === "string"
        ? entry.trim()
        : entry && typeof entry === "object"
          ? String((entry as { email?: unknown }).email || "").trim()
          : "";
    if (!email || seen.has(email)) continue;

    seen.add(email);
    const obj =
      entry && typeof entry === "object"
        ? (entry as { id?: unknown; addedAt?: unknown; timestamp?: unknown })
        : {};
    entries.push({
      id:
        typeof obj.id === "string" && obj.id
          ? obj.id
          : `fav-${index}-${Date.now()}`,
      email,
      ...(typeof obj.addedAt === "number" && Number.isFinite(obj.addedAt)
        ? { addedAt: obj.addedAt }
        : {}),
      ...(typeof obj.timestamp === "number" && Number.isFinite(obj.timestamp)
        ? { timestamp: obj.timestamp }
        : {}),
    });
  }

  return filterAliasesForAccount(entries, accountEmail);
}

/** Sanitizes stats object from storage or backup files. */
function parseAliasStats(value: unknown): AliasStats {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { total: 0, tags: {} };
  }
  const candidate = value as { total?: unknown; tags?: unknown };
  const total =
    typeof candidate.total === "number" &&
    Number.isFinite(candidate.total) &&
    candidate.total >= 0
      ? Math.floor(candidate.total)
      : 0;
  const tags: Record<string, number> = {};
  if (
    candidate.tags &&
    typeof candidate.tags === "object" &&
    !Array.isArray(candidate.tags)
  ) {
    for (const [tag, count] of Object.entries(
      candidate.tags as Record<string, unknown>,
    )) {
      if (typeof count === "number" && Number.isFinite(count) && count > 0) {
        tags[tag] = Math.floor(count);
      }
    }
  }
  return { total, tags };
}

/** Sanitizes a website alias map for one account. */
function parseWebsiteAliasMap(
  value: unknown,
  accountEmail: string,
): Record<string, WebsiteAliasEntry> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const map: Record<string, WebsiteAliasEntry> = {};

  for (const [site, rawEntry] of Object.entries(
    value as Record<string, unknown>,
  )) {
    if (!rawEntry || typeof rawEntry !== "object") continue;
    const entry = rawEntry as {
      alias?: unknown;
      timestamp?: unknown;
      generatedCount?: unknown;
    };
    const alias = typeof entry.alias === "string" ? entry.alias.trim() : "";
    if (!site || !alias) continue;
    if (filterAliasesForAccount([{ email: alias }], accountEmail).length === 0)
      continue;

    map[site] = {
      alias,
      timestamp:
        typeof entry.timestamp === "number" && Number.isFinite(entry.timestamp)
          ? entry.timestamp
          : Date.now(),
      generatedCount:
        typeof entry.generatedCount === "number" &&
        Number.isFinite(entry.generatedCount) &&
        entry.generatedCount > 0
          ? Math.floor(entry.generatedCount)
          : 1,
    };
  }

  return map;
}

const LEGACY_SETTINGS_KEYS = [
  "customPresets",
  "maxHistory",
  "theme",
  "showNotifications",
  "badgeDisplay",
  "randomFormat",
];

/** Parses and validates either a full v2 backup JSON or a legacy v1 settings JSON file. */
export function parseBackupFile(rawText: string): ParsedBackup {
  const parsed = JSON.parse(rawText) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Invalid backup format");
  }

  const record = parsed as Record<string, unknown>;
  const isV2 =
    record.schemaVersion === 2 ||
    "settings" in record ||
    "emailAccounts" in record ||
    "accountsData" in record;

  if (!isV2) {
    const hasRecognizedKey = LEGACY_SETTINGS_KEYS.some((key) => key in record);
    if (!hasRecognizedKey) {
      throw new Error("Unrecognized settings format");
    }

    const settings = sanitizeAppSettings(record);
    return {
      payload: {
        schemaVersion: 2,
        exportedAt: new Date().toISOString(),
        settings,
        emailAccounts: [],
        disabledInlineSites: [],
        siteRules: [],
        accountsData: {},
      },
      summary: {
        isLegacySettingsOnly: true,
        accountsCount: 0,
        aliasesCount: 0,
        favoritesCount: 0,
        presetsCount: settings.customPresets.length,
        siteRulesCount: 0,
        disabledSitesCount: 0,
      },
    };
  }

  const settings = sanitizeAppSettings(record.settings);
  const emailAccounts = parseEmailAccounts(record.emailAccounts);
  const disabledInlineSites = parseDisabledInlineSites(
    record.disabledInlineSites,
  );
  const siteRules = parseWebsiteRules(record.siteRules);

  const accountsData: Record<string, AccountBackupData> = {};
  const rawAccountsData =
    record.accountsData &&
    typeof record.accountsData === "object" &&
    !Array.isArray(record.accountsData)
      ? (record.accountsData as Record<string, unknown>)
      : {};

  let aliasesCount = 0;
  let favoritesCount = 0;

  for (const account of emailAccounts) {
    const rawAccountEntry =
      rawAccountsData[account.email] ??
      rawAccountsData[account.email.toLowerCase()];
    const entryObj =
      rawAccountEntry && typeof rawAccountEntry === "object"
        ? (rawAccountEntry as Record<string, unknown>)
        : {};

    const history = filterAliasesForAccount(
      parseStoredAliases(entryObj.history),
      account.email,
    );
    const favorites = parseFavoriteEntries(entryObj.favorites, account.email);
    const stats = parseAliasStats(entryObj.stats);
    const websiteAliases = parseWebsiteAliasMap(
      entryObj.websiteAliases,
      account.email,
    );

    aliasesCount += history.length;
    favoritesCount += favorites.length;
    accountsData[account.email] = {
      history,
      favorites,
      stats,
      websiteAliases,
    };
  }

  return {
    payload: {
      schemaVersion: 2,
      exportedAt:
        typeof record.exportedAt === "string"
          ? record.exportedAt
          : new Date().toISOString(),
      settings,
      emailAccounts,
      disabledInlineSites,
      siteRules,
      accountsData,
    },
    summary: {
      isLegacySettingsOnly: false,
      accountsCount: emailAccounts.length,
      aliasesCount,
      favoritesCount,
      presetsCount: settings.customPresets.length,
      siteRulesCount: siteRules.length,
      disabledSitesCount: disabledInlineSites.length,
    },
  };
}

/** Collects settings, accounts, rules, and account-scoped history into a portable v2 backup. */
export async function exportFullBackup(): Promise<FullBackupPayload> {
  const baseStorage = (await browser.storage.local.get([
    "app_settings",
    "email_accounts",
    "base_email",
    INLINE_DISABLED_SITES_KEY,
    WEBSITE_RULES_KEY,
  ])) as Record<string, unknown>;

  const settings = sanitizeAppSettings(baseStorage.app_settings);
  let emailAccounts = parseEmailAccounts(baseStorage.email_accounts);
  if (
    emailAccounts.length === 0 &&
    typeof baseStorage.base_email === "string" &&
    validateEmail(baseStorage.base_email).isValid
  ) {
    emailAccounts = [
      {
        id: "primary",
        email: baseStorage.base_email.trim(),
        label: baseStorage.base_email.trim().split("@")[0],
        isActive: true,
      },
    ];
  }

  const disabledInlineSites = parseDisabledInlineSites(
    baseStorage[INLINE_DISABLED_SITES_KEY],
  );
  const siteRules = parseWebsiteRules(baseStorage[WEBSITE_RULES_KEY]);

  const accountsData: Record<string, AccountBackupData> = {};
  if (emailAccounts.length > 0) {
    const keysToFetch: string[] = [];
    for (const account of emailAccounts) {
      keysToFetch.push(
        getAccountStorageKey(account.email, "gmail_alias_recent"),
        getAccountStorageKey(account.email, "favorites"),
        getAccountStorageKey(account.email, "alias_stats"),
        getAccountStorageKey(account.email, "website_alias_map"),
      );
    }
    const scopedStorage = (await browser.storage.local.get(
      keysToFetch,
    )) as Record<string, unknown>;

    for (const account of emailAccounts) {
      const historyKey = getAccountStorageKey(
        account.email,
        "gmail_alias_recent",
      );
      const favoritesKey = getAccountStorageKey(account.email, "favorites");
      const statsKey = getAccountStorageKey(account.email, "alias_stats");
      const websiteKey = getAccountStorageKey(
        account.email,
        "website_alias_map",
      );

      accountsData[account.email] = {
        history: filterAliasesForAccount(
          parseStoredAliases(scopedStorage[historyKey]),
          account.email,
        ),
        favorites: parseFavoriteEntries(
          scopedStorage[favoritesKey],
          account.email,
        ),
        stats: parseAliasStats(scopedStorage[statsKey]),
        websiteAliases: parseWebsiteAliasMap(
          scopedStorage[websiteKey],
          account.email,
        ),
      };
    }
  }

  return {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    settings,
    emailAccounts,
    disabledInlineSites,
    siteRules,
    accountsData,
  };
}

/** Merges two history entries for the same email, keeping the latest metadata and highest usage count. */
function mergeStoredAliasPair(
  prev: StoredAliasEntry,
  item: StoredAliasEntry,
): StoredAliasEntry {
  const newer = item.timestamp >= prev.timestamp ? item : prev;
  const older = item.timestamp >= prev.timestamp ? prev : item;
  const merged: StoredAliasEntry = {
    email: item.email,
    timestamp: newer.timestamp,
    lastUsedAt: Math.max(
      newer.lastUsedAt ?? newer.timestamp,
      older.lastUsedAt ?? older.timestamp,
    ),
  };
  const website = newer.website || older.website;
  const note = newer.note || older.note;
  const status = newer.status ?? older.status;
  const useCount = Math.max(newer.useCount ?? 1, older.useCount ?? 1);
  if (website) merged.website = website;
  if (note) merged.note = note;
  if (status) merged.status = status;
  if (useCount > 1) merged.useCount = useCount;
  return merged;
}

/** Merges two history lists by email, keeping the latest timestamp and non-empty metadata. */
function mergeHistoryLists(
  existing: StoredAliasEntry[],
  incoming: StoredAliasEntry[],
  limit: number,
): StoredAliasEntry[] {
  const byEmail = new Map<string, StoredAliasEntry>();
  for (const item of [...existing, ...incoming]) {
    const prev = byEmail.get(item.email);
    byEmail.set(item.email, prev ? mergeStoredAliasPair(prev, item) : item);
  }
  return Array.from(byEmail.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, limit);
}

/** Computes next settings using either full replace or custom-preset merge mode. */
function resolveNextImportSettings(
  currentSettings: AppSettings,
  incomingSettings: AppSettings,
  mode: "merge" | "replace",
): AppSettings {
  if (mode === "replace") return incomingSettings;
  return sanitizeAppSettings({
    ...incomingSettings,
    customPresets: [
      ...currentSettings.customPresets,
      ...incomingSettings.customPresets,
    ],
  });
}

/** Replaces existing storage account data, rules, and settings with the incoming backup. */
async function applyReplaceBackup(
  payload: FullBackupPayload,
  existingAccounts: EmailAccount[],
  nextSettings: AppSettings,
): Promise<AppSettings> {
  const keysToRemove: string[] = [];
  for (const acc of existingAccounts) {
    keysToRemove.push(
      getAccountStorageKey(acc.email, "gmail_alias_recent"),
      getAccountStorageKey(acc.email, "favorites"),
      getAccountStorageKey(acc.email, "alias_stats"),
      getAccountStorageKey(acc.email, "website_alias_map"),
    );
  }
  if (keysToRemove.length > 0) {
    await browser.storage.local.remove(keysToRemove);
  }

  const activeAccount = payload.emailAccounts.find((acc) => acc.isActive);
  const toSet: Record<string, unknown> = {
    app_settings: nextSettings,
    [INLINE_DISABLED_SITES_KEY]: payload.disabledInlineSites,
    [WEBSITE_RULES_KEY]: payload.siteRules,
    email_accounts: payload.emailAccounts,
  };
  if (activeAccount) {
    toSet.base_email = activeAccount.email;
  } else {
    await browser.storage.local.remove(["base_email"]);
  }

  for (const acc of payload.emailAccounts) {
    const data = payload.accountsData[acc.email];
    if (!data) continue;
    toSet[getAccountStorageKey(acc.email, "gmail_alias_recent")] = data.history;
    toSet[getAccountStorageKey(acc.email, "favorites")] = data.favorites;
    toSet[getAccountStorageKey(acc.email, "alias_stats")] = data.stats;
    toSet[getAccountStorageKey(acc.email, "website_alias_map")] =
      data.websiteAliases;
  }

  await browser.storage.local.set(toSet);
  return nextSettings;
}

/** Merges incoming account lists while preserving an active account selection. */
function mergeBackupAccountList(
  existingAccounts: EmailAccount[],
  incomingAccounts: EmailAccount[],
): EmailAccount[] {
  const merged = [...existingAccounts];
  const seen = new Set(existingAccounts.map((acc) => acc.email.toLowerCase()));
  for (const incomingAcc of incomingAccounts) {
    const lower = incomingAcc.email.toLowerCase();
    if (seen.has(lower)) continue;
    merged.push({
      ...incomingAcc,
      isActive: existingAccounts.length === 0 && incomingAcc.isActive,
    });
    seen.add(lower);
  }
  if (merged.length > 0 && !merged.some((acc) => acc.isActive)) {
    merged[0].isActive = true;
  }
  return merged;
}

/** Merges one account's history, favorites, stats, and site map into pending storage writes. */
function mergeScopedAccountEntry(
  accEmail: string,
  incoming: AccountBackupData,
  existingScoped: Record<string, unknown>,
  maxHistory: number,
  toSet: Record<string, unknown>,
): void {
  const historyKey = getAccountStorageKey(accEmail, "gmail_alias_recent");
  const favoritesKey = getAccountStorageKey(accEmail, "favorites");
  const statsKey = getAccountStorageKey(accEmail, "alias_stats");
  const websiteKey = getAccountStorageKey(accEmail, "website_alias_map");

  const curHistory = filterAliasesForAccount(
    parseStoredAliases(existingScoped[historyKey]),
    accEmail,
  );
  const curFavorites = parseFavoriteEntries(
    existingScoped[favoritesKey],
    accEmail,
  );
  const curStats = parseAliasStats(existingScoped[statsKey]);
  const curWebsite = parseWebsiteAliasMap(existingScoped[websiteKey], accEmail);

  const favByEmail = new Map<string, FavoriteEntry>();
  for (const fav of [...curFavorites, ...incoming.favorites]) {
    if (!favByEmail.has(fav.email)) favByEmail.set(fav.email, fav);
  }

  const mergedTags: Record<string, number> = { ...curStats.tags };
  for (const [tag, count] of Object.entries(incoming.stats.tags)) {
    mergedTags[tag] = Math.max(mergedTags[tag] || 0, count);
  }

  const mergedWebsite = { ...curWebsite };
  for (const [site, entry] of Object.entries(incoming.websiteAliases)) {
    const prev = mergedWebsite[site];
    if (!prev || entry.timestamp > prev.timestamp) {
      mergedWebsite[site] = entry;
    }
  }

  toSet[historyKey] = mergeHistoryLists(
    curHistory,
    incoming.history,
    maxHistory,
  );
  toSet[favoritesKey] = Array.from(favByEmail.values());
  toSet[statsKey] = {
    total: Math.max(curStats.total, incoming.stats.total),
    tags: mergedTags,
  };
  toSet[websiteKey] = mergedWebsite;
}

/** Merges backup payload into existing local storage without discarding current records. */
async function applyMergeBackup(
  payload: FullBackupPayload,
  currentStorage: Record<string, unknown>,
  existingAccounts: EmailAccount[],
  nextSettings: AppSettings,
): Promise<AppSettings> {
  const mergedDisabled = parseDisabledInlineSites([
    ...parseDisabledInlineSites(currentStorage[INLINE_DISABLED_SITES_KEY]),
    ...payload.disabledInlineSites,
  ]);
  const mergedRules = parseWebsiteRules([
    ...parseWebsiteRules(currentStorage[WEBSITE_RULES_KEY]),
    ...payload.siteRules,
  ]);
  const mergedAccounts = mergeBackupAccountList(
    existingAccounts,
    payload.emailAccounts,
  );

  const keysToFetch = payload.emailAccounts.flatMap((acc) => [
    getAccountStorageKey(acc.email, "gmail_alias_recent"),
    getAccountStorageKey(acc.email, "favorites"),
    getAccountStorageKey(acc.email, "alias_stats"),
    getAccountStorageKey(acc.email, "website_alias_map"),
  ]);
  const existingScoped =
    keysToFetch.length > 0
      ? ((await browser.storage.local.get(keysToFetch)) as Record<
          string,
          unknown
        >)
      : {};

  const toSet: Record<string, unknown> = {
    app_settings: nextSettings,
    [INLINE_DISABLED_SITES_KEY]: mergedDisabled,
    [WEBSITE_RULES_KEY]: mergedRules,
    email_accounts: mergedAccounts,
  };
  const activeAccount = mergedAccounts.find((acc) => acc.isActive);
  if (activeAccount) {
    toSet.base_email = activeAccount.email;
  }

  for (const acc of payload.emailAccounts) {
    const incoming = payload.accountsData[acc.email];
    if (incoming) {
      mergeScopedAccountEntry(
        acc.email,
        incoming,
        existingScoped,
        nextSettings.maxHistory,
        toSet,
      );
    }
  }

  await browser.storage.local.set(toSet);
  return nextSettings;
}

/** Applies a parsed backup file to local storage using merge or replace mode. */
export async function applyBackupImport(
  parsed: ParsedBackup,
  mode: "merge" | "replace",
): Promise<AppSettings> {
  const { payload, summary } = parsed;
  const currentStorage = (await browser.storage.local.get([
    "app_settings",
    "email_accounts",
    "base_email",
    INLINE_DISABLED_SITES_KEY,
    WEBSITE_RULES_KEY,
  ])) as Record<string, unknown>;

  const currentSettings = sanitizeAppSettings(currentStorage.app_settings);
  const nextSettings = resolveNextImportSettings(
    currentSettings,
    payload.settings,
    mode,
  );

  if (summary.isLegacySettingsOnly) {
    await browser.storage.local.set({ app_settings: nextSettings });
    return nextSettings;
  }

  const existingAccounts = parseEmailAccounts(currentStorage.email_accounts);
  if (mode === "replace") {
    return applyReplaceBackup(payload, existingAccounts, nextSettings);
  }
  return applyMergeBackup(
    payload,
    currentStorage,
    existingAccounts,
    nextSettings,
  );
}
