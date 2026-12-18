import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Chrome,
  Compass,
  Download,
  ExternalLink,
  Flame,
  FolderArchive,
  Globe,
} from "lucide-react";
import {
  SITE_URLS,
  type BrowserKey,
  type BrowserStoreCardCopy,
  type SiteLocaleCopy,
} from "../data/siteCopy";
import { SectionShell } from "./SectionShell";

interface InstallSectionProps {
  copy: SiteLocaleCopy["install"];
}

/** Identifies the visitor's browser from user-agent hints for install highlighting. */
function detectVisitorBrowser(): BrowserKey {
  if (typeof navigator === "undefined") return "chrome";
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("firefox/")) return "firefox";
  if (ua.includes("edg/")) return "edge";
  if (ua.includes("opr/") || ua.includes("opera")) return "opera";
  return "chrome";
}

/** Returns the icon component matching each supported browser card. */
function renderBrowserIcon(id: BrowserKey) {
  if (id === "firefox") return <Flame className="h-5 w-5" aria-hidden="true" />;
  if (id === "edge") return <Compass className="h-5 w-5" aria-hidden="true" />;
  if (id === "opera") return <Globe className="h-5 w-5" aria-hidden="true" />;
  return <Chrome className="h-5 w-5" aria-hidden="true" />;
}

/** Cross-browser install cards paired with tabbed manual / unpacked installation instructions. */
export function InstallSection({ copy }: InstallSectionProps) {
  const recommended = useMemo(() => detectVisitorBrowser(), []);
  const [manualTab, setManualTab] = useState<"chromium" | "firefox">(
    recommended === "firefox" ? "firefox" : "chromium",
  );
  const steps =
    manualTab === "chromium" ? copy.chromiumSteps : copy.firefoxSteps;

  return (
    <SectionShell id="install" tone="tinted">
      <div className="max-w-3xl">
        <p className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
          {copy.eyebrow}
        </p>
        <h2 className="mt-2.5 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {copy.title}
        </h2>
        <p className="mt-3 text-base leading-7 text-slate-600 dark:text-slate-300">
          {copy.desc}
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {copy.browsers.map((browser) => (
          <BrowserCard
            key={browser.id}
            item={browser}
            isRecommended={browser.id === recommended}
            recommendedLabel={copy.recommended}
          />
        ))}
      </div>

      <ManualInstallBox
        copy={copy}
        manualTab={manualTab}
        setManualTab={setManualTab}
        steps={steps}
      />
    </SectionShell>
  );
}

/** Individual browser Store/Release download card with optional recommended badge. */
function BrowserCard({
  item,
  isRecommended,
  recommendedLabel,
}: {
  item: BrowserStoreCardCopy;
  isRecommended: boolean;
  recommendedLabel: string;
}) {
  return (
    <div
      className={`flex flex-col rounded-2xl border p-5 transition ${
        isRecommended
          ? "border-blue-500 bg-white shadow-sm ring-1 ring-blue-500/20 dark:border-blue-400 dark:bg-[#111318]"
          : "border-slate-200 bg-white dark:border-white/10 dark:bg-[#111318]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-900 dark:bg-[#20232b] dark:text-white">
          {renderBrowserIcon(item.id)}
        </span>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${item.badgeStyle}`}
        >
          {item.tag}
        </span>
      </div>

      <h3 className="mt-4 text-base font-black text-slate-950 dark:text-white">
        {item.name}
      </h3>
      <p className="mt-1.5 flex-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
        {item.desc}
      </p>

      {isRecommended && (
        <p className="mt-3 text-[11px] font-extrabold text-blue-600 dark:text-blue-400">
          ★ {recommendedLabel}
        </p>
      )}

      <a
        href={item.href}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-3 text-xs font-extrabold text-white transition hover:bg-blue-600 dark:bg-[#20232b] dark:hover:bg-blue-600"
      >
        <span>{item.action}</span>
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </div>
  );
}

/** Tabbed Chromium & Firefox offline/unpacked installation guide below Store cards. */
function ManualInstallBox({
  copy,
  manualTab,
  setManualTab,
  steps,
}: {
  copy: SiteLocaleCopy["install"];
  manualTab: "chromium" | "firefox";
  setManualTab: (tab: "chromium" | "firefox") => void;
  steps: string[];
}) {
  return (
    <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-[#111318]">
      <ManualInstallHeader
        copy={copy}
        manualTab={manualTab}
        setManualTab={setManualTab}
      />

      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((stepText, index) => (
          <li
            key={stepText}
            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs leading-5 text-slate-700 dark:border-white/10 dark:bg-[#191b21] dark:text-slate-200"
          >
            <span className="mb-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-black text-white">
              {index + 1}
            </span>
            <p>{stepText}</p>
          </li>
        ))}
      </ol>

      <ManualInstallFooter copy={copy} />
    </div>
  );
}

/** Header row for the manual-install panel with Chromium/Firefox tab buttons. */
function ManualInstallHeader({
  copy,
  manualTab,
  setManualTab,
}: {
  copy: SiteLocaleCopy["install"];
  manualTab: "chromium" | "firefox";
  setManualTab: (tab: "chromium" | "firefox") => void;
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <p className="flex items-center gap-2 text-sm font-black text-slate-950 dark:text-white">
          <FolderArchive
            className="h-4 w-4 text-blue-600 dark:text-blue-400"
            aria-hidden="true"
          />
          <span>{copy.manualTitle}</span>
        </p>
        <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
          {copy.manualDesc}
        </p>
      </div>

      <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-[#191b21]">
        <button
          type="button"
          onClick={() => setManualTab("chromium")}
          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
            manualTab === "chromium"
              ? "bg-white text-slate-950 shadow-sm dark:bg-blue-600 dark:text-white"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          {copy.chromiumLabel}
        </button>
        <button
          type="button"
          onClick={() => setManualTab("firefox")}
          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
            manualTab === "firefox"
              ? "bg-white text-slate-950 shadow-sm dark:bg-blue-600 dark:text-white"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          {copy.firefoxLabel}
        </button>
      </div>
    </div>
  );
}

/** Warning note and Releases / INSTALL.md links at bottom of manual install panel. */
function ManualInstallFooter({ copy }: { copy: SiteLocaleCopy["install"] }) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-white/10">
      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{copy.manualWarning}</span>
      </p>

      <div className="flex flex-wrap gap-2">
        <a
          href={SITE_URLS.releases}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-blue-700"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.openReleases}</span>
        </a>
        <a
          href={SITE_URLS.installGuide}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-extrabold text-slate-700 transition hover:border-blue-300 dark:border-white/10 dark:text-slate-200"
        >
          <span>{copy.openGuide}</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
