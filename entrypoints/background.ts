import {
  filterAliasesForAccount,
  generateAlias,
  generateRandomString,
  getAccountStorageKey,
  getDotVariationCandidates,
  getLegacyAccountStorageKey,
  isGmailDomain,
  resolveActiveAccountEmail,
  validateEmail,
  type RandomFormat,
} from "./popup/utils";
import { t } from "../lib/i18n";
import { normalizeHostname } from "../src/utils/hostnameNormalizer";
import {
  generateSuggestionsForWebsite,
  getPreviousAliasForWebsite,
  saveWebsiteAlias,
} from "../src/services/websiteAliasService";
import {
  getWebsiteRuleForUrl,
  WEBSITE_RULES_KEY,
} from "../src/services/siteRulesService";
import {
  parseStoredAliases,
  saveAliasesToAccountHistory,
  type AliasStats,
} from "../src/services/aliasHistoryService";
import {
  clearStaleExtensionUpdate,
  persistReadyExtensionUpdate,
} from "../src/utils/extensionUpdate";

interface EmailAccount {
  email: string;
  isActive?: boolean;
}

interface Preset {
  tag: string;
  label: string;
}

interface AppSettings {
  customPresets?: Preset[];
  randomFormat?: RandomFormat;
  maxHistory?: number;
  badgeDisplay?: "none" | "total" | "all-time" | "today" | "week";
}

type DynamicContextMenus = typeof browser.contextMenus & {
  onShown?: {
    addListener(
      listener: (info: { pageUrl?: string }) => void | Promise<void>,
    ): void;
  };
  refresh?: () => void | Promise<void>;
};

const DYNAMIC_WEBSITE_ITEM_IDS = [
  "website-loading",
  "website-suggestion-0",
  "website-suggestion-1",
  "website-suggestion-2",
];

/** Extracts the preset tag from a context menu item ID (`tag-<idx>::<tag>` or legacy `tag-<tag>`). */
function extractPresetTagFromMenuId(menuItemId: string): string {
  const withoutPrefix = menuItemId.slice("tag-".length);
  const delimiterIndex = withoutPrefix.indexOf("::");
  return delimiterIndex >= 0
    ? withoutPrefix.slice(delimiterIndex + 2)
    : withoutPrefix;
}

/** Generates an email address for non-website context menu items. */
function generateEmailForMenuItem(
  menuItemId: string,
  baseEmail: string,
  format: RandomFormat = "private-mail",
): string {
  if (!validateEmail(baseEmail).isValid) return "";
  const [username, domain] = baseEmail.trim().split("@");
  if (!username || !domain) return "";

  if (menuItemId === "fill-random-email") {
    return generateAlias(baseEmail, generateRandomString(format)) || "";
  }
  if (menuItemId.startsWith("tag-")) {
    const tag = extractPresetTagFromMenuId(menuItemId);
    return tag ? generateAlias(baseEmail, tag) || "" : "";
  }
  if (menuItemId === "trick-dot") {
    const candidates = getDotVariationCandidates(username, 6, true);
    const chosen = candidates[0] || username;
    return `${chosen}@${domain}`;
  }
  if (menuItemId === "trick-googlemail") {
    if (!isGmailDomain(baseEmail)) {
      return `${username}@${domain}`;
    }
    const altDomain =
      domain.toLowerCase() === "gmail.com" ? "googlemail.com" : "gmail.com";
    return `${username}@${altDomain}`;
  }
  if (menuItemId === "trick-nodots") {
    const noDots = username.replace(/\./g, "");
    return `${noDots}@${domain}`;
  }
  return "";
}

