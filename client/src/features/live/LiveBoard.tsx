import { useMemo, useState } from "react";

import { Panel, Spinner } from "../../components/ui";
import { useBoard } from "../../hooks/queries";
import { delayChip, delayText, hhmm } from "../../lib/format";

type BoardFilter = "all" | "delayed" | "ontime";

/** Every train's state from the live feed, refreshed every few seconds. Click to ask about one. */
export function LiveBoard({ onPick }: { onPick: (number: string) => void }) {
  const board = useBoard();
  const [filter, setFilter] = useState<BoardFilter>("all");

  const items = useMemo(() => {
    const rows = board.data ?? [];
    if (filter === "delayed") return rows.filter((s) => s.state !== "not_started" && (s.delay_min ?? 0) > 15);
    if (filter === "ontime") return rows.filter((s) => s.state !== "not_started" && (s.delay_min ?? 0) <= 15);
    return rows;
  }, [board.data, filter]);

  return (
    <Panel
      title="Running now"
      actions={board.isFetching ? <Spinner className="h-3.5 w-3.5 text-[#1D63DC]" /> : null}
    >
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(
          [
            { id: "all", label: "All" },
            { id: "delayed", label: "Delayed >15m" },
            { id: "ontime", label: "On time" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition-all ${
              filter === tab.id
                ? "bg-[#0B3B8C] text-white shadow-sm"
                : "border border-[#D4E3FC] bg-[#F4F8FF] text-[#385482] hover:bg-[#E6F0FF]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl bg-[#F4F8FF] px-3.5 py-3 text-xs text-[#5A76A5]">No trains match this filter right now.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((s) => (
            <li key={s.train_no}>
              <button
                type="button"
                onClick={() => onPick(s.train_no)}
                className="group flex w-full items-center justify-between gap-2.5 rounded-2xl border border-[#DCE8FD] bg-[#F8FBFF] px-3.5 py-2.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#2589F6] hover:bg-gradient-to-r hover:from-[#2B8EF8] hover:to-[#176FE0] hover:shadow-[0_8px_20px_rgba(23,111,224,0.22)]"
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 truncate text-sm font-bold text-[#0B3B8C] group-hover:text-white">
                    <span>{s.train_no}</span>
                    <span className="truncate font-semibold text-[#385482] group-hover:text-blue-100">{s.name}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] font-medium text-[#5A76A5] group-hover:text-blue-100">
                    {s.from_station} → {s.to_station} ·{" "}
                    {s.state === "not_started"
                      ? `departs ${s.from_station} ${hhmm(s.scheduled_departure)}`
                      : `${s.state === "arrived" ? "arrived" : s.last_event === "arr" ? "at" : "left"} ${s.last_station} ${hhmm(s.last_event_at)}`}
                  </span>
                </span>
                {s.state === "not_started" ? (
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5A76A5] ring-1 ring-[#D4E3FC] group-hover:bg-white/20 group-hover:text-white group-hover:ring-white/30">
                    not started
                  </span>
                ) : (
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold group-hover:bg-white group-hover:text-[#0B3B8C] ${delayChip(s.delay_min)}`}
                  >
                    {delayText(s.delay_min)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
