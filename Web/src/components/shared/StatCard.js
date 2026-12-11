"use client";

import { ArrowUpRight, ArrowDownRight } from "lucide-react";

export default function StatCard({
  label,
  value,
  subtext,
  delta,
  deltaPositive = true,
  icon: Icon,
  accent = "blue",
}) {
  const accentStyles = {
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
    amber: "bg-amber-50 text-amber-700 border-amber-100",
    red: "bg-red-50 text-red-700 border-red-100",
  }[accent] || "bg-blue-50 text-blue-700 border-blue-100";

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <div className="flex items-baseline gap-2.5">
            <span className="text-2xl sm:text-[28px] font-semibold tracking-tight text-slate-900 tabular-nums">
              {value}
            </span>
            {delta && (
              <span
                className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
                  deltaPositive ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {deltaPositive ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {delta}
              </span>
            )}
          </div>
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${accentStyles}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {subtext && (
        <p className="mt-3 text-xs text-slate-500 leading-relaxed">{subtext}</p>
      )}
    </div>
  );
}
