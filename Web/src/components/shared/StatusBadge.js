"use client";

const VARIANT_MAP = {
  // Positive / Healthy
  active: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  online: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  running: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  present: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  resolved: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  normal: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  "checked out": "bg-slate-100 text-slate-700 border-slate-200",

  // Info / In-Flight
  "on floor": "bg-blue-50 text-blue-700 border-blue-200/80",
  "checked in": "bg-blue-50 text-blue-700 border-blue-200/80",
  "in progress": "bg-blue-50 text-blue-700 border-blue-200/80",
  investigating: "bg-blue-50 text-blue-700 border-blue-200/80",
  acknowledged: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
  info: "bg-sky-50 text-sky-700 border-sky-200/80",
  upcoming: "bg-blue-50 text-blue-700 border-blue-200/80",
  evidence: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
  reviewed: "bg-blue-50 text-blue-700 border-blue-200/80",
  planned: "bg-slate-100 text-slate-700 border-slate-200",

  // Warning / Pending
  pending: "bg-amber-50 text-amber-700 border-amber-200/80",
  late: "bg-amber-50 text-amber-700 border-amber-200/80",
  warning: "bg-amber-50 text-amber-700 border-amber-200/80",
  medium: "bg-amber-50 text-amber-700 border-amber-200/80",
  "on leave": "bg-amber-50 text-amber-700 border-amber-200/80",
  maintenance: "bg-amber-50 text-amber-700 border-amber-200/80",
  elevated: "bg-amber-50 text-amber-700 border-amber-200/80",
  standby: "bg-slate-100 text-slate-600 border-slate-200",
  archived: "bg-slate-100 text-slate-600 border-slate-200",

  // High / Critical / Down
  high: "bg-orange-50 text-orange-700 border-orange-200/80",
  open: "bg-orange-50 text-orange-700 border-orange-200/80",
  "open alert": "bg-orange-50 text-orange-700 border-orange-200/80",
  "incident created": "bg-orange-50 text-orange-700 border-orange-200/80",
  "safety stop": "bg-orange-50 text-orange-700 border-orange-200/80",

  critical: "bg-red-50 text-red-700 border-red-200/80",
  alerting: "bg-red-50 text-red-700 border-red-200/80",
  escalated: "bg-red-50 text-red-700 border-red-200/80",
  down: "bg-red-50 text-red-700 border-red-200/80",
  fault: "bg-red-50 text-red-700 border-red-200/80",
  unplanned: "bg-red-50 text-red-700 border-red-200/80",
  rejected: "bg-red-50 text-red-700 border-red-200/80",
  inactive: "bg-slate-100 text-slate-500 border-slate-200",
  low: "bg-slate-100 text-slate-700 border-slate-200",
};

const DOT_MAP = {
  active: "bg-emerald-500",
  online: "bg-emerald-500",
  running: "bg-emerald-500",
  "on floor": "bg-blue-500",
  "checked in": "bg-blue-500",
  critical: "bg-red-500",
  alerting: "bg-red-500",
  down: "bg-red-500",
  warning: "bg-amber-500",
  maintenance: "bg-amber-500",
  open: "bg-orange-500",
};

export default function StatusBadge({ status, showDot = true, className = "" }) {
  const key = String(status || "unknown").toLowerCase();
  const styles = VARIANT_MAP[key] || "bg-slate-100 text-slate-700 border-slate-200";
  const dotColor = DOT_MAP[key];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styles} ${className}`}
    >
      {showDot && dotColor && (
        <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      )}
      {status}
    </span>
  );
}
