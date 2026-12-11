"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Clock,
  Building2,
  CalendarClock,
  CalendarOff,
  Plus,
  Edit2,
  Trash2,
  LogIn,
  LogOut,
  Check,
  X,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/shared/PageHeader";
import Tabs from "@/components/shared/Tabs";
import SearchFilterBar from "@/components/shared/SearchFilterBar";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import { ConfirmDialog, Modal } from "@/components/shared/Modal";
import { useApp } from "@/components/providers/AppProvider";

export default function EmployeesPage() {
  const { notify } = useApp();
  const [activeTab, setActiveTab] = useState("employees");
  const [loading, setLoading] = useState(true);
  const [payload, setPayload] = useState({
    employees: [],
    attendance: [],
    departments: [],
    shifts: [],
    leaves: [],
  });

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modals
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState({
    name: "",
    email: "",
    phone: "",
    department: "Precision Assembly",
    role: "Floor Operator",
    shift: "Morning Shift (A)",
    zone: "Zone A · Assembly Floor",
    status: "Active",
  });

  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [deptForm, setDeptForm] = useState({ name: "", code: "", manager: "", headcount: 15, targetAttendance: 95, zone: "Zone A · Assembly Floor" });

  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [shiftForm, setShiftForm] = useState({ name: "", code: "", startTime: "08:00", endTime: "16:00", supervisor: "", assignedCount: 0 });

  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ employeeName: "", department: "Unassigned", type: "Annual Leave", startDate: "", endDate: "", days: 1, reason: "" });

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/employees", { cache: "no-store" });
      if (res.ok) setPayload(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredEmployees = useMemo(() => {
    return payload.employees.filter((emp) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.employeeCode.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q);
      const matchDept = deptFilter === "all" || emp.department === deptFilter;
      const matchStatus = statusFilter === "all" || emp.status === statusFilter;
      return matchSearch && matchDept && matchStatus;
    });
  }, [payload.employees, search, deptFilter, statusFilter]);

  const filteredAttendance = useMemo(() => {
    return payload.attendance.filter((a) => {
      const q = search.toLowerCase();
      return (
        !q ||
        a.employeeName.toLowerCase().includes(q) ||
        a.employeeCode.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q)
      );
    });
  }, [payload.attendance, search]);

  const openAddEmployee = () => {
    setEditingEmp(null);
    setEmpForm({
      name: "",
      email: "",
      phone: "+1 (555) 231-9000",
      department: payload.departments[0]?.name || "Precision Assembly",
      role: "Floor Operator",
      shift: payload.shifts[0]?.name || "Morning Shift (A)",
      zone: "Zone A · Assembly Floor",
      status: "Active",
    });
    setEmpModalOpen(true);
  };

  const openEditEmployee = (emp) => {
    setEditingEmp(emp);
    setEmpForm({ ...emp });
    setEmpModalOpen(true);
  };

  const saveEmployee = async (e) => {
    e.preventDefault();
    if (!empForm.name.trim() || !empForm.email.trim()) return;
    const method = editingEmp ? "PATCH" : "POST";
    const body = editingEmp
      ? { type: "employees", id: editingEmp.id, data: empForm }
      : { type: "employees", data: empForm };

    const res = await fetch("/api/employees", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      notify(editingEmp ? "Employee updated" : "Employee created");
      setEmpModalOpen(false);
      loadData();
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/employees?type=employees&id=${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify(`Removed ${deleteTarget.name}`);
      setDeleteTarget(null);
      loadData();
    }
  };

  const handleAttendanceAction = async (action, item) => {
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        action === "check-out"
          ? { action: "check-out", id: item.id }
          : { action: "check-in", employeeId: item.id, gate: "Gate A1" }
      ),
    });
    if (res.ok) {
      notify(action === "check-out" ? `Checked out ${item.employeeName}` : `Checked in ${item.name}`);
      loadData();
    }
  };

  const handleLeaveDecision = async (id, status) => {
    const res = await fetch("/api/employees", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "leaves", id, data: { status } }),
    });
    if (res.ok) {
      notify(`Leave request ${status.toLowerCase()}`);
      loadData();
    }
  };

  const tabs = [
    { id: "employees", label: "Employees", icon: Users, count: payload.employees.length },
    { id: "attendance", label: "Attendance", icon: Clock, count: payload.attendance.length },
    { id: "departments", label: "Departments", icon: Building2, count: payload.departments.length },
    { id: "shifts", label: "Shifts", icon: CalendarClock, count: payload.shifts.length },
    { id: "leaves", label: "Leave Management", icon: CalendarOff, count: payload.leaves.length },
  ];

  const employeeColumns = [
    {
      key: "name",
      label: "Employee",
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold text-white"
            style={{ backgroundColor: row.avatarColor || "#1e293b" }}
          >
            {row.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
          </div>
          <div>
            <div className="font-semibold text-slate-900">{row.name}</div>
            <div className="text-xs text-slate-500 font-mono">{row.employeeCode} · {row.email}</div>
          </div>
        </div>
      ),
    },
    { key: "department", label: "Department", sortable: true },
    { key: "role", label: "Role", sortable: true },
    { key: "shift", label: "Shift" },
    {
      key: "ppeCompliance",
      label: "PPE Score",
      sortable: true,
      render: (row) => (
        <span className="font-medium tabular-nums text-slate-800">{row.ppeCompliance}%</span>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleAttendanceAction("check-in", row)}
            className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            title="Check In Today"
          >
            <LogIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => openEditEmployee(row)}
            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            title="Edit"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            className="rounded-md border border-slate-200 p-1.5 text-red-600 hover:bg-red-50"
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const attendanceColumns = [
    {
      key: "employeeName",
      label: "Employee",
      sortable: true,
      render: (row) => (
        <div>
          <div className="font-semibold text-slate-900">{row.employeeName}</div>
          <div className="text-xs font-mono text-slate-500">{row.employeeCode}</div>
        </div>
      ),
    },
    { key: "department", label: "Department", sortable: true },
    { key: "shift", label: "Shift" },
    { key: "gate", label: "Access Gate" },
    {
      key: "checkIn",
      label: "Check In",
      render: (row) => <span className="font-mono text-xs">{row.checkIn || "—"}</span>,
    },
    {
      key: "checkOut",
      label: "Check Out",
      render: (row) => <span className="font-mono text-xs">{row.checkOut || "—"}</span>,
    },
    { key: "hoursWorked", label: "Hours" },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "action",
      label: "Action",
      align: "right",
      render: (row) =>
        row.status === "On Floor" ? (
          <button
            type="button"
            onClick={() => handleAttendanceAction("check-out", row)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Check Out
          </button>
        ) : (
          <span className="text-xs text-slate-400">Logged</span>
        ),
    },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Workforce & Attendance"
          description="Manage factory employees, real-time gate attendance, department rosters, shift schedules, and leave approvals."
          actions={
            activeTab === "employees" ? (
              <button
                type="button"
                onClick={openAddEmployee}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Employee
              </button>
            ) : activeTab === "departments" ? (
              <button
                type="button"
                onClick={() => setDeptModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                New Department
              </button>
            ) : activeTab === "shifts" ? (
              <button
                type="button"
                onClick={() => setShiftModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Shift
              </button>
            ) : activeTab === "leaves" ? (
              <button
                type="button"
                onClick={() => setLeaveModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Request Leave
              </button>
            ) : null
          }
        />

        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

        {activeTab === "employees" && (
          <div className="space-y-4">
            <SearchFilterBar
              search={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search by name, code, or role..."
              filters={[
                {
                  key: "dept",
                  label: "Department",
                  value: deptFilter,
                  onChange: setDeptFilter,
                  options: [
                    { label: "All Departments", value: "all" },
                    ...payload.departments.map((d) => ({ label: d.name, value: d.name })),
                  ],
                },
                {
                  key: "status",
                  label: "Status",
                  value: statusFilter,
                  onChange: setStatusFilter,
                  options: [
                    { label: "All Statuses", value: "all" },
                    { label: "Active", value: "Active" },
                    { label: "On Leave", value: "On Leave" },
                    { label: "Inactive", value: "Inactive" },
                  ],
                },
              ]}
            />
            <DataTable columns={employeeColumns} rows={filteredEmployees} loading={loading} />
          </div>
        )}

        {activeTab === "attendance" && (
          <div className="space-y-4">
            <SearchFilterBar
              search={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search attendance logs..."
            />
            <DataTable columns={attendanceColumns} rows={filteredAttendance} loading={loading} />
          </div>
        )}

        {activeTab === "departments" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {payload.departments.map((dept) => (
              <div
                key={dept.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                      {dept.code}
                    </span>
                    <h3 className="mt-2 text-base font-semibold text-slate-900">{dept.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{dept.zone}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-semibold text-slate-900 tabular-nums">{dept.headcount}</div>
                    <div className="text-[11px] text-slate-500">Staff</div>
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span>Lead: <strong className="text-slate-900">{dept.manager}</strong></span>
                  <span className="tabular-nums">Target: {dept.targetAttendance}%</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "shifts" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {payload.shifts.map((shift) => (
              <div key={shift.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-slate-500">{shift.code}</span>
                  <StatusBadge status={shift.status} />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">{shift.name}</h3>
                  <p className="mt-1 font-mono text-sm text-blue-700 font-medium">
                    {shift.startTime} — {shift.endTime}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span>Supervisor: <strong className="text-slate-900">{shift.supervisor}</strong></span>
                  <span className="tabular-nums font-medium">{shift.assignedCount} assigned</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "leaves" && (
          <DataTable
            loading={loading}
            rows={payload.leaves}
            columns={[
              { key: "employeeName", label: "Employee", sortable: true, render: (r) => <span className="font-semibold text-slate-900">{r.employeeName}</span> },
              { key: "department", label: "Department" },
              { key: "type", label: "Leave Type" },
              { key: "startDate", label: "Dates", render: (r) => <span className="font-mono text-xs">{r.startDate} → {r.endDate} ({r.days}d)</span> },
              { key: "reason", label: "Reason" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              {
                key: "actions",
                label: "Decision",
                align: "right",
                render: (r) =>
                  r.status === "Pending" ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleLeaveDecision(r.id, "Approved")}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLeaveDecision(r.id, "Rejected")}
                        className="inline-flex items-center gap-1 rounded-md bg-red-50 border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Finalized</span>
                  ),
              },
            ]}
          />
        )}

        {/* Employee Add/Edit Modal */}
        <Modal
          open={empModalOpen}
          onClose={() => setEmpModalOpen(false)}
          title={editingEmp ? "Edit Employee Record" : "Add New Employee"}
          description="Register workforce personnel and assign department, shift, and safety zone."
        >
          <form onSubmit={saveEmployee} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Full Name *</label>
                <input
                  required
                  value={empForm.name}
                  onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Email *</label>
                <input
                  type="email"
                  required
                  value={empForm.email}
                  onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Department</label>
                <select
                  value={empForm.department}
                  onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  {payload.departments.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Job Role</label>
                <input
                  value={empForm.role}
                  onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Assigned Shift</label>
                <select
                  value={empForm.shift}
                  onChange={(e) => setEmpForm({ ...empForm, shift: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  {payload.shifts.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Status</label>
                <select
                  value={empForm.status}
                  onChange={(e) => setEmpForm({ ...empForm, status: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEmpModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                {editingEmp ? "Save Changes" : "Create Employee"}
              </button>
            </div>
          </form>
        </Modal>

        {/* Add Department Modal */}
        <Modal open={deptModalOpen} onClose={() => setDeptModalOpen(false)} title="Create Department">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/employees", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ type: "departments", data: deptForm }),
              });
              notify("Department created");
              setDeptModalOpen(false);
              loadData();
            }}
            className="space-y-3.5"
          >
            <input required placeholder="Department Name" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Code (e.g. MNT)" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              <input required placeholder="Department Lead" value={deptForm.manager} onChange={(e) => setDeptForm({ ...deptForm, manager: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDeptModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white">Save</button>
            </div>
          </form>
        </Modal>

        {/* Add Shift Modal */}
        <Modal open={shiftModalOpen} onClose={() => setShiftModalOpen(false)} title="Create Shift Schedule">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/employees", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ type: "shifts", data: shiftForm }),
              });
              notify("Shift created");
              setShiftModalOpen(false);
              loadData();
            }}
            className="space-y-3.5"
          >
            <input required placeholder="Shift Name (e.g. Weekend Shift)" value={shiftForm.name} onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="time" value={shiftForm.startTime} onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              <input type="time" value={shiftForm.endTime} onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShiftModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white">Create Shift</button>
            </div>
          </form>
        </Modal>

        {/* Request Leave Modal */}
        <Modal open={leaveModalOpen} onClose={() => setLeaveModalOpen(false)} title="Submit Leave Request">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/employees", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ type: "leaves", data: leaveForm }),
              });
              notify("Leave request submitted");
              setLeaveModalOpen(false);
              loadData();
            }}
            className="space-y-3.5"
          >
            <select value={leaveForm.employeeName} onChange={(e) => setLeaveForm({ ...leaveForm, employeeName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              {payload.employees.map((emp) => (
                <option key={emp.id} value={emp.name}>{emp.name} ({emp.department})</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={leaveForm.startDate} onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              <input type="date" value={leaveForm.endDate} onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <input required placeholder="Reason for leave" value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setLeaveModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white">Submit Request</button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
          title="Remove Employee"
          message={`Are you sure you want to remove ${deleteTarget?.name} from the active plant directory?`}
          confirmLabel="Delete Employee"
        />
      </div>
    </AppShell>
  );
}
