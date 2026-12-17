// skipcq: JS-0415 - Settings sections keep related controls inline for readability in a constrained popup.
import { useState, useEffect, useCallback, useRef } from "react";
import { CircleHelp, Globe, Lock, Trash2 } from "lucide-react";
import Toggle from "./Toggle";
import Button from "./Button";
import Input from "./Input";
import DisabledInlineSitesPanel from "./DisabledInlineSitesPanel";
import KeyboardShortcuts from "./KeyboardShortcuts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "src/components/motion/select";
import { RadioGroup, RadioGroupItem } from "src/components/motion/radio";
import { Tooltip } from "src/components/motion/tooltip";
import { BouncyAccordion } from "src/components/motion/bouncy-accordion";
import { AnimatedBadge } from "src/components/motion/animated-badge";
import { getAccountStorageKey, sanitizeTag, validateEmail } from "../utils";
import { t } from "../../../lib/i18n";
import { APP_VERSION } from "src/version";
import {
  INLINE_DISABLED_SITES_KEY,
  parseDisabledInlineSites,
} from "src/utils/inlineSiteSettings";
import { openUserGuide } from "src/utils/externalLinks";
import {
  deleteWebsiteRule,
  extractRuleSiteKey,
  getWebsiteRules,
  saveWebsiteRule,
  WEBSITE_RULES_KEY,
  type WebsiteRule,
  type WebsiteRuleFormat,
  type WebsiteRuleMode,
} from "src/services/siteRulesService";
import {
  applyBackupImport,
  DEFAULT_APP_SETTINGS,
  exportFullBackup,
  parseBackupFile,
  sanitizeAppSettings,
  type AppSettings,
  type CustomPreset,
  type EmailAccount,
  type ParsedBackup,
} from "src/services/backupService";
import {
  decryptBackupEnvelope,
  encryptBackupPayload,
  parseEncryptedBackupText,
  type EncryptedBackupEnvelope,
} from "src/services/encryptedBackupService";
import {
  CHANGELOG,
  type ChangelogChange,
  type ChangelogEntry,
} from "../data/changelog";

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onClearHistory: () => void;
}

interface ConfirmationRequest {
  title: string;
  message: string;
  confirmLabel: string;
  variant?: "primary" | "danger";
  resolve: (confirmed: boolean) => void;
}

const DEFAULT_SETTINGS: AppSettings = DEFAULT_APP_SETTINGS;
const TOAST_DURATION = 2000;

interface SettingsPanelProps {
  settings: AppSettings;
  saveSettings: (settings: AppSettings) => Promise<void>;
}

/** Appearance and display settings shown inside the general accordion. */
function AppearanceSettingsPanel({
  settings,
  saveSettings,
}: SettingsPanelProps) {
  return (
    <div className="space-y-3">
      <BadgeCounterField settings={settings} saveSettings={saveSettings} />
      <CopyNotificationsField settings={settings} saveSettings={saveSettings} />
    </div>
  );
}

/** Badge counter setting field. */
function BadgeCounterField({ settings, saveSettings }: SettingsPanelProps) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-foreground">
        {t("badgeCounter")}
      </label>
      <Select
        value={settings.badgeDisplay}
        onValueChange={(value) =>
          saveSettings({
            ...settings,
            badgeDisplay: value as AppSettings["badgeDisplay"],
          })
        }
      >
        <SelectTrigger className="rounded-xl bg-background shadow-sm">
          <SelectValue />
        </SelectTrigger>
        <BadgeCounterOptions />
      </Select>
    </div>
  );
}

/** Badge counter select options. */
function BadgeCounterOptions() {
  return (
    <SelectContent>
      <SelectItem value="none">{t("badgeNone")}</SelectItem>
      <SelectItem value="total">{t("badgeTotal")}</SelectItem>
      <SelectItem value="all-time">{t("badgeAllTime")}</SelectItem>
      <SelectItem value="today">{t("badgeToday")}</SelectItem>
      <SelectItem value="week">{t("badgeWeek")}</SelectItem>
    </SelectContent>
  );
}

/** Copy notification toggle field. */
function CopyNotificationsField({
  settings,
  saveSettings,
}: SettingsPanelProps) {
  return (
    <div className="flex items-center justify-between border-t border-border pt-3">
      <label className="text-xs font-semibold text-foreground">
        {t("copyNotifications")}
      </label>
      <Toggle
        enabled={settings.showNotifications}
        onChange={(enabled) =>
          saveSettings({ ...settings, showNotifications: enabled })
        }
        label=""
      />
    </div>
  );
}

/** Alias generation defaults shown inside the general accordion. */
function AliasGenerationSettingsPanel({
  settings,
  saveSettings,
}: SettingsPanelProps) {
  return (
    <div className="space-y-3">
      <RandomAliasFormatField settings={settings} saveSettings={saveSettings} />
      <AutoSaveLimitField settings={settings} saveSettings={saveSettings} />
    </div>
  );
}

/** Random alias format setting field. */
function RandomAliasFormatField({
  settings,
  saveSettings,
}: SettingsPanelProps) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-foreground">
        {t("randomAliasFormat")}
      </label>
      <Select
        value={settings.randomFormat}
        onValueChange={(value) =>
          saveSettings({
            ...settings,
            randomFormat: value as AppSettings["randomFormat"],
          })
        }
      >
        <SelectTrigger className="rounded-xl bg-background shadow-sm">
          <SelectValue />
        </SelectTrigger>
        <RandomAliasFormatOptions />
      </Select>
    </div>
  );
}

/** Random alias format select options. */
function RandomAliasFormatOptions() {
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

/** Auto-save limit setting field. */
function AutoSaveLimitField({ settings, saveSettings }: SettingsPanelProps) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-foreground">
        {t("autoSaveLimit")}
      </label>
      <Select
        value={String(settings.maxHistory)}
        onValueChange={(value) =>
          saveSettings({ ...settings, maxHistory: Number(value) })
        }
      >
        <SelectTrigger className="rounded-xl bg-background shadow-sm">
          <SelectValue />
        </SelectTrigger>
        <AutoSaveLimitOptions />
      </Select>
    </div>
  );
}

/** Auto-save limit select options. */
function AutoSaveLimitOptions() {
  return (
    <SelectContent>
      <SelectItem value="20">{t("aliasesLimit", "20")}</SelectItem>
      <SelectItem value="50">{t("aliasesLimit", "50")}</SelectItem>
      <SelectItem value="100">{t("aliasesLimit", "100")}</SelectItem>
      <SelectItem value="200">{t("aliasesLimit", "200")}</SelectItem>
      <SelectItem value="500">{t("aliasesLimit", "500")}</SelectItem>
    </SelectContent>
  );
}

interface WebsiteRulesPanelProps {
  rules: WebsiteRule[];
  accounts: EmailAccount[];
  onSaveRule: (input: {
    site: string;
    tag: string;
    accountEmail?: string;
    mode: WebsiteRuleMode;
    randomFormat?: WebsiteRuleFormat;
  }) => Promise<void>;
  onDeleteRule: (site: string) => Promise<void>;
}

interface WebsiteRuleFormProps {
  siteInput: string;
  tagInput: string;
  accountEmail: string;
  mode: WebsiteRuleMode;
  randomFormat: WebsiteRuleFormat;
  validSite: string | null;
  validTag: string;
  accounts: EmailAccount[];
  onSiteChange: (value: string) => void;
  onTagChange: (value: string) => void;
  onAccountChange: (value: string) => void;
  onModeChange: (value: WebsiteRuleMode) => void;
  onFormatChange: (value: WebsiteRuleFormat) => void;
  onSubmit: () => void;
}

