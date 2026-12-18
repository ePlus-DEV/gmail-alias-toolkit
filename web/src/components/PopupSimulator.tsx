import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Check,
  Copy,
  Filter,
  Globe,
  RefreshCw,
  Settings,
  Star,
  Zap,
} from "lucide-react";
import { ThemeToggle } from "src/components/motion/theme-toggle";
import extensionIconUrl from "../../../assets/icon.png?url";
import {
  DISPLAY_VERSION,
  type AliasStatus,
  type Locale,
  type SiteTheme,
} from "../data/siteCopy";
import {
  PopupSettingsPanel,
  type MockAccount,
  type MockRandomFormat,
} from "./PopupSettingsPanel";
import {
  PopupStatisticsPanel,
  type MockHistoryEntry,
} from "./PopupStatisticsPanel";

interface PopupSimulatorProps {
  locale: Locale;
  siteTheme: SiteTheme;
}

const INITIAL_ACCOUNTS: MockAccount[] = [
  { id: "personal", label: "Personal", email: "david@gmail.com" },
  { id: "work", label: "Work", email: "dev@eplus.dev" },
];

const INITIAL_HISTORY: Record<string, MockHistoryEntry[]> = {
  personal: [
    {
      email: "david+shopping@gmail.com",
      tag: "shopping",
      website: "amazon.com",
      status: "active",
      useCount: 4,
      favorite: true,
    },
    {
      email: "david+newsletter@gmail.com",
      tag: "newsletter",
      website: "substack.com",
      status: "archived",
      useCount: 2,
      favorite: false,
    },
    {
      email: "david+promo89@gmail.com",
      tag: "promo",
      website: "deals.example",
      status: "burned",
      useCount: 1,
      favorite: false,
    },
  ],
  work: [
    {
      email: "dev+github@eplus.dev",
      tag: "github",
      website: "github.com",
      status: "active",
      useCount: 6,
      favorite: true,
    },
    {
      email: "dev+cloud@eplus.dev",
      tag: "cloud",
      website: "console.cloud",
      status: "active",
      useCount: 3,
      favorite: false,
    },
  ],
};

const FORMAT_SAMPLES: Record<MockRandomFormat, string[]> = {
  "private-mail": ["amber-pine-47", "north-fox-82", "cobalt-leaf-19"],
  alphanumeric: ["x9k2p7m4", "r4v8n1q6", "t3w9b5z2"],
  words: ["swift-otter", "crisp-harbor", "bright-cedar"],
  timestamp: ["17345091", "17345092", "17345093"],
};

const PRESET_TAGS = ["shopping", "dev", "newsletter", "finance"] as const;

const NEXT_STATUS: Record<AliasStatus, AliasStatus> = {
  active: "archived",
  archived: "burned",
  burned: "active",
};

const STATUS_BADGE_CLASSES: Record<AliasStatus, string> = {
  active:
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
  archived:
    "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25",
  burned:
    "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25",
};

/** Generates a formatted email alias for the selected account email and tag. */
function buildMockAlias(baseEmail: string, tag: string): string {
  const [local, domain] = baseEmail.split("@");
  const cleanTag =
    tag
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "alias";
  return `${local}+${cleanTag}@${domain}`;
}

