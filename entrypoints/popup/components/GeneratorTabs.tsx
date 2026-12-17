// skipcq: JS-0415 - Popup tab panels are intentionally colocated for compact UI state flow.
import GmailTricks from "./GmailTricks";
import Button from "./Button";
import Input from "./Input";
import {
  AtSign,
  Check,
  Copy,
  LoaderCircle,
  Send,
  Shuffle,
  Tag,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "src/components/motion/select";
import { ActionSwapButton } from "src/components/motion/action-swap";
import { Tooltip } from "src/components/motion/tooltip";
import {
  generateAlias,
  generateRandomString,
  sanitizeTag,
  type RandomFormat,
} from "../utils";
import { t } from "../../../lib/i18n";

interface Preset {
  id: string;
  label: string;
  tag: string;
}

interface GeneratorTabsProps {
  baseEmail: string;
  activeTab: "random" | "tags" | "tricks";
  setActiveTab: (tab: "random" | "tags" | "tricks") => void;
  randomFormat: RandomFormat;
  setRandomFormat: (format: RandomFormat) => void;
  customTag: string;
  setCustomTag: (tag: string) => void;
  generatedRandomList: string[];
  setGeneratedRandomList: (list: string[]) => void;
  randomEmailCount: number;
  setRandomEmailCount: (count: number) => void;
  customPresets: Preset[];
  showNotifications: boolean;
  canFillActiveTab?: boolean;
  copyToClipboard: (email: string) => Promise<void>;
  onFillAlias?: (email: string) => Promise<boolean>;
  handleCustomGenerate: () => void;
  handleKeyPress: (e: React.KeyboardEvent) => void;
  handlePresetClick: (tag: string) => void;
  saveRecentAliases: (emails: string[]) => void;
  showToast?: (msg: string) => void;
  setToastMessage: (msg: string | null) => void;
}

type GeneratorTabId = "random" | "tags" | "tricks";

interface GeneratorTabButtonProps {
  activeTab: GeneratorTabId;
  tab: GeneratorTabId;
  icon: ReactNode;
  label: string;
  tooltip: string;
  onSelect: (tab: GeneratorTabId) => void;
}

/** Compact tab button with a tooltip for truncated labels. */
function GeneratorTabButton({
  activeTab,
  tab,
  icon,
  label,
  tooltip,
  onSelect,
}: GeneratorTabButtonProps) {
  const active = activeTab === tab;

  return (
    <Tooltip content={tooltip} side="bottom" wrapperClassName="min-w-0">
      <Button
        onClick={() => onSelect(tab)}
        variant="ghost"
        size="sm"
        className={`h-10 w-full min-w-0 rounded-xl border px-2 text-xs transition-colors ${
          active
            ? "border-primary/40 bg-primary/10 text-primary"
            : "border-border bg-background text-muted-foreground hover:bg-muted/70"
        }`}
      >
        {icon}
        <span className="truncate">{label}</span>
      </Button>
    </Tooltip>
  );
}

interface GeneratorTabBarProps {
  activeTab: GeneratorTabId;
  onSelect: (tab: GeneratorTabId) => void;
}

/** Top-level generator tab navigation with tooltip labels. */
function GeneratorTabBar({ activeTab, onSelect }: GeneratorTabBarProps) {
  return (
    <div className="grid grid-cols-3 gap-1.5 p-3 pb-0">
      <GeneratorTabButton
        activeTab={activeTab}
        tab="random"
        icon={<Shuffle className="h-3.5 w-3.5 shrink-0" />}
        label={t("random")}
        tooltip={t("random")}
        onSelect={onSelect}
      />
      <GeneratorTabButton
        activeTab={activeTab}
        tab="tags"
        icon={<Tag className="h-3.5 w-3.5 shrink-0" />}
        label={t("tabTagsShort")}
        tooltip={t("customTags")}
        onSelect={onSelect}
      />
      <GeneratorTabButton
        activeTab={activeTab}
        tab="tricks"
        icon={<Zap className="h-3.5 w-3.5 shrink-0" />}
        label={t("tabTricksShort")}
        tooltip={t("gmailTricks")}
        onSelect={onSelect}
      />
    </div>
  );
}

interface RandomFormatControlsProps {
  randomFormat: RandomFormat;
  randomEmailCount: number;
  onFormatChange: (format: RandomFormat) => void;
  onCountChange: (count: number) => void;
}

/** Format and count controls for the random alias generator. */
function RandomFormatControls({
  randomFormat,
  randomEmailCount,
  onFormatChange,
  onCountChange,
}: RandomFormatControlsProps) {
  return (
    <div className="mb-3 grid grid-cols-[minmax(0,1fr)_82px] gap-2">
      <RandomFormatSelect
        randomFormat={randomFormat}
        onFormatChange={onFormatChange}
      />
      <RandomAliasCountInput
        randomEmailCount={randomEmailCount}
        onCountChange={onCountChange}
      />
    </div>
  );
}

interface RandomFormatSelectProps {
  randomFormat: RandomFormat;
  onFormatChange: (format: RandomFormat) => void;
}

/** Selects the random alias format. */
function RandomFormatSelect({
  randomFormat,
  onFormatChange,
}: RandomFormatSelectProps) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 block text-xs font-semibold text-foreground">
        {t("format")}
      </label>
      <Select
        value={randomFormat}
        onValueChange={(value) => onFormatChange(value as RandomFormat)}
      >
        <SelectTrigger className="min-h-10 rounded-xl bg-background shadow-sm">
          <SelectValue />
        </SelectTrigger>
        <RandomFormatOptions />
      </Select>
    </div>
  );
}

