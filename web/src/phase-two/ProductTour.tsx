import { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Check,
  Filter,
  Globe,
  KeyRound,
  Keyboard,
  Lock,
  Search,
  Star,
  UserCheck,
} from "lucide-react";
import { SectionShell } from "../components/SectionShell";
import type { AliasStatus } from "../data/siteCopy";
import {
  ACTIVITY_DATA,
  TOUR_ACCOUNTS,
  TOUR_TEXT,
  type AccountId,
  type Locale,
  type RuleFormatId,
  type TourAliasItem,
  type TourTabId,
} from "./content";

interface ProductTourProps {
  locale: Locale;
}

const FORMAT_PREVIEW_SUFFIX: Record<RuleFormatId, string> = {
  tag: "shop",
  "private-mail": "amber-pine-47",
  alphanumeric: "k8p2x9m4",
  words: "crisp-fox-21",
  timestamp: "17345091",
};

const STATUS_STYLE: Record<AliasStatus, string> = {
  active:
    "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  archived:
    "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
  burned:
    "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
};

const NEXT_STATUS: Record<AliasStatus, AliasStatus> = {
  active: "archived",
  archived: "burned",
  burned: "active",
};

/** Interactive 5-tab product tour demonstrating v1.3.4+ extension workflows. */
export function ProductTour({ locale }: ProductTourProps) {
  const t = TOUR_TEXT[locale];
  const [tab, setTab] = useState<TourTabId>("rules");
  const [accountId, setAccountId] = useState<AccountId>("personal");
  const [itemsByAccount, setItemsByAccount] = useState(TOUR_ACCOUNTS);

  const account = itemsByAccount[accountId];

  /** Cycles lifecycle state (active -> archived -> burned) on any demo entry. */
  const handleCycleStatus = (itemId: string) => {
    setItemsByAccount((prev) => ({
      ...prev,
      [accountId]: {
        ...prev[accountId],
        aliases: prev[accountId].aliases.map((item) =>
          item.id === itemId
            ? { ...item, status: NEXT_STATUS[item.status] }
            : item,
        ),
      },
    }));
  };

  return (
    <SectionShell id="product-tour" tone="plain">
      <TourSectionHeader t={t} accountId={accountId} onChange={setAccountId} />
      <TourTabBar activeTab={tab} onSelect={setTab} labels={t.tabs} />

      <div className="mt-5 rounded-3xl border border-slate-200 bg-slate-50/90 p-5 sm:p-8 dark:border-white/10 dark:bg-[#191b21]">
        {tab === "rules" && <SiteRulesDemo t={t} email={account.email} />}
        {tab === "lifecycle" && (
          <LifecycleDemo
            t={t}
            aliases={account.aliases}
            onCycleStatus={handleCycleStatus}
          />
        )}
        {tab === "statistics" && (
          <StatisticsInsightsDemo
            t={t}
            accountId={accountId}
            aliases={account.aliases}
          />
        )}
        {tab === "backup" && <EncryptedBackupDemo t={t} />}
        {tab === "accounts" && (
          <AccountsCommandDemo
            t={t}
            accountId={accountId}
            onSwitch={setAccountId}
          />
        )}
      </div>
    </SectionShell>
  );
}

/** Header block combining Product Tour heading with the Personal/Work account switch. */
function TourSectionHeader({
  t,
  accountId,
  onChange,
}: {
  t: (typeof TOUR_TEXT)[Locale];
  accountId: AccountId;
  onChange: (id: AccountId) => void;
}) {
  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <p className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
          {t.eyebrow}
        </p>
        <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {t.title}
        </h2>
        <p className="mt-2.5 text-base leading-7 text-slate-600 dark:text-slate-300">
          {t.desc}
        </p>
      </div>

      <AccountPillSwitch
        label={t.switchAccount}
        accountId={accountId}
        onChange={onChange}
      />
    </div>
  );
}

