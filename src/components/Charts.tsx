import { useState } from "react";
import type { ReportCategory } from "../types/interview";

interface TrendPoint {
  label: string;
  score: number;
  subtitle?: string;
}

export function ScoreTrendChart({ data }: { data: TrendPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return null;
  }

  const width = 660;
  const height = 240;
  const padLeft = 42;
  const padRight = 28;
  const padTop = 32;
  const padBottom = 40;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const points = data.map((point, idx) => {
    const x =
      data.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (data.length - 1)) * innerW;
    const clamped = Math.max(0, Math.min(100, point.score));
    const y = padTop + innerH - (clamped / 100) * innerH;
    return { ...point, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : "";

  const ticks = [0, 25, 50, 75, 100];
  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Interview score progression chart"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => {
          const y = padTop + innerH - (tick / 100) * innerH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={tick === 0 ? "#cbd5e1" : "#e2e8f0"}
                strokeWidth="1"
                strokeDasharray={tick === 0 ? undefined : "3 4"}
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[11px] font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#scoreAreaGrad)" />}
        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#4f46e5"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {activePoint && (
          <line
            x1={activePoint.x}
            y1={padTop}
            x2={activePoint.x}
            y2={padTop + innerH}
            stroke="#c7d2fe"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
        )}

        {points.map((p, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={`${p.label}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              className="cursor-pointer"
            >
              <circle cx={p.x} cy={p.y} r="16" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={isHovered ? 6 : 4.5}
                fill={isHovered ? "#4f46e5" : "#ffffff"}
                stroke="#4f46e5"
                strokeWidth="2.5"
                className="transition-all duration-150"
              />
              <text
                x={p.x}
                y={p.y - 13}
                textAnchor="middle"
                className={`text-[11px] font-mono font-semibold ${
                  isHovered ? "fill-indigo-700" : "fill-slate-600"
                }`}
              >
                {p.score}
              </text>
              <text
                x={p.x}
                y={height - 14}
                textAnchor="middle"
                className="fill-slate-500 text-[11px] font-medium"
              >
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>

      {activePoint && activePoint.subtitle ? (
        <div className="mt-1 flex items-center justify-between text-xs text-slate-500 px-2">
          <span className="truncate font-medium text-slate-700">
            Session {activePoint.label} · {activePoint.subtitle}
          </span>
          <span className="font-mono font-semibold text-indigo-700 tabular-nums">
            {activePoint.score}/100
          </span>
        </div>
      ) : null}
    </div>
  );
}

export function PerformanceRadarChart({ categories }: { categories: ReportCategory[] }) {
  if (categories.length < 3) {
    return null;
  }

  const width = 390;
  const height = 330;
  const centerX = width / 2;
  const centerY = height / 2;
  const maxRadius = 100;
  const levels = [0.25, 0.5, 0.75, 1];

  const getPoint = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / categories.length - Math.PI / 2;
    return {
      x: centerX + Math.cos(angle) * maxRadius * ratio,
      y: centerY + Math.sin(angle) * maxRadius * ratio,
    };
  };

  const dataPoints = categories.map((cat, idx) =>
    getPoint(idx, Math.max(0.08, Math.min(1, cat.score / 100)))
  );

  const polygonPath = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const shortLabel = (name: string) => {
    if (name.includes("Technical")) return "Knowledge";
    if (name.includes("Communication")) return "Clarity";
    if (name.includes("Structure")) return "Structure";
    if (name.includes("Relevance")) return "Completeness";
    if (name.includes("Problem")) return "Examples";
    return name.split(" ")[0];
  };

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full max-w-[370px] h-auto"
        role="img"
        aria-label="Performance category radar chart"
      >
        {levels.map((level) => {
          const pts = categories
            .map((_, idx) => {
              const p = getPoint(idx, level);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(" ");
          return (
            <polygon
              key={level}
              points={pts}
              fill={level === 1 ? "#f8fafc" : "none"}
              stroke="#e2e8f0"
              strokeWidth="1"
            />
          );
        })}

        {categories.map((_, idx) => {
          const edge = getPoint(idx, 1);
          return (
            <line
              key={idx}
              x1={centerX}
              y1={centerY}
              x2={edge.x}
              y2={edge.y}
              stroke="#e2e8f0"
              strokeWidth="1"
            />
          );
        })}

        <polygon
          points={polygonPath}
          fill="#4f46e5"
          fillOpacity="0.16"
          stroke="#4f46e5"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {dataPoints.map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r="4.5"
            fill="#ffffff"
            stroke="#4f46e5"
            strokeWidth="2.2"
          />
        ))}

        {categories.map((cat, idx) => {
          const labelPt = getPoint(idx, 1.25);
          return (
            <g key={cat.name}>
              <text
                x={labelPt.x}
                y={labelPt.y - 2}
                textAnchor="middle"
                className="fill-slate-700 text-[11px] font-semibold"
              >
                {shortLabel(cat.name)}
              </text>
              <text
                x={labelPt.x}
                y={labelPt.y + 13}
                textAnchor="middle"
                className="fill-indigo-600 text-[11px] font-mono font-semibold"
              >
                {cat.score}/100
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function HorizontalScoreBar({
  score,
  max = 100,
  tone = "indigo",
}: {
  score: number;
  max?: number;
  tone?: "indigo" | "emerald" | "amber" | "rose";
}) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, (score / safeMax) * 100));
  const barColor =
    tone === "emerald"
      ? "bg-emerald-600"
      : tone === "amber"
      ? "bg-amber-500"
      : tone === "rose"
      ? "bg-rose-500"
      : "bg-indigo-600";

  return (
    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function scoreTone(score: number, max = 100): "emerald" | "indigo" | "amber" | "rose" {
  const ratio = max > 0 ? score / max : 0;
  if (ratio >= 0.8) return "emerald";
  if (ratio >= 0.65) return "indigo";
  if (ratio >= 0.45) return "amber";
  return "rose";
}

export function scoreLabelText(score: number, max = 100): string {
  const ratio = max > 0 ? score / max : 0;
  if (ratio >= 0.8) return "Strong";
  if (ratio >= 0.65) return "Good";
  if (ratio >= 0.45) return "Developing";
  return "Needs Focus";
}

export function scoreTextColor(score: number, max = 100): string {
  const tone = scoreTone(score, max);
  if (tone === "emerald") return "text-emerald-700";
  if (tone === "indigo") return "text-indigo-700";
  if (tone === "amber") return "text-amber-700";
  return "text-rose-700";
}