/** Options for the random format select. */
function RandomFormatOptions() {
  return (
    <SelectContent>
      <SelectItem value="private-mail">{t("privateMailFormat")}</SelectItem>
      <SelectItem value="alphanumeric">
        {t("randomCharactersFormat")}
      </SelectItem>
      <SelectItem value="words">{t("randomWordsFormat")}</SelectItem>
      <SelectItem value="timestamp">{t("timestampFormat")}</SelectItem>
    </SelectContent>
  );
}

interface RandomAliasCountInputProps {
  randomEmailCount: number;
  onCountChange: (count: number) => void;
}

/** Numeric input for random alias batch size, clamped safely between 1 and 100. */
function RandomAliasCountInput({
  randomEmailCount,
  onCountChange,
}: RandomAliasCountInputProps) {
  const [draft, setDraft] = useState(String(randomEmailCount));

  useEffect(() => {
    setDraft(String(randomEmailCount));
  }, [randomEmailCount]);

  /** Clamps numeric text to a safe batch range when valid. */
  const handleChange = (value: string) => {
    setDraft(value);
    const parsed = Number.parseInt(value, 10);
    if (Number.isFinite(parsed) && parsed >= 1) {
      onCountChange(Math.min(100, parsed));
    }
  };

  /** Restores a valid bounded count if the field was left empty on blur. */
  const handleBlur = () => {
    const parsed = Number.parseInt(draft, 10);
    const clamped = Number.isFinite(parsed)
      ? Math.min(100, Math.max(1, parsed))
      : 10;
    onCountChange(clamped);
    setDraft(String(clamped));
  };

  return (
    <div>
      <label className="mb-1.5 block truncate text-xs font-semibold text-foreground">
        {t("numberOfAliases")}
      </label>
      <Input
        type="number"
        min="1"
        max="100"
        value={draft}
        onChange={handleChange}
        onBlur={handleBlur}
        className="w-full"
      />
    </div>
  );
}

interface RandomAliasListProps {
  generatedRandomList: string[];
  showNotifications: boolean;
  canFillActiveTab?: boolean;
  copyToClipboard: (email: string) => Promise<void>;
  onFillAlias?: (email: string) => Promise<boolean>;
  saveRecentAliases: (emails: string[]) => void;
  showToast?: (msg: string) => void;
  setToastMessage: (msg: string | null) => void;
}

