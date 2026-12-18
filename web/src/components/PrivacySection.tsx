import { Database, EyeOff, KeyRound, Lock, ShieldCheck } from "lucide-react";
import type { SiteLocaleCopy } from "../data/siteCopy";
import { SectionShell } from "./SectionShell";

interface PrivacySectionProps {
  copy: SiteLocaleCopy["privacy"];
}

const CARD_ICONS = [EyeOff, Database, ShieldCheck, KeyRound] as const;

/** Local-first privacy & cryptographic backup guarantee section. */
export function PrivacySection({ copy }: PrivacySectionProps) {
  return (
    <SectionShell id="privacy" tone="plain">
      <div className="grid gap-8 rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-10 lg:grid-cols-[0.95fr_1.05fr] dark:border-white/10 dark:bg-[#191b21]">
        <PrivacySummaryColumn copy={copy} />
        <PrivacyCardsGrid cards={copy.cards} />
      </div>
    </SectionShell>
  );
}

/** Left summary column highlighting local-first isolation and AES-256-GCM encryption. */
function PrivacySummaryColumn({ copy }: { copy: SiteLocaleCopy["privacy"] }) {
  return (
    <div>
      <p className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
        {copy.eyebrow}
      </p>
      <h2 className="mt-2.5 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl dark:text-white">
        {copy.title}
      </h2>
      <p className="mt-3 text-base leading-7 text-slate-600 dark:text-slate-300">
        {copy.desc}
      </p>

      <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
        <p className="flex items-center gap-2 text-xs font-black text-emerald-800 dark:text-emerald-300">
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{copy.encryptionBadge}</span>
        </p>
        <p className="mt-1.5 text-xs leading-5 text-emerald-700 dark:text-emerald-200">
          {copy.encryptionDesc}
        </p>
      </div>
    </div>
  );
}

/** Right 2x2 grid of privacy & permission guarantee cards. */
function PrivacyCardsGrid({
  cards,
}: {
  cards: SiteLocaleCopy["privacy"]["cards"];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {cards.map((card, index) => {
        const Icon = CARD_ICONS[index] ?? ShieldCheck;
        return (
          <div
            key={card.title}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#111318]"
          >
            <Icon
              className="h-6 w-6 text-blue-600 dark:text-blue-400"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-black text-slate-950 dark:text-white">
              {card.title}
            </p>
            <p className="mt-1.5 text-xs leading-5 text-slate-600 dark:text-slate-300">
              {card.desc}
            </p>
          </div>
        );
      })}
    </div>
  );
}
