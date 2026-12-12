import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import type { ChatContext, ChatResult } from "../../api/types";
import { Button, ErrorText, inputClass, Notice, Panel, Spinner } from "../../components/ui";
import { useAsk, useChatExamples, useNetwork } from "../../hooks/queries";
import { monthList } from "../../lib/format";
import { LiveBoard } from "../live/LiveBoard";
import { HistoryBadge } from "./HistoryBadge";
import { StatusCard } from "./StatusCard";

type Turn = { id: number; role: "user"; text: string } | { id: number; role: "bot"; result: ChatResult };
type HeroMode = "all" | "status" | "patterns";

const HERO_MODES: { id: HeroMode; label: string; hint: string }[] = [
  { id: "all", label: "All queries", hint: "e.g. 22448 ka status kya hai?" },
  { id: "status", label: "Live status", hint: "e.g. 13427 Patna kab pahunchegi?" },
  { id: "patterns", label: "Delay patterns", hint: "e.g. which stations cause the most delay in January?" },
];

function HotspotMini({ result }: { result: ChatResult }) {
  if (result.hotspots.length === 0) return null;
  const max = Math.max(...result.hotspots.map((s) => s.added_mean), 1);
  return (
    <div className="rounded-3xl border border-[#D4E3FC] bg-white p-4 shadow-[0_8px_24px_rgba(11,59,140,0.06)]">
      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-[#0B3B8C]">
        Delay added approaching each station · {monthList(result.hotspot_months)}
      </p>
      <ul className="space-y-2">
        {result.hotspots.map((s) => (
          <li key={s.code} className="grid grid-cols-[118px_minmax(0,1fr)_68px] items-center gap-2.5 text-xs">
            <span className="truncate font-semibold text-[#0F2547]" title={s.name}>
              {s.code} <span className="font-normal text-[#5A76A5]">{s.name}</span>
            </span>
            <span className="h-2.5 overflow-hidden rounded-full bg-[#E8F1FF]">
              <span
                className="block h-2.5 rounded-full bg-gradient-to-r from-[#2589F6] to-orange-500"
                style={{ width: `${(s.added_mean / max) * 100}%` }}
              />
            </span>
            <span className="text-right font-semibold tabular-nums text-[#0B3B8C]">{s.added_mean.toFixed(1)} min</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BotTurn({
  result,
  stopsFor,
  onOption,
  disabled,
}: {
  result: ChatResult;
  stopsFor: (number: string) => string[];
  onOption: (value: string) => void;
  disabled: boolean;
}) {
  const facts = Object.values(result.facts);
  return (
    <div className="max-w-[740px] space-y-3">
      <div className="rounded-3xl rounded-tl-md border border-[#D4E3FC] bg-white px-5 py-3.5 shadow-[0_6px_20px_rgba(11,59,140,0.05)]">
        <p className="text-[15px] leading-relaxed text-[#0F2547]">{result.answer}</p>
        {result.clarify && result.clarify.options.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {result.clarify.options.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={disabled}
                onClick={() => onOption(option.value)}
                className="rounded-full border border-[#BBD5FC] bg-[#EEF5FF] px-3.5 py-1.5 text-xs font-semibold text-[#0B3B8C] transition-colors hover:bg-[#1D63DC] hover:text-white disabled:opacity-50"
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {result.status && <StatusCard status={result.status} stops={stopsFor(result.status.train_no)} highlight={result.station} />}
      {result.badge && <HistoryBadge badge={result.badge} />}
      <HotspotMini result={result} />
      {result.dropped_claims.length > 0 && (
        <Notice>
          {result.dropped_claims.length} sentence(s) from the model were removed because they cited numbers that were not computed.
        </Notice>
      )}
      {facts.length > 0 && (
        <details className="rounded-2xl border border-[#DCE8FD] bg-white/80 px-4 py-2 text-xs">
          <summary className="cursor-pointer font-semibold text-[#1D63DC] hover:text-[#0B3B8C]">
            {facts.length} facts behind this answer · intent: {result.intent.kind}
            {result.intent.language === "hinglish" ? " (Hinglish)" : ""}
          </summary>
          <dl className="mt-2.5 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 rounded-xl bg-[#F4F8FF] p-3 font-mono text-[11px]">
            {facts.map((f) => (
              <div key={f.id} className="contents">
                <dt className="truncate text-[#5A76A5]" title={f.label}>
                  {f.id}
                </dt>
                <dd className="text-right font-semibold text-[#0F2547]">
                  {String(f.value)}
                  {f.unit ? ` ${f.unit}` : ""}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}

/** Ask about a train in English or Hinglish. The model reads the question; code finds the answer. */
export function ChatPanel() {
  const [text, setText] = useState("");
  const [heroMode, setHeroMode] = useState<HeroMode>("all");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [context, setContext] = useState<ChatContext | null>(null);
  const ask = useAsk();
  const examples = useChatExamples();
  const network = useNetwork();
  const endRef = useRef<HTMLDivElement>(null);

  const stopsByTrain = useMemo(
    () => Object.fromEntries((network.data?.trains ?? []).map((t) => [t.number, t.stops.map((s) => s.station)])),
    [network.data],
  );

  useEffect(() => {
    if (turns.length > 0) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length, ask.isPending]);

  // Deep link: /?q=22448%20ka%20status asks on load (handy for sharing a question).
  // Scheduled and cancelled on cleanup, so a StrictMode remount sends it exactly once.
  useEffect(() => {
    const question = new URLSearchParams(window.location.search).get("q");
    if (!question) return;
    const timer = window.setTimeout(() => send(question, true), 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = (message: string, fresh = false) => {
    const trimmed = message.trim();
    if (!trimmed || ask.isPending) return;
    const id = Date.now();
    setTurns((previous) => [...previous, { id, role: "user", text: trimmed }]);
    setText("");
    ask.mutate(
      { message: trimmed, context: fresh ? null : context },
      {
        onSuccess: (result) => {
          setTurns((previous) => [...previous, { id: id + 1, role: "bot", result }]);
          setContext(result.context);
        },
      },
    );
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    send(text);
  };

  const activeHint = HERO_MODES.find((m) => m.id === heroMode)?.hint ?? "e.g. 13427 Patna kab pahunchegi?";
  const exampleList = useMemo(() => examples.data ?? [], [examples.data]);
  const filteredExamples = useMemo(() => {
    if (heroMode === "patterns") {
      const subset = exampleList.filter((q) => /january|monsoon|station|delay|late/i.test(q));
      return subset.length > 0 ? subset : exampleList;
    }
    if (heroMode === "status") {
      const subset = exampleList.filter((q) => /\d{5}|status|kab|where|late/i.test(q));
      return subset.length > 0 ? subset : exampleList;
    }
    return exampleList;
  }, [exampleList, heroMode]);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_370px]">
      <section className="flex min-h-[580px] min-w-0 flex-col overflow-hidden rounded-3xl border border-[#D4E3FC] bg-[#F6F9FF]/95 shadow-[0_14px_38px_rgba(11,59,140,0.08)] backdrop-blur-sm">
        <div className="flex-1 space-y-4 p-4 sm:p-6">
          {turns.length === 0 ? (
            /* Vibrant electric-blue travel hero card inspired by the reference design */
            <div className="space-y-5">
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2B8EF8] via-[#207CEB] to-[#1362D6] p-6 text-white shadow-[0_16px_38px_rgba(22,111,224,0.3)] sm:p-7">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/15 blur-2xl"
                />
                <div className="relative space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-blue-100">Instant Rail Assistant</p>
                      <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-[26px]">
                        Track your Train Delay
                      </h2>
                    </div>
                    <div className="inline-flex rounded-full bg-[#0F4EB5]/65 p-1 backdrop-blur-sm">
                      {HERO_MODES.map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setHeroMode(mode.id)}
                          className={`rounded-full px-3 py-1 text-xs font-bold transition-all ${
                            heroMode === mode.id
                              ? "bg-white text-[#0B3B8C] shadow-sm"
                              : "text-blue-100 hover:text-white"
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="max-w-xl text-sm leading-relaxed text-blue-50/95">
                    Ask in plain English or Hinglish. Get live position, a <span className="font-bold text-white">p50 to p90</span>{" "}
                    arrival forecast, and historical punctuality computed from a year of running data.
                  </p>

                  <form onSubmit={onSubmit} className="space-y-3">
                    <div className="flex flex-col gap-2.5 rounded-2xl bg-white/15 p-2 ring-1 ring-white/25 backdrop-blur-sm sm:flex-row">
                      <input
                        className="w-full min-w-0 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-[#0F2547] placeholder:text-[#7A94BD] focus:outline-none focus:ring-2 focus:ring-white"
                        placeholder={activeHint}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        aria-label="Message"
                      />
                      <Button type="submit" variant="cta" className="shrink-0 px-6 py-2.5" disabled={ask.isPending || !text.trim()}>
                        Ask Agent
                      </Button>
                    </div>
                  </form>

                  {filteredExamples.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-blue-100/90">Popular queries</p>
                      <div className="flex flex-wrap gap-2">
                        {filteredExamples.slice(0, 4).map((example) => (
                          <button
                            key={example}
                            type="button"
                            disabled={ask.isPending}
                            onClick={() => send(example, true)}
                            className="rounded-full border border-white/30 bg-white/15 px-3.5 py-1.5 text-left text-xs font-semibold text-white backdrop-blur-sm transition-all hover:bg-white hover:text-[#0B3B8C] disabled:opacity-50"
                          >
                            {example}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#DCE8FD] bg-white p-4">
                  <p className="text-xs font-bold text-[#0B3B8C]">1. Live Position</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A76A5]">
                    Real-time simulated feed tracking every corridor stop and current delay.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#DCE8FD] bg-white p-4">
                  <p className="text-xs font-bold text-[#0B3B8C]">2. p50–p90 Forecast</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A76A5]">
                    Quantile arrival bands showing likely and late-case times ahead.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#DCE8FD] bg-white p-4">
                  <p className="text-xs font-bold text-[#0B3B8C]">3. Zero Guessing</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A76A5]">
                    Every figure is computed in Python and verified against cited facts.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between border-b border-[#E1ECFD] pb-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4C6A99]">Conversation</p>
              <button
                type="button"
                onClick={() => {
                  setTurns([]);
                  setContext(null);
                }}
                className="rounded-full border border-[#CFE0FC] bg-white px-3 py-1 text-xs font-semibold text-[#0B3B8C] hover:bg-[#EEF5FF]"
              >
                New search
              </button>
            </div>
          )}

          {turns.map((turn) =>
            turn.role === "user" ? (
              <div key={turn.id} className="flex justify-end">
                <p className="max-w-[82%] rounded-3xl rounded-tr-md bg-gradient-to-br from-[#0B3B8C] to-[#1755B8] px-4.5 py-2.5 text-sm font-medium text-white shadow-sm">
                  {turn.text}
                </p>
              </div>
            ) : (
              <BotTurn
                key={turn.id}
                result={turn.result}
                stopsFor={(number) => stopsByTrain[number] ?? []}
                onOption={(value) => send(value)}
                disabled={ask.isPending}
              />
            ),
          )}

          {ask.isPending && (
            <p className="inline-flex items-center gap-2 rounded-full border border-[#CFE0FC] bg-white px-4 py-2 text-xs font-semibold text-[#0B3B8C] shadow-sm">
              <Spinner /> Checking the live feed &amp; delay history…
            </p>
          )}
          <ErrorText error={ask.error} />
          <div ref={endRef} />
        </div>

        {turns.length > 0 && (
          <form
            onSubmit={onSubmit}
            className="sticky bottom-0 flex gap-2.5 border-t border-[#DCE8FD] bg-white/95 p-3.5 backdrop-blur-sm"
          >
            <input
              className={inputClass}
              placeholder="Ask another train question (English or Hinglish)…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Message"
            />
            <Button type="submit" variant="primary" className="shrink-0 px-5" disabled={ask.isPending || !text.trim()}>
              Send
            </Button>
          </form>
        )}
      </section>

      <aside className="min-w-0 space-y-5 lg:sticky lg:top-5">
        <Panel title="Try these questions">
          <ul className="space-y-2">
            {exampleList.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[#E4EEFE] bg-[#F8FBFF] px-3.5 py-2 text-left text-xs font-semibold text-[#0B3B8C] transition-all hover:border-[#2589F6] hover:bg-[#EAF2FF] disabled:opacity-50"
                  disabled={ask.isPending}
                  onClick={() => send(example, true)}
                >
                  <span>{example}</span>
                  <span className="shrink-0 text-[#2589F6]" aria-hidden>
                    →
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <LiveBoard onPick={(number) => send(`Where is ${number}?`, true)} />
      </aside>
    </div>
  );
}
