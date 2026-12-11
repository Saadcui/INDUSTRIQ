"use client";

import { useEffect, useState } from "react";
import { Download, Printer, Users, ShieldCheck, ShieldAlert, Factory } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/shared/PageHeader";
import Tabs from "@/components/shared/Tabs";
import StatCard from "@/components/shared/StatCard";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import { DonutBreakdown, GroupedBarChart } from "@/components/shared/Charts";
import { useApp } from "@/components/providers/AppProvider";

export default function ReportsPage() {
  const { notify } = useApp();
  const [activeTab, setActiveTab] = useState("attendance");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const safetyEvents = report?.safety?.events || [];
  const detectionCategories = [
    { key: "worker", label: "Worker Tracking", color: "#1d4ed8" },
    { key: "helmet", label: "Helmet Checks", color: "#0284c7" },
    { key: "ppe", label: "PPE Vest/Gloves", color: "#d97706" },
    { key: "fire", label: "Fire / Smoke", color: "#dc2626" },
  ];

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/reports", { cache: "no-store" });
        if (res.ok) setReport(await res.json());
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const downloadCsv = (kind) => {
    window.open(`/api/reports?kind=${kind}&format=csv`, "_blank");
    notify(`Exporting ${kind} report CSV`);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Analytics & Compliance Reports"
          description="Generate auditable attendance, AI safety compliance, incident resolution, and production efficiency exports."
          actions={
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Print View
              </button>
              <button
                type="button"
                onClick={() => downloadCsv(activeTab)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV ({activeTab})
              </button>
            </>
          }
        />

        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "attendance", label: "Attendance Analytics", icon: Users },
            { id: "safety", label: "Safety & AI Compliance", icon: ShieldCheck },
            { id: "incidents", label: "Incidents Summary", icon: ShieldAlert },
            { id: "production", label: "Production Analytics", icon: Factory },
          ]}
        />

        {activeTab === "attendance" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard label="Attendance Rate" value={`${report?.attendance?.presentRate ?? 0}%`} icon={Users} accent="blue" />
              <StatCard label="Shift Records Logged" value={report?.attendance?.totalRecords || 0} icon={Users} accent="emerald" />
              <StatCard label="Approved Leaves" value={report?.attendance?.onLeave || 0} icon={Users} accent="amber" />
            </div>
            <DataTable
              loading={loading}
              rows={report?.attendance?.records || []}
              columns={[
                { key: "employeeCode", label: "Code", render: (r) => <span className="font-mono text-xs">{r.employeeCode}</span> },
                { key: "employeeName", label: "Employee", render: (r) => <span className="font-semibold text-slate-900">{r.employeeName}</span> },
                { key: "department", label: "Department" },
                { key: "checkIn", label: "Check In", render: (r) => <span className="font-mono text-xs">{r.checkIn || "—"}</span> },
                { key: "checkOut", label: "Check Out", render: (r) => <span className="font-mono text-xs">{r.checkOut || "—"}</span> },
                { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              ]}
            />
          </div>
        )}

        {activeTab === "safety" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-4">AI Detection Mix</h3>
                <DonutBreakdown
                  centerValue={`${report?.safety?.avgPpeCompliance ?? 0}%`}
                  centerLabel="Compliance"
                  segments={detectionCategories.map((category) => ({
                    label: category.label,
                    value: safetyEvents.filter((event) => event.category === category.key).length,
                    color: category.color,
                  }))}
                />
              </div>
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-4">Daily Alerts vs Resolved</h3>
                <GroupedBarChart
                  data={[]}
                  primaryKey="alerts"
                  secondaryKey="resolved"
                  primaryLabel="Alerts Triggered"
                  secondaryLabel="Resolved Same Day"
                  height={165}
                />
              </div>
            </div>
            <DataTable
              loading={loading}
              rows={report?.safety?.events || []}
              columns={[
                { key: "id", label: "Event ID", render: (r) => <span className="font-mono text-xs font-semibold">{r.id}</span> },
                { key: "type", label: "AI Event" },
                { key: "cameraId", label: "Camera" },
                { key: "zone", label: "Zone" },
                { key: "confidence", label: "Confidence", render: (r) => `${Math.round(r.confidence * 100)}%` },
                { key: "severity", label: "Severity", render: (r) => <StatusBadge status={r.severity} /> },
              ]}
            />
          </div>
        )}

        {activeTab === "incidents" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard label="Total Incidents" value={report?.incidents?.total || 0} icon={ShieldAlert} accent="slate" />
              <StatCard label="Open / Active" value={report?.incidents?.open || 0} icon={ShieldAlert} accent="red" />
              <StatCard label="Resolved" value={report?.incidents?.resolved || 0} icon={ShieldCheck} accent="emerald" />
            </div>
            <DataTable
              loading={loading}
              rows={report?.incidents?.items || []}
              columns={[
                { key: "id", label: "Ticket", render: (r) => <span className="font-mono text-xs font-semibold">{r.id}</span> },
                { key: "title", label: "Title" },
                { key: "category", label: "Category" },
                { key: "severity", label: "Severity", render: (r) => <StatusBadge status={r.severity} /> },
                { key: "assignee", label: "Assignee" },
                { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              ]}
            />
          </div>
        )}

        {activeTab === "production" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard label="Units Produced" value={(report?.production?.totalProduced || 0).toLocaleString()} icon={Factory} accent="blue" />
              <StatCard label="Shift Target" value={(report?.production?.totalTarget || 0).toLocaleString()} icon={Factory} accent="slate" />
              <StatCard label="Total Defects" value={report?.production?.totalDefects || 0} icon={ShieldAlert} accent="amber" />
            </div>
            <DataTable
              loading={loading}
              rows={report?.production?.logs || []}
              columns={[
                { key: "shift", label: "Shift" },
                { key: "line", label: "Line" },
                { key: "productCode", label: "Product" },
                { key: "produced", label: "Produced" },
                { key: "target", label: "Target" },
                { key: "defects", label: "Defects" },
                { key: "downtimeMin", label: "Downtime (m)" },
              ]}
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}
