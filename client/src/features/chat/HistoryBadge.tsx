import type { Badge } from "../../api/types";
import { MONTHS, delayTone } from "../../lib/format";

/** "Based on previous patterns, this train has been delayed on average X." */
export function HistoryBadge({ badge }: { badge: Badge }) {
  return (
    <div className="flex items-start gap-3.5 rounded-3xl border border-[#C7DCFD] bg-gradient-to-r from-[#ECF4FF] to-[#F7FAFF] px-4 py-3.5 shadow-[0_6px_20px_rgba(29,99,220,0.06)]">
      <span
        aria-hidden
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-[#1D63DC] text-white shadow-sm"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-4 w-4">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <div className="min-w-0 space-y-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D63DC]">Based on previous patterns</p>
        <p className="text-sm text-[#0F2547]">
          At <span className="font-semibold">{badge.station_name}</span> this train has been{" "}
          <span className={`font-bold ${delayTone(badge.mean)}`}>{Math.round(badge.mean)} min late on average</span>{" "}
          over the last {badge.window_days} days.
        </p>
        <div className="flex flex-wrap gap-1.5 pt-0.5 text-[11px] font-medium text-[#385482]">
          <span className="rounded-full bg-white px-2.5 py-0.5 ring-1 ring-[#D4E3FC]">
            Median {Math.round(badge.median)} min
          </span>
          <span className="rounded-full bg-white px-2.5 py-0.5 ring-1 ring-[#D4E3FC]">
            Bad day (p90) {Math.round(badge.p90)} min
          </span>
          <span className="rounded-full bg-white px-2.5 py-0.5 ring-1 ring-[#D4E3FC]">
            On time {Math.round(badge.on_time_pct)}% ({badge.n} runs)
          </span>
          {badge.month && badge.month_mean !== null && (
            <span className="rounded-full bg-white px-2.5 py-0.5 ring-1 ring-[#D4E3FC]">
              Every {MONTHS[badge.month - 1]}: {Math.round(badge.month_mean)} min
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
