import type { LiveStatus, StopForecast } from "../../api/types";
import { Badge } from "../../components/ui";
import { dayMonth, delayChip, delayText, delayTone, hhmm } from "../../lib/format";

const STATE_LABEL = { running: "Running", arrived: "Arrived", not_started: "Not started" } as const;
const STATE_TONE = {
  running: "bg-[#E6F1FF] text-[#1155CC] border border-[#C3DCFD]",
  arrived: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  not_started: "bg-slate-100 text-slate-600 border border-slate-200",
} as const;

/** Minutes between two IST timestamps. */
function gap(from: string, to: string): number {
  return (new Date(to).getTime() - new Date(from).getTime()) / 60000;
}

/** Scheduled time, then the likely (p50) to late-case (p90) window, on one small timeline. */
export function EtaBand({ item }: { item: StopForecast }) {
  const span = Math.max(gap(item.sched_arr, item.eta_p90), 20);
  const left = (minutes: number) => `${Math.max(0, Math.min(100, (minutes / span) * 100))}%`;
  const p50 = gap(item.sched_arr, item.eta_p50);
  const p90 = gap(item.sched_arr, item.eta_p90);
  return (
    <div className="space-y-1.5 rounded-2xl bg-[#F4F8FF] p-3 ring-1 ring-[#E1ECFD]">
      <div className="relative h-2.5 rounded-full bg-[#DCE9FE]">
        <div
          className="absolute top-0 h-2.5 rounded-full bg-gradient-to-r from-[#2589F6] to-amber-400"
          style={{ left: left(p50), width: `calc(${left(p90)} - ${left(p50)} + 6px)` }}
        />
        <div className="absolute -top-0.5 h-3.5 w-0.5 rounded-full bg-[#0B3B8C]" style={{ left: "0%" }} title="Scheduled" />
        <div
          className="absolute -top-1 h-4.5 w-1.5 rounded-full bg-[#0B3B8C] ring-2 ring-white"
          style={{ left: left(p50) }}
          title="Likely (p50)"
        />
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-[11px] text-[#4C6A99]">
        <span>
          Due <span className="font-semibold text-[#0F2547]">{hhmm(item.sched_arr)}</span>
        </span>
        <span>
          Likely <span className="font-bold text-[#0B3B8C]">{hhmm(item.eta_p50)}</span> · Late case{" "}
          <span className="font-bold text-[#0F2547]">{hhmm(item.eta_p90)}</span>
        </span>
      </div>
    </div>
  );
}

function RouteStrip({ status, stops }: { status: LiveStatus; stops: string[] }) {
  const current = status.last_station ? stops.indexOf(status.last_station) : -1;
  return (
    <ol className="flex items-start gap-0 overflow-x-auto pb-1 pt-0.5" aria-label="Route">
      {stops.map((code, index) => {
        const passed = index < current || (index === current && status.last_event === "dep");
        const here = index === current;
        return (
          <li key={code} className="flex min-w-10 flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              <span
                className={`h-0.5 flex-1 ${
                  index === 0 ? "bg-transparent" : passed || here ? "bg-[#1D63DC]" : "bg-[#D9E6FC]"
                }`}
              />
              <span
                className={`h-3 w-3 shrink-0 rounded-full border-2 transition-transform ${
                  here
                    ? "scale-110 border-[#0B3B8C] bg-[#38BDF8] ring-4 ring-[#2589F6]/25"
                    : passed
                      ? "border-[#1D63DC] bg-[#1D63DC]"
                      : "border-[#BBD3FA] bg-white"
                }`}
              />
              <span
                className={`h-0.5 flex-1 ${
                  index === stops.length - 1 ? "bg-transparent" : passed ? "bg-[#1D63DC]" : "bg-[#D9E6FC]"
                }`}
              />
            </div>
            <span
              className={`mt-1.5 text-[10px] tracking-tight ${
                here ? "font-extrabold text-[#0B3B8C]" : passed ? "font-semibold text-[#385482]" : "text-[#7A94BD]"
              }`}
            >
              {code}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Boarding-pass inspired live status card: where the train is, how late, and p50–p90 arrival forecast. */
export function StatusCard({ status, stops, highlight }: { status: LiveStatus; stops: string[]; highlight?: string | null }) {
  const next = status.forecasts[0];
  const target = highlight ? status.forecasts.find((f) => f.station === highlight) : undefined;
  return (
    <div className="overflow-hidden rounded-3xl border border-[#D4E3FC] bg-white shadow-[0_14px_34px_rgba(11,59,140,0.09)]">
      {/* Top ticket header */}
      <div className="bg-gradient-to-r from-[#F4F8FF] via-white to-[#F4F8FF] px-5 pt-4 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[#0B3B8C] px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-white">
              {status.train_no}
            </span>
            <p className="text-sm font-bold text-[#0F2547]">{status.name}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {status.unusual && <Badge className="bg-red-100 text-red-800">Unusual today</Badge>}
            <Badge className={STATE_TONE[status.state]}>{STATE_LABEL[status.state]}</Badge>
          </div>
        </div>

        {/* Route corridor banner: FROM --- train --- TO */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xl font-extrabold tracking-tight text-[#0B3B8C]">{status.from_station}</p>
            <p className="text-[11px] font-medium text-[#5A76A5]">Origin · {dayMonth(status.run_date)}</p>
          </div>

          <div className="flex flex-1 items-center gap-1.5 px-2">
            <span className="h-2 w-2 rounded-full bg-[#1D63DC]" />
            <span className="h-0 flex-1 border-t-2 border-dashed border-[#99BEF9]" />
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E8F1FF] text-[#1D63DC]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden>
                <rect x="4" y="3" width="16" height="14" rx="4" />
                <path d="M4 11h16" />
                <path d="m8 17-2 4m10-4 2 4" strokeLinecap="round" />
              </svg>
            </span>
            <span className="h-0 flex-1 border-t-2 border-dashed border-[#99BEF9]" />
            <span className="h-2 w-2 rounded-full bg-[#0B3B8C]" />
          </div>

          <div className="text-right">
            <p className="text-xl font-extrabold tracking-tight text-[#0B3B8C]">{status.to_station}</p>
            <p className="text-[11px] font-medium text-[#5A76A5]">Destination</p>
          </div>
        </div>

        {/* 3-column ticket metadata grid */}
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl bg-[#F4F8FF] p-3.5 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6481B0]">Current Delay</p>
            {status.state === "not_started" ? (
              <p className="mt-0.5 text-base font-bold text-[#0F2547]">Departs {hhmm(status.scheduled_departure)}</p>
            ) : (
              <p className={`mt-0.5 text-lg font-extrabold tracking-tight ${delayTone(status.delay_min)}`}>
                {delayText(status.delay_min)}
              </p>
            )}
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6481B0]">Last Reported</p>
            {status.state === "not_started" ? (
              <p className="mt-0.5 text-sm font-semibold text-[#385482]">Not departed yet</p>
            ) : (
              <p className="mt-0.5 text-sm font-bold text-[#0F2547]">
                {status.last_station_name}{" "}
                <span className="font-medium text-[#5A76A5]">
                  ({status.last_event === "arr" ? "arr" : "dep"} {hhmm(status.last_event_at)})
                </span>
              </p>
            )}
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6481B0]">
              {target ? `ETA ${target.station}` : next ? `Next: ${next.station}` : "Run Status"}
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#0B3B8C]">
              {target
                ? `${hhmm(target.eta_p50)} – ${hhmm(target.eta_p90)}`
                : next
                  ? `${hhmm(next.eta_p50)} – ${hhmm(next.eta_p90)}`
                  : "Completed"}
            </p>
          </div>
        </div>
      </div>

      {/* Perforated ticket divider */}
      <div className="px-4">
        <div className="ticket-divider" />
      </div>

      {/* Bottom section: alerts, route strip, ETA bands, all stops */}
      <div className="space-y-4 px-5 py-4">
        {status.unusual && status.usual_median !== null && (
          <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800">
            Far worse than usual here: this train is normally {Math.round(status.usual_median)} min late at{" "}
            {status.last_station} (bad day: {Math.round(status.usual_p90 ?? 0)} min).
          </p>
        )}

        {stops.length > 0 && <RouteStrip status={status} stops={stops} />}

        {next && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#4C6A99]">
              Next stop: <span className="font-bold text-[#0F2547]">{next.station_name}</span>
            </p>
            <EtaBand item={next} />
          </div>
        )}

        {target && target !== next && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#4C6A99]">
              Your station: <span className="font-bold text-[#0F2547]">{target.station_name}</span>
            </p>
            <EtaBand item={target} />
          </div>
        )}

        {status.forecasts.length > 1 && (
          <details className="group rounded-2xl border border-[#E2EDFD] bg-[#F8FBFF] px-3.5 py-2.5 text-xs">
            <summary className="cursor-pointer font-bold text-[#1D63DC] hover:text-[#0B3B8C]">
              All stops ahead (p50 to p90 forecast)
            </summary>
            <div className="mt-2.5 overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-[#5A76A5]">
                  <tr>
                    <th className="py-1.5 font-semibold">Station</th>
                    <th className="py-1.5 font-semibold">Due</th>
                    <th className="py-1.5 font-semibold">Likely</th>
                    <th className="py-1.5 font-semibold">Late case</th>
                    <th className="py-1.5 text-right font-semibold">Delay</th>
                  </tr>
                </thead>
                <tbody>
                  {status.forecasts.map((f) => (
                    <tr
                      key={f.seq}
                      className={`border-t border-[#E3EEFE] ${f.station === highlight ? "bg-amber-50/90 font-semibold" : ""}`}
                    >
                      <td className="py-1.5 text-[#0F2547]">{f.station_name}</td>
                      <td className="py-1.5 text-[#5A76A5]">
                        {hhmm(f.sched_arr)} <span className="text-[10px]">{dayMonth(f.sched_arr)}</span>
                      </td>
                      <td className="py-1.5 font-semibold text-[#0B3B8C]">{hhmm(f.eta_p50)}</td>
                      <td className="py-1.5 text-[#385482]">{hhmm(f.eta_p90)}</td>
                      <td className="py-1.5 text-right">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${delayChip(f.p50_delay)}`}>
                          {f.p50_delay}–{f.p90_delay} min
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}

        <p className="text-[11px] font-medium text-[#7A94BD]">
          Feed: {status.source} · clock {hhmm(status.clock)} {dayMonth(status.clock)}
        </p>
      </div>
    </div>
  );
}
