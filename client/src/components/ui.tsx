// Small presentational building blocks shared by every feature.

import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "cta";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-[#0B3B8C] text-white shadow-sm hover:bg-[#114AA8] disabled:bg-slate-200 disabled:text-slate-400",
  cta: "bg-white text-[#0B3B8C] font-semibold shadow-sm hover:bg-blue-50 disabled:bg-white/60 disabled:text-[#0B3B8C]/40",
  secondary:
    "border border-[#CFE0FC] bg-white text-[#0F2547] hover:bg-[#F0F6FF] disabled:text-slate-400",
  ghost: "text-[#385482] hover:bg-[#EAF2FF] hover:text-[#0B3B8C] disabled:text-slate-300",
  danger: "text-red-700 hover:bg-red-50 disabled:text-red-300",
};

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed";

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={`${BUTTON_BASE} ${VARIANTS[variant]} ${className}`} {...props} />;
}

export function Badge({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}>
      {children}
    </span>
  );
}

export function Spinner({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}

export function Panel({
  title,
  children,
  actions,
  className = "",
}: {
  title: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`min-w-0 rounded-3xl border border-[#D8E6FC] bg-white/95 shadow-[0_10px_30px_rgba(11,59,140,0.06)] backdrop-blur-sm ${className}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAF1FD] px-5 py-3.5">
        <h2 className="text-sm font-bold tracking-tight text-[#0B3B8C]">{title}</h2>
        {actions}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h3 className="text-xs font-bold uppercase tracking-wider text-[#4C6A99]">{children}</h3>;
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof Error ? error.message : String(error);
  return (
    <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700">
      {message}
    </p>
  );
}

/** A calm notice for expected refusals (e.g. a feature switched off on the server). */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-sm text-amber-900">
      {children}
    </p>
  );
}

export const inputClass =
  "w-full min-w-0 rounded-2xl border border-[#CFE0FC] bg-white px-4 py-2.5 text-sm text-[#0F2547] placeholder:text-[#7E96BD] focus:border-[#2589F6] focus:outline-none focus:ring-4 focus:ring-[#2589F6]/15";

export const selectClass =
  "rounded-full border border-[#CFE0FC] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B3B8C] focus:border-[#2589F6] focus:outline-none focus:ring-4 focus:ring-[#2589F6]/15";
