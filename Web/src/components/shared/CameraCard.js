"use client";

import { Activity, Maximize2, Video, Cpu } from "lucide-react";
import StatusBadge from "./StatusBadge";

export default function CameraCard({
  camera,
  boxes = [],
  showOverlay = true,
  onInspect,
  onToggleStatus,
  compact = false,
}) {
  const isOffline = camera.status === "Maintenance" || camera.status === "Offline";

  return (
    <div className="group rounded-xl border border-slate-200 bg-white overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 transition-all">
      {/* Video Frame */}
      <div className={`relative ${compact ? "aspect-[16/9]" : "aspect-video"} bg-slate-900 overflow-hidden`}>
        <img
          src={camera.previewImage || "/images/cctv-assembly.jpg"}
          alt={camera.name}
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02] ${
            isOffline ? "opacity-35 grayscale" : "opacity-95"
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/50 pointer-events-none" />

        {/* Top OSD */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-md bg-slate-950/75 backdrop-blur-sm px-2 py-1 text-[11px] font-mono text-white">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                camera.status === "Alerting"
                  ? "bg-red-500 animate-pulse"
                  : isOffline
                  ? "bg-amber-400"
                  : "bg-emerald-400"
              }`}
            />
            <span>{camera.id}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-200">{isOffline ? "PAUSED" : "LIVE"}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {camera.recording && !isOffline && (
              <span className="rounded-md bg-red-600/90 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-white">
                REC
              </span>
            )}
            {onInspect && (
              <button
                type="button"
                onClick={() => onInspect(camera)}
                className="rounded-md bg-slate-950/70 p-1.5 text-slate-200 hover:bg-slate-900 hover:text-white transition-colors"
                title="Inspect camera feed"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* AI Bounding Boxes */}
        {showOverlay && !isOffline && boxes.map((box, i) => (
          <div
            key={i}
            style={{
              left: `${box.x}%`,
              top: `${box.y}%`,
              width: `${box.w}%`,
              height: `${box.h}%`,
              borderColor: box.color || "#2563eb",
            }}
            className="absolute border-2 rounded-sm pointer-events-none"
          >
            <span
              style={{ backgroundColor: box.color || "#2563eb" }}
              className="absolute -top-5 left-0 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-white rounded-t-sm whitespace-nowrap"
            >
              {box.label}
            </span>
          </div>
        ))}

        {/* Bottom OSD */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-mono text-slate-200">
          <span className="truncate max-w-[65%]">{camera.zone}</span>
          <span className="tabular-nums text-slate-300">
            {isOffline ? "0 FPS" : `${camera.fps} FPS · ${camera.latencyMs}ms`}
          </span>
        </div>
      </div>

      {/* Metadata Body */}
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 truncate">{camera.name}</h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">{camera.resolution} · Uptime {camera.uptime}</p>
          </div>
          <StatusBadge status={camera.status} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(camera.aiEnabled || []).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              <Cpu className="h-3 w-3 text-blue-600" />
              {tag}
            </span>
          ))}
        </div>

        {(onInspect || onToggleStatus) && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
              <Activity className="h-3.5 w-3.5 text-slate-400" />
              {camera.activeDetections || 0} active tracks
            </span>
            <div className="flex items-center gap-2">
              {onToggleStatus && (
                <button
                  type="button"
                  onClick={() => onToggleStatus(camera)}
                  className="font-medium text-slate-600 hover:text-slate-900"
                >
                  {isOffline ? "Bring Online" : "Maintenance"}
                </button>
              )}
              {onInspect && (
                <button
                  type="button"
                  onClick={() => onInspect(camera)}
                  className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800"
                >
                  <Video className="h-3.5 w-3.5" />
                  View
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