/** Authentic interactive extension popup simulator reflecting v1.3.4+ workflows. */
export function PopupSimulator({ locale, siteTheme }: PopupSimulatorProps) {
  const [isDark, setIsDark] = useState(siteTheme === "dark");
  const [accounts, setAccounts] = useState<MockAccount[]>(INITIAL_ACCOUNTS);
  const [activeAccountId, setActiveAccountId] = useState("personal");
  const [siteDomain, setSiteDomain] = useState<"github.com" | "amazon.com">(
    "github.com",
  );
  const [activeTab, setActiveTab] = useState<"random" | "tags" | "tricks">(
    "random",
  );
  const [randomFormat, setRandomFormat] =
    useState<MockRandomFormat>("private-mail");
  const [customTag, setCustomTag] = useState("shopping");
  const [sampleStep, setSampleStep] = useState(0);
  const [historyByAccount, setHistoryByAccount] = useState(INITIAL_HISTORY);
  const [statusFilter, setStatusFilter] = useState<"all" | AliasStatus>("all");
  const [toastText, setToastText] = useState("");
  const [panel, setPanel] = useState<"none" | "settings" | "stats">("none");

  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setIsDark(siteTheme === "dark");
  }, [siteTheme]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const isVi = locale === "vi";
  const activeAccount =
    accounts.find((acc) => acc.id === activeAccountId) ?? accounts[0];
  const currentHistory = historyByAccount[activeAccount.id] ?? [];

  /** Shows temporary feedback inside the simulator footer without leaking timers. */
  const showToast = (text: string) => {
    setToastText(text);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToastText(""), 1800);
  };

  /** Copies text safely and announces it inside the popup simulator. */
  const copyValue = (value: string, label: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    showToast(label);
  };

  /** Prepends or increments an alias entry inside the active account's local history. */
  const recordAlias = (email: string, tag: string, website: string) => {
    setHistoryByAccount((prev) => {
      const list = prev[activeAccount.id] ?? [];
      const existing = list.find((item) => item.email === email);
      const updated: MockHistoryEntry[] = existing
        ? [
            { ...existing, useCount: existing.useCount + 1 },
            ...list.filter((item) => item.email !== email),
          ]
        : [
            {
              email,
              tag,
              website,
              status: "active",
              useCount: 1,
              favorite: false,
            },
            ...list,
          ];
      return { ...prev, [activeAccount.id]: updated };
    });
  };

  /** Executes 1-click website-rule generation matching CurrentSiteCard behavior. */
  const handleQuickSiteFill = () => {
    const ruleTag = siteDomain === "github.com" ? "dev" : "shop";
    const generated = buildMockAlias(activeAccount.email, ruleTag);
    recordAlias(generated, ruleTag, siteDomain);
    copyValue(
      generated,
      isVi ? `Đã điền ${generated}` : `Filled ${generated}`,
    );
  };

  /** Generates a random/tag alias from the active tab and stores it in history. */
  const handleGenerate = () => {
    const tag =
      activeTab === "random"
        ? FORMAT_SAMPLES[randomFormat][sampleStep % 3]
        : activeTab === "tags"
          ? customTag || "alias"
          : "dot";
    setSampleStep((prev) => prev + 1);
    const email =
      activeTab === "tricks"
        ? activeAccount.email.replace(/^([^@]{2})/, "$1.")
        : buildMockAlias(activeAccount.email, tag);
    recordAlias(email, tag, siteDomain);
    copyValue(email, isVi ? `Đã sao chép ${email}` : `Copied ${email}`);
  };

  const visibleHistory =
    statusFilter === "all"
      ? currentHistory
      : currentHistory.filter((item) => item.status === statusFilter);

  const shellClasses = isDark
    ? "border-white/15 bg-[#111318] text-slate-100 shadow-2xl shadow-blue-950/40"
    : "border-slate-200 bg-slate-50 text-slate-950 shadow-glow";

  return (
    <div id="mock" className="mx-auto w-full max-w-[400px]">
      <div
        className={`relative flex h-[590px] flex-col overflow-hidden rounded-3xl border ${shellClasses}`}
      >
        <PopupMockHeader
          isDark={isDark}
          isVi={isVi}
          onToggleDark={() => setIsDark((prev) => !prev)}
          onOpenSettings={() => setPanel("settings")}
        />

        <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
          <PopupSiteRuleCard
            isDark={isDark}
            isVi={isVi}
            siteDomain={siteDomain}
            setSiteDomain={setSiteDomain}
            activeEmail={activeAccount.email}
            onQuickFill={handleQuickSiteFill}
          />

          <PopupGeneratorCard
            isDark={isDark}
            isVi={isVi}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            randomFormat={randomFormat}
            setRandomFormat={setRandomFormat}
            customTag={customTag}
            setCustomTag={setCustomTag}
            onGenerate={handleGenerate}
          />

          <PopupHistoryBlock
            isDark={isDark}
            isVi={isVi}
            entries={visibleHistory}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            onToggleFavorite={(email) =>
              setHistoryByAccount((prev) => ({
                ...prev,
                [activeAccount.id]: (prev[activeAccount.id] ?? []).map((item) =>
                  item.email === email
                    ? { ...item, favorite: !item.favorite }
                    : item,
                ),
              }))
            }
            onCycleStatus={(email) =>
              setHistoryByAccount((prev) => ({
                ...prev,
                [activeAccount.id]: (prev[activeAccount.id] ?? []).map((item) =>
                  item.email === email
                    ? { ...item, status: NEXT_STATUS[item.status] }
                    : item,
                ),
              }))
            }
            onCopyAlias={(email) =>
              copyValue(email, isVi ? `Đã chép ${email}` : `Copied ${email}`)
            }
            onCopyFilter={(email) => {
              const query = `to:(${email})`;
              copyValue(
                query,
                isVi ? `Đã chép filter ${query}` : `Copied filter ${query}`,
              );
            }}
          />
        </div>

        <PopupMockFooter
          isDark={isDark}
          isVi={isVi}
          toastText={toastText}
          activeEmail={activeAccount.email}
          onOpenStats={() => setPanel("stats")}
        />

        {panel === "settings" && (
          <PopupSettingsPanel
            locale={locale}
            isDark={isDark}
            randomFormat={randomFormat}
            setRandomFormat={setRandomFormat}
            maxHistory="50"
            setMaxHistory={() => undefined}
            accounts={accounts}
            activeAccountId={activeAccount.id}
            onSelectAccount={(id) => {
              setActiveAccountId(id);
              setPanel("none");
            }}
            onAddAccount={(label, email) => {
              const id = `acc-${Date.now()}`;
              setAccounts((prev) => [...prev, { id, label, email }]);
              setHistoryByAccount((prev) => ({
                ...prev,
                [id]: [
                  {
                    email: buildMockAlias(email, "welcome"),
                    tag: "welcome",
                    website: "gmail.com",
                    status: "active",
                    useCount: 1,
                    favorite: false,
                  },
                ],
              }));
              setActiveAccountId(id);
            }}
            onClose={() => setPanel("none")}
          />
        )}

        {panel === "stats" && (
          <PopupStatisticsPanel
            locale={locale}
            isDark={isDark}
            history={currentHistory}
            onClose={() => setPanel("none")}
          />
        )}
      </div>
    </div>
  );
}

