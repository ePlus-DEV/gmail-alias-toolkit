import { APP_VERSION } from "src/version";

export type Locale = "vi" | "en";
export type SiteTheme = "light" | "dark";
export type BrowserKey = "chrome" | "firefox" | "edge" | "opera";
export type AliasStatus = "active" | "archived" | "burned";
export type TrickId =
  "dot" | "plus" | "googlemail" | "nodots" | "dotplus" | "combo";

export const SITE_URLS = {
  chrome:
    "https://chromewebstore.google.com/detail/gmail-alias-toolkit/cbapjlppdfbnfbopdegobofmfijnlibl",
  firefox:
    "https://addons.mozilla.org/en-US/firefox/addon/gmail-alias-toolkit/",
  edge: "https://github.com/ePlus-DEV/gmail-alias-toolkit/releases/latest",
  opera: "https://github.com/ePlus-DEV/gmail-alias-toolkit/releases/latest",
  github: "https://github.com/ePlus-DEV/gmail-alias-toolkit",
  releases: "https://github.com/ePlus-DEV/gmail-alias-toolkit/releases/latest",
  installGuide:
    "https://github.com/ePlus-DEV/gmail-alias-toolkit/blob/main/INSTALL.md",
  roadmap:
    "https://github.com/ePlus-DEV/gmail-alias-toolkit/blob/main/ROADMAP.md",
  changelog:
    "https://github.com/ePlus-DEV/gmail-alias-toolkit/blob/main/CHANGELOG.md",
  privacyIssues: "https://github.com/ePlus-DEV/gmail-alias-toolkit/issues",
  email: "mailto:dev@eplus.dev",
} as const;

export const DISPLAY_VERSION =
  (import.meta.env.VITE_APP_VERSION as string | undefined)?.trim() ||
  APP_VERSION;

export const TRICK_IDS: readonly TrickId[] = [
  "dot",
  "plus",
  "googlemail",
  "nodots",
  "dotplus",
  "combo",
];

export interface BrowserStoreCardCopy {
  id: BrowserKey;
  name: string;
  tag: string;
  desc: string;
  action: string;
  href: string;
  badgeStyle: string;
}

