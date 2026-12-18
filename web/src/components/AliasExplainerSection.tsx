import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Filter, Inbox, Mail } from "lucide-react";
import type { SiteLocaleCopy } from "../data/siteCopy";
import { SectionShell } from "./SectionShell";

interface AliasExplainerSectionProps {
  copy: SiteLocaleCopy["explainer"];
}

/** Interactive 4-stage lifecycle explainer showing how Gmail aliases route and isolate mail. */
export function AliasExplainerSection({ copy }: AliasExplainerSectionProps) {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <SectionShell tone="plain">
      <div className="grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr]">
        <ExplainerStepsColumn
          copy={copy}
          activeStep={activeStep}
          onSelect={setActiveStep}
        />
        <ExplainerRoutingCard copy={copy} activeStep={activeStep} />
      </div>
    </SectionShell>
  );
}

/** Left column showing explainer heading and interactive step list. */
function ExplainerStepsColumn({
  copy,
  activeStep,
  onSelect,
}: {
  copy: SiteLocaleCopy["explainer"];
  activeStep: number;
  onSelect: (index: number) => void;
}) {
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

      <div className="mt-6 space-y-2.5">
        {copy.steps.map((step, index) => (
          <ExplainerStepButton
            key={step.title}
            step={step}
            active={activeStep === index}
            onSelect={() => onSelect(index)}
          />
        ))}
      </div>
    </div>
  );
}

/** Selectable step card explaining each phase of an alias's lifecycle. */
function ExplainerStepButton({
  step,
  active,
  onSelect,
}: {
  step: SiteLocaleCopy["explainer"]["steps"][number];
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-2xl border p-4 text-left transition ${
        active
          ? "border-blue-500 bg-blue-50/70 shadow-sm dark:border-blue-400/60 dark:bg-blue-500/10"
          : "border-slate-200 bg-slate-50/80 hover:border-slate-300 dark:border-white/10 dark:bg-[#191b21] dark:hover:border-white/20"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-extrabold text-slate-950 dark:text-white">
          {step.title}
        </p>
        <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-blue-600 shadow-sm dark:bg-[#20232b] dark:text-blue-400">
          {step.chip}
        </span>
      </div>
      <p className="mt-1.5 text-xs leading-5 text-slate-600 dark:text-slate-300">
        {step.desc}
      </p>
    </button>
  );
}

/** Visual routing flow card demonstrating inbox delivery and Gmail filtering. */
function ExplainerRoutingCard({
  copy,
  activeStep,
}: {
  copy: SiteLocaleCopy["explainer"];
  activeStep: number;
}) {
  const sampleAliases = [
    "david@gmail.com",
    "david+shopping@gmail.com",
    "david+shopping@gmail.com",
    "david+encrypted@gmail.com",
  ];
  const highlightedAlias = sampleAliases[activeStep] ?? sampleAliases[1];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.4 }}
      className="space-y-4 rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-sm sm:p-8 dark:border-white/10 dark:bg-[#191b21]"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#20232b]">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {copy.aliasLabel}
        </p>
        <p className="mt-2 flex items-center gap-2 font-mono text-sm font-bold text-blue-600 dark:text-blue-400">
          <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{highlightedAlias}</span>
        </p>
      </div>

      <div className="flex items-center justify-center py-1">
        <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300">
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.inboxLabel}</span>
        </span>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 text-white dark:border-white/15 dark:bg-[#111318]">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {copy.baseLabel}
        </p>
        <p className="mt-2 flex items-center gap-2 font-mono text-sm font-bold">
          <Inbox className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span>david@gmail.com</span>
        </p>
      </div>

      <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
        <Filter className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate font-mono">{copy.filterChip}</span>
      </p>
    </motion.div>
  );
}
