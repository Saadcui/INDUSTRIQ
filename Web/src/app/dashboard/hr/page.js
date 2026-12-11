"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProvider";
import StatusBadge from "@/components/shared/StatusBadge";
import {
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  TrendingUp,
  ArrowUpRight,
  Loader2,
  UserPlus,
  FileText,
} from "lucide-react";

function HRStatCard({ icon: Icon, label, value, sub, color = "blue" }) {
  const colors = {
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
    amber: "bg-amber-50 text-amber-700 border-amber-100",
    purple: "bg-purple-50 text-purple-700 border-purple-100",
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

export default function HRDashboard() {
  const { user, notify } = useApp();
  const [employees, setEmployees] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const [eRes, lRes, aRes] = await Promise.all([
          fetch("/api/employees?type=employees", { cache: "no-store" }),
          fetch("/api/employees?type=leaves&status=pending", { cache: "no-store" }),
          fetch("/api/attendance", { cache: "no-store" }),
        ]);
        if (eRes.ok) setEmployees((await eRes.json()).items || []);
        if (lRes.ok) setLeaves((await lRes.json()).items || []);
        if (aRes.ok) setAttendance((await aRes.json()).items || []);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleLeave = async (id, nextStatus) => {
    setActionLoading(id + nextStatus);
    try {
      const res = await fetch("/api/employees", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "leaves", id, data: { status: nextStatus } }),
      });
      if (res.ok) {
        setLeaves((prev) => prev.filter((l) => l.id !== id));
        notify(`Leave ${nextStatus.toLowerCase()}`, "success");
      } else {
        notify("Failed to update leave", "error");
      }
    } catch {
      notify("Failed to update leave", "error");
    } finally {
      setActionLoading(null);
    }
  };

  const totalEmployees = employees.length;
  const activeEmployees = employees.filter(
    (e) => (e.status || "").toLowerCase() === "active"
  ).length;
  const pendingLeaves = leaves.length;
  const presentCount = attendance.filter((a) =>
    ["present", "on floor", "late"].includes((a.status || "").toLowerCase())
  ).length;
  const attendanceRate = attendance.length
    ? `${Math.round((presentCount / attendance.length) * 100)}%`
    : "—";

  const now = new Date();
  const dateStr = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">HR Dashboard</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {dateStr} · Welcome back, {user?.name?.split(" ")[0] || "HR"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/employees"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors shadow-sm"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Manage Employees
            </Link>
            <Link
              href="/reports"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <FileText className="h-3.5 w-3.5" />
              Reports
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <HRStatCard
            icon={Users}
            label="Total Employees"
            value={loading ? "—" : totalEmployees}
            sub="Registered workforce"
            color="blue"
          />
          <HRStatCard
            icon={CheckCircle2}
            label="Active Staff"
            value={loading ? "—" : activeEmployees}
            sub="Active employee profiles"
            color="emerald"
          />
          <HRStatCard
            icon={Calendar}
            label="Pending Leaves"
            value={loading ? "—" : pendingLeaves}
            sub="Awaiting approval"
            color="amber"
          />
          <HRStatCard
            icon={TrendingUp}
            label="Attendance Rate"
            value={loading ? "—" : attendanceRate}
            sub={`${attendance.length} attendance logs`}
            color="purple"
          />
        </div>

        {/* Leave Approvals + Employee List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Pending Leave Requests */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Pending Leave Requests</h3>
                <p className="text-xs text-slate-500">Approve or reject employee leave</p>
              </div>
              <Link
                href="/employees"
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            ) : leaves.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-400 mb-2" />
                <p className="text-xs text-slate-500">No pending leave requests</p>
              </div>
            ) : (
              <div className="space-y-3">
                {leaves.slice(0, 5).map((leave) => (
                  <div key={leave.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900">
                          {leave.employeeName || "Employee"}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {leave.type} · {leave.startDate} → {leave.endDate}
                        </div>
                        {leave.reason && (
                          <div className="text-[11px] text-slate-400 mt-1 truncate">
                            {leave.reason}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLeave(leave.id, "Approved")}
                          disabled={Boolean(actionLoading)}
                          className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 transition-colors"
                        >
                          {actionLoading === leave.id + "Approved" ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            "Approve"
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLeave(leave.id, "Rejected")}
                          disabled={Boolean(actionLoading)}
                          className="rounded-lg bg-red-50 border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 transition-colors"
                        >
                          {actionLoading === leave.id + "Rejected" ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            "Reject"
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Employees */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Employee Directory</h3>
                <p className="text-xs text-slate-500">Registered staff records</p>
              </div>
              <Link
                href="/employees"
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
              >
                Manage <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            ) : employees.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Users className="h-8 w-8 text-slate-300 mb-2" />
                <p className="text-xs text-slate-500">No employees added yet</p>
                <Link
                  href="/employees"
                  className="mt-2 text-xs font-semibold text-blue-700 hover:underline"
                >
                  Add first employee →
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {employees.slice(0, 6).map((emp) => (
                  <div key={emp.id} className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                      {(emp.name || "?")
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">{emp.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {emp.department} · {emp.shift}
                      </div>
                    </div>
                    <StatusBadge status={emp.status || "Active"} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Attendance Log", href: "/employees", icon: Clock },
            { label: "Leave Requests", href: "/employees", icon: Calendar },
            { label: "Visitors Gate", href: "/visitors", icon: Users },
            { label: "Export Reports", href: "/reports", icon: FileText },
          ].map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center hover:bg-slate-50 hover:border-blue-200 hover:shadow-sm transition-all group"
            >
              <link.icon className="h-5 w-5 text-slate-400 group-hover:text-blue-700 transition-colors" />
              <span className="text-xs font-semibold text-slate-700 group-hover:text-blue-700 transition-colors">
                {link.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
