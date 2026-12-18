import type React from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Download,
  Github,
  Keyboard,
  ShieldCheck,
} from "lucide-react";
import {
  DISPLAY_VERSION,
  SITE_URLS,
  type Locale,
  type SiteLocaleCopy,
  type SiteTheme,
} from "../data/siteCopy";
import { PopupSimulator } from "./PopupSimulator";

interface HeroSectionProps {
  locale: Locale;
  theme: SiteTheme;
  copy: SiteLocaleCopy["hero"];
}

/** Displays a spring-animated CTA anchor without overriding dark-mode contrast. */
function HeroActionLink({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
}) {
  const classes =
    variant === "primary"
      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700"
      : "border border-slate-200 bg-white text-slate-900 hover:border-blue-300 hover:bg-blue-50/70 dark:border-white/15 dark:bg-[#191b21] dark:text-slate-100 dark:hover:border-blue-400/50 dark:hover:bg-[#20232b]";

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noreferrer"
      whileHover={{ y: -2, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 420, damping: 24 }}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold transition ${classes}`}
    >
      {children}
    </motion.a>
  );
}

/** Displays the 4 compact KPI metrics cleanly across light and dark mode. */
function HeroStatsGrid({ stats }: { stats: SiteLocaleCopy["hero"]["stats"] }) {
  return (
    <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((item) => (
        <div
          key={item.label}
          className="rounded-2xl border border-slate-200 bg-slate-50/90 p-3.5 hover:border-blue-300 dark:border-white/10 dark:bg-[#191b21] dark:hover:border-blue-500/40"
        >
          <p className="text-xl font-black tracking-tight text-slate-950 dark:text-white">
            {item.value}
          </p>
          <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
            {item.label}
          </p>
        </div>
      ))}
    </div>
  );
}

/** Left-column hero messaging, hotkey pill, store links, and proof KPI grid. */
function HeroContentColumn({ copy }: { copy: SiteLocaleCopy["hero"] }) {
  return (
    <div>
      <p className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {copy.badge}
        </span>
        <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-[#191b21] dark:text-slate-300">
          v{DISPLAY_VERSION}
        </span>
      </p>

      <h1 className="mt-5 text-3xl font-black leading-[1.12] tracking-tight text-slate-950 sm:text-5xl dark:text-white">
        {copy.titlePrefix}{" "}
        <span className="bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600 bg-clip-text text-transparent dark:from-blue-400 dark:via-sky-300 dark:to-indigo-400">
          {copy.titleHighlight}
        </span>
      </h1>

      <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-300">
        {copy.desc}
      </p>

      <p className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm dark:border-white/10 dark:bg-[#191b21] dark:text-slate-300">
        <Keyboard
          className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400"
          aria-hidden="true"
        />
        <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-900 dark:bg-[#20232b] dark:text-slate-100">
          Alt + Shift + G
        </kbd>
        <span>{copy.shortcutNote}</span>
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <HeroActionLink href={SITE_URLS.chrome} variant="primary">
          <span>{copy.installChrome}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </HeroActionLink>
        <HeroActionLink href={SITE_URLS.firefox} variant="secondary">
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{copy.installFirefox}</span>
        </HeroActionLink>
        <HeroActionLink href={SITE_URLS.github} variant="secondary">
          <Github className="h-4 w-4" aria-hidden="true" />
          <span>{copy.source}</span>
        </HeroActionLink>
      </div>

      <HeroStatsGrid stats={copy.stats} />
    </div>
  );
}

/** Above-the-fold hero pairing product value props with the interactive popup simulator. */
export function HeroSection({ locale, theme, copy }: HeroSectionProps) {
  return (
    <section className="relative border-b border-slate-200/80 bg-[radial-gradient(circle_at_12%_8%,rgba(37,99,235,0.10),transparent_42%),radial-gradient(circle_at_88%_12%,rgba(14,165,233,0.08),transparent_38%)] py-12 sm:py-16 dark:border-white/10 dark:bg-[#111318]">
      <div className="mx-auto grid max-w-7xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-12">
        <HeroContentColumn copy={copy} />
        <PopupSimulator locale={locale} siteTheme={theme} />
      </div>
    </section>
  );
}
