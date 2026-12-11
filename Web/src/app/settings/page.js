"use client";

import { useEffect, useState } from "react";
import { Users, Shield, MapPin, Video, Sliders, History, Plus, Trash2, Save } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/shared/PageHeader";
import Tabs from "@/components/shared/Tabs";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import { ConfirmDialog, Modal } from "@/components/shared/Modal";
import { useApp } from "@/components/providers/AppProvider";

const PERMISSION_KEYS = [
  { key: "dashboard", label: "Dashboard" },
  { key: "employees", label: "Employees" },
  { key: "surveillance", label: "Surveillance" },
  { key: "aiMonitoring", label: "AI Vision" },
  { key: "incidents", label: "Incidents" },
  { key: "visitors", label: "Visitors" },
  { key: "production", label: "Production" },
  { key: "reports", label: "Reports" },
  { key: "settings", label: "Settings" },
];

export default function SettingsPage() {
  const { notify, refreshAuth } = useApp();
  const [activeTab, setActiveTab] = useState("users");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    users: [],
    roles: [],
    zones: [],
    cameras: [],
    systemSettings: {},
    auditLogs: [],
  });
  const [userModal, setUserModal] = useState(false);
  const [zoneModal, setZoneModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [userForm, setUserForm] = useState({ name: "", email: "", password: "", role: "employee", department: "Unassigned" });
  const [zoneForm, setZoneForm] = useState({ name: "", code: "", floor: "Ground Floor", riskLevel: "Medium", capacity: 35, supervisor: "" });

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const changeUserRole = async (userId, nextRole) => {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "users", id: userId, data: { role: nextRole } }),
    });
    if (res.ok) {
      notify(`Updated user role to ${nextRole}`);
      await loadSettings();
      refreshAuth();
    }
  };

  const togglePermission = async (role, permKey) => {
    const nextPerms = {
      ...role.permissions,
      [permKey]: !role.permissions[permKey],
    };
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "roles", id: role.id, data: { permissions: nextPerms } }),
    });
    if (res.ok) {
      notify(`Updated ${role.name} permission for ${permKey}`);
      await loadSettings();
      refreshAuth();
    }
  };

  const saveConfig = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "systemSettings", data: data.systemSettings }),
    });
    if (res.ok) {
      notify("System configuration saved");
      loadSettings();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await fetch(`/api/settings?type=${deleteTarget.type}&id=${deleteTarget.id}`, {
      method: "DELETE",
    });
    notify("Record removed");
    setDeleteTarget(null);
    loadSettings();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Platform & RBAC Settings"
          description="Manage platform users, role-based access permissions, factory zones, camera endpoints, and system integrations."
          actions={
            activeTab === "users" ? (
              <button
                type="button"
                onClick={() => setUserModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add User
              </button>
            ) : activeTab === "zones" ? (
              <button
                type="button"
                onClick={() => setZoneModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Zone
              </button>
            ) : null
          }
        />

        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "users", label: "Users", icon: Users, count: data.users.length },
            { id: "roles", label: "Roles & Permissions", icon: Shield, count: data.roles.length },
            { id: "zones", label: "Factory Zones", icon: MapPin, count: data.zones.length },
            { id: "cameras", label: "Cameras", icon: Video, count: data.cameras.length },
            { id: "config", label: "Configuration", icon: Sliders },
            { id: "audit", label: "Audit Log", icon: History, count: data.auditLogs.length },
          ]}
        />

        {activeTab === "users" && (
          <DataTable
            loading={loading}
            rows={data.users}
            columns={[
              {
                key: "name",
                label: "User",
                sortable: true,
                render: (r) => (
                  <div>
                    <div className="font-semibold text-slate-900">{r.name}</div>
                    <div className="text-xs text-slate-500">{r.email}</div>
                  </div>
                ),
              },
              {
                key: "role",
                label: "Role",
                render: (r) => (
                  <select
                    value={r.role || "employee"}
                    onChange={(e) => changeUserRole(r.id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="employee">employee</option>
                    <option value="hr">hr</option>
                    <option value="admin">admin</option>
                  </select>
                ),
              },
              { key: "department", label: "Department" },
              { key: "lastLogin", label: "Last Login", render: (r) => <span className="font-mono text-xs text-slate-500">{r.lastLogin}</span> },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              {
                key: "del",
                label: "Remove",
                align: "right",
                render: (r) => (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: "users", id: r.id, label: r.name })}
                    className="rounded-md border border-slate-200 p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ),
              },
            ]}
          />
        )}

        {activeTab === "roles" && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Role</th>
                  {PERMISSION_KEYS.map((p) => (
                    <th key={p.key} className="px-3 py-3 text-center whitespace-nowrap">
                      {p.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {data.roles.map((role) => (
                  <tr key={role.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3.5 min-w-[200px]">
                      <div className="font-semibold text-slate-900">{role.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{role.description}</div>
                    </td>
                    {PERMISSION_KEYS.map((p) => {
                      const enabled = Boolean(role.permissions?.[p.key]);
                      return (
                        <td key={p.key} className="px-3 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => togglePermission(role, p.key)}
                            className={`inline-flex h-6 w-10 items-center rounded-full p-0.5 transition-colors ${
                              enabled ? "bg-blue-700 justify-end" : "bg-slate-200 justify-start"
                            }`}
                            aria-label={`${role.name} ${p.label}`}
                          >
                            <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "zones" && (
          <DataTable
            loading={loading}
            rows={data.zones}
            columns={[
              { key: "code", label: "Zone Code", render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
              { key: "name", label: "Zone Name", render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
              { key: "floor", label: "Location" },
              { key: "supervisor", label: "Zone Lead" },
              { key: "capacity", label: "Max Capacity" },
              { key: "riskLevel", label: "Risk Tier", render: (r) => <StatusBadge status={r.riskLevel} /> },
              {
                key: "del",
                label: "Remove",
                align: "right",
                render: (r) => (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: "zones", id: r.id, label: r.name })}
                    className="rounded-md border border-slate-200 p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ),
              },
            ]}
          />
        )}

        {activeTab === "cameras" && (
          <DataTable
            loading={loading}
            rows={data.cameras}
            columns={[
              { key: "id", label: "Camera ID", render: (r) => <span className="font-mono text-xs font-semibold">{r.id}</span> },
              { key: "name", label: "Label" },
              { key: "zone", label: "Zone" },
              { key: "streamUrl", label: "RTSP URL", render: (r) => <span className="font-mono text-xs text-slate-500">{r.streamUrl}</span> },
              { key: "resolution", label: "Stream Spec", render: (r) => `${r.resolution} @ ${r.fps}fps` },
              { key: "status", label: "Health", render: (r) => <StatusBadge status={r.status} /> },
            ]}
          />
        )}

        {activeTab === "config" && (
          <form onSubmit={saveConfig} className="rounded-xl border border-slate-200 bg-white p-6 max-w-3xl space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Plant Name</label>
                <input
                  value={data.systemSettings.plantName || ""}
                  onChange={(e) => setData({ ...data, systemSettings: { ...data.systemSettings, plantName: e.target.value } })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Plant Code</label>
                <input
                  value={data.systemSettings.plantCode || ""}
                  onChange={(e) => setData({ ...data, systemSettings: { ...data.systemSettings, plantCode: e.target.value } })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">FastAPI AI Service Endpoint</label>
                <input
                  value={data.systemSettings.aiServiceUrl || ""}
                  onChange={(e) => setData({ ...data, systemSettings: { ...data.systemSettings, aiServiceUrl: e.target.value } })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Video Retention (Days)</label>
                <input
                  type="number"
                  value={data.systemSettings.retentionDays || 90}
                  onChange={(e) => setData({ ...data, systemSettings: { ...data.systemSettings, retentionDays: Number(e.target.value) } })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-100">
              {[
                { key: "autoEscalateCritical", label: "Auto-escalate Critical Fire/Smoke detections to Incident Queue" },
                { key: "ppeStrictMode", label: "Enforce strict Helmet & Vest compliance alerts across Zones A & B" },
                { key: "smsEscalation", label: "Dispatch SMS / Webhook notifications to Safety Officers on duty" },
              ].map((toggle) => (
                <label key={toggle.key} className="flex items-center justify-between gap-4 rounded-lg border border-slate-100 bg-slate-50/70 px-4 py-3 cursor-pointer">
                  <span className="text-xs font-medium text-slate-700">{toggle.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(data.systemSettings[toggle.key])}
                    onChange={(e) =>
                      setData({
                        ...data,
                        systemSettings: { ...data.systemSettings, [toggle.key]: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-blue-700"
                  />
                </label>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Save className="h-3.5 w-3.5" />
                Save Configuration
              </button>
            </div>
          </form>
        )}

        {activeTab === "audit" && (
          <DataTable
            loading={loading}
            rows={data.auditLogs}
            columns={[
              { key: "timestamp", label: "Timestamp", render: (r) => <span className="font-mono text-xs text-slate-500">{r.timestamp}</span> },
              { key: "actor", label: "Actor", render: (r) => <span className="font-semibold text-slate-900">{r.actor}</span> },
              { key: "role", label: "Role" },
              { key: "module", label: "Module", render: (r) => <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{r.module}</span> },
              { key: "action", label: "Activity" },
              { key: "ip", label: "Source IP", render: (r) => <span className="font-mono text-xs text-slate-500">{r.ip}</span> },
            ]}
          />
        )}

        {/* Add User Modal */}
        <Modal open={userModal} onClose={() => setUserModal(false)} title="Create Platform Account">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ type: "users", data: userForm }),
              });
              notify("User account created");
              setUserModal(false);
              setUserForm({ name: "", email: "", password: "", role: "employee", department: "Unassigned" });
              loadSettings();
            }}
            className="space-y-3.5"
          >
            <input required placeholder="Full Name" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <input required type="email" placeholder="Work Email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <input required type="password" minLength={6} placeholder="Initial Password (min 6 chars)" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option value="employee">Employee / Worker</option>
              <option value="hr">HR Supervisor</option>
              <option value="admin">Admin / Supervisor</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setUserModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white">Create User</button>
            </div>
          </form>
        </Modal>

        {/* Add Zone Modal */}
        <Modal open={zoneModal} onClose={() => setZoneModal(false)} title="Register Factory Zone">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ type: "zones", data: zoneForm }),
              });
              notify("Zone created");
              setZoneModal(false);
              loadSettings();
            }}
            className="space-y-3.5"
          >
            <input required placeholder="Zone Name (e.g. Zone F · Paint Booth)" value={zoneForm.name} onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Code (ZN-F6)" value={zoneForm.code} onChange={(e) => setZoneForm({ ...zoneForm, code: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              <select value={zoneForm.riskLevel} onChange={(e) => setZoneForm({ ...zoneForm, riskLevel: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setZoneModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white">Add Zone</button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          title="Confirm Deletion"
          message={`Are you sure you want to remove "${deleteTarget?.label}"?`}
          confirmLabel="Delete"
        />
      </div>
    </AppShell>
  );
}