export default defineBackground(() => {
  let menuOperationQueue: Promise<void> = Promise.resolve();

  /** Serializes context menu mutations so concurrent updates never collide on IDs. */
  function enqueueMenuOperation(task: () => Promise<void>): Promise<void> {
    menuOperationQueue = menuOperationQueue.then(task).catch(() => {
      // Prevent one failed menu update from breaking subsequent updates.
    });
    return menuOperationQueue;
  }

  /** Migrates legacy lossy account storage keys to collision-free encoded keys once. */
  async function migrateLegacyStorageKeys() {
    const { migration_legacy_keys_done, email_accounts, base_email } =
      (await browser.storage.local.get([
        "migration_legacy_keys_done",
        "email_accounts",
        "base_email",
      ])) as {
        migration_legacy_keys_done?: boolean;
        email_accounts?: EmailAccount[];
        base_email?: string;
      };
    if (migration_legacy_keys_done) return;

    const emails = new Set<string>();
    if (Array.isArray(email_accounts)) {
      email_accounts.forEach((acc) => acc?.email && emails.add(acc.email));
    }
    if (base_email) emails.add(base_email);

    const suffixes = ["gmail_alias_recent", "alias_stats", "favorites"];
    const toSet: Record<string, unknown> = {};
    const toRemove: string[] = [];

    for (const email of emails) {
      for (const suffix of suffixes) {
        const legacyKey = getLegacyAccountStorageKey(email, suffix);
        const newKey = getAccountStorageKey(email, suffix);
        if (legacyKey === newKey) continue;

        const legacyResult = await browser.storage.local.get(legacyKey);
        if (legacyResult[legacyKey] === undefined) continue;

        const newResult = await browser.storage.local.get(newKey);
        if (newResult[newKey] === undefined) {
          toSet[newKey] = legacyResult[legacyKey];
        }
        toRemove.push(legacyKey);
      }
    }

    if (Object.keys(toSet).length > 0) await browser.storage.local.set(toSet);
    if (toRemove.length > 0) await browser.storage.local.remove(toRemove);
    await browser.storage.local.set({ migration_legacy_keys_done: true });
  }

  /** Creates or rebuilds the extension context menu hierarchy. */
  async function createContextMenus() {
    await enqueueMenuOperation(async () => {
      await browser.contextMenus.removeAll();

      browser.contextMenus.create({
        id: "gmail-alias-parent",
        title: t("extensionName"),
        contexts: ["editable"],
      });

      browser.contextMenus.create({
        id: "website-alias-parent",
        parentId: "gmail-alias-parent",
        title: t("menuForThisWebsite") || "For this website",
        contexts: ["editable"],
      });

      browser.contextMenus.create({
        id: "website-loading",
        parentId: "website-alias-parent",
        title: t("menuLoading") || "Loading...",
        contexts: ["editable"],
        enabled: false,
      });

      browser.contextMenus.create({
        id: "separator-1",
        parentId: "gmail-alias-parent",
        type: "separator",
        contexts: ["editable"],
      });

      browser.contextMenus.create({
        id: "fill-random-email",
        parentId: "gmail-alias-parent",
        title: t("menuRandomEmailAlias"),
        contexts: ["editable"],
      });

      browser.contextMenus.create({
        id: "custom-tag-parent",
        parentId: "gmail-alias-parent",
        title: t("menuCustomTags"),
        contexts: ["editable"],
      });

      const result = (await browser.storage.local.get("app_settings")) as {
        app_settings?: AppSettings;
      };
      const customPresets: Preset[] = result.app_settings?.customPresets || [];

      if (customPresets.length > 0) {
        customPresets.forEach((preset, index) => {
          browser.contextMenus.create({
            id: `tag-${index}::${preset.tag}`,
            parentId: "custom-tag-parent",
            title: `${preset.label} (+${preset.tag})`,
            contexts: ["editable"],
          });
        });
      } else {
        browser.contextMenus.create({
          id: "no-presets",
          parentId: "custom-tag-parent",
          title: t("menuNoPresets"),
          contexts: ["editable"],
          enabled: false,
        });
      }

      browser.contextMenus.create({
        id: "gmail-tricks-parent",
        parentId: "gmail-alias-parent",
        title: t("menuGmailTricks"),
        contexts: ["editable"],
      });

      browser.contextMenus.create({
        id: "trick-dot",
        parentId: "gmail-tricks-parent",
        title: t("menuDotVariation"),
        contexts: ["editable"],
      });

      browser.contextMenus.create({
        id: "trick-googlemail",
        parentId: "gmail-tricks-parent",
        title: t("menuGooglemailDomain"),
        contexts: ["editable"],
      });

      browser.contextMenus.create({
        id: "trick-nodots",
        parentId: "gmail-tricks-parent",
        title: t("menuRemoveAllDots"),
        contexts: ["editable"],
      });
    });
  }

  /** Removes dynamic website suggestion menu items before rebuilding them. */
  async function clearDynamicWebsiteMenuItems() {
    await Promise.all(
      DYNAMIC_WEBSITE_ITEM_IDS.map(async (id) => {
        try {
          await browser.contextMenus.remove(id);
        } catch {
          // Item may not exist yet.
        }
      }),
    );
  }

  /** Updates the "For this website" submenu for the given tab URL across Chrome and Firefox. */
  async function syncWebsiteContextMenu(pageUrl?: string) {
    await enqueueMenuOperation(async () => {
      const normalized = pageUrl ? normalizeHostname(pageUrl) : null;
      if (!pageUrl || !normalized) {
        await clearDynamicWebsiteMenuItems();
        try {
          browser.contextMenus.create({
            id: "website-loading",
            parentId: "website-alias-parent",
            title: t("noResultsFound") || "Unavailable on this page",
            contexts: ["editable"],
            enabled: false,
          });
        } catch {
          // Parent menu may not exist during teardown.
        }
        return;
      }

      const accountResult = (await browser.storage.local.get([
        "email_accounts",
        "base_email",
      ])) as { email_accounts?: EmailAccount[]; base_email?: string };
      const activeEmail = resolveActiveAccountEmail(accountResult);

      if (!validateEmail(activeEmail).isValid) {
        return;
      }

      const cacheResult = (await browser.storage.session?.get?.(
        "contextMenuWebsiteCache",
      )) as
        | {
            contextMenuWebsiteCache?: {
              url: string;
              activeEmail: string;
              suggestions: string[];
            };
          }
        | undefined;
      const cached = cacheResult?.contextMenuWebsiteCache;

      let suggestions: string[];
      if (cached?.url === pageUrl && cached?.activeEmail === activeEmail) {
        suggestions = cached.suggestions;
      } else {
        suggestions = await generateSuggestionsForWebsite(activeEmail, pageUrl);
        if (browser.storage.session) {
          await browser.storage.session.set({
            contextMenuWebsiteCache: {
              url: pageUrl,
              activeEmail,
              suggestions,
            },
          });
        }
      }

      if (suggestions.length === 0) return;

      if (browser.storage.session) {
        await browser.storage.session.set({
          contextMenuWebsiteSuggestions: suggestions,
        });
      }

      await clearDynamicWebsiteMenuItems();

      for (const [index, suggestion] of suggestions.slice(0, 3).entries()) {
        browser.contextMenus.create({
          id: `website-suggestion-${index}`,
          parentId: "website-alias-parent",
          title: suggestion,
          contexts: ["editable"],
        });
      }
    });
  }

  /** Syncs website context menu suggestions for the currently active browser tab. */
  async function syncActiveTabContextMenu() {
    try {
      const tabs = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });
      await syncWebsiteContextMenu(tabs[0]?.url);
    } catch {
      // Silently ignore when tabs cannot be queried.
    }
  }

  /** Resolves the selected website suggestion from session storage or fallback regeneration. */
  async function handleWebsiteSuggestion(
    menuItemId: string,
    pageUrl: string | undefined,
    activeEmail: string,
  ): Promise<string> {
    const suggestionIndex = Number.parseInt(
      menuItemId.replace("website-suggestion-", ""),
      10,
    );
    const cacheResult = (await browser.storage.session?.get?.(
      "contextMenuWebsiteSuggestions",
    )) as
      | {
          contextMenuWebsiteSuggestions?: string[] | undefined;
        }
      | undefined;
    const suggestions = cacheResult?.contextMenuWebsiteSuggestions || [];
    if (suggestions[suggestionIndex]) {
      return suggestions[suggestionIndex];
    }

    if (pageUrl) {
      const freshSuggestions = await generateSuggestionsForWebsite(
        activeEmail,
        pageUrl,
      );
      return freshSuggestions[suggestionIndex] || "";
    }
    return "";
  }

  /** Updates the extension toolbar badge count based on user settings. */
  async function updateBadge() {
    try {
      const settingsResult = (await browser.storage.local.get(
        "app_settings",
      )) as { app_settings?: AppSettings };
      const badgeDisplay =
        settingsResult.app_settings?.badgeDisplay ?? "all-time";

      if (badgeDisplay === "none") {
        await browser.action.setBadgeText({ text: "" });
        return;
      }

      const accountResult = (await browser.storage.local.get([
        "email_accounts",
        "base_email",
      ])) as { email_accounts?: EmailAccount[]; base_email?: string };
      const activeEmail = resolveActiveAccountEmail(accountResult);

      const historyKey = getAccountStorageKey(
        activeEmail,
        "gmail_alias_recent",
      );
      const statsKey = getAccountStorageKey(activeEmail, "alias_stats");
      const result = (await browser.storage.local.get([
        historyKey,
        statsKey,
      ])) as Record<string, unknown>;
      const recentAliases = filterAliasesForAccount(
        parseStoredAliases(result[historyKey]),
        activeEmail,
      );
      const aliasStats = (result[statsKey] as AliasStats) || {
        total: 0,
        tags: {},
      };

      let count = 0;
      const now = new Date();

      switch (badgeDisplay) {
        case "total":
          count = recentAliases.length;
          break;
        case "all-time":
          count = aliasStats.total || 0;
          break;
        case "today": {
          const today = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
          ).getTime();
          count = recentAliases.filter((a) => a.timestamp >= today).length;
          break;
        }
        case "week": {
          const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
          count = recentAliases.filter((a) => a.timestamp >= weekAgo).length;
          break;
        }
        default:
          break;
      }

      if (count > 0) {
        await browser.action.setBadgeText({ text: count.toString() });
        await browser.action.setBadgeBackgroundColor({ color: "#3B82F6" });
        await browser.action.setBadgeTextColor({ color: "#FFFFFF" });
      } else {
        await browser.action.setBadgeText({ text: "" });
      }
    } catch {
      // Silently fail when action API is unavailable.
    }
  }

  /** Invalidates cached context-menu website suggestions after rule/account/map updates. */
  async function invalidateWebsiteMenuCache() {
    try {
      await browser.storage.session?.remove?.([
        "contextMenuWebsiteCache",
        "contextMenuWebsiteSuggestions",
      ]);
    } catch {
      // Session storage may be unavailable in some test environments.
    }
  }

  /** Syncs extension update state on install/startup so stale Store prompts clear cleanly. */
  async function syncExtensionUpdateOnLifecycle() {
    const installedVersion = browser.runtime.getManifest?.()?.version;
    if (installedVersion) {
      await clearStaleExtensionUpdate(installedVersion);
    }
  }

  browser.runtime.onInstalled.addListener(async () => {
    await migrateLegacyStorageKeys();
    await syncExtensionUpdateOnLifecycle();
    await createContextMenus();
    await syncActiveTabContextMenu();
    await updateBadge();
  });

  browser.runtime.onStartup?.addListener(async () => {
    await syncExtensionUpdateOnLifecycle();
    await createContextMenus();
    await syncActiveTabContextMenu();
    await updateBadge();
  });

  (
    browser.runtime as unknown as {
      onUpdateAvailable?: {
        addListener(listener: (details: { version?: string }) => void): void;
      };
    }
  )?.onUpdateAvailable?.addListener(async (details) => {
    const installedVersion = browser.runtime.getManifest?.()?.version;
    if (details?.version && installedVersion) {
      await persistReadyExtensionUpdate(details.version, installedVersion);
    }
  });

  browser.storage.onChanged.addListener(async (changes) => {
    const changedKeys = Object.keys(changes);

    if (changes.app_settings) {
      await createContextMenus();
      await syncActiveTabContextMenu();
      await updateBadge();
    }

    const shouldUpdateBadge = changedKeys.some(
      (key) =>
        key.startsWith("gmail_alias_recent_") ||
        key.startsWith("alias_stats_") ||
        key === "email_accounts" ||
        key === "base_email",
    );
    if (shouldUpdateBadge) {
      await updateBadge();
    }

    const shouldRefreshWebsiteMenu = changedKeys.some(
      (key) =>
        key === "email_accounts" ||
        key === "base_email" ||
        key === WEBSITE_RULES_KEY ||
        key.startsWith("website_alias_map_"),
    );
    if (shouldRefreshWebsiteMenu) {
      await invalidateWebsiteMenuCache();
      await syncActiveTabContextMenu();
    }
  });

  browser.tabs.onActivated?.addListener(async (activeInfo) => {
    try {
      const tab = await browser.tabs.get(activeInfo.tabId);
      await syncWebsiteContextMenu(tab?.url);
    } catch {
      // Ignore transient tab-read errors.
    }
  });

  browser.tabs.onUpdated?.addListener(async (_tabId, changeInfo, tab) => {
    if (!tab.active) return;
    if (changeInfo.url || changeInfo.status === "complete") {
      await syncWebsiteContextMenu(tab.url);
    }
  });

  browser.windows?.onFocusChanged?.addListener(async (windowId) => {
    if (windowId === browser.windows.WINDOW_ID_NONE) return;
    await syncActiveTabContextMenu();
  });

  /** Resolves target account, site hostname, and alias to fill via keyboard command. */
  async function resolveCommandFillTarget(
    tabUrl: string | undefined,
    baseEmail: string,
    defaultFormat: AppSettings["randomFormat"],
  ): Promise<{
    targetAccount: string;
    normalizedWebsite: string | null;
    aliasToFill: string;
  }> {
    const rule = tabUrl ? await getWebsiteRuleForUrl(tabUrl) : null;
    const targetAccount =
      rule?.accountEmail && validateEmail(rule.accountEmail).isValid
        ? rule.accountEmail
        : baseEmail;
    const normalizedWebsite = tabUrl ? normalizeHostname(tabUrl) : null;

    if (tabUrl && normalizedWebsite) {
      const prev =
        rule?.mode === "new"
          ? null
          : await getPreviousAliasForWebsite(targetAccount, tabUrl);
      if (prev?.alias) {
        return { targetAccount, normalizedWebsite, aliasToFill: prev.alias };
      }
      const suggestions = await generateSuggestionsForWebsite(
        targetAccount,
        tabUrl,
      );
      if (suggestions[0]) {
        return {
          targetAccount,
          normalizedWebsite,
          aliasToFill: suggestions[0],
        };
      }
    }

    const fallbackTag = generateRandomString(defaultFormat || "private-mail");
    const aliasToFill = generateAlias(targetAccount, fallbackTag) || "";
    return { targetAccount, normalizedWebsite, aliasToFill };
  }

  /** Generates or reuses a site alias and fills it into the active tab via keyboard command. */
  async function handleGenerateAndFillCommand() {
    const tabs = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });
    const activeTab = tabs[0];
    if (!activeTab?.id) return;

    const result = (await browser.storage.local.get([
      "email_accounts",
      "base_email",
      "app_settings",
    ])) as {
      email_accounts?: EmailAccount[];
      base_email?: string;
      app_settings?: AppSettings;
    };

    const baseEmail = resolveActiveAccountEmail(result);
    if (!validateEmail(baseEmail).isValid) return;

    const { targetAccount, normalizedWebsite, aliasToFill } =
      await resolveCommandFillTarget(
        activeTab.url,
        baseEmail,
        result.app_settings?.randomFormat,
      );
    if (!aliasToFill) return;

    try {
      const response = (await browser.tabs.sendMessage(activeTab.id, {
        action: "fillEmail",
        email: aliasToFill,
        copyToClipboard: true,
      })) as { filled?: boolean } | undefined;

      if (response?.filled !== false) {
        await saveAliasesToAccountHistory([aliasToFill], {
          maxRecent: result.app_settings?.maxHistory || 20,
          accountEmail: targetAccount,
          website: normalizedWebsite || undefined,
        });
        if (normalizedWebsite) {
          await saveWebsiteAlias(targetAccount, normalizedWebsite, aliasToFill);
        }
      }
    } catch {
      // Content script may not be loaded on restricted browser pages.
    }
  }

  browser.commands?.onCommand?.addListener((command) => {
    if (command === "generate-and-fill") {
      handleGenerateAndFillCommand().catch(() => {
        // Silently ignore transient command errors on restricted tabs.
      });
    }
  });

  browser.contextMenus.onClicked.addListener(async (info, tab) => {
    if (!tab?.id) return;

    const result = (await browser.storage.local.get([
      "email_accounts",
      "base_email",
      "app_settings",
    ])) as {
      email_accounts?: EmailAccount[];
      base_email?: string;
      app_settings?: AppSettings;
    };
    const baseEmail = resolveActiveAccountEmail(result);
    const menuItemId = String(info.menuItemId);
    let emailToFill = "";
    let targetAccountEmail = baseEmail;

    if (menuItemId.startsWith("website-suggestion-")) {
      emailToFill = await handleWebsiteSuggestion(
        menuItemId,
        tab.url,
        baseEmail,
      );
      if (tab.url) {
        const rule = await getWebsiteRuleForUrl(tab.url);
        if (rule?.accountEmail && validateEmail(rule.accountEmail).isValid) {
          targetAccountEmail = rule.accountEmail;
        }
      }
    } else {
      const format = result.app_settings?.randomFormat || "private-mail";
      emailToFill = generateEmailForMenuItem(menuItemId, baseEmail, format);
    }

    if (!emailToFill) return;

    const normalizedWebsite = tab.url ? normalizeHostname(tab.url) : null;

    await saveAliasesToAccountHistory([emailToFill], {
      maxRecent: result.app_settings?.maxHistory || 20,
      accountEmail: targetAccountEmail,
      website: normalizedWebsite || undefined,
    });

    if (menuItemId.startsWith("website-suggestion-") && normalizedWebsite) {
      try {
        await saveWebsiteAlias(
          targetAccountEmail,
          normalizedWebsite,
          emailToFill,
        );
      } catch {
        // Silently ignore website map persistence failures.
      }
    }

    const messageOptions =
      typeof info.frameId === "number" ? { frameId: info.frameId } : undefined;
    try {
      await browser.tabs.sendMessage(
        tab.id,
        {
          action: "fillEmail",
          email: emailToFill,
        },
        messageOptions,
      );
    } catch {
      // Content script may not be loaded on restricted browser pages.
    }
  });

  const dynamicContextMenus = browser.contextMenus as DynamicContextMenus;
  dynamicContextMenus.onShown?.addListener(async (info) => {
    try {
      if (!info.pageUrl) return;
      await syncWebsiteContextMenu(info.pageUrl);
      await dynamicContextMenus.refresh?.();
    } catch {
      // Silently fail when menu is dismissed mid-update.
    }
  });

  /** Handles async runtime messages safely for Chrome MV3 and Firefox. */
  async function handleRuntimeMessage(message: {
    action?: string;
    email?: string;
    normalizedHostname?: string;
    alias?: string;
    accountEmail?: string;
    website?: string;
    note?: string;
  }) {
    if (message.action === "getActiveTabUrl") {
      const tabs = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });
      const tab = tabs[0];
      return {
        url: tab?.url,
        title: tab?.title,
        tabId: tab?.id,
      };
    }

    if (message.action === "saveWebsiteAlias") {
      await saveWebsiteAlias(
        message.email || "",
        message.normalizedHostname || "",
        message.alias || "",
      );
      return { success: true };
    }

    if (message.action === "saveAliasToHistory") {
      const settingsResult = (await browser.storage.local.get(
        "app_settings",
      )) as { app_settings?: AppSettings };
      await saveAliasesToAccountHistory([message.alias || ""], {
        maxRecent: settingsResult.app_settings?.maxHistory || 20,
        accountEmail: message.accountEmail,
        website: message.website,
        note: message.note,
      });
      return { success: true };
    }

    return null;
  }

  browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    const action = (message as { action?: string } | undefined)?.action;
    if (
      action !== "getActiveTabUrl" &&
      action !== "saveWebsiteAlias" &&
      action !== "saveAliasToHistory"
    ) {
      return false;
    }

    handleRuntimeMessage(message as Parameters<typeof handleRuntimeMessage>[0])
      .then((response) => sendResponse(response))
      .catch((error) => sendResponse({ error: String(error) }));

    return true;
  });
});
