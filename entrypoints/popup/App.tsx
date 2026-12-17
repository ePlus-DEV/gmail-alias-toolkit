import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { AnimatedToastStack } from "src/components/motion/animated-toast-stack";
import Button from "./components/Button";
import PopupHeader from "../../src/components/alias/PopupHeader";
import AccountSwitcher from "../../src/components/alias/AccountSwitcher";
import CurrentSiteCard from "../../src/components/alias/CurrentSiteCard";
import QRCode from "qrcode";
import "./App.css";
import Settings from "./components/Settings";
import Statistics from "./components/Statistics";
import WelcomeScreen from "./components/WelcomeScreen";
import GeneratorTabs from "./components/GeneratorTabs";
import HistorySection from "./components/HistorySection";
import {
  buildGmailFilterQuery,
  getAccountStorageKey,
  filterAliasesForAccount,
  formatAliasesCsv,
  generateAlias,
  filterAliases,
  getAliasTags,
  mergeFavoriteAliases,
  sanitizeTag,
  validateEmail,
  type AliasStatus,
  type RandomFormat,
  type StoredAliasEntry,
} from "./utils";
import {
  getAliasesForWebsite,
  parseStoredAliases,
  saveAliasesToAccountHistory,
  suggestRuleTagForWebsite,
  updateAliasNoteInHistory,
  updateAliasStatusInHistory,
} from "src/services/aliasHistoryService";
import {
  getPreviousAliasForWebsite,
  saveWebsiteAlias,
} from "src/services/websiteAliasService";
import {
  deleteWebsiteRule,
  getWebsiteRuleForUrl,
  saveWebsiteRule,
  WEBSITE_RULES_KEY,
  type WebsiteRule,
  type WebsiteRuleFormat,
  type WebsiteRuleMode,
} from "src/services/siteRulesService";
import { normalizeHostname } from "src/utils/hostnameNormalizer";
import { t } from "../../lib/i18n";

type Alias = StoredAliasEntry;

interface EmailAccount {
  id: string;
  email: string;
  label?: string;
  isActive: boolean;
}

interface Favorite {
  id?: string;
  email: string;
  addedAt?: number;
  timestamp?: number;
}

interface Preset {
  id: string;
  label: string;
  tag: string;
}

interface AppSettings {
  customPresets: Preset[];
  maxHistory: number;
  tags?: Record<string, number>;
  total?: number;
  randomFormat?: RandomFormat;
  theme?: "light" | "dark" | "auto";
  showNotifications?: boolean;
}

interface StorageResult {
  gmail_alias_recent?: Alias[];
  base_email?: string;
  app_settings?: AppSettings;
  email_accounts?: EmailAccount[];
  favorites?: Favorite[];
  alias_stats?: {
    total: number;
    tags: Record<string, number>;
  };
}

