import { Badge, Spinner } from "../../components/ui";
import { useHealth } from "../../hooks/queries";
import { dayMonth, hhmm } from "../../lib/format";

/** Which model answers, the live feed's clock, and whether the models are still building. */
export function HealthBadge() {
  const health = useHealth();
  if (health.error) {
    return <Badge className="border border-red-300/40 bg-red-500/20 text-red-100">API unreachable</Badge>;
  }
  if (!health.data) return null;
  const { llm_provider, model, analytics, live } = health.data;
  const demo = llm_provider === "fake";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {analytics.state === "building" && (
        <Badge className="gap-1.5 border border-sky-300/30 bg-sky-400/20 text-sky-100">
          <Spinner className="h-3 w-3" /> Training on the history
        </Badge>
      )}
      {analytics.state === "failed" && (
        <Badge className="border border-red-300/40 bg-red-500/20 text-red-100">Analytics failed</Badge>
      )}
      <Badge className="gap-1.5 border border-white/20 bg-white/10 text-blue-50 backdrop-blur-sm">
        <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" aria-hidden />
        {live.source === "simulated" ? `Simulated feed · ${live.speed}x` : `Live: ${live.source}`} · {hhmm(live.clock)}{" "}
        {dayMonth(live.clock)}
      </Badge>
      <Badge
        className={
          demo
            ? "border border-amber-300/35 bg-amber-300/15 text-amber-100"
            : "border border-white/20 bg-white/10 text-blue-50"
        }
      >
        {demo ? "Demo mode (no API key)" : model}
      </Badge>
    </div>
  );
}
