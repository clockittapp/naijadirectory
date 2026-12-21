import * as React from "react";
import { cn } from "@/lib/utils";

export interface TimeSeriesPoint {
  label: string;
  value: number;
}

export function TrendChart({
  data,
  emptyLabel = "No activity recorded in this period.",
  accentColor = "#0F5132",
}: {
  data: TimeSeriesPoint[];
  emptyLabel?: string;
  accentColor?: string;
}) {
  if (data.length === 0 || data.every((d) => d.value === 0)) {
    return (
      <div className="flex h-44 items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-canvas text-xs text-ink-muted">
        {emptyLabel}
      </div>
    );
  }

  const max = Math.max(...data.map((d) => d.value), 1);
  const width = 560;
  const height = 160;
  const padX = 16;
  const padY = 16;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = data.map((point, index) => {
    const x =
      data.length === 1
        ? padX + innerW / 2
        : padX + (index / (data.length - 1)) * innerW;
    const y = padY + innerH - (point.value / max) * innerH;
    return { x, y, ...point };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath =
    points.length > 1
      ? `M ${points[0].x},${height - padY} L ${points
          .map((p) => `${p.x},${p.y}`)
          .join(" L ")} L ${points[points.length - 1].x},${height - padY} Z`
      : "";

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 overflow-visible"
        role="img"
        aria-label="Trend chart"
      >
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="#E3E8E5"
          strokeWidth="1"
        />
        <line
          x1={padX}
          y1={padY + innerH / 2}
          x2={width - padX}
          y2={padY + innerH / 2}
          stroke="#E3E8E5"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        {areaPath && (
          <path d={areaPath} fill={accentColor} fillOpacity={0.1} />
        )}
        {points.length > 1 && (
          <polyline
            fill="none"
            stroke={accentColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}
        {points.map((p, idx) => (
          <g key={idx}>
            <circle
              cx={p.x}
              cy={p.y}
              r={4}
              fill="#FFFFFF"
              stroke={accentColor}
              strokeWidth="2"
            />
            <title>
              {p.label}: {p.value}
            </title>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex items-center justify-between text-[11px] text-ink-muted px-2">
        <span>{data[0]?.label}</span>
        <span>{data[Math.floor(data.length / 2)]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
}

export interface BarDatum {
  label: string;
  value: number;
  sublabel?: string;
}

export function HorizontalBarList({
  items,
  emptyLabel = "No data available yet.",
  valueSuffix = "",
}: {
  items: BarDatum[];
  emptyLabel?: string;
  valueSuffix?: string;
}) {
  if (items.length === 0) {
    return (
      <div className="flex h-36 items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-canvas text-xs text-ink-muted">
        {emptyLabel}
      </div>
    );
  }

  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.max(4, Math.round((item.value / max) * 100));
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink truncate pr-3">
                {item.label}
                {item.sublabel && (
                  <span className="ml-1.5 text-[11px] text-ink-muted">
                    {item.sublabel}
                  </span>
                )}
              </span>
              <span className="font-mono font-semibold text-ink shrink-0">
                {item.value.toLocaleString()}
                {valueSuffix}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-deep transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ApprovalGauge({
  rate,
  approvedCount,
  totalReviewed,
}: {
  rate: number;
  approvedCount: number;
  totalReviewed: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(rate)));
  return (
    <div className="flex items-center gap-5">
      <div className="relative h-24 w-24 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="#E3E8E5"
            strokeWidth="10"
          />
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="#0F5132"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${(clamped / 100) * 251.2} 251.2`}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-display text-lg font-bold text-ink">
            {clamped}%
          </span>
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-ink">Submission Approval Rate</p>
        <p className="text-xs text-ink-muted">
          {approvedCount.toLocaleString()} approved / published out of{" "}
          {totalReviewed.toLocaleString()} reviewed submissions.
        </p>
        <div className={cn("inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-deep")}>
          <span className="h-2 w-2 rounded-full bg-emerald-deep" />
          Real-time database calculation
        </div>
      </div>
    </div>
  );
}
