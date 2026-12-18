import { useEffect, useRef, useState } from "react";
import { Check, Copy, Sparkles } from "lucide-react";
import { TRICK_IDS, type SiteLocaleCopy, type TrickId } from "../data/siteCopy";
import { SectionShell } from "./SectionShell";

interface TricksSectionProps {
  copy: SiteLocaleCopy["tricks"];
}

/** Computes live Gmail trick examples from any sanitized user-entered local-part. */
function buildTrickCandidates(rawUsername: string, trickId: TrickId): string[] {
  const clean =
    rawUsername
      .split("@")[0]
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9.]/g, "") || "david";
  const nodots = clean.replace(/\./g, "") || "david";
  const dotA = nodots.length > 1 ? `${nodots[0]}.${nodots.slice(1)}` : nodots;
  const dotB =
    nodots.length > 2 ? `${nodots.slice(0, 2)}.${nodots.slice(2)}` : dotA;
  const dotC =
    nodots.length > 3
      ? `${nodots[0]}.${nodots.slice(1, 3)}.${nodots.slice(3)}`
      : dotB;

  const builders: Record<TrickId, string[]> = {
    dot: [
      `${dotA}@gmail.com`,
      `${dotB}@gmail.com`,
      `${dotC}@gmail.com`,
      `${dotA}+shop@gmail.com`,
    ],
    plus: [
      `${nodots}+shop@gmail.com`,
      `${nodots}+work@gmail.com`,
      `${nodots}+newsletter@gmail.com`,
      `${nodots}+finance@gmail.com`,
    ],
    googlemail: [
      `${clean}@googlemail.com`,
      `${dotA}@googlemail.com`,
      `${nodots}+shop@googlemail.com`,
      `${dotB}+promo@googlemail.com`,
    ],
    nodots: [
      `${nodots}@gmail.com`,
      `${nodots}@googlemail.com`,
      `${nodots}+alerts@gmail.com`,
      `${nodots}+dev@gmail.com`,
    ],
    dotplus: [
      `${dotA}+shop@gmail.com`,
      `${dotB}+work@gmail.com`,
      `${dotC}+testing@gmail.com`,
      `${dotA}+billing@gmail.com`,
    ],
    combo: [
      `${dotA}+shop@gmail.com`,
      `${dotB}@googlemail.com`,
      `${nodots}+newsletter@gmail.com`,
      `${dotC}+security@googlemail.com`,
    ],
  };

  return builders[trickId];
}

/** Interactive Gmail Tricks playground supporting custom username previews and timer-safe copying. */
export function TricksSection({ copy }: TricksSectionProps) {
  const [selectedTrick, setSelectedTrick] = useState<TrickId>("plus");
  const [username, setUsername] = useState("david.nguyen");
  const [copiedAlias, setCopiedAlias] = useState("");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const candidates = buildTrickCandidates(username, selectedTrick);

  /** Copies the selected trick alias and resets feedback safely on unmount/re-click. */
  const handleCopy = (alias: string) => {
    navigator.clipboard?.writeText(alias).catch(() => undefined);
    setCopiedAlias(alias);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopiedAlias(""), 1600);
  };

  return (
    <SectionShell tone="tinted">
      <div className="grid items-start gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <TricksControlColumn
          copy={copy}
          username={username}
          onChangeUsername={setUsername}
        />
        <TricksOutputColumn
          copy={copy}
          selectedTrick={selectedTrick}
          onSelectTrick={setSelectedTrick}
          candidates={candidates}
          copiedAlias={copiedAlias}
          onCopy={handleCopy}
        />
      </div>
    </SectionShell>
  );
}

/** Left column holding the heading and editable Gmail username input. */
function TricksControlColumn({
  copy,
  username,
  onChangeUsername,
}: {
  copy: SiteLocaleCopy["tricks"];
  username: string;
  onChangeUsername: (value: string) => void;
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

      <div className="mt-6">
        <label
          htmlFor="trick-username"
          className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300"
        >
          {copy.usernameLabel}
        </label>
        <div className="flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white dark:border-white/15 dark:bg-[#191b21]">
          <input
            id="trick-username"
            type="text"
            value={username}
            onChange={(e) => onChangeUsername(e.target.value)}
            placeholder={copy.usernamePlaceholder}
            className="h-10 min-w-0 flex-1 bg-transparent px-3 font-mono text-sm text-slate-950 focus:outline-none dark:text-white"
          />
          <span className="border-l border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-bold text-slate-500 dark:border-white/10 dark:bg-[#20232b] dark:text-slate-300">
            @gmail.com
          </span>
        </div>
      </div>
    </div>
  );
}

/** Right column displaying trick selector cards and live generated variations. */
function TricksOutputColumn({
  copy,
  selectedTrick,
  onSelectTrick,
  candidates,
  copiedAlias,
  onCopy,
}: {
  copy: SiteLocaleCopy["tricks"];
  selectedTrick: TrickId;
  onSelectTrick: (id: TrickId) => void;
  candidates: string[];
  copiedAlias: string;
  onCopy: (alias: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {TRICK_IDS.map((trickId) => {
          const active = selectedTrick === trickId;
          const info = copy.labels[trickId];
          return (
            <button
              key={trickId}
              type="button"
              onClick={() => onSelectTrick(trickId)}
              aria-pressed={active}
              className={`rounded-2xl border p-3 text-left transition ${
                active
                  ? "border-blue-500 bg-blue-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-900 hover:border-blue-300 dark:border-white/10 dark:bg-[#191b21] dark:text-slate-100"
              }`}
            >
              <p className="text-xs font-black">{info.title}</p>
              <p
                className={`mt-1 text-[11px] leading-4 ${
                  active
                    ? "text-blue-100"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {info.desc}
              </p>
            </button>
          );
        })}
      </div>

      <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#191b21]">
        {candidates.map((alias) => (
          <TrickCandidateRow
            key={alias}
            alias={alias}
            copied={copiedAlias === alias}
            copyLabel={copy.copy}
            copiedLabel={copy.copied}
            onCopy={() => onCopy(alias)}
          />
        ))}
      </div>
    </div>
  );
}

/** Single copyable trick alias output row. */
function TrickCandidateRow({
  alias,
  copied,
  copyLabel,
  copiedLabel,
  onCopy,
}: {
  alias: string;
  copied: boolean;
  copyLabel: string;
  copiedLabel: string;
  onCopy: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-white/10 dark:bg-[#20232b]">
      <span className="flex min-w-0 items-center gap-2 font-mono text-xs font-semibold text-slate-900 sm:text-sm dark:text-white">
        <Sparkles
          className="h-3.5 w-3.5 shrink-0 text-blue-500"
          aria-hidden="true"
        />
        <span className="truncate">{alias}</span>
      </span>
      <button
        type="button"
        onClick={onCopy}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-sm transition hover:text-blue-600 dark:bg-[#111318] dark:text-slate-200"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{copied ? copiedLabel : copyLabel}</span>
      </button>
    </div>
  );
}
