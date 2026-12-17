import { useState, useEffect } from "react";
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
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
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
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Tooltip
            content={activeRule ? t("editSiteRule") : t("saveSiteRule")}
            side="left"
          >
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsRuleEditorOpen((open) => !open)}
              className={`h-8 w-8 rounded-xl ${
                activeRule || isRuleEditorOpen
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
              aria-label={activeRule ? t("editSiteRule") : t("saveSiteRule")}
            >
              {activeRule ? (
                <BookmarkCheck className="h-3.5 w-3.5" />
              ) : (
                <BookmarkPlus className="h-3.5 w-3.5" />
              )}
            </Button>
          </Tooltip>
          {quickAlias && (
            <Button
              onClick={handleQuickFill}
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

      {previousAlias && (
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
            <Tooltip content={t("copy")} side="top">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onCopyAlias(previousAlias, normalizedKeyword)}
                className="h-7 w-7 rounded-lg text-amber-700 hover:bg-amber-200/50 dark:text-amber-300 dark:hover:bg-amber-900/50"
                aria-label={t("copy")}
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </Tooltip>
            <Tooltip content={t("fillOnPage")} side="top">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onFillAlias(previousAlias, normalizedKeyword)}
                className="h-7 w-7 rounded-lg text-amber-700 hover:bg-amber-200/50 dark:text-amber-300 dark:hover:bg-amber-900/50"
                aria-label={t("fillOnPage")}
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </Tooltip>
          </div>
        </div>
      )}

      {isRuleEditorOpen && (
        <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">
              {t("siteRuleForHost", siteHost)}
            </span>
            {activeRule && (
              <Tooltip content={t("deleteSiteRule")} side="left">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={async () => {
                    await onDeleteRule(activeRule.site);
                    setIsRuleEditorOpen(false);
                  }}
                  className="h-6 w-6 rounded-lg text-destructive hover:bg-destructive/10"
                  aria-label={t("deleteSiteRule")}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </Tooltip>
            )}
          </div>

          <Input
            type="text"
            value={ruleTag}
            onChange={setRuleTag}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                void handleSaveRuleSubmit();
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
                  onClick={() => setRuleTag(preset.tag)}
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
              onClick={() => setRuleMode("reuse")}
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
              onClick={() => setRuleMode("new")}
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
              onClick={() => setIsRuleEditorOpen(false)}
              className="h-7 rounded-lg px-2.5 text-xs"
            >
              {t("cancel")}
            </Button>
            <Button
              size="sm"
              onClick={handleSaveRuleSubmit}
              disabled={!sanitizeTag(ruleTag)}
              className="h-7 rounded-lg px-3 text-xs"
            >
              {t("saveRule")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
