import { useEffect, useRef } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import extensionIconUrl from "../../../assets/icon.png?url";
import {
  SITE_URLS,
  type Locale,
  type SiteLocaleCopy,
  type SiteTheme,
} from "../data/siteCopy";

interface SiteHeaderProps {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  theme: SiteTheme;
  onToggleTheme: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  copy: SiteLocaleCopy["nav"];
}

/** Toggles bilingual English / Vietnamese presentation on the landing page. */
function LocaleSwitch({
  locale,
  setLocale,
  compact = false,
}: {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  compact?: boolean;
}) {
  const options: Array<{ code: Locale; label: string }> = [
    { code: "vi", label: "VI" },
    { code: "en", label: "EN" },
  ];

  return (
    <div
      className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/90 p-0.5 dark:border-white/10 dark:bg-[#20232b]"
      role="group"
      aria-label="Language switch"
    >
      {options.map((opt) => {
        const active = locale === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLocale(opt.code)}
            aria-pressed={active}
            className={`rounded-lg font-bold transition ${
              compact ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs"
            } ${
              active
                ? "bg-white text-slate-950 shadow-sm dark:bg-[#111318] dark:text-white"
                : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/** Renders the sun/moon icon matching current site theme. */
function ThemeIcon({ isDark }: { isDark: boolean }) {
  return isDark ? (
    <Sun className="h-4 w-4" aria-hidden="true" />
  ) : (
    <Moon className="h-4 w-4" aria-hidden="true" />
  );
}

/** Desktop navigation link list pointing to page sections. */
function DesktopNavLinks({ copy }: { copy: SiteLocaleCopy["nav"] }) {
  const links = [
    { href: "#mock", label: copy.mock },
    { href: "#inline-popup", label: copy.inline },
    { href: "#features", label: copy.features },
    { href: "#product-tour", label: copy.tour },
    { href: "#install", label: copy.install },
    { href: "#faq", label: copy.faq },
  ];

  return (
    <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
      {links.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className="rounded-xl px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}

/** Right-aligned header controls for locale, theme, CTA, and mobile drawer toggle. */
function HeaderControls({
  locale,
  setLocale,
  theme,
  onToggleTheme,
  drawerOpen,
  setDrawerOpen,
  copy,
}: SiteHeaderProps) {
  const isDark = theme === "dark";

  return (
    <div className="flex shrink-0 items-center gap-2">
      <LocaleSwitch locale={locale} setLocale={setLocale} compact />
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isDark ? copy.themeLight : copy.themeDark}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-blue-300 hover:text-blue-600 dark:border-white/10 dark:bg-[#20232b] dark:text-slate-200 dark:hover:border-blue-400/50 dark:hover:text-blue-400"
      >
        <ThemeIcon isDark={isDark} />
      </button>
      <a
        href={SITE_URLS.chrome}
        target="_blank"
        rel="noreferrer"
        className="hidden h-9 items-center rounded-xl bg-blue-600 px-3.5 text-xs font-extrabold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-700 sm:inline-flex"
      >
        {copy.ctaChrome}
      </a>
      <button
        type="button"
        onClick={() => setDrawerOpen(!drawerOpen)}
        aria-expanded={drawerOpen}
        aria-label={drawerOpen ? copy.closeMenu : copy.menu}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 lg:hidden dark:border-white/10 dark:bg-[#20232b] dark:text-slate-200"
      >
        {drawerOpen ? (
          <X className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Menu className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

/** Sticky glassmorphic top header with navigation, theme switch, and install CTA. */
export function SiteHeader(props: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-white/10 dark:bg-[#111318]/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <a
          href="#"
          className="flex min-w-0 items-center gap-2.5 text-slate-950 dark:text-white"
        >
          <img
            src={extensionIconUrl}
            alt="Gmail Alias Toolkit"
            className="h-9 w-9 shrink-0 rounded-xl shadow-sm"
          />
          <span className="truncate text-sm font-black tracking-tight sm:text-base">
            Gmail Alias Toolkit
          </span>
        </a>

        <DesktopNavLinks copy={props.copy} />
        <HeaderControls {...props} />
      </div>
    </header>
  );
}

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  theme: SiteTheme;
  onToggleTheme: () => void;
  copy: SiteLocaleCopy["nav"];
}

/** Footer action bar inside the mobile drawer for language, theme, and Chrome CTA. */
function MobileDrawerFooter({
  locale,
  setLocale,
  theme,
  onToggleTheme,
  copy,
}: {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  theme: SiteTheme;
  onToggleTheme: () => void;
  copy: SiteLocaleCopy["nav"];
}) {
  const isDark = theme === "dark";
  return (
    <div className="mt-auto space-y-3 border-t border-slate-200 pt-4 dark:border-white/10">
      <div className="flex items-center justify-between">
        <LocaleSwitch locale={locale} setLocale={setLocale} />
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? copy.themeLight : copy.themeDark}
          className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700 dark:border-white/10 dark:text-slate-200"
        >
          <ThemeIcon isDark={isDark} />
        </button>
      </div>
      <a
        href={SITE_URLS.chrome}
        target="_blank"
        rel="noreferrer"
        className="flex h-11 items-center justify-center rounded-xl bg-blue-600 text-sm font-extrabold text-white"
      >
        {copy.ctaChrome}
      </a>
    </div>
  );
}

/** Drawer panel content housing navigation links, locale, theme toggle, and Store CTA. */
function MobileDrawerPanel({
  closeRef,
  onClose,
  locale,
  setLocale,
  theme,
  onToggleTheme,
  copy,
}: Omit<MobileNavDrawerProps, "open"> & {
  closeRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const links = [
    { href: "#mock", label: copy.mock },
    { href: "#inline-popup", label: copy.inline },
    { href: "#features", label: copy.features },
    { href: "#product-tour", label: copy.tour },
    { href: "#install", label: copy.install },
    { href: "#faq", label: copy.faq },
    { href: "#privacy", label: copy.privacy },
  ];
  const isDark = theme === "dark";

  return (
    <aside
      role="dialog"
      aria-modal="true"
      aria-label={copy.menu}
      className="relative ml-auto flex h-full w-80 max-w-[85vw] flex-col border-l border-slate-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-[#191b21]"
    >
      <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-white/10">
        <span className="text-sm font-black text-slate-950 dark:text-white">
          Gmail Alias Toolkit
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={copy.closeMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-white/10 dark:text-slate-200"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav className="mt-4 grid gap-1.5" aria-label="Mobile">
        {links.map((item) => (
          <a
            key={item.href}
            href={item.href}
            onClick={onClose}
            className="rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white"
          >
            {item.label}
          </a>
        ))}
      </nav>

      <MobileDrawerFooter
        locale={locale}
        setLocale={setLocale}
        theme={theme}
        onToggleTheme={onToggleTheme}
        copy={copy}
      />
    </aside>
  );
}

/** Accessible slide-over drawer for mobile navigation links and preferences. */
export function MobileNavDrawer({
  open,
  onClose,
  locale,
  setLocale,
  theme,
  onToggleTheme,
  copy,
}: MobileNavDrawerProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();

    /** Closes the mobile navigation drawer when Escape is pressed. */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label={copy.closeMenu}
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
      />
      <MobileDrawerPanel
        closeRef={closeRef}
        onClose={onClose}
        locale={locale}
        setLocale={setLocale}
        theme={theme}
        onToggleTheme={onToggleTheme}
        copy={copy}
      />
    </div>
  );
}