export interface FeatureCopyItem {
  id: string;
  title: string;
  desc: string;
  tag: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SiteLocaleCopy {
  nav: {
    mock: string;
    inline: string;
    features: string;
    tour: string;
    install: string;
    faq: string;
    privacy: string;
    ctaChrome: string;
    menu: string;
    closeMenu: string;
    themeLight: string;
    themeDark: string;
  };
  hero: {
    badge: string;
    titlePrefix: string;
    titleHighlight: string;
    desc: string;
    shortcutNote: string;
    installChrome: string;
    installFirefox: string;
    source: string;
    stats: Array<{ value: string; label: string }>;
  };
  explainer: {
    eyebrow: string;
    title: string;
    desc: string;
    baseLabel: string;
    aliasLabel: string;
    inboxLabel: string;
    filterChip: string;
    steps: Array<{ title: string; desc: string; chip: string }>;
  };
  inline: {
    eyebrow: string;
    title: string;
    desc: string;
    shadowBadge: string;
    shadowLabel: string;
    shortcutBadge: string;
    steps: Array<{ title: string; desc: string }>;
    formTitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    submit: string;
    submitted: string;
    popupTabs: {
      suggest: string;
      generate: string;
      history: string;
    };
    disableSite: string;
    siteMuted: string;
    enableSite: string;
    fillHint: string;
    generateBtn: string;
    searchHistory: string;
  };
  features: {
    eyebrow: string;
    title: string;
    desc: string;
    activeLabel: string;
    items: FeatureCopyItem[];
  };
  tricks: {
    eyebrow: string;
    title: string;
    desc: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    copy: string;
    copied: string;
    labels: Record<TrickId, { title: string; desc: string }>;
  };
  install: {
    eyebrow: string;
    title: string;
    desc: string;
    recommended: string;
    browsers: BrowserStoreCardCopy[];
    manualTitle: string;
    manualDesc: string;
    chromiumLabel: string;
    firefoxLabel: string;
    chromiumSteps: string[];
    firefoxSteps: string[];
    openReleases: string;
    openGuide: string;
    manualWarning: string;
  };
  privacy: {
    eyebrow: string;
    title: string;
    desc: string;
    encryptionBadge: string;
    encryptionDesc: string;
    cards: Array<{ title: string; desc: string }>;
  };
  faq: {
    eyebrow: string;
    title: string;
    desc: string;
    items: FaqItem[];
  };
  cta: {
    badge: string;
    title: string;
    desc: string;
    installChrome: string;
    installFirefox: string;
  };
  footer: {
    tagline: string;
    productTitle: string;
    resourcesTitle: string;
    supportTitle: string;
    links: {
      tour: string;
      install: string;
      faq: string;
      privacy: string;
      chromeStore: string;
      firefoxStore: string;
      releases: string;
      roadmap: string;
      changelog: string;
      issues: string;
      email: string;
    };
    copyright: string;
  };
}

export const SITE_COPY: Record<Locale, SiteLocaleCopy> = {
  vi: {
    nav: {
      mock: "Popup",
      inline: "Inline",
      features: "Tính năng",
      tour: "Product Tour",
      install: "Cài đặt",
      faq: "FAQ",
      privacy: "Riêng tư",
      ctaChrome: "Thêm vào Chrome",
      menu: "Menu",
      closeMenu: "Đóng",
      themeLight: "Chuyển giao diện sáng",
      themeDark: "Chuyển giao diện tối",
    },
    hero: {
      badge: "Chrome · Firefox · Edge · Opera",
      titlePrefix: "Tạo & kiểm soát vòng đời",
      titleHighlight: "Gmail alias.",
      desc: "Tạo alias dạng david+tag@gmail.com theo rule từng trang web, điền nhanh 1 chạm bằng Alt+Shift+G hoặc Inline Popup (hỗ trợ cả Shadow DOM), theo dõi trạng thái Active/Burned và sao lưu mã hóa AES-256-GCM.",
      shortcutNote: "Điền nhanh ô email đang mở",
      installChrome: "Thêm vào Chrome",
      installFirefox: "Cài cho Firefox",
      source: "Mã nguồn GitHub",
      stats: [
        { value: "4 + 6", label: "định dạng & Gmail tricks" },
        { value: "14", label: "ngôn ngữ trên extension" },
        { value: "AES-256", label: "sao lưu mã hóa cục bộ" },
        { value: "0", label: "theo dõi hay gọi API ngoài" },
      ],
    },
    explainer: {
      eyebrow: "Cách Gmail alias hoạt động",
      title: "Một hộp thư gốc, hàng trăm địa chỉ truy vết.",
      desc: "Gmail giữ nguyên người nhận cho mọi ký tự sau dấu + (hoặc thêm dấu chấm). Bạn biết chính xác trang web nào làm rò rỉ hoặc gửi spam — và lọc thẳng bằng truy vấn to:(...).",
      baseLabel: "Email gốc",
      aliasLabel: "Alias theo website",
      inboxLabel: "Về cùng hộp thư",
      filterChip: "Bộ lọc Gmail: to:(david+shopping@gmail.com)",
      steps: [
        {
          title: "1. Chọn email gốc (hỗ trợ Workspace)",
          desc: "Quản lý nhiều tài khoản Gmail hoặc Google Workspace mà không bị trộn lịch sử hay thống kê.",
          chip: "Multi-Account",
        },
        {
          title: "2. Áp dụng Rule riêng cho từng website",
          desc: "Cấu hình trước tag, định dạng random và chế độ dùng lại alias cũ hay tạo mới cho mỗi domain.",
          chip: "Site Rules",
        },
        {
          title: "3. Theo dõi vòng đời & dọn thư bằng Gmail filter",
          desc: "Đánh dấu Active / Archived / Burned, đếm số lần dùng và copy ngay truy vấn to:(...) nếu alias bị spam.",
          chip: "Active · Burned",
        },
        {
          title: "4. Sao lưu cục bộ được mã hóa",
          desc: "Xuất toàn bộ tài khoản, lịch sử, rule bằng mật khẩu với AES-256-GCM + PBKDF2 210.000 vòng.",
          chip: "AES-256-GCM",
        },
      ],
    },
    inline: {
      eyebrow: "Inline Helper & Shadow DOM",
      title: "Gợi ý & điền alias ngay bên cạnh ô email.",
      desc: "Tự nhận diện input trong cả trang thường lẫn Web Component Shadow DOM. Nhấn biểu tượng ở ô email hoặc bấm Alt+Shift+G để điền và copy cùng lúc.",
      shadowBadge: "Hỗ trợ Shadow DOM",
      shadowLabel: "Mô phỏng input bên trong ShadowRoot",
      shortcutBadge: "Phím tắt: Alt+Shift+G",
      steps: [
        {
          title: "Ưu tiên alias đã dùng trước đó trên site",
          desc: "Hiển thị danh sách nhiều alias từng dùng kèm ghi chú và nhãn Burned/Archived để tránh chọn nhầm.",
        },
        {
          title: "Tạo nhanh trực tiếp hoặc theo Site Rule",
          desc: "Chuyển tab Generate để sinh tag tùy chỉnh, private-mail, chữ-số, từ ngẫu nhiên hay timestamp.",
        },
        {
          title: "Hoạt động trong cả Shadow DOM mở",
          desc: "Tự quét xuyên qua các open ShadowRoot và gắn MutationObserver cho form đăng ký động.",
        },
        {
          title: "Tắt nhanh cho riêng từng website",
          desc: "Nhấn biểu tượng ẩn trên inline header bất cứ lúc nào để đưa site vào danh sách bỏ qua.",
        },
      ],
      formTitle: "Tạo tài khoản mới",
      emailLabel: "Email công việc hoặc cá nhân",
      emailPlaceholder: "Nhập hoặc chọn alias gợi ý...",
      submit: "Đăng ký ngay",
      submitted: "Đã gửi biểu mẫu mô phỏng!",
      popupTabs: {
        suggest: "Gợi ý",
        generate: "Tạo nhanh",
        history: "Lịch sử",
      },
      disableSite: "Tắt trên trang này",
      siteMuted: "Đã ẩn gợi ý trên tên miền này.",
      enableSite: "Bật lại gợi ý",
      fillHint: "Rê hoặc chạm để điền vào ô email",
      generateBtn: "Tạo & điền alias",
      searchHistory: "Lọc lịch sử trang...",
    },
    features: {
      eyebrow: `Bộ tính năng đầy đủ v${DISPLAY_VERSION}`,
      title: "Mọi công cụ từ sinh alias đến dọn spam, gói gọn cục bộ.",
      desc: "Chọn một tính năng để xem chi tiết cách extension hỗ trợ xuyên suốt vòng đời một địa chỉ email.",
      activeLabel: "Chi tiết tính năng",
      items: [
        {
          id: "autofill",
          title: "Điền 1 chạm & Alt+Shift+G",
          desc: "Tạo hoặc lấy lại alias của website đang mở, điền thẳng vào input và copy vào clipboard bằng một tổ hợp phím.",
          tag: "Popup · Phím tắt",
        },
        {
          id: "rules",
          title: "Site Rules & định dạng riêng",
          desc: "Gán tag mặc định, tài khoản ưu tiên, chế độ Reuse/New và randomFormat riêng (tag, private-mail, chữ-số, words, timestamp).",
          tag: "Per-site rules",
        },
        {
          id: "lifecycle",
          title: "Vòng đời & ghi chú alias",
          desc: "Phân loại Active, Archived hoặc Burned, lưu ghi chú cho từng site và theo dõi bộ đếm số lần sử dụng.",
          tag: "Active · Burned",
        },
        {
          id: "gmail-filter",
          title: "Tạo bộ lọc Gmail to:(...)",
          desc: "Sao chép nhanh chuỗi tìm kiếm Gmail to:(alias) từ danh sách lịch sử để gom thư hoặc tạo bộ lọc tự động xóa spam.",
          tag: "Gmail filter",
        },
        {
          id: "encrypted-backup",
          title: "Sao lưu mã hóa AES-256-GCM",
          desc: "Xuất/nhập toàn bộ dữ liệu đa tài khoản, preset và site rules dưới dạng tệp mã hóa PBKDF2-SHA256 210.000 vòng.",
          tag: "AES-256-GCM",
        },
        {
          id: "shadow-dom",
          title: "Inline Helper xuyên Shadow DOM",
          desc: "Phát hiện ô email nằm bên trong Web Component (open ShadowRoot) trên các form đăng ký hiện đại.",
          tag: "Shadow DOM",
        },
        {
          id: "accounts",
          title: "Cô lập đa tài khoản",
          desc: "Hỗ trợ nhiều hộp thư Gmail và Google Workspace tách biệt hoàn toàn lịch sử, yêu thích và thống kê.",
          tag: "Multi-account",
        },
        {
          id: "insights",
          title: "Thống kê Website Insights",
          desc: "Xem top website sử dụng nhiều nhất, tag phổ biến và tổng số alias đã bị đánh dấu Burned ngay trong popup.",
          tag: "Insights",
        },
        {
          id: "tricks",
          title: "6 Gmail Tricks tích hợp",
          desc: "Tạo nhanh biến thể dấu chấm (dot), dấu cộng, @googlemail.com, bỏ chấm và tổ hợp dot+plus theo tên miền.",
          tag: "6 tricks",
        },
        {
          id: "export-qr",
          title: "Mã QR, CSV & JSON",
          desc: "Tạo mã QR chia sẻ nhanh hoặc xuất CSV kèm cột Status, Uses cùng định dạng JSON đầy đủ metadata.",
          tag: "QR · CSV · JSON",
        },
        {
          id: "updates",
          title: "Nhắc cập nhật không làm phiền",
          desc: "Kiểm tra Store (có snooze 7 ngày, xử lý background khi đóng popup) và tách biệt rõ với bản ZIP thủ công.",
          tag: "Store updates",
        },
        {
          id: "i18n",
          title: "14 ngôn ngữ trên extension",
          desc: "Bản địa hóa hoàn chỉnh popup, menu chuột phải, thông báo và inline helper với 14 gói ngôn ngữ (trang web demo song ngữ EN/VI).",
          tag: "14 locales",
        },
      ],
    },
    tricks: {
      eyebrow: "Thử ngay Gmail Tricks",
      title: "6 biến thể hộp thư hợp lệ từ một username.",
      desc: "Nhập username Gmail của bạn (hoặc dùng mẫu mặc định) để xem các biến thể dấu chấm, dấu cộng và @googlemail.com mà extension tạo ra.",
      usernameLabel: "Username Gmail mẫu",
      usernamePlaceholder: "Ví dụ: david.nguyen",
      copy: "Sao chép",
      copied: "Đã chép",
      labels: {
        dot: {
          title: "Dot Trick",
          desc: "Chèn dấu chấm vào phần tên người dùng",
        },
        plus: { title: "Plus Tag", desc: "Thêm nhãn +tag để phân loại nguồn" },
        googlemail: {
          title: "@googlemail",
          desc: "Chuyển sang tên miền @googlemail.com",
        },
        nodots: {
          title: "No Dots",
          desc: "Chuẩn hóa tên gốc không dấu chấm + tag",
        },
        dotplus: {
          title: "Dot + Plus",
          desc: "Kết hợp cả dấu chấm và thẻ +tag",
        },
        combo: {
          title: "Smart Combo",
          desc: "Pha trộn dot, plus và googlemail",
        },
      },
    },
    install: {
      eyebrow: "Cài đặt đa trình duyệt",
      title: "Chọn trình duyệt bạn dùng — qua Store hoặc ZIP thủ công.",
      desc: "Hỗ trợ đồng nhất trên Chrome, Edge, Opera và Firefox. Bản Store có thông báo cập nhật tự động; bản tải ZIP thủ công giữ nguyên dữ liệu cục bộ khi nâng cấp trong cùng thư mục.",
      recommended: "Khuyên dùng cho trình duyệt này",
      browsers: [
        {
          id: "chrome",
          name: "Google Chrome",
          tag: "Chrome Web Store",
          desc: "Cài trực tiếp từ Chrome Web Store với hỗ trợ cập nhật Store đầy đủ và phím tắt Alt+Shift+G.",
          action: "Thêm vào Chrome",
          href: SITE_URLS.chrome,
          badgeStyle:
            "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30",
        },
        {
          id: "firefox",
          name: "Mozilla Firefox",
          tag: "Firefox Add-ons",
          desc: "Bản dành riêng cho Firefox MV2 với chữ ký AMO và xử lý cập nhật nền qua sự kiện Gecko.",
          action: "Cài trên Firefox",
          href: SITE_URLS.firefox,
          badgeStyle:
            "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
        },
        {
          id: "edge",
          name: "Microsoft Edge",
          tag: "Chrome Store / Release ZIP",
          desc: "Cài trực tiếp gói Chrome Web Store hoặc dùng gói Edge riêng từ GitHub Releases.",
          action: "Tải cho Edge",
          href: SITE_URLS.chrome,
          badgeStyle:
            "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30",
        },
        {
          id: "opera",
          name: "Opera & Brave",
          tag: "Release ZIP / CRX",
          desc: "Tải package Opera từ GitHub Releases hoặc cài từ Chrome Web Store trên các trình duyệt Chromium.",
          action: "Mở GitHub Releases",
          href: SITE_URLS.releases,
          badgeStyle:
            "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
        },
      ],
      manualTitle: "Hướng dẫn cài thủ công (Load unpacked / Temporary Add-on)",
      manualDesc:
        "Phù hợp khi bạn muốn kiểm tra build từ GitHub Releases trước khi lên Store. Giữ nguyên thư mục cũ để bảo toàn cài đặt khi chép đè phiên bản mới.",
      chromiumLabel: "Chrome / Edge / Opera / Brave",
      firefoxLabel: "Firefox",
      chromiumSteps: [
        "Tải và giải nén gói trình duyệt tương ứng từ GitHub Releases.",
        "Mở trang Extensions (chrome://extensions) và bật Developer mode.",
        "Nhấn Load unpacked rồi chọn thư mục vừa giải nén.",
        "Khi nâng cấp, chép đè file vào đúng thư mục cũ và bấm Reload.",
      ],
      firefoxSteps: [
        "Tải và giải nén gói Firefox từ GitHub Releases.",
        "Mở about:debugging#/runtime/this-firefox trên thanh địa chỉ.",
        "Chọn Load Temporary Add-on rồi trỏ tới manifest.json.",
        "Để cài lâu dài tự động giữ dữ liệu, hãy dùng bản trên Firefox Add-ons.",
      ],
      openReleases: "Tải GitHub Releases",
      openGuide: "Xem INSTALL.md",
      manualWarning:
        "Extension chủ động bỏ qua polling Store khi chạy ở chế độ cài thủ công.",
    },
    privacy: {
      eyebrow: "Kiến trúc riêng tư & bảo mật",
      title: "100% cục bộ — chỉ dùng tối thiểu quyền trình duyệt.",
      desc: "Không máy chủ backend tạo alias, không analytics và không gửi dữ liệu người dùng ra bên ngoài. Bản sao lưu nhạy cảm được mã hóa đầu cuối ngay trên thiết bị.",
      encryptionBadge: "Mã hóa AES-256-GCM + PBKDF2-SHA256 (210.000 vòng)",
      encryptionDesc:
        "Thực thi bằng Web Crypto API sẵn có trong trình duyệt — bạn giữ trọn khóa giải mã.",
      cards: [
        {
          title: "Không telemetry hay theo dõi",
          desc: "Tuyên bố required: ['none'] ngay trong Firefox gecko data_collection_permissions.",
        },
        {
          title: "Lưu trong browser.storage.local",
          desc: "Lịch sử, Site Rules và thống kê nằm riêng theo từng tài khoản trên máy của bạn.",
        },
        {
          title: "Quyền tối giản minh bạch",
          desc: "Chỉ yêu cầu storage, clipboardWrite và contextMenus cho các thao tác lõi.",
        },
        {
          title: "Sao lưu mật khẩu AES-256-GCM",
          desc: "Hỗ trợ chọn Merge hoặc Replace khi khôi phục tệp JSON thường hoặc bản mã hóa.",
        },
      ],
    },
    faq: {
      eyebrow: "Câu hỏi thường gặp",
      title: "Giải đáp nhanh trước khi cài đặt.",
      desc: "Những câu hỏi phổ biến nhất về Gmail alias, Site Rules, bảo mật sao lưu và cách dùng đa trình duyệt.",
      items: [
        {
          id: "deliverability",
          question:
            "Thư gửi tới david+tag@gmail.com có về đúng hộp thư chính không?",
          answer:
            "Có. Cả @gmail.com lẫn tài khoản Google Workspace đều bỏ qua dấu chấm (Gmail cá nhân) và phần sau dấu + khi định tuyến thư đến hộp thư gốc.",
        },
        {
          id: "lifecycle",
          question: "Trạng thái Active, Archived và Burned khác nhau thế nào?",
          answer:
            "Active là alias đang dùng; Archived để cất gọn alias ít dùng; Burned đánh dấu alias đã rò rỉ hoặc nhận spam — inline popup sẽ tự tránh gợi ý lại alias Burned khi sinh mới và bạn có thể copy nhanh chuỗi to:(...) để lọc thư rác trong Gmail.",
        },
        {
          id: "encrypted-backup",
          question:
            "Tệp sao lưu mã hóa có thể mang sang trình duyệt khác không?",
          answer:
            "Có. Extension dùng chuẩn Web Crypto API (PBKDF2-SHA256 210.000 vòng + AES-256-GCM), nên file JSON mã hóa xuất từ Chrome vẫn khôi phục bình thường trên Firefox, Edge hoặc Opera chỉ với mật khẩu của bạn.",
        },
        {
          id: "shadow-dom",
          question:
            "Inline Helper có hoạt động trên các trang dùng Web Components (Shadow DOM)?",
          answer:
            "Có. Nội dung helper duyệt đệ quy qua các open ShadowRoot và gắn MutationObserver cho cả form tải động (SPA / Shadow DOM), hiển thị nút chèn và phím tắt Alt+Shift+G ổn định.",
        },
        {
          id: "plus-blocked",
          question: "Nếu một website từ chối địa chỉ có dấu + thì làm thế nào?",
          answer:
            "Bạn có thể chuyển sang tab Gmail Tricks (biến thể dấu chấm dot hoặc tên miền @googlemail.com) ngay trong popup hoặc thiết lập riêng cho site đó.",
        },
      ],
    },
    cta: {
      badge: `Phiên bản hiện tại v${DISPLAY_VERSION}`,
      title: "Sẵn sàng kiểm soát mọi địa chỉ email bạn từng đăng ký.",
      desc: "Miễn phí, mã nguồn mở MIT, lưu trữ cục bộ và hoạt động ngay trên Chrome, Firefox, Edge và Opera.",
      installChrome: "Thêm vào Chrome",
      installFirefox: "Thêm vào Firefox",
    },
    footer: {
      tagline:
        "Tiện ích mã nguồn mở giúp tạo, điền tự động và quản lý vòng đời Gmail alias ngay tại trình duyệt.",
      productTitle: "Sản phẩm",
      resourcesTitle: "Tài nguyên",
      supportTitle: "Hỗ trợ",
      links: {
        tour: "Product Tour",
        install: "Cài đặt",
        faq: "Câu hỏi thường gặp",
        privacy: "Quyền riêng tư",
        chromeStore: "Chrome Web Store",
        firefoxStore: "Firefox Add-ons",
        releases: "GitHub Releases",
        roadmap: "ROADMAP",
        changelog: "CHANGELOG",
        issues: "Báo lỗi / Góp ý",
        email: "dev@eplus.dev",
      },
      copyright: "Phát hành theo giấy phép MIT · ePlus-DEV.",
    },
  },
  en: {
    nav: {
      mock: "Popup",
      inline: "Inline",
      features: "Features",
      tour: "Product Tour",
      install: "Install",
      faq: "FAQ",
      privacy: "Privacy",
      ctaChrome: "Add to Chrome",
      menu: "Menu",
      closeMenu: "Close",
      themeLight: "Switch to light theme",
      themeDark: "Switch to dark theme",
    },
    hero: {
      badge: "Chrome · Firefox · Edge · Opera",
      titlePrefix: "Manage the full lifecycle of every",
      titleHighlight: "Gmail alias.",
      desc: "Generate site-tailored david+tag@gmail.com aliases via per-site rules, autofill in one keystroke with Alt+Shift+G or the Shadow DOM inline helper, track Active/Burned state, and encrypt backups with AES-256-GCM.",
      shortcutNote: "Quick-fill the active email field",
      installChrome: "Add to Chrome",
      installFirefox: "Add to Firefox",
      source: "View on GitHub",
      stats: [
        { value: "4 + 6", label: "random formats & tricks" },
        { value: "14", label: "extension UI locales" },
        { value: "AES-256", label: "encrypted local backup" },
        { value: "0", label: "analytics or remote API" },
      ],
    },
    explainer: {
      eyebrow: "How Gmail aliases work",
      title: "One primary inbox, hundreds of traceable identities.",
      desc: "Gmail delivers everything after a + sign (or extra dots) straight to your main inbox. You see which service shared your address — and mute it in seconds using a to:(...) filter.",
      baseLabel: "Base mailbox",
      aliasLabel: "Site-specific alias",
      inboxLabel: "Same inbox delivery",
      filterChip: "Gmail search filter: to:(david+shopping@gmail.com)",
      steps: [
        {
          title: "1. Start from your mailbox or Workspace domain",
          desc: "Switch cleanly between multiple Gmail and Google Workspace accounts with strictly isolated history.",
          chip: "Multi-Account",
        },
        {
          title: "2. Apply per-site rules & naming formats",
          desc: "Pin preferred tags, Reuse vs. New generation modes, and custom random formats per domain.",
          chip: "Site Rules",
        },
        {
          title: "3. Track status & build instant Gmail filters",
          desc: "Mark aliases Active, Archived, or Burned, monitor usage counts, and copy ready-to-paste to:(...) queries.",
          chip: "Active · Burned",
        },
        {
          title: "4. Back up locally with AES-256-GCM",
          desc: "Protect multi-account exports using a passphrase derived with 210,000 PBKDF2-SHA256 iterations.",
          chip: "AES-256-GCM",
        },
      ],
    },
    inline: {
      eyebrow: "Inline Helper & Shadow DOM",
      title: "Generate and autofill right next to any email input.",
      desc: "Detects inputs in standard forms and open Shadow DOM components alike. Click the field badge or press Alt+Shift+G to fill and copy at once.",
      shadowBadge: "Shadow DOM Ready",
      shadowLabel: "Simulated input mounted inside an open ShadowRoot",
      shortcutBadge: "Shortcut: Alt+Shift+G",
      steps: [
        {
          title: "Surface previous site aliases first",
          desc: "Reviews multi-alias site history with custom notes and Archived/Burned badges before generating another.",
        },
        {
          title: "Inline generation & rule formats",
          desc: "Switch to Generate for custom tags, private-mail, alphanumeric, random words, or timestamps.",
        },
        {
          title: "Open Shadow DOM detection",
          desc: "Traverses open ShadowRoots recursively and attaches dynamic observers to modern web components.",
        },
        {
          title: "One-click per-site pause",
          desc: "Hide inline suggestions cleanly on any specific domain straight from the helper header.",
        },
      ],
      formTitle: "Create your account",
      emailLabel: "Work or personal email",
      emailPlaceholder: "Type or pick a suggested alias...",
      submit: "Create account",
      submitted: "Demo form submitted!",
      popupTabs: {
        suggest: "Suggested",
        generate: "Generate",
        history: "History",
      },
      disableSite: "Disable on this site",
      siteMuted: "Inline suggestions muted for this domain.",
      enableSite: "Re-enable helper",
      fillHint: "Hover to preview, click to fill the email field",
      generateBtn: "Generate & fill",
      searchHistory: "Filter site history...",
    },
    features: {
      eyebrow: `Full Feature Suite v${DISPLAY_VERSION}`,
      title:
        "Everything from instant alias creation to leak cleanup, local-first.",
      desc: "Select any capability below to inspect how the extension manages every stage of an alias's lifecycle.",
      activeLabel: "Capability spotlight",
      items: [
        {
          id: "autofill",
          title: "One-Shot Fill & Alt+Shift+G",
          desc: "Resolve or generate the active site's alias, fill the focused tab input, and copy to clipboard from one command.",
          tag: "Popup · Shortcut",
        },
        {
          id: "rules",
          title: "Site Rules & Per-Site Formats",
          desc: "Bind default tags, target accounts, Reuse/New mode, and format choices (tag, private-mail, alphanumeric, words, timestamp).",
          tag: "Per-site rules",
        },
        {
          id: "lifecycle",
          title: "Alias Lifecycle & Notes",
          desc: "Mark aliases Active, Archived, or Burned, attach private notes, and increment usage counters automatically.",
          tag: "Active · Burned",
        },
        {
          id: "gmail-filter",
          title: "Gmail to:(...) Filter Helper",
          desc: "Copy a ready-made to:(alias) query straight from history rows to archive, label, or mute noisy senders in Gmail.",
          tag: "Gmail filter",
        },
        {
          id: "encrypted-backup",
          title: "AES-256-GCM Encrypted Backup",
          desc: "Export and restore multi-account settings, history, and rules encrypted locally with 210k-iteration PBKDF2-SHA256.",
          tag: "AES-256-GCM",
        },
        {
          id: "shadow-dom",
          title: "Shadow DOM Inline Helper",
          desc: "Recursively discovers email inputs inside Web Component open ShadowRoots across single-page apps.",
          tag: "Shadow DOM",
        },
        {
          id: "accounts",
          title: "Multi-Account Isolation",
          desc: "Separate personal Gmail and Google Workspace accounts with isolated history, favorites, stats, and site maps.",
          tag: "Multi-account",
        },
        {
          id: "insights",
          title: "Website Usage Insights",
          desc: "Inspect top websites by alias activity, tag distribution, and Burned counts directly inside Statistics.",
          tag: "Insights",
        },
        {
          id: "tricks",
          title: "6 Built-In Gmail Tricks",
          desc: "Generate dot placements, plus tags, @googlemail.com variants, dotless forms, and combined dot+plus candidates.",
          tag: "6 tricks",
        },
        {
          id: "export-qr",
          title: "QR Sharing, CSV & JSON",
          desc: "Share aliases via QR code or export CSV (with Status and Uses columns) and rich JSON metadata.",
          tag: "QR · CSV · JSON",
        },
        {
          id: "updates",
          title: "Non-Blocking Update Banner",
          desc: "Persists Store-ready updates even after the popup closes, with a 7-day snooze and safe manual-ZIP separation.",
          tag: "Store updates",
        },
        {
          id: "i18n",
          title: "14 Extension Languages",
          desc: "Translated popup UI, context menus, update notices, and inline helper across 14 locales (bilingual EN/VI web showcase).",
          tag: "14 locales",
        },
      ],
    },
    tricks: {
      eyebrow: "Interactive Gmail Tricks",
      title: "Six valid inbox variations from one username.",
      desc: "Type any sample Gmail username (or keep the default) to preview live dot, plus, and @googlemail.com variations.",
      usernameLabel: "Sample Gmail username",
      usernamePlaceholder: "Example: david.nguyen",
      copy: "Copy",
      copied: "Copied",
      labels: {
        dot: { title: "Dot Trick", desc: "Insert dots across the local-part" },
        plus: { title: "Plus Tag", desc: "Append +tags to label signups" },
        googlemail: {
          title: "@googlemail",
          desc: "Switch between @gmail and @googlemail",
        },
        nodots: { title: "No Dots", desc: "Strip dots before adding +tags" },
        dotplus: {
          title: "Dot + Plus",
          desc: "Combine dot variations with +tags",
        },
        combo: {
          title: "Smart Combo",
          desc: "Mix dots, plus tags, and domains",
        },
      },
    },
    install: {
      eyebrow: "Cross-Browser Install",
      title: "Install for your browser — Store listing or manual ZIP.",
      desc: "Built cleanly for Chrome, Firefox, Edge, and Opera. Store installs surface non-blocking update banners; manual packages preserve settings in place.",
      recommended: "Recommended for this browser",
      browsers: [
        {
          id: "chrome",
          name: "Google Chrome",
          tag: "Chrome Web Store",
          desc: "Install directly from the Chrome Web Store with full Alt+Shift+G command and update support.",
          action: "Add to Chrome",
          href: SITE_URLS.chrome,
          badgeStyle:
            "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30",
        },
        {
          id: "firefox",
          name: "Mozilla Firefox",
          tag: "Firefox Add-ons",
          desc: "Dedicated Firefox MV2 build signed via AMO with Gecko background update handling.",
          action: "Add to Firefox",
          href: SITE_URLS.firefox,
          badgeStyle:
            "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
        },
        {
          id: "edge",
          name: "Microsoft Edge",
          tag: "Chrome Store / Release ZIP",
          desc: "Install cleanly via Chrome Web Store or grab the dedicated Edge package from GitHub Releases.",
          action: "Install for Edge",
          href: SITE_URLS.chrome,
          badgeStyle:
            "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30",
        },
        {
          id: "opera",
          name: "Opera & Brave",
          tag: "Release ZIP / CRX",
          desc: "Use the dedicated Opera release ZIP on GitHub or install from the Chrome Web Store in Chromium.",
          action: "Open GitHub Releases",
          href: SITE_URLS.releases,
          badgeStyle:
            "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
        },
      ],
      manualTitle:
        "Manual / offline installation (Load unpacked & Temporary Add-on)",
      manualDesc:
        "Ideal for testing a GitHub Release before it reaches the Store. Keep extracting into the same folder so browser storage persists across versions.",
      chromiumLabel: "Chrome / Edge / Opera / Brave",
      firefoxLabel: "Firefox",
      chromiumSteps: [
        "Download and extract the browser-specific ZIP from GitHub Releases.",
        "Open Extensions (chrome://extensions) and enable Developer mode.",
        "Click Load unpacked and choose the extracted directory.",
        "To update later, overwrite files in that same directory and click Reload.",
      ],
      firefoxSteps: [
        "Download and extract the Firefox release archive from GitHub.",
        "Navigate to about:debugging#/runtime/this-firefox.",
        "Click Load Temporary Add-on and select manifest.json.",
        "For persistent updates and storage, prefer the Firefox Add-ons listing.",
      ],
      openReleases: "Open GitHub Releases",
      openGuide: "Read INSTALL.md",
      manualWarning:
        "Store update polling is skipped automatically for unpacked installations.",
    },
    privacy: {
      eyebrow: "Privacy & Security Architecture",
      title: "Local-first design with strict minimal permissions.",
      desc: "Zero remote alias servers, zero telemetry scripts, and optional passphrase-encrypted backups protected right inside your browser.",
      encryptionBadge: "AES-256-GCM + PBKDF2-SHA256 (210,000 iterations)",
      encryptionDesc:
        "Powered natively by Web Crypto API — you control the passphrase and encrypted file.",
      cards: [
        {
          title: "Zero telemetry or tracking",
          desc: "Explicitly sets required: ['none'] in Firefox gecko data_collection_permissions.",
        },
        {
          title: "Scoped browser.storage.local",
          desc: "Aliases, Site Rules, stats, and favorites remain isolated per account locally.",
        },
        {
          title: "Minimal extension scope",
          desc: "Requests only storage, clipboardWrite, and contextMenus for core workflows.",
        },
        {
          title: "Passphrase-protected backups",
          desc: "Supports Merge or Replace imports from plain or AES-256-GCM encrypted files.",
        },
      ],
    },
    faq: {
      eyebrow: "Frequently Asked Questions",
      title: "Quick answers before you install.",
      desc: "Common questions covering Gmail alias delivery, lifecycle labels, encrypted backups, and Shadow DOM support.",
      items: [
        {
          id: "deliverability",
          question:
            "Will mail sent to david+tag@gmail.com reliably reach my inbox?",
          answer:
            "Yes. Both consumer @gmail.com and Google Workspace domains deliver plus-addressed emails to your primary inbox while letting you trace the signup source.",
        },
        {
          id: "lifecycle",
          question:
            "How do Active, Archived, and Burned lifecycle statuses help?",
          answer:
            "Active is for current logins, Archived hides old signups, and Burned marks leaked/spammy aliases so the inline helper avoids re-suggesting them and you can copy a Gmail to:(...) filter with one click.",
        },
        {
          id: "encrypted-backup",
          question:
            "Can I restore an encrypted backup across different browsers?",
          answer:
            "Yes. Encrypted backups use standard Web Crypto AES-256-GCM with 210,000 PBKDF2-SHA256 iterations, so backups exported from Chrome decrypt cleanly in Firefox, Edge, or Opera.",
        },
        {
          id: "shadow-dom",
          question:
            "Does the inline helper detect inputs inside Web Component Shadow DOMs?",
          answer:
            "Yes. The content script queries recursively across open ShadowRoots and observes dynamic mounts, working alongside the Alt+Shift+G global command.",
        },
        {
          id: "plus-blocked",
          question: "What if a website blocks + characters in email fields?",
          answer:
            "Switch to the Gmail Tricks tab in the popup to generate dot variations or @googlemail.com equivalents (for personal Gmail addresses).",
        },
      ],
    },
    cta: {
      badge: `Latest release v${DISPLAY_VERSION}`,
      title: "Take control of every address you hand out online.",
      desc: "Free, MIT open source, strictly local-first, and ready on Chrome, Firefox, Edge, and Opera.",
      installChrome: "Add to Chrome",
      installFirefox: "Add to Firefox",
    },
    footer: {
      tagline:
        "Open-source extension for generating, autofilling, and managing Gmail alias lifecycles right inside your browser.",
      productTitle: "Product",
      resourcesTitle: "Resources",
      supportTitle: "Support",
      links: {
        tour: "Product Tour",
        install: "Install",
        faq: "FAQ",
        privacy: "Privacy",
        chromeStore: "Chrome Web Store",
        firefoxStore: "Firefox Add-ons",
        releases: "GitHub Releases",
        roadmap: "ROADMAP",
        changelog: "CHANGELOG",
        issues: "Report an issue",
        email: "dev@eplus.dev",
      },
      copyright: "MIT Licensed · ePlus-DEV.",
    },
  },
};
