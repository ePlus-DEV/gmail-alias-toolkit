import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import type { FaqItem, SiteLocaleCopy } from "../data/siteCopy";
import { SectionShell } from "./SectionShell";

interface FaqSectionProps {
  copy: SiteLocaleCopy["faq"];
}

/** Accessible FAQ accordion addressing deliverability, lifecycle rules, backups, and Shadow DOM. */
export function FaqSection({ copy }: FaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(
    copy.items[0]?.id ?? null,
  );

  return (
    <SectionShell id="faq" tone="tinted" maxWidth="4xl">
      <div className="text-center">
        <p className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.eyebrow}</span>
        </p>
        <h2 className="mt-2.5 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          {copy.title}
        </h2>
        <p className="mt-2.5 text-base text-slate-600 dark:text-slate-300">
          {copy.desc}
        </p>
      </div>

      <div className="mt-8 space-y-3">
        {copy.items.map((item) => (
          <FaqAccordionRow
            key={item.id}
            item={item}
            expanded={openId === item.id}
            onToggle={() => setOpenId(openId === item.id ? null : item.id)}
          />
        ))}
      </div>
    </SectionShell>
  );
}

/** Individual expandable FAQ accordion item with ARIA expanded state. */
function FaqAccordionRow({
  item,
  expanded,
  onToggle,
}: {
  item: FaqItem;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#111318]">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 p-4 text-left sm:p-5"
      >
        <span className="text-sm font-extrabold text-slate-950 sm:text-base dark:text-white">
          {item.question}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
            expanded ? "rotate-180 text-blue-600" : ""
          }`}
          aria-hidden="true"
        />
      </button>
      {expanded && (
        <p className="border-t border-slate-100 px-4 pb-4 pt-3 text-sm leading-6 text-slate-600 sm:px-5 sm:pb-5 dark:border-white/5 dark:text-slate-300">
          {item.answer}
        </p>
      )}
    </div>
  );
}