/** Popup root: alias generators, website context, history, favorites, accounts, and settings. */
function App() {
  /** Focuses an input once when it mounts (replaces autoFocus). */
  const focusOnMount = useCallback((el: HTMLInputElement | null) => {
    el?.focus();
  }, []);

  const [baseEmail, setBaseEmail] = useState("your.email@gmail.com");
  const activeAccountEmailRef = useRef(baseEmail);
  const [customTag, setCustomTag] = useState("");
  const [recentAliases, setRecentAliases] = useState<Alias[]>([]);
  const [favoriteEntries, setFavoriteEntries] = useState<Favorite[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showNotifications, setShowNotifications] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [maxRecent, setMaxRecent] = useState(20);
  const [customPresets, setCustomPresets] = useState<Preset[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTag, setFilterTag] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<"all" | AliasStatus>("all");
  const [sortBy, setSortBy] = useState<"recent" | "alphabetical">("recent");
  const [viewMode, setViewMode] = useState<"all" | "favorites">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [randomFormat, setRandomFormat] =
    useState<RandomFormat>("private-mail");
  const [generatedRandomList, setGeneratedRandomList] = useState<string[]>([]);
  const [randomEmailCount, setRandomEmailCount] = useState(10);
  const [activeGeneratorTab, setActiveGeneratorTab] = useState<
    "random" | "tags" | "tricks"
  >("random");
  const [emailAccounts, setEmailAccounts] = useState<EmailAccount[]>([]);
  const [hasEmailAccounts, setHasEmailAccounts] = useState(true);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [newAccountEmail, setNewAccountEmail] = useState("");
  const [newAccountLabel, setNewAccountLabel] = useState("");
  const [addAccountError, setAddAccountError] = useState("");
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedAliases, setSelectedAliases] = useState<Set<string>>(
    new Set(),
  );
  const [qrAlias, setQrAlias] = useState<string | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);
  const [theme, setTheme] = useState<"light" | "dark" | "auto">("light");
  const [activeTabId, setActiveTabId] = useState<number | null>(null);
  const [activeTabUrl, setActiveTabUrl] = useState<string | null>(null);
  const [sitePreviousAlias, setSitePreviousAlias] = useState<string | null>(
    null,
  );
  const [activeSiteRule, setActiveSiteRule] = useState<WebsiteRule | null>(
    null,
  );

  /** Displays a transient toast notification without premature dismissal from earlier timers. */
  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  /** Applies light, dark, or system theme classes to the document root. */
  const applyTheme = useCallback((nextTheme: "light" | "dark" | "auto") => {
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    document.documentElement.classList.toggle(
      "dark",
      nextTheme === "dark" || (nextTheme === "auto" && prefersDark),
    );
  }, []);

  /** Refreshes active tab URL, previous website alias, and matching site rule. */
  const refreshSiteContext = useCallback(
    async (accountEmail: string, explicitUrl?: string | null) => {
      let resolvedUrl = explicitUrl ?? activeTabUrl;
      if (explicitUrl === undefined) {
        try {
          const tabs = await browser.tabs?.query?.({
            active: true,
            currentWindow: true,
          });
          const activeTab = tabs?.[0];
          setActiveTabId(
            typeof activeTab?.id === "number" ? activeTab.id : null,
          );
          resolvedUrl = activeTab?.url || null;
          setActiveTabUrl(resolvedUrl);
        } catch {
          setActiveTabId(null);
          setActiveTabUrl(null);
          resolvedUrl = null;
        }
      }

      if (!resolvedUrl || !normalizeHostname(resolvedUrl)) {
        setSitePreviousAlias(null);
        setActiveSiteRule(null);
        return;
      }

      const [prevAlias, rule] = await Promise.all([
        getPreviousAliasForWebsite(accountEmail, resolvedUrl),
        getWebsiteRuleForUrl(resolvedUrl),
      ]);
      if (activeAccountEmailRef.current !== accountEmail) return;
      setSitePreviousAlias(prevAlias?.alias || null);
      setActiveSiteRule(rule);
    },
    [activeTabUrl],
  );

  /** Loads and repairs history and favorites for exactly one account. */
  const loadAccountData = useCallback(async (accountEmail: string) => {
    const historyKey = getAccountStorageKey(accountEmail, "gmail_alias_recent");
    const favoritesKey = getAccountStorageKey(accountEmail, "favorites");
    const result = (await browser.storage.local.get([
      historyKey,
      favoritesKey,
    ])) as Record<string, unknown>;

    const rawHistory = Array.isArray(result[historyKey])
      ? result[historyKey]
      : [];
    const parsedHistory = parseStoredAliases(rawHistory);
    const storedFavorites = Array.isArray(result[favoritesKey])
      ? (result[favoritesKey] as Favorite[])
      : [];
    const accountHistory = filterAliasesForAccount(parsedHistory, accountEmail);
    const accountFavorites = filterAliasesForAccount(
      storedFavorites,
      accountEmail,
    );

    const repairedData: Record<string, Alias[] | Favorite[]> = {};
    if (accountHistory.length !== rawHistory.length) {
      repairedData[historyKey] = accountHistory;
    }
    if (accountFavorites.length !== storedFavorites.length) {
      repairedData[favoritesKey] = accountFavorites;
    }
    if (Object.keys(repairedData).length > 0) {
      await browser.storage.local.set(repairedData);
    }

    if (activeAccountEmailRef.current !== accountEmail) return;
    setRecentAliases(accountHistory);
    setFavoriteEntries(accountFavorites);
    setFavorites(accountFavorites.map((favorite) => favorite.email));
  }, []);

  /** Switches and persists the active popup color theme. */
  const handleThemeChange = useCallback(
    async (nextTheme: "light" | "dark") => {
      setTheme(nextTheme);
      applyTheme(nextTheme);
      const result = await browser.storage.local.get("app_settings");
      await browser.storage.local.set({
        app_settings: {
          ...(result.app_settings || {}),
          theme: nextTheme,
        },
      });
    },
    [applyTheme],
  );

  // Load recent aliases, base email, and settings from storage
  useEffect(() => {
    browser.storage.local
      .get([
        "base_email",
        "app_settings",
        "email_accounts",
        "gmail_alias_recent",
        "alias_stats",
        "favorites",
      ])
      // skipcq: JS-R1005
      .then(async (result: StorageResult) => {
        let activeEmail = "your.email@gmail.com";
        let needsMigration = false;
        let resolvedAccounts: EmailAccount[] = [];

        if (
          result.email_accounts &&
          Array.isArray(result.email_accounts) &&
          result.email_accounts.length > 0
        ) {
          resolvedAccounts = result.email_accounts;
          const activeAccount =
            resolvedAccounts.find((acc) => acc.isActive) || resolvedAccounts[0];
          activeEmail = activeAccount.email;
          activeAccountEmailRef.current = activeEmail;
          setBaseEmail(activeEmail);
          setEmailAccounts(resolvedAccounts);
          setHasEmailAccounts(true);
        } else if (
          result.base_email &&
          validateEmail(result.base_email).isValid
        ) {
          activeEmail = result.base_email.trim();
          activeAccountEmailRef.current = activeEmail;
          setBaseEmail(activeEmail);
          const migratedAccount: EmailAccount = {
            id: "primary",
            email: activeEmail,
            label: activeEmail.split("@")[0] || "Primary",
            isActive: true,
          };
          resolvedAccounts = [migratedAccount];
          setEmailAccounts(resolvedAccounts);
          setHasEmailAccounts(true);
          needsMigration = true;
          await browser.storage.local.set({ email_accounts: resolvedAccounts });
        } else {
          setEmailAccounts([]);
          setHasEmailAccounts(false);
        }

        if (
          needsMigration &&
          (result.gmail_alias_recent || result.alias_stats || result.favorites)
        ) {
          const historyKey = getAccountStorageKey(
            activeEmail,
            "gmail_alias_recent",
          );
          const statsKey = getAccountStorageKey(activeEmail, "alias_stats");
          const favoritesKey = getAccountStorageKey(activeEmail, "favorites");

          const accountData = await browser.storage.local.get([
            historyKey,
            statsKey,
            favoritesKey,
          ]);

          if (
            !accountData[historyKey] &&
            !accountData[statsKey] &&
            !accountData[favoritesKey]
          ) {
            await browser.storage.local.set({
              [historyKey]: result.gmail_alias_recent || [],
              [statsKey]: result.alias_stats || { total: 0, tags: {} },
              [favoritesKey]: result.favorites || [],
            });
          }
        }

        await loadAccountData(activeEmail);
        await refreshSiteContext(activeEmail);

        if (result.app_settings) {
          setMaxRecent(result.app_settings.maxHistory || 20);
          setCustomPresets(result.app_settings.customPresets || []);
          setRandomFormat(result.app_settings.randomFormat || "private-mail");
          setShowNotifications(result.app_settings.showNotifications ?? true);
          const savedTheme = result.app_settings.theme || "light";
          setTheme(savedTheme);
          applyTheme(savedTheme);
        }
      });
  }, [applyTheme, loadAccountData, refreshSiteContext]);

  // Listen for settings, accounts, history, favorites, and rules changes
  useEffect(() => {
    /** Syncs settings, accounts, rules, and favorites state when extension storage changes. */
    const handleStorageChange = async (
      changes: Record<string, { newValue?: unknown; oldValue?: unknown }>,
    ) => {
      if (changes.app_settings) {
        const newSettings = changes.app_settings.newValue as
          AppSettings | undefined;
        if (newSettings) {
          setMaxRecent(newSettings.maxHistory || 20);
          setCustomPresets(newSettings.customPresets || []);
          setRandomFormat(newSettings.randomFormat || "private-mail");
          setShowNotifications(newSettings.showNotifications ?? true);
          const newTheme = newSettings.theme || "light";
          setTheme(newTheme);
          applyTheme(newTheme);
        }
      }
      if (changes.email_accounts) {
        const newAccounts = changes.email_accounts.newValue as
          EmailAccount[] | undefined;
        if (newAccounts) {
          setEmailAccounts(newAccounts);
          setHasEmailAccounts(newAccounts.length > 0);
          const activeAccount = newAccounts.find((acc) => acc.isActive);
          if (activeAccount) {
            activeAccountEmailRef.current = activeAccount.email;
            setBaseEmail(activeAccount.email);
            await loadAccountData(activeAccount.email);
            await refreshSiteContext(activeAccount.email);
          } else if (newAccounts.length === 0) {
            activeAccountEmailRef.current = "your.email@gmail.com";
            setBaseEmail("your.email@gmail.com");
            setRecentAliases([]);
            setFavoriteEntries([]);
            setFavorites([]);
            setSitePreviousAlias(null);
          }
        }
      }

      const historyKey = getAccountStorageKey(baseEmail, "gmail_alias_recent");
      if (changes[historyKey]) {
        const newHistory = parseStoredAliases(changes[historyKey].newValue);
        setRecentAliases(filterAliasesForAccount(newHistory, baseEmail));
      }

      const favoritesKey = getAccountStorageKey(baseEmail, "favorites");
      if (changes[favoritesKey]) {
        const newFavorites = changes[favoritesKey].newValue as
          Favorite[] | undefined;
        if (newFavorites && Array.isArray(newFavorites)) {
          const validFavs = filterAliasesForAccount(newFavorites, baseEmail);
          setFavoriteEntries(validFavs);
          setFavorites(validFavs.map((favorite) => favorite.email));
        } else {
          setFavoriteEntries([]);
          setFavorites([]);
        }
      }

      const websiteMapKey = getAccountStorageKey(
        baseEmail,
        "website_alias_map",
      );
      if (changes[WEBSITE_RULES_KEY] || changes[websiteMapKey]) {
        await refreshSiteContext(baseEmail);
      }
    };

    browser.storage.onChanged.addListener(handleStorageChange);
    return () => browser.storage.onChanged.removeListener(handleStorageChange);
  }, [applyTheme, baseEmail, loadAccountData, refreshSiteContext]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterTag, filterStatus, viewMode, sortBy]);

  const tagSourceAliases = useMemo(
    () => mergeFavoriteAliases(recentAliases, favoriteEntries),
    [recentAliases, favoriteEntries],
  );

  const availableTags = useMemo(
    () => getAliasTags(tagSourceAliases),
    [tagSourceAliases],
  );

  useEffect(() => {
    if (filterTag === "all") return;
    if (!availableTags.includes(filterTag)) {
      setFilterTag("all");
    }
  }, [availableTags, filterTag]);

  useEffect(() => {
    if (isSettingsOpen || qrAlias) {
      window.scrollTo(0, 0);
    }
  }, [isSettingsOpen, qrAlias]);

  // Keyboard shortcuts
  useEffect(() => {
    /** Handles global popup shortcuts for opening settings and closing active modals. */
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsSettingsOpen(true);
      }
      if (e.key === "Escape") {
        if (qrAlias) {
          setQrAlias(null);
        } else if (isSettingsOpen) {
          setIsSettingsOpen(false);
        }
      }
    };

    globalThis.addEventListener("keydown", handleKeyDown);
    return () => globalThis.removeEventListener("keydown", handleKeyDown);
  }, [isSettingsOpen, qrAlias]);

  /** Saves generated aliases atomically to account-scoped history and stats. */
  const saveRecentAliases = async (emails: string[], website?: string) => {
    const accountEmail = activeAccountEmailRef.current;
    const updated = await saveAliasesToAccountHistory(emails, {
      maxRecent,
      accountEmail,
      website,
    });
    if (updated && activeAccountEmailRef.current === accountEmail) {
      setRecentAliases(updated);
    }
  };

  /** Saves a single alias to recent history. */
  const saveRecentAlias = (email: string, website?: string) =>
    saveRecentAliases([email], website);

  // QR code: draw when alias changes
  useEffect(() => {
    if (qrAlias && qrCanvasRef.current) {
      (async () => {
        try {
          await QRCode.toCanvas(qrCanvasRef.current, qrAlias, {
            width: 200,
            margin: 2,
          });
        } catch {
          if (showNotifications) {
            showToast(t("toastQrFailed"));
          }
        }
      })();
    }
  }, [qrAlias, showNotifications, showToast]);

  /** Triggers a browser download for the given file content. */
  const downloadFile = (
    filename: string,
    mimeType: string,
    content: string,
  ) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  /** Exports recent aliases as a CSV or JSON download. */
  const exportAliases = (format: "csv" | "json") => {
    const exportSource =
      viewMode === "favorites"
        ? mergeFavoriteAliases(recentAliases, favoriteEntries).filter((a) =>
            favorites.includes(a.email),
          )
        : recentAliases;
    if (exportSource.length === 0) return;

    if (format === "csv") {
      downloadFile(
        `aliases-${Date.now()}.csv`,
        "text/csv",
        formatAliasesCsv(exportSource),
      );
    } else {
      const data = exportSource.map((a) => ({
        email: a.email,
        createdAt: Number.isFinite(a.timestamp)
          ? new Date(a.timestamp).toISOString()
          : "",
        ...(a.website ? { website: a.website } : {}),
        ...(a.note ? { note: a.note } : {}),
        ...(a.status ? { status: a.status } : {}),
        ...(a.useCount ? { useCount: a.useCount } : {}),
      }));
      downloadFile(
        `aliases-${Date.now()}.json`,
        "application/json",
        JSON.stringify(data, null, 2),
      );
    }
    if (showNotifications) {
      showToast(t("toastExportedAliases", String(exportSource.length)));
    }
  };

  /** Deletes the selected aliases from history, favorites, and stats. */
  const deleteSelected = async () => {
    const count = selectedAliases.size;
    const updated = recentAliases.filter((a) => !selectedAliases.has(a.email));
    setRecentAliases(updated);
    const historyKey = getAccountStorageKey(baseEmail, "gmail_alias_recent");
    const favoritesKey = getAccountStorageKey(baseEmail, "favorites");
    const statsKey = getAccountStorageKey(baseEmail, "alias_stats");

    const [favResult, statsResult] = await Promise.all([
      browser.storage.local.get(favoritesKey),
      browser.storage.local.get(statsKey),
    ]);

    const currentFavs = (favResult[favoritesKey] as Favorite[]) || [];
    const updatedFavs = currentFavs.filter(
      (f: Favorite) => !selectedAliases.has(f.email),
    );

    const stats = (statsResult[statsKey] as {
      total: number;
      tags: Record<string, number>;
    }) || { total: 0, tags: {} };
    const tags = { ...stats.tags };
    selectedAliases.forEach((email) => {
      const match = email.match(/\+([^@]+)@/);
      if (match && tags[match[1]]) {
        tags[match[1]] = Math.max(0, tags[match[1]] - 1);
      }
    });
    const remainingTags = Object.fromEntries(
      Object.entries(tags).filter(([, tagCount]) => tagCount > 0),
    );
    const updatedStats = {
      total: Math.max(0, stats.total - count),
      tags: remainingTags,
    };

    await browser.storage.local.set({
      [historyKey]: updated,
      [favoritesKey]: updatedFavs,
      [statsKey]: updatedStats,
    });

    setFavoriteEntries(updatedFavs);
    setFavorites(updatedFavs.map((f: Favorite) => f.email));
    setSelectedAliases(new Set());
    setIsSelectMode(false);
    if (showNotifications) {
      showToast(t("toastDeletedAliases", String(count)));
    }
  };

  /** Toggles an alias in the bulk-delete selection set. */
  const toggleSelectAlias = (email: string) => {
    setSelectedAliases((prev) => {
      const next = new Set(prev);
      if (next.has(email)) {
        next.delete(email);
      } else {
        next.add(email);
      }
      return next;
    });
  };

  /** Clears recent history and stats for the active account while preserving favorites. */
  const clearHistory = async () => {
    setRecentAliases([]);
    const historyKey = getAccountStorageKey(baseEmail, "gmail_alias_recent");
    const statsKey = getAccountStorageKey(baseEmail, "alias_stats");
    await browser.storage.local.set({
      [historyKey]: [],
      [statsKey]: { total: 0, tags: {} },
    });
    if (showNotifications) {
      showToast(t("toastHistoryCleared"));
    }
  };

  /** Adds or removes an alias from the account's favorites. */
  const toggleFavorite = async (email: string) => {
    const favoritesKey = getAccountStorageKey(baseEmail, "favorites");
    const result = await browser.storage.local.get(favoritesKey);
    const currentFavs = (result[favoritesKey] as Favorite[]) || [];

    const exists = currentFavs.find((f: Favorite) => f.email === email);

    let updated: Favorite[];
    if (exists) {
      updated = currentFavs.filter((f: Favorite) => f.email !== email);
    } else {
      const newFav: Favorite = {
        id: Date.now().toString(),
        email,
        addedAt: Date.now(),
      };
      updated = [...currentFavs, newFav];
    }

    await browser.storage.local.set({ [favoritesKey]: updated });

    setFavoriteEntries(updated);
    setFavorites(updated.map((f: Favorite) => f.email));
    if (showNotifications) {
      showToast(exists ? t("toastFavoriteRemoved") : t("toastFavoriteAdded"));
    }
  };

  /** Updates a personal note attached to an alias in recent history. */
  const handleUpdateAliasNote = async (email: string, note: string) => {
    const updated = await updateAliasNoteInHistory(baseEmail, email, note);
    setRecentAliases(updated);
    if (showNotifications) {
      showToast(t("toastNoteSaved"));
    }
  };

  /** Updates the lifecycle status (`active`, `archived`, `burned`) of a stored alias. */
  const handleUpdateAliasStatus = async (
    email: string,
    status: AliasStatus,
  ) => {
    const updated = await updateAliasStatusInHistory(baseEmail, email, status);
    setRecentAliases(updated);
    if (showNotifications) {
      showToast(t("toastStatusUpdated"));
    }
  };

  /** Copies a Gmail search filter query (`to:(alias)`) to the clipboard. */
  const handleCopyGmailFilter = async (email: string) => {
    const query = buildGmailFilterQuery(email);
    if (!query) return;
    try {
      await navigator.clipboard.writeText(query);
      if (showNotifications) {
        showToast(t("toastGmailFilterCopied"));
      }
    } catch {
      if (showNotifications) {
        showToast(t("toastCopyFailed"));
      }
    }
  };

  /** Copies an alias to the clipboard and records it in recent history. */
  const copyToClipboard = async (email: string, website?: string) => {
    try {
      await navigator.clipboard.writeText(email);
      if (showNotifications) {
        showToast(t("toastCopiedEmail", email));
      }
      await saveRecentAlias(email, website);
      if (website) {
        await saveWebsiteAlias(baseEmail, website, email);
        setSitePreviousAlias(email);
      }
    } catch {
      if (showNotifications) {
        showToast(t("toastCopyFailed"));
      }
    }
  };

  /** Copies and fills an alias into the active browser tab's detected email field. */
  const fillAliasOnActiveTab = async (
    alias: string,
    website?: string,
  ): Promise<boolean> => {
    const targetWebsite =
      website ||
      (activeTabUrl ? normalizeHostname(activeTabUrl) || undefined : undefined);

    try {
      await navigator.clipboard.writeText(alias);
    } catch {
      // Clipboard failure should not block page autofill.
    }

    await saveRecentAlias(alias, targetWebsite);
    if (targetWebsite) {
      await saveWebsiteAlias(baseEmail, targetWebsite, alias);
      setSitePreviousAlias(alias);
    }

    if (activeTabId !== null) {
      try {
        const response = (await browser.tabs.sendMessage(activeTabId, {
          action: "fillEmail",
          email: alias,
        })) as { filled?: boolean } | undefined;
        if (response?.filled !== false) {
          if (showNotifications) {
            showToast(t("toastFilledEmail", alias));
          }
          return true;
        }
      } catch {
        // Content script may not be active on the current tab.
      }
    }

    if (showNotifications) {
      showToast(t("toastCopiedNoField", alias));
    }
    return false;
  };

  /** Saves a website rule from the current-website popup card. */
  const handleSaveSiteRule = async (input: {
    site: string;
    tag: string;
    mode: WebsiteRuleMode;
    randomFormat?: WebsiteRuleFormat;
  }) => {
    const saved = await saveWebsiteRule(input);
    if (saved) {
      setActiveSiteRule(saved);
      if (showNotifications) {
        showToast(t("toastRuleSaved"));
      }
    }
    return saved;
  };

  /** Deletes a website rule from the current-website popup card. */
  const handleDeleteSiteRule = async (site: string) => {
    await deleteWebsiteRule(site);
    setActiveSiteRule(null);
    if (showNotifications) {
      showToast(t("toastRuleDeleted"));
    }
  };

  /** Generates and copies an alias for the clicked preset tag. */
  const handlePresetClick = (tag: string) => {
    const normalizedTag = sanitizeTag(tag);
    if (!normalizedTag) return;
    const alias = generateAlias(baseEmail, normalizedTag);
    if (alias) {
      copyToClipboard(alias);
    }
  };

  /** Generates and copies an alias from the sanitized custom tag input. */
  const handleCustomGenerate = () => {
    const tag = sanitizeTag(customTag);
    if (!tag) return;
    const alias = generateAlias(baseEmail, tag);
    if (alias) {
      copyToClipboard(alias);
      setCustomTag("");
    }
  };

  /** Generates the custom alias when Enter is pressed. */
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleCustomGenerate();
    }
  };

  /** Validates and adds a new email account without switching to it. */
  const handleAddAccount = async () => {
    setAddAccountError("");

    let email = newAccountEmail.trim();
    if (!email) {
      setAddAccountError(t("errorEnterEmail"));
      return;
    }

    if (!email.includes("@")) {
      email += "@gmail.com";
    }

    if (!validateEmail(email).isValid) {
      setAddAccountError(t("errorInvalidEmail"));
      return;
    }

    const emailExists = emailAccounts.some(
      (acc) => acc.email.toLowerCase() === email.toLowerCase(),
    );
    if (emailExists) {
      setAddAccountError(t("errorAccountExists"));
      return;
    }

    const isFirst = emailAccounts.length === 0;
    const newAccount: EmailAccount = {
      id: Date.now().toString(),
      email,
      label: newAccountLabel.trim() || email.split("@")[0],
      isActive: isFirst,
    };

    const updatedAccounts = [...emailAccounts, newAccount];
    await browser.storage.local.set({
      email_accounts: updatedAccounts,
      ...(isFirst ? { base_email: newAccount.email } : {}),
    });

    const historyKey = getAccountStorageKey(
      newAccount.email,
      "gmail_alias_recent",
    );
    const statsKey = getAccountStorageKey(newAccount.email, "alias_stats");
    const favoritesKey = getAccountStorageKey(newAccount.email, "favorites");

    await browser.storage.local.set({
      [historyKey]: [],
      [statsKey]: { total: 0, tags: {} },
      [favoritesKey]: [],
    });

    setNewAccountEmail("");
    setNewAccountLabel("");
    setAddAccountError("");
    setShowAddAccount(false);

    if (showNotifications) {
      showToast(t("toastAccountAdded", newAccount.label));
    }
  };

  const aliasesForView = useMemo(
    () =>
      viewMode === "favorites"
        ? mergeFavoriteAliases(recentAliases, favoriteEntries)
        : recentAliases,
    [favoriteEntries, recentAliases, viewMode],
  );

  const filteredAliases = filterAliases(aliasesForView, {
    viewMode,
    favorites,
    searchQuery,
    filterTag,
    filterStatus,
    sortBy,
  });

  const siteHistoryAliases = useMemo(
    () =>
      activeTabUrl ? getAliasesForWebsite(recentAliases, activeTabUrl) : [],
    [activeTabUrl, recentAliases],
  );

  const suggestedRuleTag = useMemo(
    () =>
      activeTabUrl && !activeSiteRule
        ? suggestRuleTagForWebsite(recentAliases, activeTabUrl)
        : null,
    [activeSiteRule, activeTabUrl, recentAliases],
  );

  const canFillActiveTab = Boolean(
    activeTabId !== null && activeTabUrl && normalizeHostname(activeTabUrl),
  );

  const currentAccountEmailForSite =
    activeSiteRule?.accountEmail &&
    validateEmail(activeSiteRule.accountEmail).isValid
      ? activeSiteRule.accountEmail
      : baseEmail;

  // skipcq: JS-0415
  return (
    <div className="h-screen flex flex-col relative overflow-hidden bg-background">
      {/* Show Welcome Screen for first-time users */}
      {!hasEmailAccounts ? (
        <div className="flex-1 overflow-y-auto">
          <WelcomeScreen
            onEmailAdded={(email) => {
              activeAccountEmailRef.current = email;
              setBaseEmail(email);
              setHasEmailAccounts(true);
            }}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        </div>
      ) : (
        // skipcq: JS-0415
        <>
          <PopupHeader
            theme={theme}
            onThemeChange={handleThemeChange}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />

          {/* Main Content */}
          <div className="flex-1 overflow-y-auto px-3 pb-3">
            <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-card shadow-soft dark:divide-border">
              <AccountSwitcher
                baseEmail={baseEmail}
                emailAccounts={emailAccounts}
                showAddAccount={showAddAccount}
                newAccountEmail={newAccountEmail}
                newAccountLabel={newAccountLabel}
                addAccountError={addAccountError}
                focusOnMount={focusOnMount}
                onToggleAddAccount={() => setShowAddAccount(!showAddAccount)}
                onSelectAccount={async (selectedEmail) => {
                  activeAccountEmailRef.current = selectedEmail;
                  setBaseEmail(selectedEmail);
                  setRecentAliases([]);
                  setFavoriteEntries([]);
                  setFavorites([]);
                  setGeneratedRandomList([]);
                  setIsSelectMode(false);
                  setSelectedAliases(new Set());
                  setSearchQuery("");
                  setFilterTag("all");
                  setFilterStatus("all");
                  setCurrentPage(1);

                  const updated = emailAccounts.map((acc) => ({
                    ...acc,
                    isActive: acc.email === selectedEmail,
                  }));

                  await browser.storage.local.set({
                    email_accounts: updated,
                    base_email: selectedEmail,
                  });
                  await Promise.all([
                    loadAccountData(selectedEmail),
                    refreshSiteContext(selectedEmail),
                  ]);
                }}
                onNewAccountEmailChange={(value) => {
                  setNewAccountEmail(value);
                  setAddAccountError("");
                }}
                onNewAccountLabelChange={setNewAccountLabel}
                onNewAccountBlur={() => {
                  const trimmed = newAccountEmail.trim();
                  if (trimmed && !trimmed.includes("@")) {
                    setNewAccountEmail(`${trimmed}@gmail.com`);
                  }
                }}
                onAddAccount={handleAddAccount}
                onCancelAddAccount={() => {
                  setShowAddAccount(false);
                  setNewAccountEmail("");
                  setNewAccountLabel("");
                  setAddAccountError("");
                }}
              />

              <CurrentSiteCard
                activeUrl={activeTabUrl}
                activeEmail={currentAccountEmailForSite}
                previousAlias={sitePreviousAlias}
                siteHistoryAliases={siteHistoryAliases}
                suggestedRuleTag={suggestedRuleTag}
                activeRule={activeSiteRule}
                customPresets={customPresets}
                onCopyAlias={copyToClipboard}
                onFillAlias={fillAliasOnActiveTab}
                onSaveRule={handleSaveSiteRule}
                onDeleteRule={handleDeleteSiteRule}
              />

              {/* Unified Email Alias Generator */}
              <GeneratorTabs
                baseEmail={baseEmail}
                activeTab={activeGeneratorTab}
                setActiveTab={setActiveGeneratorTab}
                randomFormat={randomFormat}
                setRandomFormat={setRandomFormat}
                customTag={customTag}
                setCustomTag={setCustomTag}
                generatedRandomList={generatedRandomList}
                setGeneratedRandomList={setGeneratedRandomList}
                randomEmailCount={randomEmailCount}
                setRandomEmailCount={setRandomEmailCount}
                customPresets={customPresets}
                showNotifications={showNotifications}
                canFillActiveTab={canFillActiveTab}
                copyToClipboard={copyToClipboard}
                onFillAlias={fillAliasOnActiveTab}
                handleCustomGenerate={handleCustomGenerate}
                handleKeyPress={handleKeyPress}
                handlePresetClick={handlePresetClick}
                saveRecentAliases={saveRecentAliases}
                showToast={showToast}
                setToastMessage={setToastMessage}
              />

              <HistorySection
                recentAliases={recentAliases}
                favorites={favorites}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                filterTag={filterTag}
                setFilterTag={setFilterTag}
                filterStatus={filterStatus}
                setFilterStatus={setFilterStatus}
                sortBy={sortBy}
                setSortBy={setSortBy}
                viewMode={viewMode}
                setViewMode={setViewMode}
                currentPage={currentPage}
                setCurrentPage={setCurrentPage}
                itemsPerPage={itemsPerPage}
                setItemsPerPage={setItemsPerPage}
                isSelectMode={isSelectMode}
                setIsSelectMode={setIsSelectMode}
                selectedAliases={selectedAliases}
                setSelectedAliases={setSelectedAliases}
                filteredAliases={filteredAliases}
                availableTags={availableTags}
                canFillActiveTab={canFillActiveTab}
                exportAliases={exportAliases}
                deleteSelected={deleteSelected}
                toggleSelectAlias={toggleSelectAlias}
                toggleFavorite={toggleFavorite}
                copyToClipboard={copyToClipboard}
                onFillAlias={fillAliasOnActiveTab}
                onUpdateNote={handleUpdateAliasNote}
                onUpdateStatus={handleUpdateAliasStatus}
                onCopyGmailFilter={handleCopyGmailFilter}
                setQrAlias={setQrAlias}
              />

              {/* Statistics - Collapsible */}
              <Statistics />
            </div>

            {/* Toast Notification */}
            {toastMessage ? (
              <AnimatedToastStack
                toasts={[
                  {
                    id: "popup-toast",
                    title: toastMessage,
                    status: "info",
                    duration: 0,
                    dismissible: false,
                  },
                ]}
                placement="absolute"
                position="bottom-center"
                className="bottom-4"
              />
            ) : null}
          </div>
        </>
      )}

      {/* QR Code Modal */}
      {qrAlias && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60"
          onClick={() => setQrAlias(null)}
        >
          <div
            className="flex flex-col items-center gap-4 rounded-3xl border border-border bg-card/95 p-6 shadow-2xl backdrop-blur"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-foreground">
              {t("scanToCopyAlias")}
            </h3>
            <canvas ref={qrCanvasRef} className="rounded-lg" />
            <p className="text-xs text-muted-foreground font-mono text-center max-w-[200px] break-all">
              {qrAlias}
            </p>
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  copyToClipboard(qrAlias);
                }}
                className="rounded-xl bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                {t("copy")}
              </Button>
              <Button
                onClick={() => setQrAlias(null)}
                variant="secondary"
                className="rounded-xl bg-muted px-4 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted dark:bg-muted dark:text-foreground dark:hover:bg-muted"
              >
                {t("close")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      <Settings
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onClearHistory={clearHistory}
      />
    </div>
  );
}

export default App;