/** Switches between the Personal Gmail and Work Workspace demo accounts. */
function AccountPillSwitch({
  label,
  accountId,
  onChange,
}: {
  label: string;
  accountId: AccountId;
  onChange: (id: AccountId) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
        {label}:
      </span>
      <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-[#191b21]">
        {(["personal", "work"] as const).map((id) => {
          const active = accountId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-pressed={active}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? "bg-white text-slate-950 shadow-sm dark:bg-blue-600 dark:text-white"
                  : "text-slate-600 hover:text-slate-950 dark:text-slate-300"
              }`}
            >
              {TOUR_ACCOUNTS[id].label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Accessible ARIA tablist switching across the 5 interactive Product Tour sections. */
function TourTabBar({
  activeTab,
  onSelect,
  labels,
}: {
  activeTab: TourTabId;
  onSelect: (tab: TourTabId) => void;
  labels: Record<TourTabId, string>;
}) {
  const tabs: Array<{ id: TourTabId; icon: typeof Globe; label: string }> = [
    { id: "rules", icon: Globe, label: labels.rules },
    { id: "lifecycle", icon: Filter, label: labels.lifecycle },
    { id: "statistics", icon: BarChart3, label: labels.statistics },
    { id: "backup", icon: KeyRound, label: labels.backup },
    { id: "accounts", icon: UserCheck, label: labels.accounts },
  ];

  return (
    <div
      role="tablist"
      aria-label="Product tour sections"
      className="mt-8 flex flex-wrap gap-2"
    >
      {tabs.map((item) => {
        const Icon = item.icon;
        const selected = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelect(item.id)}
            className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
              selected
                ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 dark:border-white/10 dark:bg-[#191b21] dark:text-slate-200"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Interactive per-site rule editor demonstrating Reuse/New modes and randomFormat overrides. */
function SiteRulesDemo({
  t,
  email,
}: {
  t: (typeof TOUR_TEXT)[Locale];
  email: string;
}) {
  const [site, setSite] = useState("amazon.com");
  const [mode, setMode] = useState<"reuse" | "new">("new");
  const [format, setFormat] = useState<RuleFormatId>("private-mail");

  const [local, domain] = email.split("@");
  const computedTag =
    mode === "reuse" ? site.split(".")[0] : FORMAT_PREVIEW_SUFFIX[format];
  const resolvedAlias = `${local}+${computedTag}@${domain}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <h3 className="text-xl font-black text-slate-950 dark:text-white">
          {t.rulesTitle}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          {t.rulesDesc}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {["amazon.com", "github.com", "notion.so"].map((domainOption) => (
            <button
              key={domainOption}
              type="button"
              onClick={() => setSite(domainOption)}
              className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition ${
                site === domainOption
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-[#20232b] dark:text-slate-200"
              }`}
            >
              {domainOption}
            </button>
          ))}
        </div>
      </div>

      <SiteRuleConfigCard
        t={t}
        mode={mode}
        setMode={setMode}
        format={format}
        setFormat={setFormat}
        resolvedAlias={resolvedAlias}
      />
    </div>
  );
}

/** Interactive configuration box for Reuse/New rule mode and custom formats. */
function SiteRuleConfigCard({
  t,
  mode,
  setMode,
  format,
  setFormat,
  resolvedAlias,
}: {
  t: (typeof TOUR_TEXT)[Locale];
  mode: "reuse" | "new";
  setMode: (mode: "reuse" | "new") => void;
  format: RuleFormatId;
  setFormat: (format: RuleFormatId) => void;
  resolvedAlias: string;
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#111318]">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMode("reuse")}
          className={`rounded-xl border p-2.5 text-left text-xs font-bold ${
            mode === "reuse"
              ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
              : "border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300"
          }`}
        >
          {t.ruleModeReuse}
        </button>
        <button
          type="button"
          onClick={() => setMode("new")}
          className={`rounded-xl border p-2.5 text-left text-xs font-bold ${
            mode === "new"
              ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
              : "border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300"
          }`}
        >
          {t.ruleModeNew}
        </button>
      </div>

      {mode === "new" && (
        <div>
          <p className="mb-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
            {t.ruleFormatLabel}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                "tag",
                "private-mail",
                "alphanumeric",
                "words",
                "timestamp",
              ] as const
            ).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  format === fmt
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 dark:bg-[#20232b] dark:text-slate-200"
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
          {t.rulePreviewLabel}
        </p>
        <p className="mt-1 font-mono text-sm font-black text-slate-950 dark:text-white">
          {resolvedAlias}
        </p>
      </div>
    </div>
  );
}

/** Interactive History Lifecycle table with note search, status cycling, and Gmail filter copy. */
function LifecycleDemo({
  t,
  aliases,
  onCycleStatus,
}: {
  t: (typeof TOUR_TEXT)[Locale];
  aliases: TourAliasItem[];
  onCycleStatus: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<string[]>([aliases[0]?.id ?? ""]);
  const [copiedId, setCopiedId] = useState("");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return aliases;
    return aliases.filter(
      (item) =>
        item.alias.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q),
    );
  }, [aliases, query]);

  /** Copies the Gmail `to:(alias)` query and triggers temporary feedback. */
  const copyFilter = (item: TourAliasItem) => {
    navigator.clipboard?.writeText(`to:(${item.alias})`).catch(() => undefined);
    setCopiedId(item.id);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopiedId(""), 1400);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-xl font-black text-slate-950 dark:text-white">
            {t.lifecycleTitle}
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {t.lifecycleDesc}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs font-medium dark:border-white/10 dark:bg-[#111318] dark:text-white"
          />
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {filtered.map((item) => (
          <LifecycleDemoCard
            key={item.id}
            item={item}
            starred={favorites.includes(item.id)}
            copied={copiedId === item.id}
            copyLabel={t.copyFilter}
            copiedLabel={t.copied}
            onCycleStatus={() => onCycleStatus(item.id)}
            onToggleStar={() =>
              setFavorites((prev) =>
                prev.includes(item.id)
                  ? prev.filter((id) => id !== item.id)
                  : [...prev, item.id],
              )
            }
            onCopyFilter={() => copyFilter(item)}
          />
        ))}
      </div>
    </div>
  );
}

/** Single lifecycle entry card displaying status pill, usage counter, favorite star, and filter action. */
function LifecycleDemoCard({
  item,
  starred,
  copied,
  copyLabel,
  copiedLabel,
  onCycleStatus,
  onToggleStar,
  onCopyFilter,
}: {
  item: TourAliasItem;
  starred: boolean;
  copied: boolean;
  copyLabel: string;
  copiedLabel: string;
  onCycleStatus: () => void;
  onToggleStar: () => void;
  onCopyFilter: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#111318]">
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-xs font-bold text-slate-950 dark:text-white">
          {item.alias}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          {item.source} · {item.note} · ×{item.useCount}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onCycleStatus}
          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${STATUS_STYLE[item.status]}`}
        >
          {item.status}
        </button>
        <button
          type="button"
          onClick={onToggleStar}
          aria-label="Toggle star"
          className="p-1"
        >
          <Star
            className={`h-4 w-4 ${
              starred ? "fill-amber-400 text-amber-400" : "text-slate-400"
            }`}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          onClick={onCopyFilter}
          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
        >
          {copied ? (
            <Check className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Filter className="h-3 w-3" aria-hidden="true" />
          )}
          <span>{copied ? copiedLabel : copyLabel}</span>
        </button>
      </div>
    </div>
  );
}

/** Summary metric cards for saved alias count, cumulative usage, and burned totals. */
function InsightMetricCards({
  totalLabel,
  usesLabel,
  burnedLabel,
  totalCount,
  totalUses,
  burnedCount,
}: {
  totalLabel: string;
  usesLabel: string;
  burnedLabel: string;
  totalCount: number;
  totalUses: number;
  burnedCount: number;
}) {
  const metrics = [
    { label: totalLabel, value: totalCount, danger: false },
    { label: usesLabel, value: totalUses, danger: false },
    { label: burnedLabel, value: burnedCount, danger: true },
  ];

  return (
    <div className="mt-5 grid grid-cols-3 gap-3">
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#111318]"
        >
          <p
            className={`text-2xl font-black ${
              metric.danger
                ? "text-rose-500"
                : "text-slate-950 dark:text-white"
            }`}
          >
            {metric.value}
          </p>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {metric.label}
          </p>
        </div>
      ))}
    </div>
  );
}

/** Statistics panel displaying KPI totals, Top Websites, and day-labeled 7-day bars. */
function StatisticsInsightsDemo({
  t,
  accountId,
  aliases,
}: {
  t: (typeof TOUR_TEXT)[Locale];
  accountId: AccountId;
  aliases: TourAliasItem[];
}) {
  const activity = ACTIVITY_DATA[accountId];
  const maxVal = Math.max(...activity.map((item) => item.value), 1);
  const totalUses = aliases.reduce((sum, item) => sum + item.useCount, 0);
  const burnedCount = aliases.filter((item) => item.status === "burned").length;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h3 className="text-xl font-black text-slate-950 dark:text-white">
          {t.statsTitle}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          {t.statsDesc}
        </p>

        <InsightMetricCards
          totalLabel={t.total}
          usesLabel={t.uses}
          burnedLabel={t.burned}
          totalCount={aliases.length}
          totalUses={totalUses}
          burnedCount={burnedCount}
        />
      </div>

      <ActivityBarChart
        title={t.activity}
        activity={activity}
        maxVal={maxVal}
      />
    </div>
  );
}

/** Single day bar column inside the 7-day activity chart. */
function ActivityBarColumn({
  day,
  value,
  maxVal,
}: {
  day: string;
  value: number;
  maxVal: number;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
        {value}
      </span>
      <div className="flex h-28 w-full items-end rounded-lg bg-slate-100 p-1 dark:bg-[#20232b]">
        <div
          className="w-full rounded-md bg-blue-600 dark:bg-blue-500"
          style={{ height: `${Math.round((value / maxVal) * 100)}%` }}
        />
      </div>
      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
        {day}
      </span>
    </div>
  );
}

/** Seven-day bar chart with explicit day-of-week axis labels below each bar. */
function ActivityBarChart({
  title,
  activity,
  maxVal,
}: {
  title: string;
  activity: Array<{ day: string; value: number }>;
  maxVal: number;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#111318]">
      <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {title}
      </p>
      <div className="mt-4 grid grid-cols-7 items-end gap-2">
        {activity.map((item) => (
          <ActivityBarColumn
            key={item.day}
            day={item.day}
            value={item.value}
            maxVal={maxVal}
          />
        ))}
      </div>
    </div>
  );
}

/** Passphrase input and merge/replace mode buttons for encrypted backup demo. */
function BackupOptionsPanel({
  t,
  passphrase,
  onChangePassphrase,
  mode,
  onChangeMode,
}: {
  t: (typeof TOUR_TEXT)[Locale];
  passphrase: string;
  onChangePassphrase: (value: string) => void;
  mode: "merge" | "replace";
  onChangeMode: (mode: "merge" | "replace") => void;
}) {
  return (
    <div className="mt-4 space-y-3">
      <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
        <label htmlFor="tour-passphrase">{t.passphraseLabel}</label>
      </p>
      <input
        id="tour-passphrase"
        type="text"
        value={passphrase}
        onChange={(e) => onChangePassphrase(e.target.value)}
        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs dark:border-white/10 dark:bg-[#111318] dark:text-white"
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChangeMode("merge")}
          className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
            mode === "merge"
              ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : "border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#111318] dark:text-slate-300"
          }`}
        >
          {t.modeMerge}
        </button>
        <button
          type="button"
          onClick={() => onChangeMode("replace")}
          className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
            mode === "replace"
              ? "border-blue-500 bg-blue-500/15 text-blue-700 dark:text-blue-300"
              : "border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#111318] dark:text-slate-300"
          }`}
        >
          {t.modeReplace}
        </button>
      </div>
    </div>
  );
}

