import React from "react";
import { Languages, Moon, Sun } from "lucide-react";
import { usePreferences } from "../lib/preferences";

export function ZemaLogo({ compact = false }: { compact?: boolean }) {
  const { t } = usePreferences();
  return (
    <div className="flex items-center gap-3">
      <div className="zema-logo-box rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-amber-400/50">
        <img
          src="/zema-logo.png"
          alt="ZEMA ዜማ Hotel Management System"
          className={compact ? "h-9 w-auto object-contain" : "h-11 w-auto object-contain"}
        />
      </div>
      {!compact && (
        <div className="hidden sm:block">
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-bold tracking-wide text-white">ZEMA</span>
            <span className="text-base font-bold text-amber-400">ዜማ</span>
          </div>
          <p className="text-[11px] font-medium tracking-wider text-amber-200/90 uppercase">
            {t.brandTagline}
          </p>
        </div>
      )}
    </div>
  );
}

export function ThemeLangControls({
  variant = "dark-header",
}: {
  variant?: "dark-header" | "surface";
}) {
  const { theme, toggleTheme, lang, toggleLang } = usePreferences();
  const btnCls =
    variant === "dark-header"
      ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700";

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggleLang}
        title={lang === "en" ? "Switch to Amharic (አማርኛ)" : "Switch to English"}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${btnCls}`}
      >
        <Languages className="h-3.5 w-3.5 text-amber-400" />
        <span>{lang === "en" ? "አማ" : "EN"}</span>
      </button>

      <button
        type="button"
        onClick={toggleTheme}
        title={theme === "light" ? "Dark Mode" : "Light Mode"}
        className={`inline-flex items-center justify-center rounded-xl border p-2 transition ${btnCls}`}
      >
        {theme === "light" ? (
          <Moon className="h-4 w-4 text-amber-400" />
        ) : (
          <Sun className="h-4 w-4 text-amber-400" />
        )}
      </button>
    </div>
  );
}

const BADGE_MAP: Record<string, string> = {
  AVAILABLE:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-500/30",
  CONFIRMED:
    "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-500/30",
  CHECKED_IN:
    "bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-500/30",
  OCCUPIED:
    "bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-500/30",
  CLEANING:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30",
  PENDING:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30",
  IN_PROGRESS:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30",
  PREPARING:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30",
  PARTIAL:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30",
  PAID:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-500/30",
  DONE:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-500/30",
  SERVED:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-500/30",
  BILLED:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-500/30",
  CHECKED_OUT:
    "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/40",
  CANCELLED:
    "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-500/30",
  MAINTENANCE:
    "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-500/30",
  UNPAID:
    "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-500/30",
  HIGH:
    "bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-950/60 dark:text-orange-300 dark:ring-orange-500/30",
  URGENT:
    "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-500/30",
};

export function StatusBadge({ value }: { value: string }) {
  const cls =
    BADGE_MAP[value] ||
    "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}
    >
      {value.replace(/_/g, " ")}
    </span>
  );
}
