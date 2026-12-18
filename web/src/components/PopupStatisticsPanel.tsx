import { ArrowLeft, BarChart3, Flame, Globe } from "lucide-react";
import type { AliasStatus, Locale } from "../data/siteCopy";

export interface MockHistoryEntry {
  email: string;
  tag: string;
  website: string;
  status: AliasStatus;
  useCount: number;
  favorite: boolean;
}

interface PopupStatisticsPanelProps {
  locale: Locale;
  isDark: boolean;
  history: MockHistoryEntry[];
  onClose: () => void;
}

/** Slide-over statistics panel showing metrics and Website Insights inside the simulator. */
export function PopupStatisticsPanel({
  locale,
  isDark,
  history,
  onClose,
}: PopupStatisticsPanelProps) {
  const isVi = locale === "vi";
  const surface = isDark
    ? "bg-[#111318] text-slate-100"
    : "bg-slate-50 text-slate-950";
  const card = isDark
    ? "border-white/10 bg-[#191b21]"
    : "border-slate-200 bg-white";
  const muted = isDark ? "text-slate-400" : "text-slate-500";

  const totalUses = history.reduce((acc, item) => acc + item.useCount, 0);
  const burnedCount = history.filter((item) => item.status === "burned").length;
  const siteCounts = history.reduce<Record<string, number>>((acc, item) => {
    acc[item.website] = (acc[item.website] || 0) + item.useCount;
    return acc;
  }, {});
  const topSites = Object.entries(siteCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div className={`absolute inset-0 z-20 flex flex-col ${surface}`}>
      <div
        className={`flex items-center gap-2 border-b px-3.5 py-2.5 ${card}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={isVi ? "Quay lại" : "Back"}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl hover:bg-blue-500/10"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <BarChart3 className="h-4 w-4 text-blue-500" aria-hidden="true" />
        <span className="text-xs font-extrabold">
          {isVi ? "Thống kê & Website Insights" : "Statistics & Insights"}
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
        <StatsKpiGrid
          isVi={isVi}
          card={card}
          muted={muted}
          savedCount={history.length}
          totalUses={totalUses}
          burnedCount={burnedCount}
        />
        <TopWebsitesCard isVi={isVi} card={card} topSites={topSites} />
      </div>
    </div>
  );
}

/** 3-column summary counters for saved aliases, cumulative uses, and burned count. */
function StatsKpiGrid({
  isVi,
  card,
  muted,
  savedCount,
  totalUses,
  burnedCount,
}: {
  isVi: boolean;
  card: string;
  muted: string;
  savedCount: number;
  totalUses: number;
  burnedCount: number;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <div className={`rounded-xl border p-2.5 ${card}`}>
        <p className="text-base font-black">{savedCount}</p>
        <p className={`text-[10px] font-semibold ${muted}`}>
          {isVi ? "Alias đã lưu" : "Saved aliases"}
        </p>
      </div>
      <div className={`rounded-xl border p-2.5 ${card}`}>
        <p className="text-base font-black">{totalUses}</p>
        <p className={`text-[10px] font-semibold ${muted}`}>
          {isVi ? "Tổng lượt dùng" : "Total uses"}
        </p>
      </div>
      <div className={`rounded-xl border p-2.5 ${card}`}>
        <p className="flex items-center gap-1 text-base font-black text-rose-500">
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{burnedCount}</span>
        </p>
        <p className={`text-[10px] font-semibold ${muted}`}>Burned</p>
      </div>
    </div>
  );
}

/** Card listing the top domains ordered by alias reuse count. */
function TopWebsitesCard({
  isVi,
  card,
  topSites,
}: {
  isVi: boolean;
  card: string;
  topSites: Array<[string, number]>;
}) {
  return (
    <div className={`space-y-2 rounded-2xl border p-3 ${card}`}>
      <p className="flex items-center gap-1.5 text-xs font-extrabold">
        <Globe className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
        <span>{isVi ? "Website dùng nhiều nhất" : "Top Websites"}</span>
      </p>
      <div className="space-y-2">
        {topSites.map(([site, uses]) => (
          <div
            key={site}
            className="flex items-center justify-between text-xs"
          >
            <span className="font-mono text-[11px] font-semibold">{site}</span>
            <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-500">
              ×{uses}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