/** Interactive AES-256-GCM passphrase backup envelope preview. */
function EncryptedBackupDemo({ t }: { t: (typeof TOUR_TEXT)[Locale] }) {
  const [passphrase, setPassphrase] = useState("correct-horse-battery");
  const [mode, setMode] = useState<"merge" | "replace">("merge");

  const envelopePreview = JSON.stringify(
    {
      format: "gmail-alias-toolkit-encrypted-backup",
      version: 1,
      kdf: "PBKDF2-SHA256",
      iterations: 210000,
      cipher: "AES-256-GCM",
      importMode: mode,
      locked: passphrase.length > 0,
    },
    null,
    2,
  );

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h3 className="text-xl font-black text-slate-950 dark:text-white">
          {t.backupTitle}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          {t.backupDesc}
        </p>
        <BackupOptionsPanel
          t={t}
          passphrase={passphrase}
          onChangePassphrase={setPassphrase}
          mode={mode}
          onChangeMode={setMode}
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 text-slate-100 dark:border-white/10 dark:bg-[#111318]">
        <p className="mb-2 flex items-center gap-2 text-xs font-bold text-emerald-400">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.envelopeLabel}</span>
        </p>
        <pre className="overflow-x-auto font-mono text-xs leading-6 text-slate-200">
          {envelopePreview}
        </pre>
      </div>
    </div>
  );
}

