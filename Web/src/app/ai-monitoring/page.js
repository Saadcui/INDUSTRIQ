"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Flame,
  Wind,
  HardHat,
  ShieldCheck,
  Users,
  Play,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
  Cpu,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/shared/PageHeader";
import Tabs from "@/components/shared/Tabs";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import CameraCard from "@/components/shared/CameraCard";
import { useApp } from "@/components/providers/AppProvider";

const AI_TABS = [
  { id: "fire", label: "Fire Detection", icon: Flame },
  { id: "smoke", label: "Smoke Detection", icon: Wind },
  { id: "helmet", label: "Helmet Detection", icon: HardHat },
  { id: "ppe", label: "PPE Detection", icon: ShieldCheck },
  { id: "worker", label: "Worker Detection", icon: Users },
];

export default function AiMonitoringPage() {
  const { notify, refreshNotifications } = useApp();
  const [activeTab, setActiveTab] = useState("fire");
  const [loading, setLoading] = useState(true);
  const [runningInfer, setRunningInfer] = useState(false);
  const [selectedCameraId, setSelectedCameraId] = useState("CAM-02");
  const [payload, setPayload] = useState({
    events: [],
    models: [],
    cameras: [],
    health: null,
  });

  const loadAi = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai-events", { cache: "no-store" });
      if (res.ok) setPayload(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAi();
  }, []);

  const activeModel = useMemo(
    () => payload.models.find((m) => m.category === activeTab),
    [payload.models, activeTab]
  );

  const tabEvents = useMemo(
    () => payload.events.filter((e) => e.category === activeTab),
    [payload.events, activeTab]
  );

  const latestEvent = tabEvents[0] || payload.events[0];
  const previewCamera = useMemo(
    () =>
      payload.cameras.find((c) => c.id === (latestEvent?.cameraId || selectedCameraId)) ||
      payload.cameras[0],
    [payload.cameras, latestEvent, selectedCameraId]
  );

  const runDetection = async () => {
    setRunningInfer(true);
    try {
      const res = await fetch("/api/ai-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cameraId: selectedCameraId,
          category: activeTab,
        }),
      });
      if (res.ok) {
        const { event } = await res.json();
        notify(`Inference complete: ${event.type} (${Math.round(event.confidence * 100)}%)`);
        await loadAi();
        refreshNotifications();
      } else {
        const err = await res.json();
        notify(err.error || "Unable to run detection", "error");
      }
    } finally {
      setRunningInfer(false);
    }
  };

  const updateThreshold = async (model, threshold) => {
    const res = await fetch("/api/ai-events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target: "model",
        id: model.id,
        data: { threshold: Number(threshold) },
      }),
    });
    if (res.ok) {
      notify(`${model.name} threshold updated to ${threshold}`);
      loadAi();
    }
  };

  const escalateToIncident = async (evt) => {
    const res = await fetch("/api/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${evt.type} · ${evt.cameraId}`,
        category: evt.category === "fire" ? "Fire & Thermal" : "PPE Violation",
        severity: evt.severity === "Info" ? "Medium" : evt.severity,
        cameraId: evt.cameraId,
        zone: evt.zone,
        reporter: `${evt.model} (${Math.round(evt.confidence * 100)}%)`,
        evidenceImage: evt.snapshot,
        description: evt.summary,
      }),
    });
    if (res.ok) {
      await fetch("/api/ai-events", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: "event", id: evt.id, data: { status: "Incident Created" } }),
      });
      notify(`Escalated ${evt.id} to Incident Ops`);
      loadAi();
    }
  };

  const acknowledgeEvent = async (evt) => {
    await fetch("/api/ai-events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target: "event", id: evt.id, data: { status: "Acknowledged" } }),
    });
    notify(`Event ${evt.id} acknowledged`);
    loadAi();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="AI Vision Monitoring"
          description="Real-time inference pipelines for fire, smoke, safety helmets, PPE compliance, and worker zone tracking."
          badge={
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
              <Cpu className="h-3.5 w-3.5 text-blue-600" />
              {payload.health?.connected ? "FastAPI Live (:8000)" : "Edge Simulation Mode"}
            </span>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedCameraId}
                onChange={(e) => setSelectedCameraId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                {payload.cameras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} · {c.zone}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={runningInfer}
                onClick={runDetection}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" />
                {runningInfer ? "Running Inference..." : "Run Live Detection"}
              </button>
            </div>
          }
        />

        <Tabs
          tabs={AI_TABS.map((t) => ({
            ...t,
            count: payload.events.filter((e) => e.category === t.id).length,
          }))}
          activeTab={activeTab}
          onChange={setActiveTab}
        />

        {/* Detection Preview + Model Controls */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {previewCamera ? (
              <CameraCard
                camera={{
                  ...previewCamera,
                  previewImage: latestEvent?.snapshot || previewCamera.previewImage,
                }}
                boxes={latestEvent?.boxes || []}
                showOverlay
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-64 rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center">
                <Cpu className="h-8 w-8 text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  {AI_TABS.find((t) => t.id === activeTab)?.label} Section Ready
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-md">
                  No cameras or ML models are connected yet. When camera streams and Python inference models are integrated, live detections will appear here.
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4">
            {activeModel ? (
              <>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        {activeModel.version}
                      </span>
                      <h2 className="mt-2 text-base font-semibold text-slate-900">
                        {activeModel.name}
                      </h2>
                    </div>
                    <StatusBadge status={activeModel.status} />
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <div className="text-[11px] text-slate-500">mAP Accuracy</div>
                      <div className="mt-0.5 text-lg font-semibold text-slate-900 tabular-nums">
                        {activeModel.accuracy}%
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <div className="text-[11px] text-slate-500">Inference</div>
                      <div className="mt-0.5 text-lg font-semibold text-slate-900 tabular-nums">
                        {activeModel.latencyMs}ms
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <div className="text-[11px] text-slate-500">24h Hits</div>
                      <div className="mt-0.5 text-lg font-semibold text-slate-900 tabular-nums">
                        {activeModel.detections24h}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                        Confidence Threshold
                      </span>
                      <span className="font-mono font-semibold text-blue-700">
                        {Math.round(activeModel.threshold * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="0.95"
                      step="0.01"
                      value={activeModel.threshold}
                      onChange={(e) => updateThreshold(activeModel, e.target.value)}
                      className="w-full accent-blue-700 cursor-pointer"
                    />
                  </div>
                </div>

                {latestEvent && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">Latest Frame Detection</span>
                      <StatusBadge status={latestEvent.severity} showDot={false} />
                    </div>
                    <p className="text-xs text-slate-600">{latestEvent.summary}</p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full py-8 text-center">
                <SlidersHorizontal className="h-7 w-7 text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-slate-700">Model Pipeline Not Connected</p>
                <p className="text-xs text-slate-500 mt-1">
                  This section is reserved for the {AI_TABS.find((t) => t.id === activeTab)?.label.toLowerCase()} ML service.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Detection History */}
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900">
            Detection Event History
          </h3>
          <DataTable
            loading={loading}
            rows={tabEvents}
            emptyTitle="No detections for this model yet"
            emptyDescription="Click 'Run Live Detection' above to test an inference frame on a selected CCTV stream."
            columns={[
              { key: "id", label: "Event ID", render: (r) => <span className="font-mono text-xs font-semibold text-slate-900">{r.id}</span> },
              { key: "type", label: "Detection", sortable: true, render: (r) => <span className="font-medium text-slate-900">{r.type}</span> },
              { key: "cameraId", label: "Camera", render: (r) => <span className="font-mono text-xs">{r.cameraId}</span> },
              { key: "zone", label: "Zone" },
              {
                key: "confidence",
                label: "Confidence",
                sortable: true,
                render: (r) => (
                  <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
                    {Math.round(r.confidence * 100)}%
                  </span>
                ),
              },
              { key: "severity", label: "Severity", render: (r) => <StatusBadge status={r.severity} /> },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "displayTime", label: "Time", render: (r) => <span className="font-mono text-xs text-slate-500">{r.displayTime}</span> },
              {
                key: "actions",
                label: "Response",
                align: "right",
                render: (r) => (
                  <div className="inline-flex items-center gap-1.5">
                    {r.status !== "Acknowledged" && (
                      <button
                        type="button"
                        onClick={() => acknowledgeEvent(r)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                        Ack
                      </button>
                    )}
                    {r.status !== "Incident Created" && r.status !== "Escalated" && (
                      <button
                        type="button"
                        onClick={() => escalateToIncident(r)}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <AlertTriangle className="h-3 w-3 text-amber-400" />
                        Escalate
                      </button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>
    </AppShell>
  );
}
