import { useEffect, useState } from "react";
import { APP_VERSION } from "src/version";
import extensionIconUrl from "../../assets/icon.png?url";
import { AliasExplainerSection } from "./components/AliasExplainerSection";
import { FaqSection } from "./components/FaqSection";
import { FeaturesSection } from "./components/FeaturesSection";
import { HeroSection } from "./components/HeroSection";
import { InlinePopupSection } from "./components/InlinePopupSection";
import { InstallSection } from "./components/InstallSection";
import { PrivacySection } from "./components/PrivacySection";
import { SiteFooter } from "./components/SiteFooter";
import { MobileNavDrawer, SiteHeader } from "./components/SiteHeader";
import { TricksSection } from "./components/TricksSection";
import {
  SITE_COPY,
  type Locale,
  type SiteTheme,
} from "./data/siteCopy";
import { ProductTour } from "./phase-two/ProductTour";

const THEME_STORAGE_KEY = "gat-site-theme";
const LOCALE_STORAGE_KEY = "gat-site-locale";

/** Resolves initial theme matching index.html bootstrap script without layout flash. */
function readInitialTheme(): SiteTheme {
  try {
    if (document.documentElement.dataset.theme === "dark") return "dark";
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "dark" || stored === "light") return stored;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

/** Resolves initial UI locale from saved preference or browser language. */
function readInitialLocale(): Locale {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored === "vi" || stored === "en") return stored;
    return navigator.language.toLowerCase().startsWith("vi") ? "vi" : "en";
  } catch {
    return "en";
  }
}

/** Root landing-page application rendered for the Gmail Alias Toolkit GitHub Pages site. */
export function App() {
  const [locale, setLocale] = useState<Locale>(readInitialLocale);
  const [theme, setTheme] = useState<SiteTheme>(readInitialTheme);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const copy = SITE_COPY[locale];
  const appVersion =
    (import.meta.env.VITE_APP_VERSION as string | undefined)?.trim() ||
    APP_VERSION;

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage access errors in private browsing contexts.
    }
  }, [locale]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors in private browsing contexts.
    }
  }, [theme]);

  useEffect(() => {
    let favicon = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!favicon) {
      favicon = document.createElement("link");
      favicon.rel = "icon";
      document.head.appendChild(favicon);
    }
    favicon.href = extensionIconUrl;
  }, []);

  /** Toggles site color mode between light and dark presentations. */
  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return (
    <div
      className="min-h-screen overflow-x-clip bg-white text-slate-950 antialiased dark:bg-[#111318] dark:text-slate-100"
      data-version={appVersion}
      lang={locale}
    >
      <SiteHeader
        locale={locale}
        setLocale={setLocale}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        drawerOpen={drawerOpen}
        setDrawerOpen={setDrawerOpen}
        copy={copy.nav}
      />

      <MobileNavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        locale={locale}
        setLocale={setLocale}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        copy={copy.nav}
      />

      <main>
        <HeroSection locale={locale} theme={theme} copy={copy.hero} />
        <AliasExplainerSection copy={copy.explainer} />
        <InlinePopupSection copy={copy.inline} />
        <FeaturesSection copy={copy.features} />
        <TricksSection copy={copy.tricks} />
        <ProductTour locale={locale} />
        <InstallSection copy={copy.install} />
        <PrivacySection copy={copy.privacy} />
        <FaqSection copy={copy.faq} />
      </main>

      <SiteFooter cta={copy.cta} footer={copy.footer} />
    </div>
  );
}
