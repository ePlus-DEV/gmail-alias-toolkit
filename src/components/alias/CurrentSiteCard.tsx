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
  type WebsiteRuleMode,
} from "src/services/siteRulesService";
import { generateAlias, sanitizeTag } from "../../../entrypoints/popup/utils";
import { t } from "../../../lib/i18n";

export interface CurrentSiteCardProps {
  activeUrl: string | null;
  activeEmail: string;
  previousAlias: string | null;
  activeRule: WebsiteRule | null;
  customPresets: Array<{ id: string; label: string; tag: string }>;
  onCopyAlias: (alias: string, website?: string) => Promise<void>;
  onFillAlias: (alias: string, website?: string) => Promise<boolean>;
  onSaveRule: (input: {
    site: string;
    tag: string;
    mode: WebsiteRuleMode;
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

interface SiteRuleEditorProps {
  siteHost: string;
  activeRule: WebsiteRule | null;
  ruleTag: string;
  ruleMode: WebsiteRuleMode;
  customPresets: Array<{ id: string; label: string; tag: string }>;
  onRuleTagChange: (tag: string) => void;
  onRuleModeChange: (mode: WebsiteRuleMode) => void;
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
  customPresets,
  onRuleTagChange,
  onRuleModeChange,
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

/** Displays current website context with one-click alias autofill and site-rule controls. */
export default function CurrentSiteCard({
  activeUrl,
  activeEmail,
  previousAlias,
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
  const [filledFeedback, setFilledFeedback] = useState(false);

  const normalizedKeyword = activeUrl ? normalizeHostname(activeUrl) : null;
  const siteHost = activeUrl ? extractRuleSiteKey(activeUrl) : null;

  useEffect(() => {
    setRuleTag(activeRule?.tag || normalizedKeyword || "");
    setRuleMode(activeRule?.mode || "reuse");
  }, [activeRule, normalizedKeyword]);

  if (!activeUrl || !normalizedKeyword || !siteHost) {
    return null;
  }

  const effectiveTag = activeRule?.tag || normalizedKeyword;
  const quickAlias =
    activeRule?.mode === "reuse" && previousAlias
      ? previousAlias
      : generateAlias(activeEmail, effectiveTag);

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

      {isRuleEditorOpen && (
        <SiteRuleEditor
          siteHost={siteHost}
          activeRule={activeRule}
          ruleTag={ruleTag}
          ruleMode={ruleMode}
          customPresets={customPresets}
          onRuleTagChange={setRuleTag}
          onRuleModeChange={setRuleMode}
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
