import { useState } from "react";
import {
  ArrowLeft,
  KeyRound,
  Lock,
  Plus,
  Settings,
  Shield,
} from "lucide-react";
import { DISPLAY_VERSION, type Locale } from "../data/siteCopy";

export type MockRandomFormat =
  "private-mail" | "alphanumeric" | "words" | "timestamp";

export interface MockAccount {
  id: string;
  label: string;
  email: string;
}

interface PopupSettingsPanelProps {
  locale: Locale;
  isDark: boolean;
  randomFormat: MockRandomFormat;
  setRandomFormat: (format: MockRandomFormat) => void;
  maxHistory: string;
  setMaxHistory: (value: string) => void;
  accounts: MockAccount[];
  activeAccountId: string;
  onSelectAccount: (id: string) => void;
  onAddAccount: (label: string, email: string) => void;
  onClose: () => void;
}

/** Controlled Settings panel tabs reflecting v1.3.4+ General, Accounts, and Changelog views. */
export function PopupSettingsPanel({
  locale,
  isDark,
  randomFormat,
  setRandomFormat,
  maxHistory,
  setMaxHistory,
  accounts,
  activeAccountId,
  onSelectAccount,
  onAddAccount,
  onClose,
}: PopupSettingsPanelProps) {
  const [tab, setTab] = useState<"general" | "accounts" | "changelog">(
    "general",
  );
  const [encryptedStatus, setEncryptedStatus] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newEmail, setNewEmail] = useState("");

  const isVi = locale === "vi";
  const surface = isDark
    ? "bg-[#111318] text-slate-100"
    : "bg-slate-50 text-slate-950";
  const card = isDark
    ? "border-white/10 bg-[#191b21]"
    : "border-slate-200 bg-white";
  const muted = isDark ? "text-slate-400" : "text-slate-500";

  /** Adds a valid demo account into the simulator account list. */
  const handleAdd = () => {
    const cleanEmail = newEmail.trim();
    if (!cleanEmail.includes("@")) return;
    onAddAccount(newLabel.trim() || "Side Project", cleanEmail);
    setNewLabel("");
    setNewEmail("");
  };

  return (
    <div className={`absolute inset-0 z-20 flex flex-col ${surface}`}>
      <SettingsPanelHeader isVi={isVi} card={card} onClose={onClose} />

      <SettingsTabBar tab={tab} setTab={setTab} isVi={isVi} isDark={isDark} />

      <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
        {tab === "general" && (
          <SettingsGeneralView
            isVi={isVi}
            isDark={isDark}
            card={card}
            muted={muted}
            randomFormat={randomFormat}
            setRandomFormat={setRandomFormat}
            maxHistory={maxHistory}
            setMaxHistory={setMaxHistory}
            encryptedStatus={encryptedStatus}
            onExportEncrypted={() => setEncryptedStatus(true)}
          />
        )}

        {tab === "accounts" && (
          <SettingsAccountsView
            isVi={isVi}
            isDark={isDark}
            card={card}
            muted={muted}
            accounts={accounts}
            activeAccountId={activeAccountId}
            onSelectAccount={onSelectAccount}
            newLabel={newLabel}
            setNewLabel={setNewLabel}
            newEmail={newEmail}
            setNewEmail={setNewEmail}
            onAdd={handleAdd}
          />
        )}

        {tab === "changelog" && (
          <SettingsChangelogView isVi={isVi} card={card} muted={muted} />
        )}
      </div>
    </div>
  );
}

/** Top header bar with Back action and current extension version badge. */
function SettingsPanelHeader({
  isVi,
  card,
  onClose,
}: {
  isVi: boolean;
  card: string;
  onClose: () => void;
}) {
  return (
    <div
      className={`flex items-center justify-between border-b px-3.5 py-2.5 ${card}`}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onClose}
          aria-label={isVi ? "Quay lại" : "Back"}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl hover:bg-blue-500/10"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <Settings className="h-4 w-4 text-blue-500" aria-hidden="true" />
        <span className="text-xs font-extrabold">
          {isVi ? "Cài đặt" : "Settings"}
        </span>
      </div>
      <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-500">
        v{DISPLAY_VERSION}
      </span>
    </div>
  );
}

