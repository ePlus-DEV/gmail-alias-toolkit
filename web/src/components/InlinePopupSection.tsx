import { useState } from "react";
import {
  Check,
  Eye,
  EyeOff,
  Keyboard,
  Layers,
  Mail,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";
import extensionIconUrl from "../../../assets/icon.png?url";
import type { SiteLocaleCopy } from "../data/siteCopy";
import { SectionShell } from "./SectionShell";

interface InlinePopupSectionProps {
  copy: SiteLocaleCopy["inline"];
}

const SUGGESTED_ALIASES = [
  { email: "dev+github@eplus.dev", label: "Site Rule (+dev)" },
  { email: "dev+github-alpha@eplus.dev", label: "Previous · ×3" },
  { email: "dev+8k2p@eplus.dev", label: "Random · alphanumeric" },
] as const;

const INLINE_HISTORY = [
  {
    email: "dev+github@eplus.dev",
    status: "active",
    note: "Primary repo login",
  },
  {
    email: "dev+gh-actions@eplus.dev",
    status: "archived",
    note: "CI bot billing",
  },
  {
    email: "dev+gh-promo@eplus.dev",
    status: "burned",
    note: "Muted event mail",
  },
] as const;

/** Interactive demo of the Shadow DOM-aware inline field helper and Alt+Shift+G quick fill. */
export function InlinePopupSection({ copy }: InlinePopupSectionProps) {
  const [emailInput, setEmailInput] = useState("");
  const [previewAlias, setPreviewAlias] = useState("");
  const [activeTab, setActiveTab] = useState<
    "suggest" | "generate" | "history"
  >("suggest");
  const [customTag, setCustomTag] = useState("github");
  const [historyFilter, setHistoryFilter] = useState("");
  const [shadowMode, setShadowMode] = useState(true);
  const [siteMuted, setSiteMuted] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const displayedInput = previewAlias || emailInput;
  const filteredHistory = INLINE_HISTORY.filter(
    (entry) =>
      entry.email.includes(historyFilter.toLowerCase()) ||
      entry.note.toLowerCase().includes(historyFilter.toLowerCase()),
  );

  /** Applies an alias directly into the simulated form input cleanly. */
  const handleFillAlias = (alias: string) => {
    setEmailInput(alias);
    setPreviewAlias("");
    setSubmitted(false);
  };

  /** Generates a custom tag alias from the inline helper tab. */
  const handleGenerateInline = () => {
    const clean =
      customTag
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, "-") || "site";
    handleFillAlias(`dev+${clean}@eplus.dev`);
  };

  return (
    <SectionShell id="inline-popup" tone="tinted">
      <div className="grid items-start gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-center">
        <InlineInfoColumn
          copy={copy}
          shadowMode={shadowMode}
          onToggleShadow={() => setShadowMode((prev) => !prev)}
          onQuickShortcut={() => handleFillAlias("dev+github@eplus.dev")}
        />

        <InlineBrowserWindow
          copy={copy}
          displayedInput={displayedInput}
          emailInput={emailInput}
          onEmailChange={(val) => {
            setEmailInput(val);
            setPreviewAlias("");
            setSubmitted(false);
          }}
          shadowMode={shadowMode}
          siteMuted={siteMuted}
          onToggleMute={() => setSiteMuted((prev) => !prev)}
          submitted={submitted}
          onSubmit={() => setSubmitted(Boolean(displayedInput.trim()))}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          customTag={customTag}
          setCustomTag={setCustomTag}
          onGenerate={handleGenerateInline}
          onHoverAlias={setPreviewAlias}
          onFillAlias={handleFillAlias}
          historyFilter={historyFilter}
          setHistoryFilter={setHistoryFilter}
          filteredHistory={filteredHistory}
        />
      </div>
    </SectionShell>
  );
}

