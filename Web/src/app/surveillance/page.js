"use client";

import { useEffect, useMemo, useState } from "react";
import { Video, Settings2, Film, Plus, LayoutGrid, Columns3, Trash2, Play } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/shared/PageHeader";
import Tabs from "@/components/shared/Tabs";
import SearchFilterBar from "@/components/shared/SearchFilterBar";
import CameraCard from "@/components/shared/CameraCard";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import { ConfirmDialog, Modal } from "@/components/shared/Modal";
import { useApp } from "@/components/providers/AppProvider";

export default function SurveillancePage() {
  const { notify } = useApp();
  const [activeTab, setActiveTab] = useState("live");
  const [gridCols, setGridCols] = useState(3);
  const [search, setSearch] = useState("");
  const [zoneFilter, setZoneFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ cameras: [], recordings: [], zones: [] });
  const [inspectCamera, setInspectCamera] = useState(null);
  const [playbackRec, setPlaybackRec] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [camForm, setCamForm] = useState({
    name: "",
    zone: "Zone A · Assembly Floor",
    streamUrl: "rtsp://10.24.18.109:554/stream1",
    resolution: "1920x1080",
    fps: 30,
    previewImage: "/images/cctv-assembly.jpg",
  });

  const loadCameras = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cameras", { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCameras();
  }, []);

  const filteredCameras = useMemo(() => {
    return data.cameras.filter((c) => {
      const q = search.toLowerCase();
      const matchQ = !q || c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q);
      const matchZ = zoneFilter === "all" || c.zone === zoneFilter;
      return matchQ && matchZ;
    });
  }, [data.cameras, search, zoneFilter]);

  const toggleStatus = async (cam) => {
    const nextStatus = cam.status === "Maintenance" ? "Online" : "Maintenance";
    const res = await fetch("/api/cameras", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: cam.id,
        data: { status: nextStatus, fps: nextStatus === "Online" ? 30 : 0 },
      }),
    });
    if (res.ok) {
      notify(`${cam.id} set to ${nextStatus}`);
      loadCameras();
    }
  };

  const createCamera = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/cameras", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(camForm),
    });
    if (res.ok) {
      notify("Camera stream registered");
      setAddOpen(false);
      setCamForm({ ...camForm, name: "" });
      loadCameras();
    }
  };

  const deleteCamera = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/cameras?id=${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      notify(`Deleted camera ${deleteTarget.id}`);
      setDeleteTarget(null);
      loadCameras();
    }
  };

  const tabs = [
    { id: "live", label: "Live CCTV Grid", icon: Video, count: data.cameras.length },
    { id: "manage", label: "Camera Management", icon: Settings2, count: data.cameras.length },
    { id: "recordings", label: "Recordings & Clips", icon: Film, count: data.recordings.length },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="CCTV Surveillance Center"
          description="Monitor live RTSP camera feeds across factory zones, inspect AI stream health, and review archived incident recordings."
          actions={
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Camera Stream
            </button>
          }
        />

        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

        <SearchFilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search cameras by ID or location..."
          filters={[
            {
              key: "zone",
              label: "Zone",
              value: zoneFilter,
              onChange: setZoneFilter,
              options: [
                { label: "All Factory Zones", value: "all" },
                ...data.zones.map((z) => ({ label: z.name, value: z.name })),
              ],
            },
          ]}
          rightSlot={
            activeTab === "live" && (
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setGridCols(2)}
                  className={`rounded-md p-1.5 ${gridCols === 2 ? "bg-slate-900 text-white" : "text-slate-500"}`}
                  title="2-Column Grid"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setGridCols(3)}
                  className={`rounded-md p-1.5 ${gridCols === 3 ? "bg-slate-900 text-white" : "text-slate-500"}`}
                  title="3-Column Grid"
                >
                  <Columns3 className="h-3.5 w-3.5" />
                </button>
              </div>
            )
          }
        />

        {activeTab === "live" && (
          <div
            className={`grid grid-cols-1 gap-5 ${
              gridCols === 2 ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3"
            }`}
          >
            {filteredCameras.map((cam) => (
              <CameraCard
                key={cam.id}
                camera={cam}
                onInspect={setInspectCamera}
                onToggleStatus={toggleStatus}
                boxes={
                  cam.status === "Alerting"
                    ? [{ label: "No Helmet 91%", x: 46, y: 28, w: 14, h: 36, color: "#ea580c" }]
                    : cam.id === "CAM-01"
                    ? [{ label: "Worker OK 98%", x: 24, y: 31, w: 13, h: 35, color: "#16a34a" }]
                    : []
                }
              />
            ))}
          </div>
        )}

        {activeTab === "manage" && (
          <DataTable
            loading={loading}
            rows={filteredCameras}
            columns={[
              {
                key: "id",
                label: "Camera",
                sortable: true,
                render: (r) => (
                  <div>
                    <div className="font-mono text-xs font-semibold text-slate-900">{r.id}</div>
                    <div className="text-xs text-slate-500">{r.name}</div>
                  </div>
                ),
              },
              { key: "zone", label: "Zone", sortable: true },
              { key: "streamUrl", label: "RTSP Endpoint", render: (r) => <span className="font-mono text-xs text-slate-500">{r.streamUrl}</span> },
              { key: "resolution", label: "Resolution" },
              { key: "uptime", label: "Uptime" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              {
                key: "actions",
                label: "Actions",
                align: "right",
                render: (r) => (
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleStatus(r)}
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {r.status === "Maintenance" ? "Enable" : "Pause"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(r)}
                      className="rounded-md border border-slate-200 p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        )}

        {activeTab === "recordings" && (
          <DataTable
            loading={loading}
            rows={data.recordings}
            columns={[
              { key: "cameraId", label: "Camera", render: (r) => <span className="font-mono text-xs font-semibold text-slate-900">{r.cameraId}</span> },
              { key: "cameraName", label: "Feed Location" },
              { key: "trigger", label: "Trigger Event", sortable: true },
              { key: "timeRange", label: "Timestamp", render: (r) => <span className="font-mono text-xs">{r.date} {r.timeRange}</span> },
              { key: "duration", label: "Duration" },
              { key: "size", label: "Size" },
              { key: "status", label: "Classification", render: (r) => <StatusBadge status={r.status} /> },
              {
                key: "play",
                label: "Review",
                align: "right",
                render: (r) => (
                  <button
                    type="button"
                    onClick={() => setPlaybackRec(r)}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    <Play className="h-3 w-3" />
                    Clip
                  </button>
                ),
              },
            ]}
          />
        )}

        {/* Inspect Camera Modal */}
        <Modal
          open={Boolean(inspectCamera)}
          onClose={() => setInspectCamera(null)}
          title={inspectCamera ? `${inspectCamera.id} · ${inspectCamera.name}` : ""}
          description={inspectCamera?.streamUrl}
          maxWidth="max-w-3xl"
        >
          {inspectCamera && (
            <div className="space-y-4">
              <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-950">
                <img
                  src={inspectCamera.previewImage}
                  alt={inspectCamera.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute top-3 left-3 rounded-md bg-slate-950/75 px-2.5 py-1 text-xs font-mono text-white">
                  {inspectCamera.id} · {inspectCamera.resolution} @ {inspectCamera.fps} FPS
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-slate-500">Zone</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{inspectCamera.zone}</div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-slate-500">Stream Latency</div>
                  <div className="mt-0.5 font-semibold text-slate-900 tabular-nums">{inspectCamera.latencyMs} ms</div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <div className="text-slate-500">Active AI Models</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{(inspectCamera.aiEnabled || []).join(", ")}</div>
                </div>
              </div>
            </div>
          )}
        </Modal>

        {/* Playback Recording Modal */}
        <Modal
          open={Boolean(playbackRec)}
          onClose={() => setPlaybackRec(null)}
          title={playbackRec ? `Clip Review · ${playbackRec.trigger}` : ""}
          description={playbackRec ? `${playbackRec.cameraName} (${playbackRec.timeRange})` : ""}
          maxWidth="max-w-2xl"
        >
          {playbackRec && (
            <div className="space-y-4">
              <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-950">
                <img
                  src="/images/cctv-welding.jpg"
                  alt={playbackRec.trigger}
                  className="h-full w-full object-cover opacity-90"
                />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-lg bg-slate-950/80 px-3 py-2 text-xs font-mono text-white">
                  <span>PLAYBACK · {playbackRec.duration}</span>
                  <span>{playbackRec.size}</span>
                </div>
              </div>
            </div>
          )}
        </Modal>

        {/* Add Camera Modal */}
        <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Register CCTV Camera">
          <form onSubmit={createCamera} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Camera Name *</label>
              <input required value={camForm.name} onChange={(e) => setCamForm({ ...camForm, name: e.target.value })} placeholder="e.g. Bay 3 Overhead Wide" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">RTSP Stream URL *</label>
              <input required value={camForm.streamUrl} onChange={(e) => setCamForm({ ...camForm, streamUrl: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Zone</label>
                <select value={camForm.zone} onChange={(e) => setCamForm({ ...camForm, zone: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  {data.zones.map((z) => (
                    <option key={z.id} value={z.name}>{z.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Preview Feed</label>
                <select value={camForm.previewImage} onChange={(e) => setCamForm({ ...camForm, previewImage: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <option value="/images/cctv-assembly.jpg">Assembly Floor</option>
                  <option value="/images/cctv-welding.jpg">Welding Cell</option>
                  <option value="/images/cctv-warehouse.jpg">Warehouse Bay</option>
                  <option value="/images/cctv-gate.jpg">Perimeter Gate</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white">Add Camera</button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={deleteCamera}
          title="Remove Camera Stream"
          message={`Remove ${deleteTarget?.id} (${deleteTarget?.name}) from active surveillance?`}
          confirmLabel="Remove Camera"
        />
      </div>
    </AppShell>
  );
}