/** Tab selector inside the popup Settings panel. */
function SettingsTabBar({
  tab,
  setTab,
  isVi,
  isDark,
}: {
  tab: "general" | "accounts" | "changelog";
  setTab: (tab: "general" | "accounts" | "changelog") => void;
  isVi: boolean;
  isDark: boolean;
}) {
  const tabs: Array<{
    id: "general" | "accounts" | "changelog";
    label: string;
  }> = [
    { id: "general", label: isVi ? "Chung" : "General" },
    { id: "accounts", label: isVi ? "Tài khoản" : "Accounts" },
    { id: "changelog", label: isVi ? "Thay đổi" : "Changelog" },
  ];

  return (
    <div
      className={`grid grid-cols-3 gap-1 border-b px-3.5 py-2 ${
        isDark ? "border-white/10 bg-[#191b21]" : "border-slate-200 bg-white"
      }`}
    >
      {tabs.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setTab(item.id)}
          className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
            tab === item.id
              ? "bg-blue-600 text-white"
              : isDark
                ? "text-slate-400 hover:text-white"
                : "text-slate-600 hover:text-slate-950"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

const RANDOM_FORMAT_OPTIONS: Array<{ value: MockRandomFormat; label: string }> =
  [
    { value: "private-mail", label: "private-mail (a1b2c3d4)" },
    { value: "alphanumeric", label: "alphanumeric (x9k2p7m4)" },
    { value: "words", label: "words (swift-otter-42)" },
    { value: "timestamp", label: "timestamp (1734500)" },
  ];

const HISTORY_LIMIT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "20", label: "20 aliases" },
  { value: "50", label: "50 aliases" },
  { value: "100", label: "100 aliases" },
];