/** Shows generated aliases with copy and optional page-autofill actions. */
function RandomAliasList({
  generatedRandomList,
  showNotifications,
  canFillActiveTab,
  copyToClipboard,
  onFillAlias,
  saveRecentAliases,
  showToast,
  setToastMessage,
}: RandomAliasListProps) {
  if (generatedRandomList.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <RandomAliasListHeader
        generatedRandomList={generatedRandomList}
        showNotifications={showNotifications}
        saveRecentAliases={saveRecentAliases}
        showToast={showToast}
        setToastMessage={setToastMessage}
      />
      <div className="max-h-64 overflow-y-auto">
        {generatedRandomList.map((email) => (
          <RandomAliasRow
            key={email}
            email={email}
            canFillActiveTab={canFillActiveTab}
            copyToClipboard={copyToClipboard}
            onFillAlias={onFillAlias}
          />
        ))}
      </div>
    </div>
  );
}

interface RandomAliasListHeaderProps {
  generatedRandomList: string[];
  showNotifications: boolean;
  saveRecentAliases: (emails: string[]) => void;
  showToast?: (msg: string) => void;
  setToastMessage: (msg: string | null) => void;
}

/** Header and bulk-copy action for generated aliases. */
function RandomAliasListHeader({
  generatedRandomList,
  showNotifications,
  saveRecentAliases,
  showToast,
  setToastMessage,
}: RandomAliasListHeaderProps) {
  /** Copies all generated aliases and records the copied batch. */
  const copyAllAliases = async () => {
    try {
      await navigator.clipboard.writeText(generatedRandomList.join("\n"));
      saveRecentAliases(generatedRandomList);
      if (showNotifications) {
        const msg = t("copiedAliases", String(generatedRandomList.length));
        if (showToast) showToast(msg);
        else {
          setToastMessage(msg);
          setTimeout(() => setToastMessage(null), 2000);
        }
      }
    } catch {
      if (showNotifications) {
        const msg = t("failedToCopy");
        if (showToast) showToast(msg);
        else {
          setToastMessage(msg);
          setTimeout(() => setToastMessage(null), 2000);
        }
      }
    }
  };

  return (
    <div className="border-b border-border bg-muted/40 px-3 py-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-foreground">
          {t("generatedAliases")}
        </span>
        <RandomAliasListActions
          count={generatedRandomList.length}
          onCopyAll={copyAllAliases}
        />
      </div>
    </div>
  );
}

interface RandomAliasListActionsProps {
  count: number;
  onCopyAll: () => void;
}

/** Count and bulk-copy action for generated aliases. */
function RandomAliasListActions({
  count,
  onCopyAll,
}: RandomAliasListActionsProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">
        {t("totalCount", String(count))}
      </span>
      <Tooltip content={t("copyToClipboard")} side="top">
        <Button
          onClick={onCopyAll}
          variant="ghost"
          size="sm"
          className="text-xs font-medium text-primary hover:text-primary"
          aria-label={t("copyToClipboard")}
        >
          {t("copyAll")}
        </Button>
      </Tooltip>
    </div>
  );
}

interface RandomAliasRowProps {
  email: string;
  canFillActiveTab?: boolean;
  copyToClipboard: (email: string) => Promise<void>;
  onFillAlias?: (email: string) => Promise<boolean>;
}

/** Single generated alias row with copy and optional fill action. */
function RandomAliasRow({
  email,
  canFillActiveTab,
  copyToClipboard,
  onFillAlias,
}: RandomAliasRowProps) {
  return (
    <div className="flex items-center gap-1 border-b border-border px-3 py-2 transition-colors last:border-b-0 hover:bg-muted/40 dark:border-border dark:hover:bg-muted/50">
      <div className="flex-1 truncate font-mono text-xs text-foreground">
        {email}
      </div>
      {canFillActiveTab && onFillAlias && (
        <Tooltip content={t("fillOnPage")}>
          <Button
            onClick={() => onFillAlias(email)}
            variant="ghost"
            size="icon"
            className="h-7 w-7 flex-shrink-0 rounded text-muted-foreground transition-colors hover:bg-primary/15 hover:text-primary"
            aria-label={t("fillOnPage")}
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </Tooltip>
      )}
      <Tooltip content={t("copy")}>
        <Button
          onClick={() => copyToClipboard(email)}
          variant="ghost"
          size="icon"
          className="h-7 w-7 flex-shrink-0 rounded text-primary transition-colors hover:bg-primary/15"
          aria-label={t("copy")}
        >
          <Copy className="h-3.5 w-3.5" />
        </Button>
      </Tooltip>
    </div>
  );
}

