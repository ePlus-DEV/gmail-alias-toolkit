import { useState, useEffect, type ReactNode } from "react";
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Copy,
  Globe,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "src/components/motion/button/base";
import { Input } from "src/components/motion/input";
import { Tooltip } from "src/components/motion/tooltip";
import { normalizeHostname } from "src/utils/hostnameNormalizer";
import {
  extractRuleSiteKey,
  type WebsiteRule,
  type WebsiteRuleFormat,
  type WebsiteRuleMode,
} from "src/services/siteRulesService";
import {
  generateAlias,
  generateRandomString,
  sanitizeTag,
  type StoredAliasEntry,
} from "../../../entrypoints/popup/utils";
import { t } from "../../../lib/i18n";

export interface CurrentSiteCardProps {
  activeUrl: string | null;
  activeEmail: string;
  previousAlias: string | null;
  siteHistoryAliases?: StoredAliasEntry[];
  suggestedRuleTag?: string | null;
  activeRule: WebsiteRule | null;
  customPresets: Array<{ id: string; label: string; tag: string }>;
  onCopyAlias: (alias: string, website?: string) => Promise<void>;
  onFillAlias: (alias: string, website?: string) => Promise<boolean>;
  onSaveRule: (input: {
    site: string;
    tag: string;
    mode: WebsiteRuleMode;
    randomFormat?: WebsiteRuleFormat;
  }) => Promise<WebsiteRule | null>;
  onDeleteRule: (site: string) => Promise<void>;
}

interface SiteIconActionProps {
  label: string;
  side?: "top" | "left";
  className: string;
  onClick: () => void;
  children: ReactNode;
}

/** Tooltip-wrapped icon button shared across current-site card controls. */
function SiteIconAction({
  label,
  side = "top",
  className,
  onClick,
  children,
}: SiteIconActionProps) {
  return (
    <Tooltip content={label} side={side}>
      <Button
        variant="ghost"
        size="icon"
        onClick={onClick}
        className={className}
        aria-label={label}
      >
        {children}
      </Button>
    </Tooltip>
  );
}

/** Displays the active site hostname alongside any matched rule badge. */
function CurrentSiteTitle({
  siteHost,
  activeRule,
}: {
  siteHost: string;
  activeRule: WebsiteRule | null;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5">
        <span className="truncate text-xs font-semibold text-foreground">
          {siteHost}
        </span>
        {activeRule && (
          <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary">
            +{activeRule.tag}
          </span>
        )}
      </div>
      <p className="truncate text-[11px] text-muted-foreground">
        {t("currentWebsiteLabel")}
      </p>
    </div>
  );
}

interface CurrentSiteHeaderProps {
  siteHost: string;
  activeRule: WebsiteRule | null;
  isRuleEditorOpen: boolean;
  quickAlias: string | null;
  filledFeedback: boolean;
  onToggleRuleEditor: () => void;
  onQuickFill: () => void;
}

