import { useState } from "react";
import {
  BarChart3,
  Bell,
  Filter,
  Globe,
  KeyRound,
  Languages,
  Layers,
  QrCode,
  ShieldCheck,
  Sparkles,
  Tags,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { FeatureCopyItem, SiteLocaleCopy } from "../data/siteCopy";
import { SectionShell } from "./SectionShell";

interface FeaturesSectionProps {
  copy: SiteLocaleCopy["features"];
}

const FEATURE_ICONS: Record<string, LucideIcon> = {
  autofill: Zap,
  rules: Globe,
  lifecycle: Tags,
  "gmail-filter": Filter,
  "encrypted-backup": KeyRound,
  "shadow-dom": Layers,
  accounts: ShieldCheck,
  insights: BarChart3,
  tricks: Sparkles,
  "export-qr": QrCode,
  updates: Bell,
  i18n: Languages,
};

/** 12-card interactive grid showcasing every major capability shipped in v1.3.4+. */
export function FeaturesSection({ copy }: FeaturesSectionProps) {
  const [selectedId, setSelectedId] = useState(copy.items[0].id);
  const activeItem =
    copy.items.find((item) => item.id === selectedId) ?? copy.items[0];

  return (
    <SectionShell id="features" tone="plain">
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

      <FeatureSpotlight activeLabel={copy.activeLabel} item={activeItem} />

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {copy.items.map((item) => (
          <FeatureCard
            key={item.id}
            item={item}
            selected={item.id === activeItem.id}
            onSelect={() => setSelectedId(item.id)}
          />
        ))}
      </div>
    </SectionShell>
  );
}

/** Spotlight callout card highlighting the currently selected extension feature. */
function FeatureSpotlight({
  activeLabel,
  item,
}: {
  activeLabel: string;
  item: FeatureCopyItem;
}) {
  const ActiveIcon = FEATURE_ICONS[item.id] ?? Sparkles;

  return (
    <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 sm:p-5 dark:border-blue-500/30 dark:bg-blue-500/10">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
        <ActiveIcon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          <span>{activeLabel}</span>
          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold normal-case tracking-normal text-slate-700 dark:bg-[#20232b] dark:text-slate-200">
            {item.tag}
          </span>
        </p>
        <p className="mt-0.5 text-base font-black text-slate-950 dark:text-white">
          {item.title}
        </p>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
          {item.desc}
        </p>
      </div>
    </div>
  );
}

/** Interactive card representing a single feature in the 12-item capability matrix. */
function FeatureCard({
  item,
  selected,
  onSelect,
}: {
  item: FeatureCopyItem;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = FEATURE_ICONS[item.id] ?? Sparkles;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-2xl border p-4 text-left transition ${
        selected
          ? "border-blue-500 bg-blue-50/60 shadow-sm dark:border-blue-400 dark:bg-blue-500/15"
          : "border-slate-200 bg-slate-50/80 hover:border-slate-300 dark:border-white/10 dark:bg-[#191b21] dark:hover:border-white/20"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <Icon
          className={`h-5 w-5 ${
            selected
              ? "text-blue-600 dark:text-blue-400"
              : "text-slate-500 dark:text-slate-400"
          }`}
          aria-hidden="true"
        />
        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:border-white/10 dark:bg-[#20232b] dark:text-slate-300">
          {item.tag}
        </span>
      </div>
      <p className="mt-3 text-sm font-extrabold text-slate-950 dark:text-white">
        {item.title}
      </p>
      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600 dark:text-slate-300">
        {item.desc}
      </p>
    </button>
  );
}
