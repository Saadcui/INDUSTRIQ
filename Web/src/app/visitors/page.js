"use client";

import { useEffect, useMemo, useState } from "react";
import { UserCheck, Plus, Check, X, LogIn, LogOut, ShieldCheck } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import Tabs from "@/components/shared/Tabs";
import SearchFilterBar from "@/components/shared/SearchFilterBar";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import { Drawer, Modal } from "@/components/shared/Modal";
import { useApp } from "@/components/providers/AppProvider";

export default function VisitorsPage() {
  const { notify } = useApp();
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [regOpen, setRegOpen] = useState(false);
  const [selectedVisitor, setSelectedVisitor] = useState(null);
  const [form, setForm] = useState({
    name: "",
    company: "",
    purpose: "",
    host: "",
    zone: "General Floor",
    phone: "",
  });

  const loadVisitors = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/visitors", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setVisitors(json.items || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVisitors();
  }, []);

  const filtered = useMemo(() => {
    return visitors.filter((v) => {
      const q = search.toLowerCase();
      const matchQ =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.company.toLowerCase().includes(q) ||
        v.badgeCode.toLowerCase().includes(q);
      const matchTab =
        activeTab === "all" ||
        (activeTab === "pending" && v.status === "Pending") ||
        (activeTab === "onsite" && v.status === "Checked In") ||
        (activeTab === "history" && (v.status === "Checked Out" || v.status === "Rejected"));
      return matchQ && matchTab;
    });
  }, [visitors, search, activeTab]);

  const visitorAction = async (id, action) => {
    const res = await fetch("/api/visitors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) {
      notify(`Visitor status updated (${action})`);
      loadVisitors();
    }
  };

  const registerVisitor = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/visitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      notify("Visitor registered for security approval");
      setRegOpen(false);
      setForm({ ...form, name: "", company: "", purpose: "" });
      loadVisitors();
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Visitor & Contractor Gate"
          description="Pre-register external contractors and auditors, enforce safety briefings, and track live entry/exit status."
          actions={
            <button
              type="button"
              onClick={() => setRegOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Register Visitor
            </button>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Currently On Site" value={visitors.filter((v) => v.status === "Checked In").length} icon={UserCheck} accent="blue" subtext="Active visitor badges inside plant zones" />
          <StatCard label="Pending Approval" value={visitors.filter((v) => v.status === "Pending").length} icon={ShieldCheck} accent="amber" subtext="Awaiting security or host sign-off" />
          <StatCard label="Total Logged Today" value={visitors.length} icon={UserCheck} accent="emerald" subtext="100% safety briefing verification enforced" />
        </div>

        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "all", label: "All Visitors", count: visitors.length },
            { id: "pending", label: "Pending Approval", count: visitors.filter((v) => v.status === "Pending").length },
            { id: "onsite", label: "On Site Now", count: visitors.filter((v) => v.status === "Checked In").length },
            { id: "history", label: "Exit History", count: visitors.filter((v) => v.status === "Checked Out").length },
          ]}
        />

        <SearchFilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search visitor name, company, or badge..."
        />

        <DataTable
          loading={loading}
          rows={filtered}
          onRowClick={setSelectedVisitor}
          columns={[
            {
              key: "name",
              label: "Visitor",
              sortable: true,
              render: (r) => (
                <div>
                  <div className="font-semibold text-slate-900">{r.name}</div>
                  <div className="text-xs text-slate-500">{r.company} · <span className="font-mono">{r.badgeCode}</span></div>
                </div>
              ),
            },
            { key: "purpose", label: "Visit Purpose" },
            { key: "host", label: "Plant Host" },
            { key: "zone", label: "Authorized Zone" },
            {
              key: "entryTime",
              label: "Entry / Exit",
              render: (r) => (
                <span className="font-mono text-xs text-slate-600">
                  {r.entryTime || "—"} → {r.exitTime || "—"}
                </span>
              ),
            },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
            {
              key: "actions",
              label: "Gate Control",
              align: "right",
              render: (r) => (
                <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  {r.status === "Pending" && (
                    <>
                      <button
                        type="button"
                        onClick={() => visitorAction(r.id, "approve")}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                      >
                        <Check className="h-3 w-3" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => visitorAction(r.id, "reject")}
                        className="inline-flex items-center gap-1 rounded-md bg-red-50 border border-red-200 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                      >
                        <X className="h-3 w-3" />
                        Deny
                      </button>
                    </>
                  )}
                  {r.status === "Approved" && (
                    <button
                      type="button"
                      onClick={() => visitorAction(r.id, "check-in")}
                      className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-800"
                    >
                      <LogIn className="h-3 w-3" />
                      Check In
                    </button>
                  )}
                  {r.status === "Checked In" && (
                    <button
                      type="button"
                      onClick={() => visitorAction(r.id, "check-out")}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <LogOut className="h-3 w-3" />
                      Check Out
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />

        <Drawer
          open={Boolean(selectedVisitor)}
          onClose={() => setSelectedVisitor(null)}
          title={selectedVisitor ? `${selectedVisitor.name} · ${selectedVisitor.badgeCode}` : ""}
          subtitle={selectedVisitor?.company}
        >
          {selectedVisitor && (
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedVisitor.status} />
                <span className="text-xs text-slate-500">
                  Safety Briefed: {selectedVisitor.safetyBriefed ? "Verified" : "Pending"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-slate-500">Host</div>
                  <div className="mt-1 font-semibold text-slate-900">{selectedVisitor.host}</div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-slate-500">Phone</div>
                  <div className="mt-1 font-semibold text-slate-900">{selectedVisitor.phone}</div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 col-span-2">
                  <div className="text-slate-500">Authorized Zone</div>
                  <div className="mt-1 font-semibold text-slate-900">{selectedVisitor.zone}</div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 col-span-2">
                  <div className="text-slate-500">Purpose</div>
                  <div className="mt-1 text-slate-700">{selectedVisitor.purpose}</div>
                </div>
              </div>
            </div>
          )}
        </Drawer>

        <Modal open={regOpen} onClose={() => setRegOpen(false)} title="Register Factory Visitor">
          <form onSubmit={registerVisitor} className="space-y-3.5">
            <input required placeholder="Visitor Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <input required placeholder="Company / Organization *" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <input required placeholder="Visit Purpose *" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="Host Name" value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              <select value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option value="Zone A · Assembly Floor">Zone A · Assembly Floor</option>
                <option value="Zone B · Welding & Fabrication">Zone B · Welding & Fabrication</option>
                <option value="Zone C · Automated Warehouse">Zone C · Automated Warehouse</option>
                <option value="Zone D · Perimeter & Loading Dock">Zone D · Perimeter & Loading Dock</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRegOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white">Submit Registration</button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