/** Labeled select control for simulator general settings. */
function SettingsSelectField({
  id,
  label,
  value,
  options,
  muted,
  selectClass,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  muted: string;
  selectClass: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className={`mb-1 block text-[11px] font-bold ${muted}`}
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={selectClass}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** General settings controls + simulated AES-256-GCM encrypted backup trigger. */
function SettingsGeneralView({
  isVi,
  isDark,
  card,
  muted,
  randomFormat,
  setRandomFormat,
  maxHistory,
  setMaxHistory,
  encryptedStatus,
  onExportEncrypted,
}: {
  isVi: boolean;
  isDark: boolean;
  card: string;
  muted: string;
  randomFormat: MockRandomFormat;
  setRandomFormat: (format: MockRandomFormat) => void;
  maxHistory: string;
  setMaxHistory: (value: string) => void;
  encryptedStatus: boolean;
  onExportEncrypted: () => void;
}) {
  const selectClass = isDark
    ? "w-full rounded-xl border border-white/10 bg-[#20232b] px-2.5 py-1.5 text-xs font-semibold text-white"
    : "w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-900";

  return (
    <>
      <div className={`space-y-2.5 rounded-2xl border p-3 ${card}`}>
        <SettingsSelectField
          id="sim-random-format"
          label={
            isVi ? "Định dạng ngẫu nhiên mặc định" : "Default random format"
          }
          value={randomFormat}
          options={RANDOM_FORMAT_OPTIONS}
          muted={muted}
          selectClass={selectClass}
          onChange={(value) => setRandomFormat(value as MockRandomFormat)}
        />

        <SettingsSelectField
          id="sim-max-history"
          label={isVi ? "Giới hạn lịch sử lưu" : "History retention"}
          value={maxHistory}
          options={HISTORY_LIMIT_OPTIONS}
          muted={muted}
          selectClass={selectClass}
          onChange={setMaxHistory}
        />
      </div>

      <div className={`space-y-2 rounded-2xl border p-3 ${card}`}>
        <div className="flex items-center gap-2 text-xs font-bold">
          <Lock className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
          <span>
            {isVi ? "Sao lưu mã hóa cục bộ" : "Encrypted Local Backup"}
          </span>
        </div>
        <p className={`text-[11px] leading-relaxed ${muted}`}>
          {isVi
            ? "PBKDF2-SHA256 (210.000 vòng) + AES-256-GCM bảo vệ tài khoản và Site Rules."
            : "PBKDF2-SHA256 (210k iterations) + AES-256-GCM protects accounts & Site Rules."}
        </p>
        <button
          type="button"
          onClick={onExportEncrypted}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-emerald-700"
        >
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {encryptedStatus
              ? isVi
                ? "Đã xuất backup-encrypted.json"
                : "Exported backup-encrypted.json"
              : isVi
                ? "Xuất bản mã hóa (AES-256)"
                : "Export Encrypted (AES-256)"}
          </span>
        </button>
      </div>
    </>
  );
}

/** Interactive account manager inside Settings. */
function SettingsAccountsView({
  isVi,
  isDark,
  card,
  muted,
  accounts,
  activeAccountId,
  onSelectAccount,
  newLabel,
  setNewLabel,
  newEmail,
  setNewEmail,
  onAdd,
}: {
  isVi: boolean;
  isDark: boolean;
  card: string;
  muted: string;
  accounts: MockAccount[];
  activeAccountId: string;
  onSelectAccount: (id: string) => void;
  newLabel: string;
  setNewLabel: (value: string) => void;
  newEmail: string;
  setNewEmail: (value: string) => void;
  onAdd: () => void;
}) {
  const inputClass = isDark
    ? "w-full rounded-xl border border-white/10 bg-[#20232b] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500"
    : "w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400";

  return (
    <div className="space-y-2.5">
      {accounts.map((acc) => {
        const active = acc.id === activeAccountId;
        return (
          <button
            key={acc.id}
            type="button"
            onClick={() => onSelectAccount(acc.id)}
            className={`flex w-full items-center justify-between rounded-2xl border p-2.5 text-left transition ${
              active
                ? "border-blue-500 bg-blue-500/10"
                : `${card} hover:border-blue-400/60`
            }`}
          >
            <div className="min-w-0">
              <p className="text-xs font-extrabold">{acc.label}</p>
              <p className={`truncate font-mono text-[11px] ${muted}`}>
                {acc.email}
              </p>
            </div>
            {active && (
              <span className="shrink-0 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                {isVi ? "Đang dùng" : "Active"}
              </span>
            )}
          </button>
        );
      })}

      <div className={`space-y-2 rounded-2xl border p-3 ${card}`}>
        <p className="text-[11px] font-bold">
          {isVi ? "Thêm tài khoản mới" : "Add account"}
        </p>
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder={isVi ? "Nhãn (vd: Freelance)" : "Label (e.g. Freelance)"}
          className={inputClass}
        />
        <input
          type="email"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          placeholder="team@workspace.com"
          className={inputClass}
        />
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isVi ? "Thêm vào danh sách" : "Add account"}</span>
        </button>
      </div>
    </div>
  );
}

/** Displays accurate latest release highlights matching CHANGELOG.md. */
function SettingsChangelogView({
  isVi,
  card,
  muted,
}: {
  isVi: boolean;
  card: string;
  muted: string;
}) {
  const bullets = isVi
    ? [
        "Site Rules theo từng domain + custom randomFormat",
        "Vòng đời Active / Archived / Burned & bộ lọc Gmail to:(...)",
        "Sao lưu mã hóa AES-256-GCM + Shadow DOM Inline Helper",
        "Phím tắt nhanh Alt+Shift+G điền & copy tức thì",
      ]
    : [
        "Per-site alias rules with custom random formats",
        "Active / Archived / Burned lifecycle + Gmail to:(...) filter",
        "AES-256-GCM encrypted backup & open Shadow DOM support",
        "Global Alt+Shift+G one-key generate & fill shortcut",
      ];

  return (
    <div className={`space-y-2 rounded-2xl border p-3 ${card}`}>
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
          <Shield className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
          Version {DISPLAY_VERSION}
        </span>
        <span className={`text-[10px] font-semibold ${muted}`}>2026-12-17</span>
      </div>
      <ul className={`space-y-1.5 text-[11px] leading-relaxed ${muted}`}>
        {bullets.map((line) => (
          <li key={line} className="flex items-start gap-1.5">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
