import { useState } from "react";

import { ChatPanel } from "./features/chat/ChatPanel";
import { HealthBadge } from "./features/health/HealthBadge";
import { PatternsPage } from "./features/patterns/PatternsPage";

type Tab = "chat" | "patterns";

function TrainIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
      <rect x="4" y="3" width="16" height="14" rx="4" />
      <path d="M4 11h16" />
      <path d="M12 3v8" />
      <circle cx="8" cy="14" r="1" fill="currentColor" stroke="none" />
      <circle cx="16" cy="14" r="1" fill="currentColor" stroke="none" />
      <path d="m8 17-2 4m10-4 2 4M7 19h10" strokeLinecap="round" />
    </svg>
  );
}

function ChartIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
      <path d="M3 3v18h18" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m7 15 4-4 4 3 5-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const TABS: { id: Tab; label: string; icon: "train" | "chart" }[] = [
  { id: "chat", label: "Where is my train?", icon: "train" },
  { id: "patterns", label: "Delay patterns", icon: "chart" },
];

export default function App() {
  const [tab, setTab] = useState<Tab>(() =>
    new URLSearchParams(window.location.search).get("tab") === "patterns" ? "patterns" : "chat",
  );

  return (
    <div className="flex min-h-full flex-col">
      <header className="relative overflow-hidden bg-gradient-to-br from-[#0B3B8C] via-[#09327A] to-[#062256] text-white shadow-[0_12px_36px_rgba(6,34,86,0.28)]">
        {/* Subtle decorative atmospheric glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#2589F6]/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-16 bottom-0 h-44 w-44 rounded-full bg-[#38BDF8]/15 blur-2xl"
        />

        <div className="relative mx-auto max-w-[1400px] px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm">
                <TrainIcon className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">Rail Delay Agent</h1>
                  <span className="hidden rounded-full bg-[#2589F6] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white sm:inline-block">
                    Live Forecast
                  </span>
                </div>
                <p className="truncate text-xs text-blue-100/80 sm:text-[13px]">
                  Live running status + a year of history → where and when trains lose time → an answer you can trust
                </p>
              </div>
            </div>

            <HealthBadge />
          </div>

          {/* Floating white pill switcher inspired by the reference nav bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <nav
              className="inline-flex items-center gap-1 rounded-full bg-white p-1 shadow-[0_8px_24px_rgba(6,34,86,0.28)]"
              aria-label="Views"
            >
              {TABS.map(({ id, label, icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                      active
                        ? "bg-[#1D63DC] text-white shadow-sm"
                        : "text-[#0B3B8C]/75 hover:bg-[#EDF4FF] hover:text-[#0B3B8C]"
                    }`}
                  >
                    {icon === "train" ? <TrainIcon className="h-4 w-4" /> : <ChartIcon className="h-4 w-4" />}
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>

            <p className="hidden text-xs font-medium text-blue-100/75 md:block">
              English &amp; Hinglish queries · p50–p90 arrival bands · fact-checked answers
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6">
        {tab === "chat" && <ChatPanel />}
        {tab === "patterns" && <PatternsPage />}
      </main>

      <footer className="border-t border-[#D6E4FC] bg-white/75 px-4 py-3.5 text-center text-xs text-[#4C6A99] backdrop-blur-sm">
        A learning project. Trains, timetables and delays are simulated; station locations are approximate. Not affiliated
        with Indian Railways, IRCTC or NTES.
      </footer>
    </div>
  );
}
