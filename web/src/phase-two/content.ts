import type { AliasStatus, Locale } from "../data/siteCopy";

export type { Locale };
export type TourTabId =
  | "rules"
  | "lifecycle"
  | "statistics"
  | "backup"
  | "accounts";
export type AccountId = "personal" | "work";
export type RuleFormatId =
  | "tag"
  | "private-mail"
  | "alphanumeric"
  | "words"
  | "timestamp";

export interface TourAliasItem {
  id: string;
  alias: string;
  tag: string;
  source: string;
  note: string;
  status: AliasStatus;
  useCount: number;
}

export interface TourAccount {
  label: string;
  email: string;
  aliases: TourAliasItem[];
}

export const TOUR_ACCOUNTS: Record<AccountId, TourAccount> = {
  personal: {
    label: "Personal",
    email: "david@gmail.com",
    aliases: [
      {
        id: "p1",
        alias: "david+shopping@gmail.com",
        tag: "shopping",
        source: "amazon.com",
        note: "Orders & receipts",
        status: "active",
        useCount: 5,
      },
      {
        id: "p2",
        alias: "david+travel@gmail.com",
        tag: "travel",
        source: "booking.com",
        note: "Hotel confirmation",
        status: "archived",
        useCount: 2,
      },
      {
        id: "p3",
        alias: "david+deals88@gmail.com",
        tag: "promo",
        source: "promo.example",
        note: "Unsubscribed spam",
        status: "burned",
        useCount: 1,
      },
      {
        id: "p4",
        alias: "david+finance@gmail.com",
        tag: "finance",
        source: "paypal.com",
        note: "Billing alerts",
        status: "active",
        useCount: 3,
      },
    ],
  },
  work: {
    label: "Work",
    email: "dev@eplus.dev",
    aliases: [
      {
        id: "w1",
        alias: "dev+github@eplus.dev",
        tag: "github",
        source: "github.com",
        note: "Primary org SSH/PR",
        status: "active",
        useCount: 8,
      },
      {
        id: "w2",
        alias: "dev+cloud@eplus.dev",
        tag: "cloud",
        source: "console.cloud",
        note: "Staging IAM",
        status: "active",
        useCount: 4,
      },
      {
        id: "w3",
        alias: "dev+qa-temp@eplus.dev",
        tag: "testing",
        source: "staging.app",
        note: "Old QA run",
        status: "burned",
        useCount: 1,
      },
    ],
  },
};

export const ACTIVITY_DATA: Record<
  AccountId,
  Array<{ day: string; value: number }>
> = {
  personal: [
    { day: "Mon", value: 2 },
    { day: "Tue", value: 3 },
    { day: "Wed", value: 1 },
    { day: "Thu", value: 5 },
    { day: "Fri", value: 4 },
    { day: "Sat", value: 6 },
    { day: "Sun", value: 4 },
  ],
  work: [
    { day: "Mon", value: 1 },
    { day: "Tue", value: 2 },
    { day: "Wed", value: 4 },
    { day: "Thu", value: 3 },
    { day: "Fri", value: 5 },
    { day: "Sat", value: 2 },
    { day: "Sun", value: 3 },
  ],
};

