"use client";

import { Clock, MapPin, User, ArrowRight, ShieldAlert } from "lucide-react";
import StatusBadge from "./StatusBadge";

export default function IncidentCard({ incident, onSelect }) {
  const sourceLabel =
    incident.source === "employee"
      ? "Employee Complaint"
      : incident.source === "ai"
      ? "AI / Camera"
      : "Manual Report";

  return (
    <div
      onClick={() => onSelect?.(incident)}
      className="group rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          {incident.evidenceImage ? (
            <img
              src={incident.evidenceImage}
              alt={incident.id}
              className="h-16 w-24 shrink-0 rounded-lg object-cover border border-slate-200 bg-slate-100"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-blue-50 text-blue-700">
              <ShieldAlert className="h-6 w-6" />
            </div>
          )}
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-slate-500">
                {incident.id}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                {sourceLabel}
              </span>
              <StatusBadge status={incident.severity} />
              <StatusBadge status={incident.status} />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
              {incident.title}
            </h3>
            <p className="text-xs text-slate-500 line-clamp-1">{incident.description}</p>
          </div>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 shrink-0 self-start sm:self-center"
        >
          Investigate
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-slate-400" />
          {incident.zone}{incident.cameraId ? ` (${incident.cameraId})` : ""}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <User className="h-3.5 w-3.5 text-slate-400" />
          Reported by: <strong className="font-medium text-slate-700">{incident.reporterName || incident.reporter || "Staff"}</strong>
          {" · "}
          Assignee: <strong className="font-medium text-slate-700">{incident.assignee || "Unassigned"}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          {incident.detectedAt}
        </span>
      </div>
    </div>
  );
}