/** Account selector dropdown for configuring a website rule's target account. */
function WebsiteRuleAccountSelect({
  accountEmail,
  accounts,
  onAccountChange,
}: {
  accountEmail: string;
  accounts: EmailAccount[];
  onAccountChange: (value: string) => void;
}) {
  return (
    <Select value={accountEmail} onValueChange={onAccountChange}>
      <SelectTrigger className="min-h-9 rounded-xl bg-background text-xs shadow-sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__active__">{t("ruleActiveAccount")}</SelectItem>
        {accounts.map((acc) => (
          <SelectItem key={acc.id} value={acc.email}>
            {acc.label ? `${acc.label} (${acc.email})` : acc.email}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Reuse mode selector dropdown for a website alias rule. */
function WebsiteRuleModeSelect({
  mode,
  onModeChange,
}: {
  mode: WebsiteRuleMode;
  onModeChange: (value: WebsiteRuleMode) => void;
}) {
  return (
    <Select
      value={mode}
      onValueChange={(value) => onModeChange(value as WebsiteRuleMode)}
    >
      <SelectTrigger className="min-h-9 rounded-xl bg-background text-xs shadow-sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="reuse">{t("ruleModeReuse")}</SelectItem>
        <SelectItem value="new">{t("ruleModeNew")}</SelectItem>
      </SelectContent>
    </Select>
  );
}

/** Alias format selector used when a website rule always generates new aliases. */
function WebsiteRuleFormatSelect({
  randomFormat,
  onFormatChange,
}: {
  randomFormat: WebsiteRuleFormat;
  onFormatChange: (value: WebsiteRuleFormat) => void;
}) {
  return (
    <Select
      value={randomFormat}
      onValueChange={(value) => onFormatChange(value as WebsiteRuleFormat)}
    >
      <SelectTrigger className="min-h-9 rounded-xl bg-background text-xs shadow-sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="tag">{t("ruleFormatTagSuffix")}</SelectItem>
        <SelectItem value="private-mail">{t("privateMailFormat")}</SelectItem>
        <SelectItem value="words">{t("randomWordsFormat")}</SelectItem>
        <SelectItem value="alphanumeric">
          {t("randomCharactersFormat")}
        </SelectItem>
      </SelectContent>
    </Select>
  );
}

/** Form controls for adding or updating a website alias rule. */
function WebsiteRuleForm({
  siteInput,
  tagInput,
  accountEmail,
  mode,
  randomFormat,
  validSite,
  validTag,
  accounts,
  onSiteChange,
  onTagChange,
  onAccountChange,
  onModeChange,
  onFormatChange,
  onSubmit,
}: WebsiteRuleFormProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Input
          type="text"
          value={siteInput}
          onChange={onSiteChange}
          placeholder={t("ruleSitePlaceholder")}
          className="min-w-0"
        />
        <Input
          type="text"
          value={tagInput}
          onChange={onTagChange}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              onSubmit();
            }
          }}
          placeholder={t("tag")}
          className="min-w-0"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <WebsiteRuleAccountSelect
          accountEmail={accountEmail}
          accounts={accounts}
          onAccountChange={onAccountChange}
        />
        <WebsiteRuleModeSelect mode={mode} onModeChange={onModeChange} />
      </div>

      {mode === "new" && (
        <WebsiteRuleFormatSelect
          randomFormat={randomFormat}
          onFormatChange={onFormatChange}
        />
      )}

      <Button
        variant="ghost"
        onClick={onSubmit}
        disabled={!validSite || !validTag}
        size="sm"
        fullWidth
        className="rounded-xl bg-primary/10 text-primary hover:bg-primary/15 disabled:bg-muted disabled:text-muted-foreground"
      >
        {t("addSiteRule")}
      </Button>
    </div>
  );
}

interface WebsiteRuleRowProps {
  rule: WebsiteRule;
  onDeleteRule: (site: string) => Promise<void>;
}

/** Single saved website alias rule row with delete action. */
function WebsiteRuleRow({ rule, onDeleteRule }: WebsiteRuleRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/45 px-3 py-2">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-xs">
          <span className="truncate font-semibold text-foreground">
            {rule.site}
          </span>
          <span className="shrink-0 font-mono text-primary">+{rule.tag}</span>
        </div>
        <div className="truncate text-[10px] text-muted-foreground">
          {rule.accountEmail || t("ruleActiveAccount")} ·{" "}
          {rule.mode === "new" ? t("ruleModeNew") : t("ruleModeReuse")}
        </div>
      </div>
      <Tooltip content={t("deleteSiteRule")} side="left">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            onDeleteRule(rule.site);
          }}
          className="h-7 w-7 shrink-0 rounded-full text-destructive hover:bg-destructive/10"
          aria-label={`${t("deleteSiteRule")}: ${rule.site}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </Tooltip>
    </div>
  );
}

/** Manages per-website tag, account, and reuse rules inside Settings. */
function WebsiteRulesPanel({
  rules,
  accounts,
  onSaveRule,
  onDeleteRule,
}: WebsiteRulesPanelProps) {
  const [siteInput, setSiteInput] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [accountEmail, setAccountEmail] = useState("__active__");
  const [mode, setMode] = useState<WebsiteRuleMode>("reuse");
  const [randomFormat, setRandomFormat] = useState<WebsiteRuleFormat>("tag");

  const validSite = extractRuleSiteKey(siteInput);
  const validTag = sanitizeTag(tagInput);

  /** Submits a new or updated website rule and clears inputs. */
  const handleSubmit = async () => {
    if (!validSite || !validTag) return;
    await onSaveRule({
      site: validSite,
      tag: validTag,
      accountEmail: accountEmail === "__active__" ? undefined : accountEmail,
      mode,
      ...(mode === "new" && randomFormat !== "tag" ? { randomFormat } : {}),
    });
    setSiteInput("");
    setTagInput("");
    setAccountEmail("__active__");
    setMode("reuse");
    setRandomFormat("tag");
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        {t("websiteRulesDescription")}
      </p>

      <WebsiteRuleForm
        siteInput={siteInput}
        tagInput={tagInput}
        accountEmail={accountEmail}
        mode={mode}
        randomFormat={randomFormat}
        validSite={validSite}
        validTag={validTag}
        accounts={accounts}
        onSiteChange={setSiteInput}
        onTagChange={setTagInput}
        onAccountChange={setAccountEmail}
        onModeChange={setMode}
        onFormatChange={setRandomFormat}
        onSubmit={handleSubmit}
      />

      {rules.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-3 py-3 text-center text-xs text-muted-foreground">
          {t("noSiteRules")}
        </p>
      ) : (
        <div className="max-h-36 space-y-1.5 overflow-y-auto border-t border-border pt-2.5">
          {rules.map((rule) => (
            <WebsiteRuleRow
              key={rule.site}
              rule={rule}
              onDeleteRule={onDeleteRule}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface AddAccountCardProps {
  showAddAccount: boolean;
  newAccountEmail: string;
  newAccountLabel: string;
  addAccountError: string;
  focusOnMount: (el: HTMLInputElement | null) => void;
  setShowAddAccount: (show: boolean) => void;
  setNewAccountEmail: (value: string) => void;
  setNewAccountLabel: (value: string) => void;
  setAddAccountError: (value: string) => void;
  handleAddAccount: () => void;
}

/** Account creation card used by the settings accounts tab. */
function AddAccountCard({
  showAddAccount,
  newAccountEmail,
  newAccountLabel,
  addAccountError,
  focusOnMount,
  setShowAddAccount,
  setNewAccountEmail,
  setNewAccountLabel,
  setAddAccountError,
  handleAddAccount,
}: AddAccountCardProps) {
  /** Resets and hides the add-account form. */
  const closeForm = () => {
    setShowAddAccount(false);
    setNewAccountEmail("");
    setNewAccountLabel("");
    setAddAccountError("");
  };

  return (
    <div className="rounded-2xl border border-border bg-background p-3 shadow-soft">
      {!showAddAccount ? (
        <OpenAddAccountButton onClick={() => setShowAddAccount(true)} />
      ) : (
        <div className="space-y-3">
          <AddAccountFormHeader onClose={closeForm} />
          <AccountEmailInput
            value={newAccountEmail}
            setValue={setNewAccountEmail}
            setError={setAddAccountError}
            onEnter={handleAddAccount}
            focusOnMount={focusOnMount}
          />
          {addAccountError && <AccountErrorMessage message={addAccountError} />}
          {newAccountEmail && !newAccountEmail.includes("@") && <GmailHint />}
          <Input
            type="text"
            value={newAccountLabel}
            onChange={setNewAccountLabel}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleAddAccount();
            }}
            placeholder={t("accountLabelPlaceholder")}
          />
          <Button
            variant="ghost"
            onClick={handleAddAccount}
            disabled={!newAccountEmail.trim()}
            className="w-full rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("addAccount")}
          </Button>
        </div>
      )}
    </div>
  );
}

/** Button that opens the add-account form. */
function OpenAddAccountButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      onClick={onClick}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
    >
      <svg
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 4v16m8-8H4"
        />
      </svg>
      {t("addNewAccount")}
    </Button>
  );
}

/** Header row for the add-account form. */
function AddAccountFormHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h4 className="text-sm font-bold text-foreground">
        {t("addNewAccountTitle")}
      </h4>
      <Tooltip content={t("close")} side="left">
        <Button
          variant="ghost"
          onClick={onClose}
          className="text-muted-foreground hover:text-muted-foreground dark:hover:text-muted-foreground"
          aria-label={t("close")}
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </Button>
      </Tooltip>
    </div>
  );
}

interface AccountEmailInputProps {
  value: string;
  setValue: (value: string) => void;
  setError: (value: string) => void;
  onEnter: () => void;
  focusOnMount: (el: HTMLInputElement | null) => void;
}

/** Email input with Gmail suffix preview for username-only entries. */
function AccountEmailInput({
  value,
  setValue,
  setError,
  onEnter,
  focusOnMount,
}: AccountEmailInputProps) {
  return (
    <div className="relative">
      <Input
        type="email"
        value={value}
        onChange={(nextValue) => {
          setValue(nextValue);
          setError("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") onEnter();
        }}
        onBlur={() => {
          const trimmed = value.trim();
          if (trimmed && !trimmed.includes("@")) {
            setValue(`${trimmed}@gmail.com`);
          }
        }}
        placeholder={t("emailPlaceholder")}
        ref={focusOnMount}
      />
      {value && !value.includes("@") && (
        <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
          @gmail.com
        </div>
      )}
    </div>
  );
}

/** Validation message for the add-account card. */
function AccountErrorMessage({ message }: { message: string }) {
  return (
    <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2">
      <p className="text-xs text-destructive">{message}</p>
    </div>
  );
}

/** Hint shown when a bare Gmail username is entered. */
function GmailHint() {
  return (
    <p className="text-xs text-muted-foreground">
      {t("pressTabToAddGmail", "Tab").split("Tab")[0]}
      <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-xs">
        Tab
      </kbd>
      {t("pressTabToAddGmail", "Tab").split("Tab")[1]}
    </p>
  );
}

/** Changelog tab content rendered from static release data. */
function ChangelogPanel() {
  return (
    <div className="space-y-3">
      {CHANGELOG.map((entry) => (
        <ChangelogCard key={entry.version} entry={entry} />
      ))}
    </div>
  );
}

/** Single changelog release card. */
function ChangelogCard({ entry }: { entry: ChangelogEntry }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-background shadow-soft">
      <ChangelogCardHeader entry={entry} />
      <div className="space-y-2.5 p-3">
        {entry.changes.map((change) => (
          <ChangelogChangeGroup
            key={change.type}
            change={change}
            version={entry.version}
          />
        ))}
      </div>
    </div>
  );
}

/** Header for one changelog release card. */
function ChangelogCardHeader({ entry }: { entry: ChangelogEntry }) {
  return (
    <div className="flex items-center justify-between border-b border-border bg-muted/45 px-3.5 py-3">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7V3m8 4V3M4 11h16M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z"
            />
          </svg>
        </span>
        <span className="text-sm font-bold text-foreground">
          v{entry.version}
        </span>
      </div>
      <AnimatedBadge
        status="neutral"
        size="sm"
        showIcon={false}
        contentKey={entry.date}
        className="bg-background"
      >
        {entry.date}
      </AnimatedBadge>
    </div>
  );
}

interface ChangelogChangeGroupProps {
  change: ChangelogChange;
  version: string;
}

/** One grouped change type inside a changelog card. */
function ChangelogChangeGroup({ change, version }: ChangelogChangeGroupProps) {
  return (
    <div className="rounded-xl border border-border bg-card/70 p-2.5">
      <div className="mb-2 flex items-center gap-2">
        <span
          className={`inline-flex h-2 w-2 rounded-full ${changeDotClass(change.type)}`}
        />
        <AnimatedBadge
          status={changeBadgeStatus(change.type)}
          size="sm"
          showIcon={false}
          contentKey={`${version}-${change.type}`}
          className="text-[10px] uppercase tracking-wide"
        >
          {change.type}
        </AnimatedBadge>
      </div>
      <ul className="space-y-1.5 text-xs leading-5 text-muted-foreground">
        {change.items.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="mt-2 h-1 w-1 flex-shrink-0 rounded-full bg-muted-foreground/60" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Dot color for changelog change type. */
function changeDotClass(type: ChangelogChange["type"]) {
  if (type === "Added") return "bg-emerald-500";
  if (type === "Fixed") return "bg-rose-500";
  return "bg-primary";
}

/** Animated badge status for changelog change type. */
function changeBadgeStatus(type: ChangelogChange["type"]) {
  if (type === "Added") return "success";
  if (type === "Fixed") return "danger";
  return "info";
}

/** Opens the public user guide from Settings. */
function handleOpenUserGuide() {
  openUserGuide().catch((error) => {
    console.error("Failed to open the Gmail Alias Toolkit user guide.", error);
  });
}

/** Settings modal with general, accounts, presets, site rules, backup, and changelog tabs. */
export default function Settings({
  isOpen,
  onClose,
  onClearHistory,
}: SettingsProps) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [newPresetLabel, setNewPresetLabel] = useState("");
  const [newPresetTag, setNewPresetTag] = useState("");
  const [activeTab, setActiveTab] = useState<
    "general" | "accounts" | "changelog"
  >("general");
  const [emailAccounts, setEmailAccounts] = useState<EmailAccount[]>([]);
  const [disabledInlineSites, setDisabledInlineSites] = useState<string[]>([]);
  const [websiteRules, setWebsiteRules] = useState<WebsiteRule[]>([]);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [editingEmail, setEditingEmail] = useState("");
  const [version, setVersion] = useState(APP_VERSION);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [newAccountEmail, setNewAccountEmail] = useState("");
  const [newAccountLabel, setNewAccountLabel] = useState("");
  const [addAccountError, setAddAccountError] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationRequest | null>(
    null,
  );
  const [pendingBackup, setPendingBackup] = useState<ParsedBackup | null>(null);
  const [passphraseMode, setPassphraseMode] = useState<
    "encrypt" | "decrypt" | null
  >(null);
  const [pendingEncryptedEnvelope, setPendingEncryptedEnvelope] =
    useState<EncryptedBackupEnvelope | null>(null);
  const [passphraseError, setPassphraseError] = useState<string | null>(null);

  /** Displays a temporary notification toast inside the settings modal. */
  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(msg);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, TOAST_DURATION);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  /** Prompts the user for confirmation before executing destructive settings changes. */
  const askForConfirmation = useCallback(
    (request: Omit<ConfirmationRequest, "resolve">) =>
      new Promise<boolean>((resolve) => {
        setConfirmation({ ...request, resolve });
      }),
    [],
  );

  /** Resolves the active confirmation dialog and closes it. */
  const closeConfirmation = useCallback((confirmed: boolean) => {
    setConfirmation((current) => {
      current?.resolve(confirmed);
      return null;
    });
  }, []);

  useEffect(() => {
    try {
      const manifest = browser.runtime.getManifest();
      if (manifest?.version) {
        setVersion(manifest.version);
      }
    } catch {
      // Silently fall back to default version
    }
  }, []);

  /** Loads saved app settings, disabled sites, and website rules from storage. */
  const loadSettings = useCallback(async () => {
    const [result, rules] = await Promise.all([
      browser.storage.local.get(["app_settings", INLINE_DISABLED_SITES_KEY]),
      getWebsiteRules(),
    ]);
    if (result.app_settings) {
      setSettings(sanitizeAppSettings(result.app_settings, DEFAULT_SETTINGS));
    } else {
      setSettings(DEFAULT_SETTINGS);
    }
    setDisabledInlineSites(
      parseDisabledInlineSites(result[INLINE_DISABLED_SITES_KEY]),
    );
    setWebsiteRules(rules);
  }, []);

  /** Re-enables the inline helper for one previously disabled website. */
  const enableInlineForSite = async (site: string) => {
    const nextSites = disabledInlineSites.filter((item) => item !== site);
    setDisabledInlineSites(nextSites);
    await browser.storage.local.set({
      [INLINE_DISABLED_SITES_KEY]: nextSites,
    });
  };

  /** Saves or updates a per-website alias rule and reloads the list. */
  const handleSaveWebsiteRule = async (input: {
    site: string;
    tag: string;
    accountEmail?: string;
    mode: WebsiteRuleMode;
  }) => {
    const saved = await saveWebsiteRule(input);
    if (!saved) return;
    setWebsiteRules(await getWebsiteRules());
    showToast(t("toastRuleSaved"));
  };

  /** Deletes a saved per-website alias rule. */
  const handleDeleteWebsiteRule = async (site: string) => {
    const nextRules = await deleteWebsiteRule(site);
    setWebsiteRules(nextRules);
    showToast(t("toastRuleDeleted"));
  };

  /** Loads the email accounts list from extension storage. */
  const loadAccounts = useCallback(async () => {
    const result = await browser.storage.local.get("email_accounts");
    if (result.email_accounts && Array.isArray(result.email_accounts)) {
      setEmailAccounts(result.email_accounts);
    } else {
      setEmailAccounts([]);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadSettings();
      loadAccounts();
    } else {
      setEditingAccountId(null);
      setShowAddAccount(false);
      setPendingBackup(null);
    }
  }, [isOpen, loadAccounts, loadSettings]);

  useEffect(() => {
    /** Syncs website rules and accounts when storage changes while Settings is open. */
    const handleStorageChange = (
      changes: Record<string, { newValue?: unknown }>,
    ) => {
      if (changes[WEBSITE_RULES_KEY]) {
        getWebsiteRules().then(setWebsiteRules);
      }
      if (
        changes.email_accounts &&
        Array.isArray(changes.email_accounts.newValue)
      ) {
        setEmailAccounts(changes.email_accounts.newValue as EmailAccount[]);
      }
    };
    browser.storage.onChanged.addListener(handleStorageChange);
    return () => {
      browser.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    /** Closes any active settings sub-dialog on Escape before the modal closes. */
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (confirmation) {
        e.stopPropagation();
        closeConfirmation(false);
      } else if (passphraseMode) {
        e.stopPropagation();
        setPassphraseMode(null);
        setPendingEncryptedEnvelope(null);
        setPassphraseError(null);
      } else if (pendingBackup) {
        e.stopPropagation();
        setPendingBackup(null);
      }
    };
    globalThis.addEventListener("keydown", handleEsc, true);
    return () => {
      globalThis.removeEventListener("keydown", handleEsc, true);
    };
  }, [closeConfirmation, confirmation, isOpen, passphraseMode, pendingBackup]);

  /** Persists settings to extension storage and updates local state. */
  const saveSettings = async (newSettings: AppSettings) => {
    setSettings(newSettings);
    await browser.storage.local.set({ app_settings: newSettings });
  };

  /** Adds a new custom preset from the label/tag form fields. */
  const handleAddPreset = () => {
    const label = newPresetLabel.trim();
    const tag = sanitizeTag(newPresetTag);
    if (!label || !tag) return;

    const newPreset: CustomPreset = {
      id: Date.now().toString(),
      label,
      tag,
    };

    const updatedSettings = {
      ...settings,
      customPresets: [...settings.customPresets, newPreset],
    };

    saveSettings(updatedSettings);
    setNewPresetLabel("");
    setNewPresetTag("");
    showToast(t("toastPresetAdded"));
  };

  /** Removes a custom preset by id. */
  const handleRemovePreset = (id: string) => {
    const updatedSettings = {
      ...settings,
      customPresets: settings.customPresets.filter((p) => p.id !== id),
    };
    saveSettings(updatedSettings);
    showToast(t("toastPresetRemoved"));
  };

  /** Downloads a full portable v2 backup (settings, accounts, history, favorites, rules). */
  const handleExportSettings = async () => {
    const backup = await exportFullBackup();
    const dataStr = JSON.stringify(backup, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gmail-alias-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(t("toastSettingsExported"));
  };

  /** Opens the passphrase dialog to download an AES-GCM encrypted backup file. */
  const handleOpenEncryptedExport = () => {
    setPassphraseError(null);
    setPendingEncryptedEnvelope(null);
    setPassphraseMode("encrypt");
  };

  /** Prompts for a JSON or encrypted backup file and opens passphrase or preview dialog. */
  const handleImportSettings = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const encrypted = parseEncryptedBackupText(text);
        if (encrypted) {
          setPendingEncryptedEnvelope(encrypted);
          setPassphraseError(null);
          setPassphraseMode("decrypt");
          return;
        }
        const parsed = parseBackupFile(text);
        setPendingBackup(parsed);
      } catch {
        showToast(t("toastImportFailed"));
      }
    };
    input.click();
  };

  /** Encrypts the current backup or decrypts a staged encrypted backup with the entered passphrase. */
  const handlePassphraseSubmit = async (passphrase: string) => {
    setPassphraseError(null);
    if (passphraseMode === "encrypt") {
      try {
        const backup = await exportFullBackup();
        const envelope = await encryptBackupPayload(backup, passphrase);
        const dataBlob = new Blob([JSON.stringify(envelope, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `gmail-alias-backup-encrypted-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
        setPassphraseMode(null);
        showToast(t("toastEncryptedExported"));
      } catch {
        setPassphraseError(t("passphraseActionFailed"));
      }
      return;
    }

    if (passphraseMode === "decrypt" && pendingEncryptedEnvelope) {
      try {
        const parsed = await decryptBackupEnvelope(
          pendingEncryptedEnvelope,
          passphrase,
        );
        setPassphraseMode(null);
        setPendingEncryptedEnvelope(null);
        setPendingBackup(parsed);
      } catch {
        setPassphraseError(t("incorrectPassphraseError"));
      }
    }
  };

  /** Applies the staged backup import in merge or replace mode. */
  const handleConfirmImport = async (mode: "merge" | "replace") => {
    if (!pendingBackup) return;
    try {
      const nextSettings = await applyBackupImport(pendingBackup, mode);
      setSettings(nextSettings);
      await Promise.all([loadSettings(), loadAccounts()]);
      setPendingBackup(null);
      showToast(t("toastSettingsImported"));
    } catch {
      setPendingBackup(null);
      showToast(t("toastImportFailed"));
    }
  };

  /** Focuses an input once when it mounts (replaces autoFocus). */
  const focusOnMount = useCallback((el: HTMLInputElement | null) => {
    el?.focus();
  }, []);

  /** Resets all settings to defaults after user confirmation. */
  const handleResetSettings = async () => {
    const confirmed = await askForConfirmation({
      title: t("resetSettingsTitle"),
      message: t("resetSettingsMessage"),
      confirmLabel: t("reset"),
      variant: "danger",
    });

    if (!confirmed) return;

    await saveSettings(DEFAULT_SETTINGS);
    showToast(t("toastSettingsReset"));
  };

  /** Clears recent aliases after user confirmation. */
  const handleClearHistory = async () => {
    const confirmed = await askForConfirmation({
      title: t("clearHistoryTitle"),
      message: t("clearHistoryMessage"),
      confirmLabel: t("clear"),
      variant: "danger",
    });

    if (confirmed) {
      onClearHistory();
    }
  };

  /** Marks the given account as active and updates the base email. */
  const handleSwitchAccount = async (accountId: string) => {
    const updated = emailAccounts.map((acc) => ({
      ...acc,
      isActive: acc.id === accountId,
    }));
    await browser.storage.local.set({ email_accounts: updated });
    const activeAccount = updated.find((acc) => acc.id === accountId);
    if (activeAccount) {
      await browser.storage.local.set({ base_email: activeAccount.email });
    }
    setEmailAccounts(updated);
    showToast(t("toastAccountSwitched"));
  };

  /** Deletes an account and all of its stored data after confirmation. */
  const handleDeleteAccount = async (account: EmailAccount) => {
    const confirmMsg = t("deleteAccountMessage", [
      account.label,
      account.email,
    ]);

    const confirmed = await askForConfirmation({
      title: t("deleteAccountTitle"),
      message: confirmMsg,
      confirmLabel: t("delete"),
      variant: "danger",
    });

    if (!confirmed) return;

    const historyKey = getAccountStorageKey(
      account.email,
      "gmail_alias_recent",
    );
    const statsKey = getAccountStorageKey(account.email, "alias_stats");
    const favoritesKey = getAccountStorageKey(account.email, "favorites");
    const websiteAliasesKey = getAccountStorageKey(
      account.email,
      "website_alias_map",
    );

    let updated = emailAccounts.filter((acc) => acc.id !== account.id);

    if (account.isActive && updated.length > 0) {
      updated = updated.map((acc, index) => ({
        ...acc,
        isActive: index === 0,
      }));
      await browser.storage.local.set({ base_email: updated[0].email });
    }

    await browser.storage.local.remove([
      historyKey,
      statsKey,
      favoritesKey,
      websiteAliasesKey,
      ...(updated.length === 0
        ? ["base_email", "gmail_alias_recent", "alias_stats", "favorites"]
        : []),
    ]);
    await browser.storage.local.set({ email_accounts: updated });
    setEmailAccounts(updated);
    showToast(t("toastAccountDeleted"));

    if (updated.length === 0) {
      onClose();
    }
  };

  /** Enters edit mode for the given account. */
  const handleStartEdit = (account: EmailAccount) => {
    setEditingAccountId(account.id);
    setEditingLabel(account.label);
    setEditingEmail(account.email);
  };

  /** Exits edit mode without saving. */
  const handleCancelEdit = () => {
    setEditingAccountId(null);
    setEditingLabel("");
    setEditingEmail("");
  };

  /** Saves account edits, migrating stored data safely only when storage keys differ. */
  const handleSaveEdit = async (accountId: string) => {
    if (!editingLabel.trim()) {
      showToast(t("errorLabelRequired"));
      return;
    }

    let newEmail = editingEmail.trim();
    if (newEmail && !newEmail.includes("@")) {
      newEmail += "@gmail.com";
    }

    if (!validateEmail(newEmail).isValid) {
      showToast(t("errorInvalidEmail"));
      return;
    }

    const account = emailAccounts.find((acc) => acc.id === accountId);
    if (!account) return;

    const oldEmail = account.email;

    if (oldEmail.toLowerCase() !== newEmail.toLowerCase()) {
      const emailExists = emailAccounts.some(
        (acc) =>
          acc.id !== accountId &&
          acc.email.toLowerCase() === newEmail.toLowerCase(),
      );
      if (emailExists) {
        showToast(t("errorDuplicateEmail"));
        return;
      }

      const confirmMsg = t("changeAccountEmailMessage", [oldEmail, newEmail]);
      const confirmed = await askForConfirmation({
        title: t("changeAccountEmailTitle"),
        message: confirmMsg,
        confirmLabel: t("changeEmail"),
      });

      if (!confirmed) return;

      const suffixes = [
        "gmail_alias_recent",
        "alias_stats",
        "favorites",
        "website_alias_map",
      ] as const;

      const oldKeys = suffixes.map((suffix) =>
        getAccountStorageKey(oldEmail, suffix),
      );
      const newKeys = suffixes.map((suffix) =>
        getAccountStorageKey(newEmail, suffix),
      );

      const oldData = await browser.storage.local.get(oldKeys);
      const toSet: Record<string, unknown> = {};
      const toRemove: string[] = [];

      suffixes.forEach((suffix, index) => {
        const oldKey = oldKeys[index];
        const newKey = newKeys[index];
        if (oldKey === newKey) return;

        const defaultVal =
          suffix === "alias_stats"
            ? { total: 0, tags: {} }
            : suffix === "website_alias_map"
              ? {}
              : [];
        toSet[newKey] = oldData[oldKey] ?? defaultVal;
        toRemove.push(oldKey);
      });

      if (Object.keys(toSet).length > 0) {
        await browser.storage.local.set(toSet);
      }
      if (toRemove.length > 0) {
        await browser.storage.local.remove(toRemove);
      }
    }

    if (account.isActive && oldEmail !== newEmail) {
      await browser.storage.local.set({ base_email: newEmail });
    }

    const updated = emailAccounts.map((acc) =>
      acc.id === accountId
        ? { ...acc, label: editingLabel.trim(), email: newEmail }
        : acc,
    );

    await browser.storage.local.set({ email_accounts: updated });
    setEmailAccounts(updated);
    setEditingAccountId(null);
    setEditingLabel("");
    setEditingEmail("");
    showToast(t("toastAccountUpdated"));
  };

  /** Validates and adds a new email account. */
  const handleAddAccount = async () => {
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

    const exists = emailAccounts.some(
      (acc) => acc.email.toLowerCase() === email.toLowerCase(),
    );
    if (exists) {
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

    const updated = isFirst ? [newAccount] : [...emailAccounts, newAccount];

    await browser.storage.local.set({
      email_accounts: updated,
      ...(isFirst ? { base_email: newAccount.email } : {}),
    });

    setEmailAccounts(updated);
    setShowAddAccount(false);
    setNewAccountEmail("");
    setNewAccountLabel("");
    setAddAccountError("");
    showToast(t("toastAccountAdded", newAccount.label));
  };

  if (!isOpen) return null;

  // skipcq: JS-0415
  return (
    // skipcq: JS-0415
    <div className="absolute inset-0 z-50 flex bg-muted">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-muted">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-background px-3 py-3 text-foreground">
          <div className="flex items-center gap-2">
            <Tooltip content={t("back")} side="bottom">
              <Button
                variant="ghost"
                onClick={onClose}
                className="h-9 w-9 rounded-xl p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={t("back")}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                  />
                </svg>
              </Button>
            </Tooltip>
            <h2 className="text-base font-semibold">{t("settings")}</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleOpenUserGuide}
              className="h-8 gap-1.5 rounded-lg px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={t("userGuide")}
            >
              <CircleHelp className="h-4 w-4" aria-hidden="true" />
              {t("userGuide")}
            </Button>
            <span className="rounded-full bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
              v{version}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-border bg-background px-3 py-2.5">
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted/70 p-1">
            <Button
              variant="ghost"
              onClick={() => setActiveTab("general")}
              className={`h-9 min-w-0 rounded-lg px-2 text-xs font-medium transition-colors ${
                activeTab === "general"
                  ? "bg-background text-primary shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                />
              </svg>
              {t("general")}
            </Button>
            <Button
              variant="ghost"
              onClick={() => setActiveTab("accounts")}
              className={`h-9 min-w-0 rounded-lg px-2 text-xs font-medium transition-colors ${
                activeTab === "accounts"
                  ? "bg-background text-primary shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              {t("accounts")}
            </Button>
            <Button
              variant="ghost"
              onClick={() => setActiveTab("changelog")}
              className={`h-9 min-w-0 rounded-lg px-2 text-xs font-medium transition-colors ${
                activeTab === "changelog"
                  ? "bg-background text-primary shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6M9 8h1m4 13H5a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              {t("changelog")}
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto bg-muted p-3">
          {/* General Tab */}
          {activeTab === "general" && (
            // skipcq: JS-0415
            <div className="space-y-3">
              <BouncyAccordion
                defaultValue="appearance"
                className="overflow-hidden rounded-2xl border border-border bg-background shadow-soft divide-y divide-border/70"
                classNames={{
                  item: "bg-background data-[state=open]:bg-background",
                  trigger: "min-h-12 gap-3 px-3 hover:bg-muted/45",
                  icon: "h-7 w-7 rounded-lg",
                  title: "text-sm font-bold",
                  chevron: "text-muted-foreground",
                  content: "border-t border-border/70 bg-background",
                  description: "px-3 py-3 text-foreground",
                }}
                items={[
                  {
                    id: "appearance",
                    title: t("appearanceDisplay"),
                    icon: (
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
                          />
                        </svg>
                      </span>
                    ),
                    description: (
                      <AppearanceSettingsPanel
                        settings={settings}
                        saveSettings={saveSettings}
                      />
                    ),
                  },
                  {
                    id: "website-rules",
                    title: t("websiteRules"),
                    icon: (
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    ),
                    description: (
                      <WebsiteRulesPanel
                        rules={websiteRules}
                        accounts={emailAccounts}
                        onSaveRule={handleSaveWebsiteRule}
                        onDeleteRule={handleDeleteWebsiteRule}
                      />
                    ),
                  },
                  {
                    id: "inline-helper-sites",
                    title: t("inlineDisabledSites"),
                    icon: (
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 2v10m6.36-6.36a9 9 0 11-12.72 0"
                          />
                        </svg>
                      </span>
                    ),
                    description: (
                      <div className="space-y-3">
                        <p className="text-xs text-muted-foreground">
                          {t("inlineDisabledSitesDescription")}
                        </p>
                        <DisabledInlineSitesPanel
                          sites={disabledInlineSites}
                          onEnable={enableInlineForSite}
                        />
                      </div>
                    ),
                  },
                  {
                    id: "alias-generation",
                    title: t("aliasGeneration"),
                    icon: (
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/10 text-accent ring-1 ring-accent/15">
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                          />
                        </svg>
                      </span>
                    ),
                    description: (
                      <AliasGenerationSettingsPanel
                        settings={settings}
                        saveSettings={saveSettings}
                      />
                    ),
                  },
                  {
                    id: "custom-presets",
                    title: t("customPresets"),
                    icon: (
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/10 text-accent ring-1 ring-accent/15">
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                          />
                        </svg>
                      </span>
                    ),
                    description: (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <Input
                            value={newPresetLabel}
                            onChange={setNewPresetLabel}
                            placeholder={t("label")}
                            className="min-w-0"
                          />
                          <Input
                            value={newPresetTag}
                            onChange={setNewPresetTag}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleAddPreset();
                            }}
                            placeholder={t("tag")}
                            className="min-w-0"
                          />
                        </div>
                        <Button
                          variant="ghost"
                          onClick={handleAddPreset}
                          disabled={
                            !newPresetLabel.trim() || !sanitizeTag(newPresetTag)
                          }
                          size="sm"
                          fullWidth
                          className="rounded-xl bg-primary/10 text-primary hover:bg-primary/15 disabled:bg-muted disabled:text-muted-foreground"
                        >
                          {t("addPreset")}
                        </Button>
                        {settings.customPresets.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-border space-y-1.5 max-h-28 overflow-y-auto">
                            {settings.customPresets.map((preset) => (
                              <div
                                key={preset.id}
                                className="flex items-center justify-between px-3 py-2 bg-muted/45 dark:bg-muted rounded-xl border border-border dark:border-border"
                              >
                                <div className="text-xs text-foreground">
                                  <span className="font-semibold">
                                    {preset.label}
                                  </span>
                                  <span className="text-muted-foreground font-mono ml-1.5">
                                    +{preset.tag}
                                  </span>
                                </div>
                                <Tooltip
                                  content={t("removePreset")}
                                  side="left"
                                >
                                  <Button
                                    variant="ghost"
                                    onClick={() =>
                                      handleRemovePreset(preset.id)
                                    }
                                    className="p-1 text-destructive hover:bg-destructive/10 rounded-full transition-colors flex-shrink-0"
                                    aria-label={t("removePreset")}
                                  >
                                    <svg
                                      className="w-3.5 h-3.5"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M6 18L18 6M6 6l12 12"
                                      />
                                    </svg>
                                  </Button>
                                </Tooltip>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ),
                  },
                  {
                    id: "data-management",
                    title: t("dataManagement"),
                    icon: (
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
                          />
                        </svg>
                      </span>
                    ),
                    description: (
                      <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-3">
                          <Tooltip
                            content={t("export")}
                            side="top"
                            wrapperClassName="w-full"
                          >
                            <Button
                              onClick={handleExportSettings}
                              variant="secondary"
                              size="sm"
                              fullWidth
                              className="border-border bg-background text-foreground shadow-sm hover:bg-muted/70"
                              aria-label={t("export")}
                            >
                              {t("export")}
                            </Button>
                          </Tooltip>
                          <Tooltip
                            content={t("import")}
                            side="top"
                            wrapperClassName="w-full"
                          >
                            <Button
                              onClick={handleImportSettings}
                              variant="secondary"
                              size="sm"
                              fullWidth
                              className="border-border bg-background text-foreground shadow-sm hover:bg-muted/70"
                              aria-label={t("import")}
                            >
                              {t("import")}
                            </Button>
                          </Tooltip>
                          <Tooltip
                            content={t("clear")}
                            side="top"
                            wrapperClassName="w-full"
                          >
                            <Button
                              onClick={handleClearHistory}
                              variant="danger"
                              size="sm"
                              fullWidth
                              className="bg-destructive/10 text-destructive hover:bg-destructive/15"
                              aria-label={t("clear")}
                            >
                              {t("clear")}
                            </Button>
                          </Tooltip>
                        </div>
                        <Tooltip
                          content={t("exportEncrypted")}
                          side="top"
                          wrapperClassName="w-full"
                        >
                          <Button
                            onClick={handleOpenEncryptedExport}
                            variant="secondary"
                            size="sm"
                            fullWidth
                            className="gap-1.5 border-border bg-background text-foreground shadow-sm hover:bg-muted/70"
                            aria-label={t("exportEncrypted")}
                          >
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            {t("exportEncrypted")}
                          </Button>
                        </Tooltip>
                        <Tooltip
                          content={t("resetSettings")}
                          side="bottom"
                          wrapperClassName="w-full"
                        >
                          <Button
                            variant="ghost"
                            onClick={handleResetSettings}
                            className="w-full rounded-xl text-xs text-destructive hover:bg-destructive/10 hover:text-destructive font-medium py-1"
                            aria-label={t("resetSettings")}
                          >
                            {t("resetSettings")}
                          </Button>
                        </Tooltip>
                      </div>
                    ),
                  },
                ]}
              />

              <div className="rounded-2xl border border-border bg-background p-1.5 shadow-soft">
                <KeyboardShortcuts />
              </div>
            </div>
          )}

          {/* Accounts Tab */}
          {activeTab === "accounts" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3">
                  {t("emailAccounts")}
                </h3>
                <p className="text-xs text-muted-foreground mb-3">
                  {t("manageAccountsDescription")}
                </p>
              </div>

              {emailAccounts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  {t("noAccountsFound")}
                </div>
              ) : (
                <div className="space-y-2">
                  {emailAccounts.map((account) => (
                    <div
                      key={account.id}
                      className={`rounded-2xl border transition-all ${
                        account.isActive
                          ? "border-primary/40 bg-primary/10"
                          : "border-border bg-background hover:border-border dark:hover:border-border"
                      }`}
                    >
                      {editingAccountId === account.id ? (
                        <div className="p-3 space-y-2">
                          <div>
                            <label className="block text-xs font-medium text-foreground mb-1">
                              {t("label")}
                            </label>
                            <Input
                              type="text"
                              value={editingLabel}
                              onChange={setEditingLabel}
                              placeholder={t("accountLabel")}
                              ref={focusOnMount}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-foreground mb-1">
                              {t("emailAddress")}
                            </label>
                            <Input
                              type="email"
                              value={editingEmail}
                              onChange={setEditingEmail}
                              placeholder={t("emailAddressPlaceholder")}
                            />
                            {editingEmail.trim().toLowerCase() !==
                              account.email.toLowerCase() && (
                              <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                                {t("emailChangeWarning")}
                              </p>
                            )}
                          </div>
                          <div className="flex gap-2 pt-1">
                            <Button
                              variant="ghost"
                              onClick={() => handleSaveEdit(account.id)}
                              className="flex-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                            >
                              {t("saveChanges")}
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={handleCancelEdit}
                              className="flex-1 px-3 py-1.5 bg-muted dark:bg-muted text-foreground dark:text-foreground text-xs font-medium rounded-xl hover:bg-muted dark:hover:bg-muted transition-colors"
                            >
                              {t("cancel")}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        // skipcq: JS-0415
                        <div className="flex items-center gap-2 p-3">
                          <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                            <RadioGroup
                              value={account.isActive ? account.id : ""}
                              onValueChange={() =>
                                handleSwitchAccount(account.id)
                              }
                            >
                              <RadioGroupItem value={account.id} />
                            </RadioGroup>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-semibold text-foreground truncate">
                                  {account.label}
                                </span>
                                {account.isActive && (
                                  <span className="flex-shrink-0 rounded bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                                    {t("active")}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground truncate font-mono">
                                {account.email}
                              </div>
                            </div>
                          </label>

                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Tooltip content={t("editAccount")} side="left">
                              <Button
                                variant="ghost"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStartEdit(account);
                                }}
                                className="p-1.5 text-muted-foreground hover:bg-muted dark:hover:bg-muted rounded transition-colors"
                                aria-label={t("editAccount")}
                              >
                                <svg
                                  className="w-4 h-4"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                  />
                                </svg>
                              </Button>
                            </Tooltip>
                            <Tooltip
                              content={t("deleteThisAccount")}
                              side="left"
                            >
                              <Button
                                variant="ghost"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteAccount(account);
                                }}
                                className="p-1.5 text-destructive hover:bg-destructive/10 rounded transition-colors"
                                aria-label={t("deleteThisAccount")}
                              >
                                <svg
                                  className="w-4 h-4"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                  />
                                </svg>
                              </Button>
                            </Tooltip>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <AddAccountCard
                showAddAccount={showAddAccount}
                newAccountEmail={newAccountEmail}
                newAccountLabel={newAccountLabel}
                addAccountError={addAccountError}
                focusOnMount={focusOnMount}
                setShowAddAccount={setShowAddAccount}
                setNewAccountEmail={setNewAccountEmail}
                setNewAccountLabel={setNewAccountLabel}
                setAddAccountError={setAddAccountError}
                handleAddAccount={handleAddAccount}
              />
            </div>
          )}
          {/* Changelog Tab */}
          {activeTab === "changelog" && <ChangelogPanel />}
        </div>

        <div className="hidden">
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <img
              src="/icons/32.png"
              alt=""
              className="w-6 h-6 rounded-md flex-shrink-0"
            />
            <span className="font-medium">{t("extensionName")}</span>
            <span className="text-muted-foreground dark:text-muted-foreground">
              •
            </span>
            <span className="text-muted-foreground dark:text-muted-foreground">
              v{version}
            </span>
          </div>
        </div>
      </div>

      {/* Settings Toast - inside modal so it shows above the overlay */}
      {toast && (
        <div className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background shadow-lg">
          {toast}
        </div>
      )}

      {passphraseMode && (
        <PassphraseDialog
          mode={passphraseMode}
          error={passphraseError}
          onCancel={() => {
            setPassphraseMode(null);
            setPendingEncryptedEnvelope(null);
            setPassphraseError(null);
          }}
          onSubmit={handlePassphraseSubmit}
        />
      )}

      {pendingBackup && (
        <ImportPreviewDialog
          backup={pendingBackup}
          onCancel={() => setPendingBackup(null)}
          onMerge={() => {
            handleConfirmImport("merge");
          }}
          onReplace={() => {
            handleConfirmImport("replace");
          }}
        />
      )}

      {confirmation && (
        <ConfirmationDialog
          request={confirmation}
          onCancel={() => closeConfirmation(false)}
          onConfirm={() => closeConfirmation(true)}
        />
      )}
    </div>
  );
}

/** Prompts for a passphrase to encrypt an exported backup or unlock an encrypted import. */
function PassphraseDialog({
  mode,
  error,
  onCancel,
  onSubmit,
}: {
  mode: "encrypt" | "decrypt";
  error: string | null;
  onCancel: () => void;
  onSubmit: (passphrase: string) => Promise<void>;
}) {
  const [passphrase, setPassphrase] = useState("");
  const [confirmPassphrase, setConfirmPassphrase] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** Validates the passphrase inputs and invokes the parent encryption/decryption handler. */
  const handleConfirm = async () => {
    setLocalError(null);
    if (!passphrase) {
      setLocalError(t("passphraseRequiredError"));
      return;
    }
    if (mode === "encrypt" && passphrase !== confirmPassphrase) {
      setLocalError(t("passphraseMismatchError"));
      return;
    }
    setBusy(true);
    try {
      await onSubmit(passphrase);
    } finally {
      setBusy(false);
    }
  };

  const displayError = localError || error;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black bg-opacity-40 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-4 shadow-xl">
        <h3 className="text-sm font-bold text-foreground">
          {mode === "encrypt"
            ? t("encryptBackupTitle")
            : t("decryptBackupTitle")}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {mode === "encrypt"
            ? t("encryptBackupDescription")
            : t("decryptBackupDescription")}
        </p>

        <div className="mt-3 space-y-2">
          <Input
            type="password"
            value={passphrase}
            onChange={(value) => {
              setPassphrase(value);
              setLocalError(null);
            }}
            placeholder={t("passphrasePlaceholder")}
            className="w-full"
          />
          {mode === "encrypt" && (
            <Input
              type="password"
              value={confirmPassphrase}
              onChange={(value) => {
                setConfirmPassphrase(value);
                setLocalError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleConfirm();
                }
              }}
              placeholder={t("confirmPassphrasePlaceholder")}
              className="w-full"
            />
          )}
          {displayError && (
            <p className="text-xs text-destructive">{displayError}</p>
          )}
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="ghost"
            type="button"
            onClick={onCancel}
            className="rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground"
          >
            {t("cancel")}
          </Button>
          <Button
            variant="primary"
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className="rounded-full px-3.5 py-1.5 text-xs font-semibold"
          >
            {mode === "encrypt" ? t("exportEncrypted") : t("unlockBackup")}
          </Button>
        </div>
      </div>
    </div>
  );
}

interface ImportPreviewDialogProps {
  backup: ParsedBackup;
  onCancel: () => void;
  onMerge: () => void;
  onReplace: () => void;
}

/** Renders item count summary rows for a parsed backup preview. */
function ImportSummaryGrid({ summary }: { summary: ParsedBackup["summary"] }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-muted/50 p-2.5 text-xs">
      <div>
        {t("accounts")}:{" "}
        <strong className="text-foreground">{summary.accountsCount}</strong>
      </div>
      <div>
        {t("customPresets")}:{" "}
        <strong className="text-foreground">{summary.presetsCount}</strong>
      </div>
      <div>
        {t("recentAliases")}:{" "}
        <strong className="text-foreground">{summary.aliasesCount}</strong>
      </div>
      <div>
        {t("favorites")}:{" "}
        <strong className="text-foreground">{summary.favoritesCount}</strong>
      </div>
      <div>
        {t("websiteRules")}:{" "}
        <strong className="text-foreground">{summary.siteRulesCount}</strong>
      </div>
      <div>
        {t("inlineDisabledSites")}:{" "}
        <strong className="text-foreground">
          {summary.disabledSitesCount}
        </strong>
      </div>
    </div>
  );
}

/** Action buttons for cancelling, replacing, or merging a pending backup import. */
function ImportPreviewActions({
  onCancel,
  onReplace,
  onMerge,
}: {
  onCancel: () => void;
  onReplace: () => void;
  onMerge: () => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap justify-end gap-2">
      <Button
        variant="ghost"
        type="button"
        onClick={onCancel}
        className="rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground"
      >
        {t("cancel")}
      </Button>
      <Button
        variant="ghost"
        type="button"
        onClick={onReplace}
        className="rounded-full bg-destructive/15 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/25"
      >
        {t("importReplace")}
      </Button>
      <Button
        variant="primary"
        type="button"
        onClick={onMerge}
        className="rounded-full px-3.5 py-1.5 text-xs font-semibold"
      >
        {t("importMerge")}
      </Button>
    </div>
  );
}

/** Shows a summary of parsed backup contents and asks whether to merge or replace existing data. */
function ImportPreviewDialog({
  backup,
  onCancel,
  onMerge,
  onReplace,
}: ImportPreviewDialogProps) {
  const { summary } = backup;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black bg-opacity-40 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-4 shadow-xl">
        <h3 className="text-sm font-bold text-foreground">
          {t("importPreviewTitle")}
        </h3>
        <p className="mt-1.5 text-xs text-muted-foreground">
          {summary.isLegacySettingsOnly
            ? t("importPreviewLegacyNote")
            : t("importPreviewFullNote")}
        </p>

        <ImportSummaryGrid summary={summary} />

        <ImportPreviewActions
          onCancel={onCancel}
          onReplace={onReplace}
          onMerge={onMerge}
        />
      </div>
    </div>
  );
}

interface ConfirmationDialogProps {
  request: ConfirmationRequest;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Renders the blocking confirmation prompt used by destructive settings actions. */
function ConfirmationDialog({
  request,
  onCancel,
  onConfirm,
}: ConfirmationDialogProps) {
  const confirmClass =
    request.variant === "danger"
      ? "bg-destructive text-destructive-foreground hover:bg-destructive/90 focus:ring-ring"
      : "bg-primary text-primary-foreground hover:bg-primary/90 focus:ring-ring";

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black bg-opacity-40 p-4">
      <div className="w-full max-w-sm rounded-lg bg-card p-4 shadow-xl">
        <h3 className="text-sm font-bold text-foreground">{request.title}</h3>
        <p className="mt-2 whitespace-pre-line text-xs leading-5 text-muted-foreground dark:text-muted-foreground">
          {request.message}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="ghost"
            type="button"
            onClick={onCancel}
            className="rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring dark:bg-muted dark:text-foreground dark:hover:bg-muted"
          >
            {t("cancel")}
          </Button>
          <Button
            variant="ghost"
            type="button"
            onClick={onConfirm}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 ${confirmClass}`}
          >
            {request.confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