/** Renders three alias generator tabs: random (formatted strings), custom tags, and Gmail tricks. */
export default function GeneratorTabs({
  baseEmail,
  activeTab,
  setActiveTab,
  randomFormat,
  setRandomFormat,
  customTag,
  setCustomTag,
  generatedRandomList,
  setGeneratedRandomList,
  randomEmailCount,
  setRandomEmailCount,
  customPresets,
  showNotifications,
  canFillActiveTab,
  copyToClipboard,
  onFillAlias,
  handleCustomGenerate,
  handleKeyPress,
  handlePresetClick,
  saveRecentAliases,
  showToast,
  setToastMessage,
}: GeneratorTabsProps) {
  const [randomActionState, setRandomActionState] = useState<
    "idle" | "generating" | "done"
  >("idle");
  const resetActionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    return () => {
      if (resetActionTimerRef.current) {
        clearTimeout(resetActionTimerRef.current);
      }
    };
  }, []);

  /** Updates random format setting and persists to storage. */
  const handleFormatChange = async (newFormat: RandomFormat) => {
    setRandomFormat(newFormat);
    const result = await browser.storage.local.get("app_settings");
    const currentSettings = result.app_settings || {};
    await browser.storage.local.set({
      app_settings: {
        ...currentSettings,
        randomFormat: newFormat,
      },
    });
  };

  const sanitizedPreviewTag = sanitizeTag(customTag) || "your-tag";
  const customPreviewAlias =
    generateAlias(baseEmail, sanitizedPreviewTag) ||
    `${baseEmail.split("@")[0]}+${sanitizedPreviewTag}@${baseEmail.split("@")[1] || "gmail.com"}`;

  return (
    <div>
      {/* Main Tabs */}
      <GeneratorTabBar activeTab={activeTab} onSelect={setActiveTab} />

      {/* Tab Content */}
      <div className="p-3">
        {/* Random Tab */}
        {activeTab === "random" && (
          // skipcq: JS-0415 - The random generator form keeps coupled controls and action state together.
          <div>
            <RandomFormatControls
              randomFormat={randomFormat}
              randomEmailCount={randomEmailCount}
              onFormatChange={handleFormatChange}
              onCountChange={setRandomEmailCount}
            />

            {/* Generate Button */}
            <ActionSwapButton
              onClick={() => {
                if (resetActionTimerRef.current) {
                  clearTimeout(resetActionTimerRef.current);
                }
                setRandomActionState("generating");
                setGeneratedRandomList([]);
                const safeCount = Math.min(100, Math.max(1, randomEmailCount));
                const seen = new Set<string>();
                const aliases: string[] = [];
                const timestamp = Date.now();
                const maxAttempts = safeCount * 3;

                for (
                  let i = 0;
                  i < maxAttempts && aliases.length < safeCount;
                  i++
                ) {
                  const randomTag = generateRandomString(
                    randomFormat,
                    i + timestamp,
                  );
                  const alias = generateAlias(baseEmail, randomTag);
                  if (alias && !seen.has(alias)) {
                    seen.add(alias);
                    aliases.push(alias);
                  }
                }

                setTimeout(() => {
                  if (aliases.length > 0) {
                    setGeneratedRandomList(aliases);
                    copyToClipboard(aliases[0]);
                    setRandomActionState("done");
                    resetActionTimerRef.current = setTimeout(
                      () => setRandomActionState("idle"),
                      1400,
                    );
                  } else {
                    setRandomActionState("idle");
                  }
                }, 0);
              }}
              disabled={randomActionState === "generating"}
              items={[
                {
                  id: "idle",
                  icon: <Shuffle className="h-4 w-4" />,
                  label: t("generateRandomAliases", [
                    String(randomEmailCount),
                    randomEmailCount > 1 ? "es" : "",
                  ]),
                },
                {
                  id: "generating",
                  icon: <LoaderCircle className="h-4 w-4 animate-spin" />,
                  label: t("generating"),
                },
                {
                  id: "done",
                  icon: <Check className="h-4 w-4" />,
                  label: t("copied"),
                },
              ]}
              value={randomActionState}
              cycle={false}
              variant="primary"
              size="md"
              animation="roll"
              className="mb-2.5 h-10 w-full rounded-xl px-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring"
            />

            <RandomAliasList
              generatedRandomList={generatedRandomList}
              showNotifications={showNotifications}
              canFillActiveTab={canFillActiveTab}
              copyToClipboard={copyToClipboard}
              onFillAlias={onFillAlias}
              saveRecentAliases={saveRecentAliases}
              showToast={showToast}
              setToastMessage={setToastMessage}
            />

            <div className="mt-1 text-center text-[11px] text-muted-foreground">
              {randomFormat === "private-mail"
                ? t("formatPrivateMail")
                : randomFormat === "alphanumeric"
                  ? t("formatAlphanumeric")
                  : randomFormat === "words"
                    ? t("formatWords")
                    : t("formatTimestamp")}
            </div>
          </div>
        )}

        {/* Custom Tags Tab */}
        {activeTab === "tags" && (
          // skipcq: JS-0415
          <div className="space-y-3">
            <div className="rounded-2xl border border-border bg-background p-2.5 shadow-sm">
              <div className="grid grid-cols-[minmax(0,1fr)_92px] gap-2">
                <Input
                  type="text"
                  value={customTag}
                  onChange={setCustomTag}
                  onKeyDown={handleKeyPress}
                  className="w-full"
                  placeholder={t("tagPlaceholder")}
                  leftIcon={<AtSign className="h-4 w-4" />}
                />
                <Button
                  onClick={handleCustomGenerate}
                  disabled={!sanitizeTag(customTag)}
                  ripple
                  className="h-10 rounded-xl px-3 text-sm font-semibold"
                >
                  {t("generate")}
                </Button>
              </div>
            </div>

            {/* Custom Presets - Quick Access */}
            {customPresets.length > 0 && (
              <div className="rounded-2xl border border-border bg-background p-2.5 shadow-sm">
                <div className="mb-2 text-xs font-semibold text-foreground">
                  {t("yourPresets")}
                </div>
                <div className="flex flex-wrap gap-2">
                  {customPresets.map((preset) => (
                    <Button
                      key={preset.id}
                      onClick={() => handlePresetClick(preset.tag)}
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-full border-border bg-muted px-3 text-xs font-medium text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 rounded-2xl border border-border bg-muted/55 px-3 py-2 text-xs text-muted-foreground">
              <span className="min-w-0 flex-1 truncate">
                {customTag.trim() ? t("previewLabel") : t("example")}{" "}
                <span className="font-mono text-foreground">
                  {customPreviewAlias}
                </span>
              </span>
              {canFillActiveTab && onFillAlias && customTag.trim() && (
                <Tooltip content={t("fillOnPage")}>
                  <Button
                    onClick={() => onFillAlias(customPreviewAlias)}
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 flex-shrink-0 rounded-lg text-muted-foreground hover:bg-background hover:text-primary"
                    aria-label={t("fillOnPage")}
                  >
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </Tooltip>
              )}
              <Tooltip content={t("copyExample")}>
                <Button
                  onClick={() => copyToClipboard(customPreviewAlias)}
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 flex-shrink-0 rounded-lg text-muted-foreground hover:bg-background hover:text-primary"
                  aria-label={t("copyExample")}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </Tooltip>
            </div>
          </div>
        )}

        {/* Gmail Tricks Tab */}
        {activeTab === "tricks" && (
          <div>
            <GmailTricks
              baseEmail={baseEmail}
              onCopy={copyToClipboard}
              canFillActiveTab={canFillActiveTab}
              onFillAlias={onFillAlias}
            />
          </div>
        )}
      </div>
    </div>
  );
}