/** Left explanatory column for Inline Helper & Shadow DOM capabilities. */
function InlineInfoColumn({
  copy,
  shadowMode,
  onToggleShadow,
  onQuickShortcut,
}: {
  copy: SiteLocaleCopy["inline"];
  shadowMode: boolean;
  onToggleShadow: () => void;
  onQuickShortcut: () => void;
}) {
  return (
    <div>
      <p className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
        {copy.eyebrow}
      </p>
      <h2 className="mt-2.5 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl dark:text-white">
        {copy.title}
      </h2>
      <p className="mt-3 text-base leading-7 text-slate-600 dark:text-slate-300">
        {copy.desc}
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onToggleShadow}
          aria-pressed={shadowMode}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
            shadowMode
              ? "border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-300"
              : "border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#191b21] dark:text-slate-300"
          }`}
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.shadowBadge}</span>
        </button>

        <button
          type="button"
          onClick={onQuickShortcut}
          className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 transition hover:bg-blue-100 dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300"
        >
          <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.shortcutBadge}</span>
        </button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {copy.steps.map((step) => (
          <div
            key={step.title}
            className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#191b21]"
          >
            <p className="text-sm font-extrabold text-slate-950 dark:text-white">
              {step.title}
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
              {step.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Fake browser address bar for the interactive inline signup demo. */
function BrowserChromeBar() {
  return (
    <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100/80 px-4 py-2.5 dark:border-white/10 dark:bg-[#191b21]">
      <div className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
      </div>
      <span className="rounded-lg bg-white px-3 py-1 font-mono text-[11px] font-semibold text-slate-600 shadow-sm dark:bg-[#20232b] dark:text-slate-300">
        https://github.com/signup
      </span>
      <span className="text-[11px] font-bold text-slate-400">MV3</span>
    </div>
  );
}

/** Email input field with docked extension toggle button and Submit action. */
function InlineEmailFieldRow({
  copy,
  displayedInput,
  onEmailChange,
  onToggleMute,
  onSubmit,
}: {
  copy: SiteLocaleCopy["inline"];
  displayedInput: string;
  onEmailChange: (value: string) => void;
  onToggleMute: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <Mail
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          id="inline-demo-email"
          type="email"
          value={displayedInput}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder={copy.emailPlaceholder}
          className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-11 font-mono text-xs text-slate-950 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-[#191b21] dark:text-white"
        />
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={copy.disableSite}
          title={copy.disableSite}
          className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-500/30 dark:bg-blue-500/20"
        >
          <img src={extensionIconUrl} alt="" className="h-4 w-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={onSubmit}
        className="h-11 shrink-0 rounded-xl bg-slate-950 px-4 text-xs font-extrabold text-white transition hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
      >
        {copy.submit}
      </button>
    </div>
  );
}

/** Email signup form with Shadow DOM badge and injected extension field button. */
function InlineFormBlock({
  copy,
  shadowMode,
  displayedInput,
  emailInput,
  submitted,
  onEmailChange,
  onToggleMute,
  onSubmit,
}: {
  copy: SiteLocaleCopy["inline"];
  shadowMode: boolean;
  displayedInput: string;
  emailInput: string;
  submitted: boolean;
  onEmailChange: (value: string) => void;
  onToggleMute: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-black text-slate-950 dark:text-white">
          {copy.formTitle}
        </h3>
        {shadowMode && (
          <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-violet-600 dark:text-violet-300">
            &lt;custom-auth&gt; #shadow-root (open)
          </span>
        )}
      </div>

      <label
        htmlFor="inline-demo-email"
        className="block text-xs font-bold text-slate-600 dark:text-slate-300"
      >
        {copy.emailLabel}
      </label>

      <InlineEmailFieldRow
        copy={copy}
        displayedInput={displayedInput}
        onEmailChange={onEmailChange}
        onToggleMute={onToggleMute}
        onSubmit={onSubmit}
      />

      {submitted && emailInput && (
        <p className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {copy.submitted} ({emailInput})
          </span>
        </p>
      )}
    </div>
  );
}

/** Browser mockup container pairing a signup email form with the docked inline helper popup. */
function InlineBrowserWindow(props: {
  copy: SiteLocaleCopy["inline"];
  displayedInput: string;
  emailInput: string;
  onEmailChange: (value: string) => void;
  shadowMode: boolean;
  siteMuted: boolean;
  onToggleMute: () => void;
  submitted: boolean;
  onSubmit: () => void;
  activeTab: "suggest" | "generate" | "history";
  setActiveTab: (tab: "suggest" | "generate" | "history") => void;
  customTag: string;
  setCustomTag: (value: string) => void;
  onGenerate: () => void;
  onHoverAlias: (value: string) => void;
  onFillAlias: (value: string) => void;
  historyFilter: string;
  setHistoryFilter: (value: string) => void;
  filteredHistory: ReadonlyArray<(typeof INLINE_HISTORY)[number]>;
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg dark:border-white/15 dark:bg-[#111318]">
      <BrowserChromeBar />
      <div className="space-y-4 p-5 sm:p-6">
        <InlineFormBlock
          copy={props.copy}
          shadowMode={props.shadowMode}
          displayedInput={props.displayedInput}
          emailInput={props.emailInput}
          submitted={props.submitted}
          onEmailChange={props.onEmailChange}
          onToggleMute={props.onToggleMute}
          onSubmit={props.onSubmit}
        />

        {props.siteMuted ? (
          <MutedSiteBanner copy={props.copy} onReEnable={props.onToggleMute} />
        ) : (
          <InlinePopoverCard
            copy={props.copy}
            activeTab={props.activeTab}
            setActiveTab={props.setActiveTab}
            customTag={props.customTag}
            setCustomTag={props.setCustomTag}
            onGenerate={props.onGenerate}
            onHoverAlias={props.onHoverAlias}
            onFillAlias={props.onFillAlias}
            onMute={props.onToggleMute}
            historyFilter={props.historyFilter}
            setHistoryFilter={props.setHistoryFilter}
            filteredHistory={props.filteredHistory}
          />
        )}
      </div>
    </div>
  );
}

/** Notice shown when inline helper is paused for the simulated domain. */
function MutedSiteBanner({
  copy,
  onReEnable,
}: {
  copy: SiteLocaleCopy["inline"];
  onReEnable: () => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs dark:border-amber-500/30 dark:bg-amber-500/10">
      <span className="font-semibold text-amber-800 dark:text-amber-300">
        {copy.siteMuted}
      </span>
      <button
        type="button"
        onClick={onReEnable}
        className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 font-bold text-white"
      >
        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{copy.enableSite}</span>
      </button>
    </div>
  );
}

/** Searchable site-scoped history list inside the inline helper card. */
function InlineHistoryTabPanel({
  copy,
  historyFilter,
  setHistoryFilter,
  filteredHistory,
  onFillAlias,
}: {
  copy: SiteLocaleCopy["inline"];
  historyFilter: string;
  setHistoryFilter: (value: string) => void;
  filteredHistory: ReadonlyArray<(typeof INLINE_HISTORY)[number]>;
  onFillAlias: (value: string) => void;
}) {
  return (
    <>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="text"
          value={historyFilter}
          onChange={(e) => setHistoryFilter(e.target.value)}
          placeholder={copy.searchHistory}
          className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs dark:border-white/10 dark:bg-[#20232b] dark:text-white"
        />
      </div>
      {filteredHistory.map((item) => (
        <button
          key={item.email}
          type="button"
          onClick={() => onFillAlias(item.email)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-blue-400 dark:border-white/10 dark:bg-[#20232b]"
        >
          <div className="min-w-0">
            <p className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-white">
              {item.email}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              {item.note}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
              item.status === "burned"
                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                : item.status === "archived"
                  ? "bg-slate-500/15 text-slate-600 dark:text-slate-300"
                  : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {item.status}
          </span>
        </button>
      ))}
    </>
  );
}

/** Inline custom tag generator input and fill action button. */
function InlineGenerateTabPanel({
  customTag,
  setCustomTag,
  buttonLabel,
  onGenerate,
}: {
  customTag: string;
  setCustomTag: (value: string) => void;
  buttonLabel: string;
  onGenerate: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input
        type="text"
        value={customTag}
        onChange={(e) => setCustomTag(e.target.value)}
        aria-label="Inline tag"
        className="h-9 flex-1 rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs dark:border-white/10 dark:bg-[#20232b] dark:text-white"
      />
      <button
        type="button"
        onClick={onGenerate}
        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-extrabold text-white hover:bg-blue-700"
      >
        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{buttonLabel}</span>
      </button>
    </div>
  );
}

/** Floating helper popover showcasing Suggested, Generate, and searchable Site History tabs. */
function InlinePopoverCard({
  copy,
  activeTab,
  setActiveTab,
  customTag,
  setCustomTag,
  onGenerate,
  onHoverAlias,
  onFillAlias,
  onMute,
  historyFilter,
  setHistoryFilter,
  filteredHistory,
}: {
  copy: SiteLocaleCopy["inline"];
  activeTab: "suggest" | "generate" | "history";
  setActiveTab: (tab: "suggest" | "generate" | "history") => void;
  customTag: string;
  setCustomTag: (value: string) => void;
  onGenerate: () => void;
  onHoverAlias: (value: string) => void;
  onFillAlias: (value: string) => void;
  onMute: () => void;
  historyFilter: string;
  setHistoryFilter: (value: string) => void;
  filteredHistory: ReadonlyArray<(typeof INLINE_HISTORY)[number]>;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 shadow-sm dark:border-white/15 dark:bg-[#191b21]">
      <div className="flex items-center justify-between gap-2 pb-2.5">
        <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
          <Sparkles className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
          <span>{copy.fillHint}</span>
        </p>
        <button
          type="button"
          onClick={onMute}
          aria-label={copy.disableSite}
          title={copy.disableSite}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-[#20232b]">
        {(
          [
            { id: "suggest", label: copy.popupTabs.suggest },
            { id: "generate", label: copy.popupTabs.generate },
            { id: "history", label: copy.popupTabs.history },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
              activeTab === tab.id
                ? "bg-white text-slate-950 shadow-sm dark:bg-blue-600 dark:text-white"
                : "text-slate-600 hover:text-slate-950 dark:text-slate-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-2">
        {activeTab === "suggest" &&
          SUGGESTED_ALIASES.map((item) => (
            <button
              key={item.email}
              type="button"
              onMouseEnter={() => onHoverAlias(item.email)}
              onMouseLeave={() => onHoverAlias("")}
              onClick={() => onFillAlias(item.email)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-blue-400 dark:border-white/10 dark:bg-[#20232b] dark:hover:border-blue-500/60"
            >
              <span className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-white">
                {item.email}
              </span>
              <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                {item.label}
              </span>
            </button>
          ))}

        {activeTab === "generate" && (
          <InlineGenerateTabPanel
            customTag={customTag}
            setCustomTag={setCustomTag}
            buttonLabel={copy.generateBtn}
            onGenerate={onGenerate}
          />
        )}

        {activeTab === "history" && (
          <InlineHistoryTabPanel
            copy={copy}
            historyFilter={historyFilter}
            setHistoryFilter={setHistoryFilter}
            filteredHistory={filteredHistory}
            onFillAlias={onFillAlias}
          />
        )}
      </div>
    </div>
  );
}