export const TOUR_TEXT = {
  vi: {
    eyebrow: "Khám phá luồng làm việc",
    title: "Trải nghiệm toàn bộ vòng đời alias — không chỉ tạo xong là quên.",
    desc: "Chuyển giữa Site Rules, Quản lý vòng đời, Thống kê Website Insights, Sao lưu mã hóa AES-256-GCM và Đa tài khoản.",
    switchAccount: "Tài khoản đang chọn",
    tabs: {
      rules: "Site Rules",
      lifecycle: "Vòng đời & Lọc",
      statistics: "Thống kê Insights",
      backup: "Sao lưu AES-256",
      accounts: "Đa tài khoản & Phím tắt",
    },
    rulesTitle: "Quy tắc tự động & định dạng riêng từng website",
    rulesDesc:
      "Gán tag cố định cho từng domain, chọn Reuse (dùng lại) hoặc New với custom randomFormat.",
    ruleModeReuse: "Dùng lại alias gần nhất (Reuse)",
    ruleModeNew: "Luôn tạo biến thể mới (New)",
    ruleFormatLabel: "Định dạng khi chế độ = New",
    rulePreviewLabel: "Kết quả sẽ điền cho trang này",
    lifecycleTitle: "Ghi chú, Active / Archived / Burned & Gmail Filter",
    lifecycleDesc:
      "Bấm nhãn trạng thái để đổi vòng đời alias hoặc sao chép chuỗi lọc Gmail to:(...) chỉ bằng 1 chạm.",
    search: "Tìm theo alias, website hoặc ghi chú...",
    all: "Tất cả",
    favorites: "Yêu thích",
    copyFilter: "Chép filter",
    copied: "Đã chép!",
    statsTitle: "Phân tích theo tài khoản & Top Websites",
    statsDesc:
      "Xem nhanh tổng lượt dùng, mức hoạt động 7 ngày và đếm alias Burned hoàn toàn cục bộ.",
    total: "Tổng alias",
    uses: "Tổng lượt dùng",
    burned: "Đã Burned",
    topSites: "Website dùng nhiều nhất",
    activity: "Hoạt động 7 ngày",
    backupTitle: "Sao lưu toàn bộ dữ liệu với mật khẩu AES-256-GCM",
    backupDesc:
      "Mã hóa cấu hình, tài khoản, lịch sử, ghi chú và Site Rules bằng PBKDF2-SHA256 (210.000 vòng).",
    passphraseLabel: "Mật khẩu bảo vệ mẫu",
    modeMerge: "Chế độ Merge (gộp không ghi đè)",
    modeReplace: "Chế độ Replace (khôi phục nguyên trạng)",
    envelopeLabel: "Cấu trúc gói JSON mã hóa xem trước",
    accountsTitle: "Cô lập dữ liệu đa tài khoản & Điền bằng Alt+Shift+G",
    accountsDesc:
      "Personal Gmail và Work Workspace tách biệt hoàn toàn. Bấm chuột phải hoặc Alt+Shift+G để điền ngay.",
    isolatedNote: "Dữ liệu cô lập theo từng tài khoản",
    triggerCommand: "Thử bấm Alt+Shift+G",
    filledText: "Đã điền vào ô email",
  },
  en: {
    eyebrow: "Interactive Product Tour",
    title: "Explore the complete alias workflow — beyond one-time generation.",
    desc: "Switch between Site Rules, Lifecycle Management, Website Insights, AES-256-GCM Backups, and Multi-Account hotkeys.",
    switchAccount: "Active demo account",
    tabs: {
      rules: "Site Rules",
      lifecycle: "Lifecycle & Filter",
      statistics: "Website Insights",
      backup: "Encrypted Backup",
      accounts: "Accounts & Hotkey",
    },
    rulesTitle: "Per-site automation rules & format selectors",
    rulesDesc:
      "Assign tags per domain and choose Reuse vs. New mode with a tailored randomFormat.",
    ruleModeReuse: "Reuse existing site alias",
    ruleModeNew: "Always generate a fresh variant",
    ruleFormatLabel: "Format used in New mode",
    rulePreviewLabel: "Resolved alias for this domain",
    lifecycleTitle: "Private notes, Active/Archived/Burned & Gmail Filters",
    lifecycleDesc:
      "Click status badges to transition lifecycles or copy a ready-to-use Gmail to:(...) query.",
    search: "Search alias, website or note...",
    all: "All",
    favorites: "Favorites",
    copyFilter: "Copy filter",
    copied: "Copied!",
    statsTitle: "Account-scoped analytics & Website Insights",
    statsDesc:
      "Inspect alias usage counts, 7-day cadence with labeled days, and Burned totals locally.",
    total: "Total aliases",
    uses: "Total uses",
    burned: "Burned",
    topSites: "Top websites by usage",
    activity: "7-day activity",
    backupTitle: "Back up every account with AES-256-GCM encryption",
    backupDesc:
      "Protect history, notes, favorites, and Site Rules locally using 210,000-iteration PBKDF2-SHA256.",
    passphraseLabel: "Sample backup passphrase",
    modeMerge: "Merge mode (keep existing + add missing)",
    modeReplace: "Replace mode (exact restore)",
    envelopeLabel: "Encrypted backup envelope preview",
    accountsTitle: "Multi-account isolation & Alt+Shift+G command fill",
    accountsDesc:
      "Personal Gmail and Google Workspace stay completely isolated. Trigger one-key autofill right in any tab.",
    isolatedNote: "Strictly isolated per account",
    triggerCommand: "Simulate Alt+Shift+G",
    filledText: "Filled active email input",
  },
} as const;
