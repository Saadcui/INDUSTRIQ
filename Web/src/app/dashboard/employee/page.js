"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/layout/AppShell";
import { useApp } from "@/components/providers/AppProvider";
import StatusBadge from "@/components/shared/StatusBadge";
import {
  Clock,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Sun,
  ShieldAlert,
  FileText,
  LogIn,
  LogOut,
  Plus,
  MessageSquare,
  X,
} from "lucide-react";

const COMPLAINT_CATEGORIES = [
  "Fire / Smoke Hazard",
  "Machine Fault / Overheating",
  "Missing PPE / Safety Gear",
  "Electrical / Chemical Hazard",
  "Slip / Fall / Injury Risk",
  "Unauthorized Access / Security",
  "Facility / Maintenance",
  "Other Workplace Issue",
];

function InfoCard({ children, className = "" }) {
  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-5 ${className}`}>
      {children}
    </div>
  );
}

export default function EmployeeDashboard() {
  const { user, notify, refreshNotifications } = useApp();
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);

  const [leaveModal, setLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    leaveType: "Annual Leave",
    startDate: "",
    endDate: "",
    reason: "",
  });
  const [applyingLeave, setApplyingLeave] = useState(false);

  const [complaintModal, setComplaintModal] = useState(false);
  const [complaintForm, setComplaintForm] = useState({
    title: "",
    category: "Fire / Smoke Hazard",
    severity: "High",
    zone: "",
    description: "",
  });
  const [submittingComplaint, setSubmittingComplaint] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [checkingInOut, setCheckingInOut] = useState(false);

  const setLF = (k) => (e) => setLeaveForm((f) => ({ ...f, [k]: e.target.value }));
  const setCF = (k) => (e) => setComplaintForm((f) => ({ ...f, [k]: e.target.value }));

  const loadData = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [aRes, lRes, cRes] = await Promise.all([
        fetch(`/api/attendance?employeeId=${encodeURIComponent(user.id)}`, { cache: "no-store" }),
        fetch(`/api/employees?type=leaves&employeeId=${encodeURIComponent(user.id)}`, { cache: "no-store" }),
        fetch(`/api/incidents?reporterId=${encodeURIComponent(user.id)}`, { cache: "no-store" }),
      ]);
      if (aRes.ok) setAttendance((await aRes.json()).items || []);
      if (lRes.ok) setLeaves((await lRes.json()).items || []);
      if (cRes.ok) {
        const cData = await cRes.json();
        setComplaints(cData.items || []);
        setZones(cData.zones || []);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const dateStr = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
  const todayStr = now.toISOString().split("T")[0];
  const todayAttendance = attendance.find((a) => a.date === todayStr);
  const checkedInToday = Boolean(todayAttendance?.checkIn);
  const checkedOutToday = Boolean(todayAttendance?.checkOut);

  const handleAttendanceToggle = async () => {
    if (!user?.id) return;
    setCheckingInOut(true);
    try {
      const payload =
        checkedInToday && !checkedOutToday
          ? { action: "check-out", id: todayAttendance.id }
          : { employeeId: user.id, gate: "Employee Portal" };
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        notify(checkedInToday && !checkedOutToday ? "Checked out for today" : "Checked in for shift");
        await loadData();
      } else {
        const err = await res.json();
        notify(err.error || "Attendance update failed", "error");
      }
    } catch {
      notify("Network error", "error");
    } finally {
      setCheckingInOut(false);
    }
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    setSubmittingComplaint(true);
    try {
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...complaintForm,
          zone: complaintForm.zone.trim() || user?.department || "General Floor",
          source: "employee",
          reporterId: user?.id,
          reporterName: user?.name,
          reporterEmail: user?.email,
        }),
      });
      if (res.ok) {
        notify("Complaint sent to Admin for review", "success");
        setComplaintModal(false);
        setComplaintForm({
          title: "",
          category: "Fire / Smoke Hazard",
          severity: "High",
          zone: "",
          description: "",
        });
        await loadData();
        refreshNotifications();
      } else {
        const err = await res.json();
        notify(err.error || "Failed to register complaint", "error");
      }
    } catch {
      notify("Network error", "error");
    } finally {
      setSubmittingComplaint(false);
    }
  };

  const applyLeave = async (e) => {
    e.preventDefault();
    setApplyingLeave(true);
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "leaves",
          data: {
            employeeId: user?.id,
            employeeName: user?.name,
            department: user?.department || "Unassigned",
            leaveType: leaveForm.leaveType,
            startDate: leaveForm.startDate,
            endDate: leaveForm.endDate,
            reason: leaveForm.reason,
          },
        }),
      });
      if (res.ok) {
        notify("Leave application submitted to HR", "success");
        setLeaveModal(false);
        setLeaveForm({ leaveType: "Annual Leave", startDate: "", endDate: "", reason: "" });
        await loadData();
        refreshNotifications();
      } else {
        notify("Failed to submit leave application", "error");
      }
    } catch {
      notify("Network error", "error");
    } finally {
      setApplyingLeave(false);
    }
  };

  const openComplaints = complaints.filter((c) => c.status !== "Resolved").length;
  const resolvedComplaints = complaints.filter((c) => c.status === "Resolved").length;
  const pendingLeaves = leaves.filter((l) => (l.status || "").toLowerCase() === "pending").length;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-800 to-slate-900 p-6 text-white">
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-blue-200 text-sm mb-2">
                <Sun className="h-4 w-4" />
                {dateStr}
              </div>
              <h1 className="text-2xl font-bold font-display">
                {greeting}, {user?.name?.split(" ")[0] || "Team Member"}
              </h1>
              <p className="text-blue-200 text-sm mt-1">
                {user?.department || "Unassigned"} · {user?.shift || "Morning"} Shift
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    checkedInToday
                      ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30"
                      : "bg-amber-500/20 text-amber-200 border border-amber-400/30"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      checkedInToday ? "bg-emerald-400" : "bg-amber-400"
                    }`}
                  />
                  {checkedOutToday
                    ? `Shift completed (${todayAttendance.checkIn} – ${todayAttendance.checkOut})`
                    : checkedInToday
                    ? `Checked in at ${todayAttendance.checkIn}`
                    : "Not checked in today"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!checkedOutToday && (
                <button
                  type="button"
                  disabled={checkingInOut || !user?.id}
                  onClick={handleAttendanceToggle}
                  className="inline-flex items-center gap-2 rounded-xl bg-white/15 border border-white/25 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/25 disabled:opacity-50 transition-colors"
                >
                  {checkingInOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : checkedInToday ? (
                    <LogOut className="h-4 w-4" />
                  ) : (
                    <LogIn className="h-4 w-4" />
                  )}
                  {checkedInToday ? "Check Out" : "Check In"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setComplaintModal(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-blue-800 shadow-lg hover:bg-blue-50 transition-colors"
              >
                <ShieldAlert className="h-4 w-4 text-red-600" />
                Register Complaint
              </button>
            </div>
          </div>
        </div>

        {/* Real Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            {
              icon: Clock,
              label: "Today's Attendance",
              value: checkedOutToday ? "Completed" : checkedInToday ? "On Floor" : "Not Logged",
              color: checkedInToday ? "text-emerald-700" : "text-amber-700",
              bg: checkedInToday ? "bg-emerald-50 border-emerald-100" : "bg-amber-50 border-amber-100",
              sub: checkedInToday ? `Check-in: ${todayAttendance?.checkIn}` : "Use Check In above",
            },
            {
              icon: ShieldAlert,
              label: "Open Complaints",
              value: loading ? "—" : openComplaints,
              color: "text-red-700",
              bg: "bg-red-50 border-red-100",
              sub: "Sent to Admin for review",
            },
            {
              icon: CheckCircle2,
              label: "Resolved Issues",
              value: loading ? "—" : resolvedComplaints,
              color: "text-emerald-700",
              bg: "bg-emerald-50 border-emerald-100",
              sub: "Closed by supervisors",
            },
            {
              icon: FileText,
              label: "Pending Leaves",
              value: loading ? "—" : pendingLeaves,
              color: "text-blue-700",
              bg: "bg-blue-50 border-blue-100",
              sub: `${leaves.length} total applications`,
            },
          ].map((s) => (
            <div key={s.label} className={`rounded-2xl border p-4 ${s.bg}`}>
              <s.icon className={`h-5 w-5 ${s.color} mb-2`} />
              <div className={`text-xl font-bold font-display ${s.color}`}>{s.value}</div>
              <div className="text-xs font-semibold text-slate-700 mt-0.5">{s.label}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* My Complaints Section (Primary Employee Flow -> Admin) */}
        <InfoCard>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 font-display">
                My Complaints & Safety Reports
              </h2>
              <p className="text-xs text-slate-500">
                Register hazards, machine issues, or workplace complaints — Admin receives them immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setComplaintModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors self-start"
            >
              <Plus className="h-3.5 w-3.5" />
              New Complaint
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
            </div>
          ) : complaints.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center border border-dashed border-slate-200 rounded-xl">
              <ShieldAlert className="h-8 w-8 text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-600">No complaints submitted yet</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Notice fire/smoke risks, missing safety gear, or machine faults? Register a complaint to alert Admin.
              </p>
              <button
                type="button"
                onClick={() => setComplaintModal(true)}
                className="mt-3 text-xs font-semibold text-blue-700 hover:underline"
              >
                Register your first complaint →
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {complaints.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedComplaint(c)}
                  className="text-left rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-blue-300 p-4 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] font-semibold text-slate-500">{c.id}</span>
                        <StatusBadge status={c.severity} showDot={false} />
                        <StatusBadge status={c.status} />
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-slate-900 truncate">{c.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {c.category} · {c.zone}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 line-clamp-2">{c.description}</p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Submitted: {c.detectedAt}</span>
                    <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                      <MessageSquare className="h-3 w-3" />
                      {(c.notes || []).length} updates
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </InfoCard>

        {/* Attendance & Leave Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Attendance Log */}
          <InfoCard>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Recent Attendance</h3>
                <p className="text-xs text-slate-500">Your recorded shift check-ins</p>
              </div>
              <Clock className="h-4 w-4 text-slate-400" />
            </div>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            ) : attendance.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Clock className="h-8 w-8 text-slate-200 mb-2" />
                <p className="text-xs text-slate-500">No attendance records logged yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {attendance.slice(0, 7).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900">{a.date}</div>
                      <div className="text-[11px] text-slate-500">
                        In: {a.checkIn || "—"} · Out: {a.checkOut || "—"} ({a.hoursWorked || "—"})
                      </div>
                    </div>
                    <StatusBadge status={a.status || "Present"} />
                  </div>
                ))}
              </div>
            )}
          </InfoCard>

          {/* Leave Management */}
          <InfoCard>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">My Leave Requests</h3>
                <p className="text-xs text-slate-500">Apply and track HR approval</p>
              </div>
              <button
                type="button"
                onClick={() => setLeaveModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
              >
                <Calendar className="h-3.5 w-3.5" />
                Apply Leave
              </button>
            </div>

            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            ) : leaves.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Calendar className="h-8 w-8 text-slate-200 mb-2" />
                <p className="text-xs text-slate-500">No leave applications yet</p>
                <button
                  type="button"
                  onClick={() => setLeaveModal(true)}
                  className="mt-2 text-xs font-semibold text-blue-700 hover:underline"
                >
                  Apply for leave →
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {leaves.slice(0, 6).map((l) => (
                  <div key={l.id} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-slate-900">{l.type}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {l.startDate} → {l.endDate}
                        </div>
                      </div>
                      <StatusBadge status={l.status} />
                    </div>
                    {l.reason && <div className="text-[11px] text-slate-500 mt-1">{l.reason}</div>}
                  </div>
                ))}
              </div>
            )}
          </InfoCard>
        </div>
      </div>

      {/* Register Complaint Modal */}
      {complaintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 font-display">Register Complaint</h2>
                <p className="text-xs text-slate-500">
                  Sent directly to Factory Admin / Supervisor for action
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComplaintModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={submitComplaint} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Complaint Title *
                </label>
                <input
                  type="text"
                  required
                  value={complaintForm.title}
                  onChange={setCF("title")}
                  placeholder="e.g. Smoke near Assembly Conveyor 2"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={complaintForm.category}
                    onChange={setCF("category")}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
                  >
                    {COMPLAINT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Severity
                  </label>
                  <select
                    value={complaintForm.severity}
                    onChange={setCF("severity")}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Factory Location / Zone
                </label>
                <input
                  type="text"
                  list="factory-zones"
                  value={complaintForm.zone}
                  onChange={setCF("zone")}
                  placeholder="e.g. Welding Bay, Assembly Floor, Gate B"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
                {zones.length > 0 && (
                  <datalist id="factory-zones">
                    {zones.map((z) => (
                      <option key={z.id} value={z.name} />
                    ))}
                  </datalist>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={complaintForm.description}
                  onChange={setCF("description")}
                  placeholder="Describe what happened and any immediate safety impact..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 resize-none focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setComplaintModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingComplaint}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {submittingComplaint ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5" />
                  )}
                  Submit to Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complaint Detail Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-500">
                    {selectedComplaint.id}
                  </span>
                  <StatusBadge status={selectedComplaint.severity} showDot={false} />
                  <StatusBadge status={selectedComplaint.status} />
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-slate-900 font-display">
                  {selectedComplaint.title}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedComplaint.category} · {selectedComplaint.zone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5 text-sm text-slate-700">
              {selectedComplaint.description}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Admin / Supervisor Updates
              </div>
              <div className="max-h-48 overflow-y-auto space-y-2">
                {(selectedComplaint.notes || []).map((n, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>{n.author}</span>
                      <span className="font-mono text-[11px] text-slate-400">{n.time}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{n.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Application Modal */}
      {leaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-900 font-display mb-4">Apply for Leave</h2>
            <form onSubmit={applyLeave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Leave Type</label>
                <select
                  value={leaveForm.leaveType}
                  onChange={setLF("leaveType")}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  <option>Annual Leave</option>
                  <option>Sick Leave</option>
                  <option>Emergency Leave</option>
                  <option>Unpaid Leave</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Start Date</label>
                  <input
                    type="date"
                    required
                    value={leaveForm.startDate}
                    onChange={setLF("startDate")}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">End Date</label>
                  <input
                    type="date"
                    required
                    value={leaveForm.endDate}
                    onChange={setLF("endDate")}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Reason</label>
                <textarea
                  rows={3}
                  value={leaveForm.reason}
                  onChange={setLF("reason")}
                  placeholder="Briefly describe the reason for your leave..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 resize-none focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLeaveModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={applyingLeave}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {applyingLeave ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
