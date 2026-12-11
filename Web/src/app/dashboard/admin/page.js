"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import StatusBadge from "@/components/shared/StatusBadge";
import {
  Users,
  Camera,
  ShieldAlert,
  Activity,
  CheckCircle2,
  Cpu,
  ArrowUpRight,
  MessageSquareWarning,
  Loader2,
} from "lucide-react";

function StatCard({ icon: Icon, label, value, color = "blue", sub }) {
  const colors = {
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
    amber: "bg-amber-50 text-amber-700 border-amber-100",
    red: "bg-red-50 text-red-700 border-red-100",
  };
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
      <div className={`inline-flex rounded-xl border p-2.5 ${colors[color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="mt-3">
        <div className="text-2xl font-bold text-slate-900 font-display">{value}</div>
        <div className="text-sm font-medium text-slate-600 mt-0.5">{label}</div>
        {sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/dashboard", { cache: "no-store" });
        if (res.ok) setDashboard(await res.json());
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const kpis = dashboard?.kpis || {};
  const incidents = dashboard?.recentIncidents || [];
  const alerts = dashboard?.recentAiEvents || [];
  const cameras = dashboard?.cameras || [];

  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const dateStr = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">Admin Dashboard</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {dateStr} · {timeStr}
            </p>
          </div>
          <Link
            href="/incidents"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors self-start"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Manage Complaints & Incidents
          </Link>
        </div>

        {/* Real KPI Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={Users}
            label="Total Employees"
            value={loading ? "—" : kpis.totalEmployees ?? 0}
            color="blue"
            sub="Registered workforce"
          />
          <StatCard
            icon={ShieldAlert}
            label="Open Complaints / Incidents"
            value={loading ? "—" : kpis.openIncidents ?? 0}
            color="amber"
            sub="Employee reports & safety alerts"
          />
          <StatCard
            icon={Camera}
            label="Configured Cameras"
            value={loading ? "—" : kpis.totalCameras ?? 0}
            color="emerald"
            sub={`${kpis.onlineCameras ?? 0} online`}
          />
          <StatCard
            icon={Activity}
            label="AI Detection Events"
            value={loading ? "—" : kpis.aiAlerts24h ?? 0}
            color="red"
            sub="Model / camera events"
          />
        </div>

        {/* Complaints & Incidents + AI Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Employee Complaints & Incidents */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Recent Employee Complaints & Incidents
                </h3>
                <p className="text-xs text-slate-500">
                  Worker submissions and flagged issues awaiting review
                </p>
              </div>
              <Link
                href="/incidents"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
              >
                Open queue <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              </div>
            ) : incidents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center border border-dashed border-slate-200 rounded-xl">
                <MessageSquareWarning className="h-8 w-8 text-slate-300 mb-2" />
                <p className="text-xs font-medium text-slate-600">No complaints or incidents yet</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Complaints registered by employees will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {incidents.map((inc) => (
                  <Link
                    key={inc.id}
                    href="/incidents"
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-slate-50 p-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] font-semibold text-slate-500">
                          {inc.id}
                        </span>
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                          {inc.source === "employee" ? "Employee Complaint" : inc.source || "Incident"}
                        </span>
                        <StatusBadge status={inc.severity} showDot={false} />
                      </div>
                      <div className="text-xs font-semibold text-slate-900 mt-1 truncate">
                        {inc.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {inc.reporterName || inc.reporter} · {inc.zone} · {inc.detectedAt}
                      </div>
                    </div>
                    <StatusBadge status={inc.status} />
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* AI Model Detections Section (Ready for Future ML Models) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">AI Model Alerts</h3>
                <p className="text-xs text-slate-500">Fire, smoke, helmet & PPE sections</p>
              </div>
              <Cpu className="h-4 w-4 text-slate-400" />
            </div>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              </div>
            ) : alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center border border-dashed border-slate-200 rounded-xl">
                <CheckCircle2 className="h-8 w-8 text-slate-300 mb-2" />
                <p className="text-xs font-medium text-slate-600">No AI detections recorded</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Model-driven alerts will appear when AI cameras are connected.
                </p>
                <Link
                  href="/ai-monitoring"
                  className="mt-2.5 text-xs font-semibold text-blue-700 hover:underline"
                >
                  Open AI sections →
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {alerts.map((a) => (
                  <div key={a.id} className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                    <div className="text-xs font-semibold text-slate-900 truncate">{a.type}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {a.zone} · {a.displayTime}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Camera Sections + Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Surveillance Cameras</h3>
                <p className="text-xs text-slate-500">Connected RTSP feeds from database</p>
              </div>
              <Link
                href="/surveillance"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
              >
                Manage cameras <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {cameras.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center border border-dashed border-slate-200 rounded-xl">
                <Camera className="h-8 w-8 text-slate-300 mb-2" />
                <p className="text-xs font-medium text-slate-600">No cameras configured yet</p>
                <Link
                  href="/surveillance"
                  className="mt-2 text-xs font-semibold text-blue-700 hover:underline"
                >
                  Add camera stream →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {cameras.map((cam) => (
                  <div
                    key={cam.id}
                    className="relative rounded-xl overflow-hidden bg-slate-900 aspect-video"
                  >
                    <img
                      src={cam.previewImage || "/images/cctv-assembly.jpg"}
                      alt={cam.name}
                      className="w-full h-full object-cover opacity-80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
                    <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-white truncate">
                        {cam.id} · {cam.name}
                      </span>
                      <StatusBadge status={cam.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Quick Navigation</h3>
            <div className="space-y-2">
              {[
                { label: "Review Employee Complaints", href: "/incidents" },
                { label: "Manage Employees & Leaves", href: "/employees" },
                { label: "AI Monitoring Sections", href: "/ai-monitoring" },
                { label: "User Roles & Settings", href: "/settings" },
              ].map((a) => (
                <Link
                  key={a.label}
                  href={a.href}
                  className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-blue-700 transition-colors"
                >
                  {a.label}
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