/** Displays the active site hostname, rule toggle, and one-click Generate & Fill action. */
function CurrentSiteHeader({
  siteHost,
  activeRule,
  isRuleEditorOpen,
  quickAlias,
  filledFeedback,
  onToggleRuleEditor,
  onQuickFill,
}: CurrentSiteHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <CurrentSiteTitle siteHost={siteHost} activeRule={activeRule} />
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <SiteIconAction
          label={activeRule ? t("editSiteRule") : t("saveSiteRule")}
          side="left"
          onClick={onToggleRuleEditor}
          className={`h-8 w-8 rounded-xl ${
            activeRule || isRuleEditorOpen
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          {activeRule ? (
            <BookmarkCheck className="h-3.5 w-3.5" />
          ) : (
            <BookmarkPlus className="h-3.5 w-3.5" />
          )}
        </SiteIconAction>
        {quickAlias && (
          <Button
            onClick={onQuickFill}
            size="sm"
            className="h-8 rounded-xl px-2.5 text-xs font-semibold"
          >
            {filledFeedback ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            {filledFeedback ? t("filled") : t("generateAndFill")}
          </Button>
        )}
      </div>
    </div>
  );
}

interface PreviousWebsiteAliasBannerProps {
  previousAlias: string;
  normalizedKeyword: string;
  onCopyAlias: (alias: string, website?: string) => Promise<void>;
  onFillAlias: (alias: string, website?: string) => Promise<boolean>;
}

/** Shows the most recently used alias for this website with copy and fill buttons. */
function PreviousWebsiteAliasBanner({
  previousAlias,
  normalizedKeyword,
  onCopyAlias,
  onFillAlias,
}: PreviousWebsiteAliasBannerProps) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300/60 bg-amber-50/80 px-2.5 py-1.5 dark:border-amber-500/30 dark:bg-amber-950/30">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          {t("previousWebsiteAlias")}
        </div>
        <div className="truncate font-mono text-xs text-foreground">
          {previousAlias}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <SiteIconAction
          label={t("copy")}
          onClick={() => onCopyAlias(previousAlias, normalizedKeyword)}
          className="h-7 w-7 rounded-lg text-amber-700 hover:bg-amber-200/50 dark:text-amber-300 dark:hover:bg-amber-900/50"
        >
          <Copy className="h-3.5 w-3.5" />
        </SiteIconAction>
        <SiteIconAction
          label={t("fillOnPage")}
          onClick={() => onFillAlias(previousAlias, normalizedKeyword)}
          className="h-7 w-7 rounded-lg text-amber-700 hover:bg-amber-200/50 dark:text-amber-300 dark:hover:bg-amber-900/50"
        >
          <Send className="h-3.5 w-3.5" />
        </SiteIconAction>
      </div>
    </div>
  );
}

/** Lists additional aliases previously used on this site alongside notes or statuses. */
function ExtraSiteAliasList({
  aliases,
  normalizedKeyword,
  onCopyAlias,
  onFillAlias,
}: {
  aliases: StoredAliasEntry[];
  normalizedKeyword: string;
  onCopyAlias: (alias: string, website?: string) => Promise<void>;
  onFillAlias: (alias: string, website?: string) => Promise<boolean>;
}) {
  if (aliases.length === 0) return null;

  return (
    <div className="space-y-1">
      {aliases.map((entry) => (
        <div
          key={entry.email}
          className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/35 px-2.5 py-1 text-xs"
        >
          <div className="min-w-0 flex-1">
            <div className="truncate font-mono text-[11px] text-foreground">
              {entry.email}
            </div>
            {(entry.note || (entry.status && entry.status !== "active")) && (
              <div className="truncate text-[10px] text-muted-foreground">
                {[
                  entry.note,
                  entry.status && entry.status !== "active"
                    ? entry.status
                    : undefined,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <SiteIconAction
              label={t("copy")}
              onClick={() => onCopyAlias(entry.email, normalizedKeyword)}
              className="h-6 w-6 rounded text-muted-foreground hover:bg-background hover:text-primary"
            >
              <Copy className="h-3 w-3" />
            </SiteIconAction>
            <SiteIconAction
              label={t("fillOnPage")}
              onClick={() => onFillAlias(entry.email, normalizedKeyword)}
              className="h-6 w-6 rounded text-muted-foreground hover:bg-background hover:text-primary"
            >
              <Send className="h-3 w-3" />
            </SiteIconAction>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Suggests saving a repeatedly used tag as a default rule for the active site. */
function RuleSuggestionBanner({
  siteHost,
  suggestedTag,
  onAccept,
}: {
  siteHost: string;
  suggestedTag: string;
  onAccept: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/5 px-2.5 py-1.5 text-[11px]">
      <span className="min-w-0 flex-1 truncate text-foreground">
        {t("suggestRulePrompt", [suggestedTag, siteHost])}
      </span>
      <Button
        variant="ghost"
        size="sm"
        onClick={onAccept}
        className="h-6 shrink-0 rounded-lg bg-primary/15 px-2 text-[11px] font-semibold text-primary hover:bg-primary/25"
      >
        {t("saveRule")}
      </Button>
    </div>
  );
}

interface SiteRuleEditorProps {
  siteHost: string;
  activeRule: WebsiteRule | null;
  ruleTag: string;
  ruleMode: WebsiteRuleMode;
  ruleFormat: WebsiteRuleFormat;
  customPresets: Array<{ id: string; label: string; tag: string }>;
  onRuleTagChange: (tag: string) => void;
  onRuleModeChange: (mode: WebsiteRuleMode) => void;
  onRuleFormatChange: (format: WebsiteRuleFormat) => void;
  onDeleteRule: () => Promise<void>;
  onCancel: () => void;
  onSave: () => void;
}

/** Inline editor for saving or deleting the current website's alias rule. */
function SiteRuleEditor({
  siteHost,
  activeRule,
  ruleTag,
  ruleMode,
  ruleFormat,
  customPresets,
  onRuleTagChange,
  onRuleModeChange,
  onRuleFormatChange,
  onDeleteRule,
  onCancel,
  onSave,
}: SiteRuleEditorProps) {
  return (
    <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-foreground">
          {t("siteRuleForHost", siteHost)}
        </span>
        {activeRule && (
          <SiteIconAction
            label={t("deleteSiteRule")}
            side="left"
            onClick={onDeleteRule}
            className="h-6 w-6 rounded-lg text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </SiteIconAction>
        )}
      </div>

      <Input
        type="text"
        value={ruleTag}
        onChange={onRuleTagChange}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            onSave();
          }
        }}
        placeholder={t("tagPlaceholder")}
        className="w-full"
      />

      {customPresets.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {customPresets.slice(0, 6).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onRuleTagChange(preset.tag)}
              className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              +{preset.tag}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-0.5">
        <button
          type="button"
          onClick={() => onRuleModeChange("reuse")}
          className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
            ruleMode === "reuse"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t("ruleModeReuse")}
        </button>
        <button
          type="button"
          onClick={() => onRuleModeChange("new")}
          className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
            ruleMode === "new"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t("ruleModeNew")}
        </button>
      </div>

      {ruleMode === "new" && (
        <div className="flex flex-wrap gap-1">
          {(
            [
              { value: "tag", label: t("ruleFormatTagSuffix") },
              { value: "private-mail", label: t("privateMailFormat") },
              { value: "words", label: t("randomWordsFormat") },
              { value: "alphanumeric", label: t("randomCharactersFormat") },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => onRuleFormatChange(option.value)}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                ruleFormat === option.value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex justify-end gap-1.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          className="h-7 rounded-lg px-2.5 text-xs"
        >
          {t("cancel")}
        </Button>
        <Button
          size="sm"
          onClick={onSave}
          disabled={!sanitizeTag(ruleTag)}
          className="h-7 rounded-lg px-3 text-xs"
        >
          {t("saveRule")}
        </Button>
      </div>
    </div>
  );
}

/** Resolves the quick-fill alias for a website based on rule mode, format, and previous alias. */
function resolveQuickSiteAlias(
  activeEmail: string,
  normalizedKeyword: string,
  previousAlias: string | null,
  activeRule: WebsiteRule | null,
): string | null {
  if (activeRule?.mode === "reuse" && previousAlias) {
    return previousAlias;
  }
  const useRandomFormat =
    activeRule?.mode === "new" &&
    activeRule.randomFormat &&
    activeRule.randomFormat !== "tag";
  const tag = useRandomFormat
    ? generateRandomString(
        activeRule.randomFormat as Exclude<WebsiteRuleFormat, "tag">,
      )
    : activeRule?.tag || normalizedKeyword;
  return generateAlias(activeEmail, tag);
}

/** Displays current website context with one-click alias autofill and site-rule controls. */
export default function CurrentSiteCard({
  activeUrl,
  activeEmail,
  previousAlias,
  siteHistoryAliases = [],
  suggestedRuleTag = null,
  activeRule,
  customPresets,
  onCopyAlias,
  onFillAlias,
  onSaveRule,
  onDeleteRule,
}: CurrentSiteCardProps) {
  const [isRuleEditorOpen, setIsRuleEditorOpen] = useState(false);
  const [ruleTag, setRuleTag] = useState("");
  const [ruleMode, setRuleMode] = useState<WebsiteRuleMode>("reuse");
  const [ruleFormat, setRuleFormat] = useState<WebsiteRuleFormat>("tag");
  const [filledFeedback, setFilledFeedback] = useState(false);

  const normalizedKeyword = activeUrl ? normalizeHostname(activeUrl) : null;
  const siteHost = activeUrl ? extractRuleSiteKey(activeUrl) : null;

  useEffect(() => {
    setRuleTag(activeRule?.tag || normalizedKeyword || "");
    setRuleMode(activeRule?.mode || "reuse");
    setRuleFormat(activeRule?.randomFormat || "tag");
  }, [activeRule, normalizedKeyword]);

  if (!activeUrl || !normalizedKeyword || !siteHost) {
    return null;
  }

  const quickAlias = resolveQuickSiteAlias(
    activeEmail,
    normalizedKeyword,
    previousAlias,
    activeRule,
  );
  const extraSiteAliases = siteHistoryAliases
    .filter((entry) => entry.email !== previousAlias)
    .slice(0, 2);

  /** Generates or reuses the site alias, copies it, and attempts to autofill the page. */
  const handleQuickFill = async () => {
    if (!quickAlias) return;
    const filled = await onFillAlias(quickAlias, normalizedKeyword);
    if (filled) {
      setFilledFeedback(true);
      setTimeout(() => setFilledFeedback(false), 1500);
    }
  };

  /** Saves the site-specific tag and reuse preference. */
  const handleSaveRuleSubmit = async () => {
    const cleaned = sanitizeTag(ruleTag);
    if (!cleaned) return;
    await onSaveRule({
      site: siteHost,
      tag: cleaned,
      mode: ruleMode,
      ...(ruleMode === "new" && ruleFormat !== "tag"
        ? { randomFormat: ruleFormat }
        : {}),
    });
    setIsRuleEditorOpen(false);
  };

  return (
    <div className="space-y-2 p-3">
      <CurrentSiteHeader
        siteHost={siteHost}
        activeRule={activeRule}
        isRuleEditorOpen={isRuleEditorOpen}
        quickAlias={quickAlias}
        filledFeedback={filledFeedback}
        onToggleRuleEditor={() => setIsRuleEditorOpen((open) => !open)}
        onQuickFill={handleQuickFill}
      />

      {previousAlias && (
        <PreviousWebsiteAliasBanner
          previousAlias={previousAlias}
          normalizedKeyword={normalizedKeyword}
          onCopyAlias={onCopyAlias}
          onFillAlias={onFillAlias}
        />
      )}

      <ExtraSiteAliasList
        aliases={extraSiteAliases}
        normalizedKeyword={normalizedKeyword}
        onCopyAlias={onCopyAlias}
        onFillAlias={onFillAlias}
      />

      {!activeRule && suggestedRuleTag && !isRuleEditorOpen && (
        <RuleSuggestionBanner
          siteHost={siteHost}
          suggestedTag={suggestedRuleTag}
          onAccept={() =>
            onSaveRule({
              site: siteHost,
              tag: suggestedRuleTag,
              mode: "reuse",
            })
          }
        />
      )}

      {isRuleEditorOpen && (
        <SiteRuleEditor
          siteHost={siteHost}
          activeRule={activeRule}
          ruleTag={ruleTag}
          ruleMode={ruleMode}
          ruleFormat={ruleFormat}
          customPresets={customPresets}
          onRuleTagChange={setRuleTag}
          onRuleModeChange={setRuleMode}
          onRuleFormatChange={setRuleFormat}
          onDeleteRule={async () => {
            if (!activeRule) return;
            await onDeleteRule(activeRule.site);
            setIsRuleEditorOpen(false);
          }}
          onCancel={() => setIsRuleEditorOpen(false)}
          onSave={handleSaveRuleSubmit}
        />
      )}
    </div>
  );
}
