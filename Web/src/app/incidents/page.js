"use client";

import { useEffect, useMemo, useState } from "react";
import { ShieldAlert, Plus, CheckCircle2, MessageSquarePlus, LayoutList, Table as TableIcon } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import SearchFilterBar from "@/components/shared/SearchFilterBar";
import IncidentCard from "@/components/shared/IncidentCard";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import { Drawer, Modal } from "@/components/shared/Modal";
import { useApp } from "@/components/providers/AppProvider";

export default function IncidentsPage() {
  const { notify, user } = useApp();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ items: [], cameras: [], users: [] });
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [viewMode, setViewMode] = useState("cards");
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [noteText, setNoteText] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: "Fire / Smoke Hazard",
    severity: "High",
    cameraId: "",
    zone: "General Floor",
    assignee: "Unassigned",
    description: "",
  });

  const loadIncidents = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/incidents", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (selectedIncident) {
          const updated = json.items.find((i) => i.id === selectedIncident.id);
          if (updated) setSelectedIncident(updated);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const filtered = useMemo(() => {
    return data.items.filter((inc) => {
      const q = search.toLowerCase();
      const matchQ =
        !q ||
        (inc.title || "").toLowerCase().includes(q) ||
        (inc.id || "").toLowerCase().includes(q) ||
        (inc.reporterName || inc.reporter || "").toLowerCase().includes(q) ||
        (inc.assignee || "").toLowerCase().includes(q);
      const matchSev = severityFilter === "all" || inc.severity === severityFilter;
      const matchStatus = statusFilter === "all" || inc.status === statusFilter;
      const matchSource = sourceFilter === "all" || (inc.source || "manual") === sourceFilter;
      return matchQ && matchSev && matchStatus && matchSource;
    });
  }, [data.items, search, severityFilter, statusFilter, sourceFilter]);

  const updateIncident = async (id, patch, note = null) => {
    const res = await fetch("/api/incidents", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, data: patch, note }),
    });
    if (res.ok) {
      notify("Incident updated");
      loadIncidents();
    }
  };

  const createIncident = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      notify("Incident ticket created");
      setCreateOpen(false);
      setForm({ ...form, title: "", description: "" });
      loadIncidents();
    }
  };

  const openCount = data.items.filter((i) => i.status !== "Resolved").length;
  const criticalCount = data.items.filter((i) => i.severity === "Critical" && i.status !== "Resolved").length;
  const resolvedCount = data.items.filter((i) => i.status === "Resolved").length;

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Complaints & Incident Management"
          description="Review employee complaints, track workplace safety issues, and manage future camera/AI detection incidents."
          actions={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Incident
            </button>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Open Complaints & Incidents" value={openCount} icon={ShieldAlert} accent="amber" subtext="Awaiting triage or active investigation" />
          <StatCard label="Critical Priority" value={criticalCount} icon={ShieldAlert} accent="red" subtext="Immediate safety or hazard reports" />
          <StatCard label="Resolved" value={resolvedCount} icon={CheckCircle2} accent="emerald" subtext="Closed with supervisor notes" />
        </div>

        <SearchFilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search ID, title, reporter, or assignee..."
          filters={[
            {
              key: "source",
              label: "Source",
              value: sourceFilter,
              onChange: setSourceFilter,
              options: [
                { label: "All Sources", value: "all" },
                { label: "Employee Complaints", value: "employee" },
                { label: "AI / Camera", value: "ai" },
                { label: "Manual", value: "manual" },
              ],
            },
            {
              key: "sev",
              label: "Severity",
              value: severityFilter,
              onChange: setSeverityFilter,
              options: [
                { label: "All Severities", value: "all" },
                { label: "Critical", value: "Critical" },
                { label: "High", value: "High" },
                { label: "Medium", value: "Medium" },
                { label: "Low", value: "Low" },
              ],
            },
            {
              key: "status",
              label: "Status",
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: "All Statuses", value: "all" },
                { label: "Open", value: "Open" },
                { label: "Investigating", value: "Investigating" },
                { label: "In Progress", value: "In Progress" },
                { label: "Resolved", value: "Resolved" },
              ],
            },
          ]}
          rightSlot={
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`rounded-md p-1.5 ${viewMode === "cards" ? "bg-slate-900 text-white" : "text-slate-500"}`}
                title="Card View"
              >
                <LayoutList className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`rounded-md p-1.5 ${viewMode === "table" ? "bg-slate-900 text-white" : "text-slate-500"}`}
                title="Table View"
              >
                <TableIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          }
        />

        {viewMode === "cards" ? (
          filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
              No complaints or incidents found. Employee submissions and future AI camera events will appear here.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((inc) => (
                <IncidentCard key={inc.id} incident={inc} onSelect={setSelectedIncident} />
              ))}
            </div>
          )
        ) : (
          <DataTable
            loading={loading}
            rows={filtered}
            onRowClick={setSelectedIncident}
            columns={[
              { key: "id", label: "ID", render: (r) => <span className="font-mono text-xs font-semibold text-slate-900">{r.id}</span> },
              { key: "title", label: "Incident", sortable: true, render: (r) => <span className="font-medium text-slate-900">{r.title}</span> },
              { key: "category", label: "Category" },
              { key: "severity", label: "Severity", render: (r) => <StatusBadge status={r.severity} /> },
              { key: "assignee", label: "Assignee" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "detectedAt", label: "Detected", render: (r) => <span className="font-mono text-xs text-slate-500">{r.detectedAt}</span> },
            ]}
          />
        )}

        {/* Investigation Drawer */}
        <Drawer
          open={Boolean(selectedIncident)}
          onClose={() => setSelectedIncident(null)}
          title={selectedIncident ? `${selectedIncident.id} · Investigation` : ""}
          subtitle={selectedIncident?.zone}
        >
          {selectedIncident && (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedIncident.severity} />
                  <StatusBadge status={selectedIncident.status} />
                  <span className="text-xs text-slate-500 font-mono">
                    Source: {selectedIncident.reporter}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{selectedIncident.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{selectedIncident.description}</p>
              </div>

              {selectedIncident.evidenceImage && (
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-950">
                  <img
                    src={selectedIncident.evidenceImage}
                    alt={selectedIncident.id}
                    className="w-full aspect-video object-cover"
                  />
                  <div className="px-3 py-2 bg-slate-900 text-[11px] font-mono text-slate-300 flex justify-between">
                    <span>Evidence Frame · {selectedIncident.cameraId || "N/A"}</span>
                    <span>{selectedIncident.detectedAt}</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600">Status</label>
                  <select
                    value={selectedIncident.status}
                    onChange={(e) => updateIncident(selectedIncident.id, { status: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium"
                  >
                    <option value="Open">Open</option>
                    <option value="Investigating">Investigating</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600">Assigned Responder</label>
                  <select
                    value={selectedIncident.assignee}
                    onChange={(e) => updateIncident(selectedIncident.id, { assignee: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium"
                  >
                    <option value="Unassigned">Unassigned</option>
                    {data.users.map((u) => (
                      <option key={u.id} value={u.name}>{u.name} ({u.role})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Notes Timeline */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Investigation Log
                </h4>
                <div className="space-y-2.5">
                  {(selectedIncident.notes || []).map((n, idx) => (
                    <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                      <div className="flex items-center justify-between font-semibold text-slate-800">
                        <span>{n.author}</span>
                        <span className="font-mono text-[11px] text-slate-400">{n.time}</span>
                      </div>
                      <p className="mt-1 text-slate-600">{n.text}</p>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!noteText.trim()) return;
                    await updateIncident(
                      selectedIncident.id,
                      {},
                      { author: user?.name || "Safety Officer", text: noteText }
                    );
                    setNoteText("");
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add investigation note or resolution summary..."
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </form>
              </div>
            </div>
          )}
        </Drawer>

        {/* Create Incident Modal */}
        <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Log Safety / Security Incident">
          <form onSubmit={createIncident} className="space-y-3.5">
            <input required placeholder="Incident Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <select value={form.cameraId} onChange={(e) => setForm({ ...form, cameraId: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option value="">No Camera (Manual)</option>
                {data.cameras.map((c) => (
                  <option key={c.id} value={c.id}>{c.id} · {c.zone}</option>
                ))}
              </select>
            </div>
            <textarea rows={3} placeholder="Incident description & observed evidence..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCreateOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white">Create Incident</button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