/** Account selector grid showing Personal and Work account isolation cards. */
function DemoAccountsGrid({
  accountId,
  isolatedNote,
  onSelect,
}: {
  accountId: AccountId;
  isolatedNote: string;
  onSelect: (id: AccountId) => void;
}) {
  return (
    <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
      {(["personal", "work"] as const).map((id) => {
        const acc = TOUR_ACCOUNTS[id];
        const active = accountId === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className={`rounded-2xl border p-3.5 text-left transition ${
              active
                ? "border-blue-500 bg-white shadow-sm dark:bg-[#111318]"
                : "border-slate-200 bg-white/60 dark:border-white/10 dark:bg-[#111318]/60"
            }`}
          >
            <p className="text-xs font-black text-slate-950 dark:text-white">
              {acc.label}
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
              {acc.email}
            </p>
            <p className="mt-2 text-[11px] font-bold text-blue-600 dark:text-blue-400">
              {isolatedNote}
            </p>
          </button>
        );
      })}
    </div>
  );
}

/** Multi-account isolation & Alt+Shift+G quick autofill command demonstration. */
function AccountsCommandDemo({
  t,
  accountId,
  onSwitch,
}: {
  t: (typeof TOUR_TEXT)[Locale];
  accountId: AccountId;
  onSwitch: (id: AccountId) => void;
}) {
  const [filledAlias, setFilledAlias] = useState("");
  const currentAccount = TOUR_ACCOUNTS[accountId];
  const [local, domain] = currentAccount.email.split("@");

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h3 className="text-xl font-black text-slate-950 dark:text-white">
          {t.accountsTitle}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          {t.accountsDesc}
        </p>
        <DemoAccountsGrid
          accountId={accountId}
          isolatedNote={t.isolatedNote}
          onSelect={(id) => {
            onSwitch(id);
            setFilledAlias("");
          }}
        />
      </div>

      <div className="flex flex-col justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#111318]">
        <button
          type="button"
          onClick={() => setFilledAlias(`${local}+portal@${domain}`)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-blue-700"
        >
          <Keyboard className="h-4 w-4" aria-hidden="true" />
          <span>{t.triggerCommand}</span>
        </button>

        <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs dark:border-white/10 dark:bg-[#20232b]">
          {filledAlias || `${local}@${domain}`}
        </p>

        {filledAlias && (
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>
              {t.filledText}: {filledAlias}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
