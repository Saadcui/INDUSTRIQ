"use client";

import { useState } from "react";

export function GroupedBarChart({ data = [], primaryKey = "actual", secondaryKey = "target", primaryLabel = "Actual", secondaryLabel = "Target", height = 210 }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(Number(d[primaryKey] || 0), Number(d[secondaryKey] || 0)))
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-blue-700" />
            <span className="font-medium text-slate-700">{primaryLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-200" />
            <span>{secondaryLabel}</span>
          </span>
        </div>
        {hoverIdx !== null && data[hoverIdx] && (
          <span className="font-medium text-slate-800 tabular-nums">
            {data[hoverIdx].label}: {data[hoverIdx][primaryKey]} / {data[hoverIdx][secondaryKey]}
          </span>
        )}
      </div>

      <div
        className="grid items-end gap-3 pt-4 border-b border-slate-200"
        style={{
          gridTemplateColumns: `repeat(${Math.max(1, data.length)}, minmax(0, 1fr))`,
          height: `${height}px`,
        }}
      >
        {data.map((item, idx) => {
          const pPct = Math.round(((item[primaryKey] || 0) / maxVal) * 100);
          const sPct = Math.round(((item[secondaryKey] || 0) / maxVal) * 100);
          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="group flex h-full flex-col items-center justify-end gap-2 cursor-default"
            >
              <div className="flex w-full max-w-[44px] flex-1 items-end justify-center gap-1.5">
                <div
                  className="w-1/2 rounded-t-md bg-blue-700 transition-all duration-200 group-hover:bg-blue-800"
                  style={{ height: `${Math.max(6, pPct)}%` }}
                  title={`${primaryLabel}: ${item[primaryKey]}`}
                />
                <div
                  className="w-1/2 rounded-t-md bg-slate-200 transition-all duration-200 group-hover:bg-slate-300"
                  style={{ height: `${Math.max(6, sPct)}%` }}
                  title={`${secondaryLabel}: ${item[secondaryKey]}`}
                />
              </div>
              <span className="pb-2 text-[11px] font-medium text-slate-500 tabular-nums">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AreaTrendChart({ data = [], valueKey = "compliance", labelKey = "label", unit = "%", color = "#1d4ed8", height = 190 }) {
  const [activeIdx, setActiveIdx] = useState(null);
  if (!data.length) return null;

  const width = 560;
  const padX = 24;
  const padY = 20;
  const values = data.map((d) => Number(d[valueKey] || 0));
  const minVal = Math.max(0, Math.min(...values) - 5);
  const maxVal = Math.max(...values, minVal + 10);

  const points = data.map((d, idx) => {
    const x = padX + (idx / Math.max(1, data.length - 1)) * (width - padX * 2);
    const ratio = (Number(d[valueKey] || 0) - minVal) / (maxVal - minVal);
    const y = height - padY - ratio * (height - padY * 2);
    return { x, y, item: d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - padY} L ${points[0].x.toFixed(1)} ${height - padY} Z`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-500 h-5">
        <span>7-Day Trend</span>
        {activeIdx !== null && data[activeIdx] && (
          <span className="font-semibold text-slate-900 tabular-nums">
            {data[activeIdx][labelKey]}: {data[activeIdx][valueKey]}
            {unit}
          </span>
        )}
      </div>
      <div className="w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id="areaGradBlue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.18" />
              <stop offset="100%" stopColor={color} stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((tick) => {
            const y = padY + tick * (height - padY * 2);
            return (
              <line
                key={tick}
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
            );
          })}
          <path d={areaPath} fill="url(#areaGradBlue)" />
          <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((p, idx) => (
            <g
              key={p.item[labelKey]}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              className="cursor-pointer"
            >
              <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={activeIdx === idx ? 5 : 3.5}
                fill="#ffffff"
                stroke={color}
                strokeWidth="2.5"
              />
              <text
                x={p.x}
                y={height - 4}
                textAnchor="middle"
                className="fill-slate-400 text-[10px] font-medium"
              >
                {p.item[labelKey]}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

export function DonutBreakdown({ segments = [], centerLabel = "Total", centerValue = "100%" }) {
  const total = Math.max(1, segments.reduce((s, seg) => s + Number(seg.value || 0), 0));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
          <circle cx="55" cy="55" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="14" />
          {segments.map((seg) => {
            const pct = Number(seg.value || 0) / total;
            const dash = pct * circumference;
            const offset = -cumulative * circumference;
            cumulative += pct;
            return (
              <circle
                key={seg.label}
                cx="55"
                cy="55"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="14"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={offset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-lg font-semibold text-slate-900 tabular-nums">{centerValue}</span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">{centerLabel}</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="text-slate-600 font-medium">{seg.label}</span>
            </div>
            <span className="font-semibold text-slate-900 tabular-nums">
              {seg.value} <span className="text-slate-400 font-normal">({Math.round((seg.value / total) * 100)}%)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