/** Popup header replicating the real extension blue gradient & motion theme toggle. */
function PopupMockHeader({
  isDark,
  isVi,
  onToggleDark,
  onOpenSettings,
}: {
  isDark: boolean;
  isVi: boolean;
  onToggleDark: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <div className="flex items-center justify-between bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2.5 text-white">
      <div className="flex min-w-0 items-center gap-2">
        <img
          src={extensionIconUrl}
          alt=""
          className="h-8 w-8 rounded-xl bg-white/15 p-0.5"
        />
        <div className="min-w-0">
          <p className="truncate text-xs font-black">Gmail Alias Toolkit</p>
          <p className="text-[10px] text-blue-100">v{DISPLAY_VERSION}</p>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <ThemeToggle
          checked={isDark}
          onCheckedChange={onToggleDark}
          aria-label={isVi ? "Đổi màu popup" : "Toggle popup theme"}
          variant="circle-blur"
          start="top-right"
          className="h-8 w-8 rounded-xl text-white hover:bg-white/15"
          iconClassName="h-4 w-4"
        />
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={isVi ? "Mở cài đặt" : "Open settings"}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-white transition hover:bg-white/15"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** Compact CurrentSiteCard demonstrating domain rules and 1-click fill. */
function PopupSiteRuleCard({
  isDark,
  isVi,
  siteDomain,
  setSiteDomain,
  activeEmail,
  onQuickFill,
}: {
  isDark: boolean;
  isVi: boolean;
  siteDomain: "github.com" | "amazon.com";
  setSiteDomain: (domain: "github.com" | "amazon.com") => void;
  activeEmail: string;
  onQuickFill: () => void;
}) {
  const card = isDark
    ? "border-white/10 bg-[#191b21]"
    : "border-slate-200 bg-white";
  const ruleBadge =
    siteDomain === "github.com" ? "+dev · Reuse" : "+shop · New · private-mail";
  const preview = buildMockAlias(
    activeEmail,
    siteDomain === "github.com" ? "dev" : "shop",
  );

  return (
    <div className={`rounded-2xl border p-2.5 ${card}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
          <button
            type="button"
            onClick={() =>
              setSiteDomain(
                siteDomain === "github.com" ? "amazon.com" : "github.com",
              )
            }
            className="text-xs font-extrabold underline decoration-dotted underline-offset-2"
          >
            {siteDomain}
          </button>
        </div>
        <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-500">
          {ruleBadge}
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="truncate font-mono text-[11px] opacity-80">
          {preview}
        </span>
        <button
          type="button"
          onClick={onQuickFill}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-blue-700"
        >
          <Zap className="h-3 w-3" aria-hidden="true" />
          <span>{isVi ? "Điền ngay" : "Fill"}</span>
        </button>
      </div>
    </div>
  );
}

/** Interactive Random / Tags / Tricks generator panel inside the popup simulator. */
function PopupGeneratorCard({
  isDark,
  isVi,
  activeTab,
  setActiveTab,
  randomFormat,
  setRandomFormat,
  customTag,
  setCustomTag,
  onGenerate,
}: {
  isDark: boolean;
  isVi: boolean;
  activeTab: "random" | "tags" | "tricks";
  setActiveTab: (tab: "random" | "tags" | "tricks") => void;
  randomFormat: MockRandomFormat;
  setRandomFormat: (format: MockRandomFormat) => void;
  customTag: string;
  setCustomTag: (tag: string) => void;
  onGenerate: () => void;
}) {
  const card = isDark
    ? "border-white/10 bg-[#191b21]"
    : "border-slate-200 bg-white";
  const tabBg = isDark ? "bg-[#20232b]" : "bg-slate-100";

  return (
    <div className={`space-y-2 rounded-2xl border p-2.5 ${card}`}>
      <div className={`grid grid-cols-3 gap-1 rounded-xl p-1 ${tabBg}`}>
        {(
          [
            { id: "random", label: isVi ? "Ngẫu nhiên" : "Random" },
            { id: "tags", label: "Tags" },
            { id: "tricks", label: "Tricks" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg py-1 text-[11px] font-bold transition-opacity ${
              activeTab === tab.id
                ? "bg-blue-600 text-white shadow-sm"
                : isDark
                  ? "text-slate-300 opacity-75 hover:opacity-100"
                  : "text-slate-700 opacity-75 hover:opacity-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "random" && (
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              "private-mail",
              "alphanumeric",
              "words",
              "timestamp",
            ] as const
          ).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setRandomFormat(fmt)}
              className={`rounded-xl border px-2 py-1 text-[10px] font-bold transition ${
                randomFormat === fmt
                  ? "border-blue-500 bg-blue-500/15 text-blue-500"
                  : isDark
                    ? "border-white/10 text-slate-300"
                    : "border-slate-200 text-slate-600"
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>
      )}

      {activeTab === "tags" && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap gap-1">
            {PRESET_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setCustomTag(tag)}
                className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                  customTag === tag
                    ? "bg-blue-600 text-white"
                    : "bg-blue-500/10 text-blue-500"
                }`}
              >
                +{tag}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={customTag}
            onChange={(e) => setCustomTag(e.target.value)}
            aria-label={isVi ? "Tag tùy chỉnh" : "Custom tag"}
            className={`w-full rounded-xl border px-2.5 py-1 text-xs ${
              isDark
                ? "border-white/10 bg-[#20232b] text-white"
                : "border-slate-200 bg-slate-50 text-slate-900"
            }`}
          />
        </div>
      )}

      <button
        type="button"
        onClick={onGenerate}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-1.5 text-xs font-extrabold text-white transition hover:bg-blue-700"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {isVi ? "Tạo & sao chép alias" : "Generate & copy alias"}
        </span>
      </button>
    </div>
  );
}

/** Interactive History & Lifecycle list allowing status cycling, starring, and filter copy. */
function PopupHistoryBlock({
  isDark,
  isVi,
  entries,
  statusFilter,
  setStatusFilter,
  onToggleFavorite,
  onCycleStatus,
  onCopyAlias,
  onCopyFilter,
}: {
  isDark: boolean;
  isVi: boolean;
  entries: MockHistoryEntry[];
  statusFilter: "all" | AliasStatus;
  setStatusFilter: (status: "all" | AliasStatus) => void;
  onToggleFavorite: (email: string) => void;
  onCycleStatus: (email: string) => void;
  onCopyAlias: (email: string) => void;
  onCopyFilter: (email: string) => void;
}) {
  const card = isDark
    ? "border-white/10 bg-[#191b21]"
    : "border-slate-200 bg-white";

  return (
    <div className={`space-y-2 rounded-2xl border p-2.5 ${card}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold">
          {isVi ? "Lịch sử & vòng đời" : "History & Lifecycle"}
        </span>
        <div className="flex gap-1">
          {(["all", "active", "burned"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold capitalize ${
                statusFilter === status
                  ? "bg-blue-600 text-white"
                  : "opacity-60 hover:opacity-100"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        {entries.slice(0, 3).map((item) => (
          <MockHistoryRow
            key={item.email}
            isDark={isDark}
            isVi={isVi}
            item={item}
            onToggleFavorite={() => onToggleFavorite(item.email)}
            onCycleStatus={() => onCycleStatus(item.email)}
            onCopyAlias={() => onCopyAlias(item.email)}
            onCopyFilter={() => onCopyFilter(item.email)}
          />
        ))}
      </div>
    </div>
  );
}

/** Single history row showcasing status cycling, usage count, favorite star, and Gmail filter copy. */
function MockHistoryRow({
  isDark,
  isVi,
  item,
  onToggleFavorite,
  onCycleStatus,
  onCopyAlias,
  onCopyFilter,
}: {
  isDark: boolean;
  isVi: boolean;
  item: MockHistoryEntry;
  onToggleFavorite: () => void;
  onCycleStatus: () => void;
  onCopyAlias: () => void;
  onCopyFilter: () => void;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-1.5 rounded-xl border p-2 ${
        isDark
          ? "border-white/10 bg-[#20232b]"
          : "border-slate-200 bg-slate-50/70"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-[11px] font-semibold">
          {item.email}
        </p>
        <div className="mt-1 flex items-center gap-1">
          <button
            type="button"
            onClick={onCycleStatus}
            title={isVi ? "Bấm để đổi trạng thái" : "Click to cycle status"}
            className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold capitalize ${STATUS_BADGE_CLASSES[item.status]}`}
          >
            {item.status}
          </button>
          <span className="text-[9px] font-semibold opacity-65">
            ×{item.useCount} · {item.website}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-label={isVi ? "Đánh dấu sao" : "Toggle favorite"}
          className="rounded-lg p-1 hover:bg-blue-500/10"
        >
          <Star
            className={`h-3.5 w-3.5 ${
              item.favorite
                ? "fill-amber-400 text-amber-400"
                : "text-slate-400"
            }`}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          onClick={onCopyFilter}
          title={isVi ? "Chép bộ lọc Gmail" : "Copy Gmail filter"}
          aria-label={isVi ? "Chép bộ lọc Gmail" : "Copy Gmail filter"}
          className="rounded-lg p-1 text-slate-400 hover:bg-blue-500/10 hover:text-blue-500"
        >
          <Filter className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onCopyAlias}
          aria-label={isVi ? "Sao chép alias" : "Copy alias"}
          className="rounded-lg p-1 text-slate-400 hover:bg-blue-500/10 hover:text-blue-500"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** Popup simulator footer showing toast feedback or Statistics drawer button. */
function PopupMockFooter({
  isDark,
  isVi,
  toastText,
  activeEmail,
  onOpenStats,
}: {
  isDark: boolean;
  isVi: boolean;
  toastText: string;
  activeEmail: string;
  onOpenStats: () => void;
}) {
  return (
    <div
      className={`flex items-center justify-between border-t px-3.5 py-2 text-[11px] ${
        isDark
          ? "border-white/10 bg-[#191b21]"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="min-w-0 flex-1 truncate font-mono opacity-75">
        {toastText ? (
          <span className="inline-flex items-center gap-1 font-sans font-bold text-emerald-500">
            <Check className="h-3 w-3" aria-hidden="true" />
            {toastText}
          </span>
        ) : (
          activeEmail
        )}
      </div>
      <button
        type="button"
        onClick={onOpenStats}
        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-blue-500/10 px-2.5 py-1 font-bold text-blue-500 transition hover:bg-blue-500/20"
      >
        <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{isVi ? "Thống kê" : "Statistics"}</span>
      </button>
    </div>
  );
}
