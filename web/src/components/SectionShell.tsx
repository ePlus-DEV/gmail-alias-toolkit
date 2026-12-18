import type React from "react";

interface SectionShellProps {
  id?: string;
  tone?: "plain" | "tinted" | "dark";
  maxWidth?: "7xl" | "4xl";
  children: React.ReactNode;
}

const TONE_CLASSES = {
  plain:
    "border-b border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#111318]",
  tinted:
    "border-b border-slate-200/80 bg-slate-50/80 dark:border-white/10 dark:bg-[#191b21]/40",
  dark: "bg-slate-950 text-white",
} as const;

/** Shared responsive page section wrapper ensuring consistent spacing and shallow JSX trees. */
export function SectionShell({
  id,
  tone = "plain",
  maxWidth = "7xl",
  children,
}: SectionShellProps) {
  const widthClass = maxWidth === "4xl" ? "max-w-4xl" : "max-w-7xl";
  return (
    <section id={id} className={`${TONE_CLASSES[tone]} py-16 sm:py-20`}>
      <div className={`mx-auto ${widthClass} px-4 sm:px-6`}>{children}</div>
    </section>
  );
}
