"use client";

import { useEffect, useState } from "react";
import { Factory, Gauge, AlertOctagon, Plus, CheckCircle2, Wrench, Thermometer } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import Tabs from "@/components/shared/Tabs";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import { GroupedBarChart } from "@/components/shared/Charts";
import { Modal } from "@/components/shared/Modal";
import { useApp } from "@/components/providers/AppProvider";

export default function ProductionPage() {
  const { notify } = useApp();
  const [activeTab, setActiveTab] = useState("machines");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ machines: [], productionLogs: [], downtimeLogs: [] });
  const [batchModal, setBatchModal] = useState(false);
  const [downtimeModal, setDowntimeModal] = useState(false);
  const [batchForm, setBatchForm] = useState({
    shift: "Morning Shift (A)",
    line: "Line A · Precision Assembly",
    productCode: "TRB-440 Housing",
    produced: 480,
    target: 500,
    defects: 3,
    downtimeMin: 5,
  });
  const [dtForm, setDtForm] = useState({
    machineId: "",
    machineName: "",
    category: "Planned",
    durationMin: 15,
    reason: "",
    technician: "",
  });

  const loadProduction = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/production", { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduction();
  }, []);

  const totalProduced = data.productionLogs.reduce((s, p) => s + p.produced, 0);
  const totalTarget = data.productionLogs.reduce((s, p) => s + p.target, 0);
  const totalDowntime = data.downtimeLogs.reduce((s, d) => s + d.durationMin, 0);
  const avgOee = data.machines.length
    ? (data.machines.reduce((s, m) => s + m.oee, 0) / data.machines.length).toFixed(1)
    : "0.0";

  const toggleMachineStatus = async (machine) => {
    const nextStatus = machine.status === "Running" ? "Warning" : machine.status === "Warning" ? "Down" : "Running";
    await fetch("/api/production", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "machines", id: machine.id, data: { status: nextStatus } }),
    });
    notify(`${machine.name} status -> ${nextStatus}`);
    loadProduction();
  };

  const resolveDowntime = async (id) => {
    await fetch("/api/production", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "downtime", id, data: { status: "Resolved" } }),
    });
    notify("Downtime event marked resolved");
    loadProduction();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Production & Machine Telemetry"
          description="Monitor real-time production line counts, machine OEE health, thermal sensors, and unplanned downtime events."
          actions={
            <>
              <button
                type="button"
                onClick={() => setDowntimeModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Wrench className="h-3.5 w-3.5" />
                Log Downtime
              </button>
              <button
                type="button"
                onClick={() => setBatchModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Record Production Batch
              </button>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Units Produced Today"
            value={totalProduced.toLocaleString()}
            delta={`${totalTarget ? Math.round((totalProduced / totalTarget) * 100) : 0}% of target`}
            icon={Factory}
            accent="blue"
            subtext={`Daily shift target: ${totalTarget.toLocaleString()} units`}
          />
          <StatCard
            label="Fleet Average OEE"
            value={`${avgOee}%`}
            icon={Gauge}
            accent="emerald"
            subtext={`${data.machines.filter((m) => m.status === "Running").length} of ${data.machines.length} machines running nominally`}
          />
          <StatCard
            label="Total Downtime"
            value={`${totalDowntime} min`}
            delta={`${data.downtimeLogs.filter((d) => d.status === "Active").length} active stops`}
            deltaPositive={false}
            icon={AlertOctagon}
            accent="red"
            subtext="Planned maintenance & unplanned fault minutes"
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            Production Output vs Shift Target by Line
          </h2>
          <GroupedBarChart
            data={data.productionLogs.map((p) => ({
              label: `${p.line.split("·")[0].trim()} (${p.shift.slice(0, 3)})`,
              actual: p.produced,
              target: p.target,
            }))}
            primaryKey="actual"
            secondaryKey="target"
            primaryLabel="Produced Units"
            secondaryLabel="Batch Target"
            height={175}
          />
        </div>

        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: "machines", label: "Machine Fleet Status", count: data.machines.length },
            { id: "counts", label: "Production Counts", count: data.productionLogs.length },
            { id: "downtime", label: "Downtime Tracker", count: data.downtimeLogs.length },
          ]}
        />

        {activeTab === "machines" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.machines.map((m) => (
              <div key={m.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-semibold text-slate-500">{m.id}</span>
                    <h3 className="text-base font-semibold text-slate-900 mt-0.5">{m.name}</h3>
                    <p className="text-xs text-slate-500">{m.line}</p>
                  </div>
                  <StatusBadge status={m.status} />
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                    <div className="text-slate-500">OEE</div>
                    <div className="mt-0.5 font-semibold text-slate-900 tabular-nums">{m.oee}%</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                    <div className="text-slate-500 inline-flex items-center gap-1">
                      <Thermometer className="h-3 w-3" /> Temp
                    </div>
                    <div className="mt-0.5 font-semibold text-slate-900 tabular-nums">{m.temperatureC}°C</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                    <div className="text-slate-500">Units</div>
                    <div className="mt-0.5 font-semibold text-slate-900 tabular-nums">{m.unitsToday}</div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Next service: <strong className="text-slate-700">{m.nextService}</strong></span>
                  <button
                    type="button"
                    onClick={() => toggleMachineStatus(m)}
                    className="font-medium text-blue-700 hover:text-blue-800"
                  >
                    Cycle Status
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "counts" && (
          <DataTable
            loading={loading}
            rows={data.productionLogs}
            columns={[
              { key: "date", label: "Date", render: (r) => <span className="font-mono text-xs">{r.date}</span> },
              { key: "shift", label: "Shift" },
              { key: "line", label: "Production Line", sortable: true },
              { key: "productCode", label: "SKU / Part", render: (r) => <span className="font-mono text-xs font-semibold text-slate-900">{r.productCode}</span> },
              { key: "produced", label: "Produced", sortable: true, render: (r) => <span className="font-semibold tabular-nums">{r.produced}</span> },
              { key: "target", label: "Target", render: (r) => <span className="tabular-nums text-slate-500">{r.target}</span> },
              { key: "defects", label: "Defects", render: (r) => <span className="tabular-nums text-amber-700 font-medium">{r.defects}</span> },
              { key: "downtimeMin", label: "Downtime", render: (r) => <span className="tabular-nums">{r.downtimeMin}m</span> },
            ]}
          />
        )}

        {activeTab === "downtime" && (
          <DataTable
            loading={loading}
            rows={data.downtimeLogs}
            columns={[
              { key: "machineName", label: "Machine", sortable: true, render: (r) => <span className="font-semibold text-slate-900">{r.machineName}</span> },
              { key: "category", label: "Type", render: (r) => <StatusBadge status={r.category} /> },
              { key: "reason", label: "Root Cause / Reason" },
              { key: "durationMin", label: "Duration", sortable: true, render: (r) => <span className="font-mono text-xs font-semibold">{r.durationMin} min</span> },
              { key: "technician", label: "Assigned Tech" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              {
                key: "action",
                label: "Action",
                align: "right",
                render: (r) =>
                  r.status !== "Resolved" ? (
                    <button
                      type="button"
                      onClick={() => resolveDowntime(r.id)}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolve
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Closed</span>
                  ),
              },
            ]}
          />
        )}

        <Modal open={batchModal} onClose={() => setBatchModal(false)} title="Record Production Batch">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/production", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ type: "production", data: batchForm }),
              });
              notify("Production batch recorded");
              setBatchModal(false);
              loadProduction();
            }}
            className="space-y-3.5"
          >
            <input required placeholder="Product / SKU Code" value={batchForm.productCode} onChange={(e) => setBatchForm({ ...batchForm, productCode: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="number" required placeholder="Produced" value={batchForm.produced} onChange={(e) => setBatchForm({ ...batchForm, produced: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              <input type="number" required placeholder="Target" value={batchForm.target} onChange={(e) => setBatchForm({ ...batchForm, target: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBatchModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white">Save Batch</button>
            </div>
          </form>
        </Modal>

        <Modal open={downtimeModal} onClose={() => setDowntimeModal(false)} title="Log Machine Downtime">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/production", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ type: "downtime", data: dtForm }),
              });
              notify("Downtime logged");
              setDowntimeModal(false);
              loadProduction();
            }}
            className="space-y-3.5"
          >
            <select
              value={dtForm.machineId}
              onChange={(e) => {
                const m = data.machines.find((x) => x.id === e.target.value);
                setDtForm({ ...dtForm, machineId: e.target.value, machineName: m?.name || "" });
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {data.machines.map((m) => (
                <option key={m.id} value={m.id}>{m.id} · {m.name}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <select value={dtForm.category} onChange={(e) => setDtForm({ ...dtForm, category: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option value="Planned">Planned</option>
                <option value="Unplanned">Unplanned</option>
                <option value="Safety Stop">Safety Stop</option>
              </select>
              <input type="number" placeholder="Duration (min)" value={dtForm.durationMin} onChange={(e) => setDtForm({ ...dtForm, durationMin: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <input required placeholder="Reason / Fault Description" value={dtForm.reason} onChange={(e) => setDtForm({ ...dtForm, reason: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDowntimeModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white">Log Stop</button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
