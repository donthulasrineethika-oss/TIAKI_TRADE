import React, { useMemo, useRef, useState } from 'react';
import { MfNavPoint, MfNavRange } from '../../../types/mutualFunds';
import { formatPrice, formatSignedPercent } from '../../../utils/format';

interface MfNavChartProps {
  fundName: string;
  history: MfNavPoint[];
  dataSourceLabel: string;
  isLoading?: boolean;
}

const RANGES: { id: MfNavRange; label: string; days: number | null }[] = [
  { id: '1M', label: '1M', days: 30 },
  { id: '3M', label: '3M', days: 90 },
  { id: '6M', label: '6M', days: 180 },
  { id: '1Y', label: '1Y', days: 365 },
  { id: '3Y', label: '3Y', days: 1095 },
  { id: 'MAX', label: 'MAX', days: null },
];

const W = 820;
const H = 260;
const PAD_L = 16;
const PAD_R = 68;
const PAD_T = 20;
const PAD_B = 30;

export const MfNavChart: React.FC<MfNavChartProps> = ({
  fundName,
  history,
  dataSourceLabel,
  isLoading = false,
}) => {
  const [range, setRange] = useState<MfNavRange>('1Y');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const visiblePoints = useMemo(() => {
    if (history.length === 0) return [];
    const cfg = RANGES.find((r) => r.id === range);
    if (!cfg || cfg.days === null) return history;
    const latestMs = Date.parse(`${history[history.length - 1].date}T00:00:00Z`);
    const cutoffMs = latestMs - cfg.days * 86400_000;
    const filtered = history.filter(
      (pt) => Date.parse(`${pt.date}T00:00:00Z`) >= cutoffMs
    );
    return filtered.length >= 2 ? filtered : history;
  }, [history, range]);

  const { minNav, maxNav, rangeChangePct } = useMemo(() => {
    if (visiblePoints.length === 0) {
      return { minNav: 0, maxNav: 100, rangeChangePct: 0 };
    }
    let low = Infinity;
    let high = -Infinity;
    for (const pt of visiblePoints) {
      if (pt.nav < low) low = pt.nav;
      if (pt.nav > high) high = pt.nav;
    }
    const span = Math.max(high - low, high * 0.02, 0.5);
    const first = visiblePoints[0].nav;
    const last = visiblePoints[visiblePoints.length - 1].nav;
    const pct = first > 0 ? ((last - first) / first) * 100 : 0;
    return {
      minNav: Math.max(0, low - span * 0.12),
      maxNav: high + span * 0.12,
      rangeChangePct: pct,
    };
  }, [visiblePoints]);

  if (isLoading) {
    return (
      <div className="bg-[#0F141C] border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="h-5 w-48 bg-slate-800/70 rounded" />
        <div className="h-56 w-full bg-slate-900/70 border border-slate-800/60 rounded-lg" />
      </div>
    );
  }

  if (visiblePoints.length < 2) {
    return (
      <div className="bg-[#0F141C] border border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400">
        No simulated NAV history available for {fundName} in this date range.
      </div>
    );
  }

  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const toX = (idx: number) =>
    PAD_L + (idx / Math.max(1, visiblePoints.length - 1)) * plotW;
  const toY = (nav: number) =>
    PAD_T + plotH * (1 - (nav - minNav) / Math.max(0.01, maxNav - minNav));

  const linePath = visiblePoints
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${toX(idx).toFixed(1)} ${toY(pt.nav).toFixed(1)}`
    )
    .join(' ');
  const areaPath = `${linePath} L ${toX(visiblePoints.length - 1).toFixed(1)} ${(PAD_T + plotH).toFixed(1)} L ${toX(0).toFixed(1)} ${(PAD_T + plotH).toFixed(1)} Z`;

  const yTicks = [0, 1, 2, 3, 4].map(
    (i) => minNav + ((maxNav - minNav) * i) / 4
  );

  const activePoint =
    hoverIdx !== null && visiblePoints[hoverIdx]
      ? visiblePoints[hoverIdx]
      : visiblePoints[visiblePoints.length - 1];

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0) return;
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const ratio = Math.max(0, Math.min(1, (relX - PAD_L) / plotW));
    const idx = Math.round(ratio * (visiblePoints.length - 1));
    setHoverIdx(idx);
  };

  return (
    <div className="bg-[#0F141C] border border-slate-800 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
            <span className="text-slate-300 font-sans font-medium">
              {activePoint.date}
            </span>
            <span className="text-[#7BB1B4] font-bold">
              NAV {formatPrice(activePoint.nav, '₹')}
            </span>
            <span
              className={
                rangeChangePct >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
              }
            >
              ({range}: {formatSignedPercent(rangeChangePct)})
            </span>
          </div>
          <div className="text-[11px] text-slate-500">
            {dataSourceLabel} · Hover or touch chart to inspect NAV timeline
          </div>
        </div>

        <div
          role="group"
          aria-label="NAV chart date range"
          className="flex items-center gap-1 p-1 bg-[#161E2A] border border-slate-800 rounded-lg"
        >
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setRange(r.id);
                setHoverIdx(null);
              }}
              className={`px-2.5 py-1 rounded text-xs font-mono cursor-pointer whitespace-nowrap ${
                range === r.id
                  ? 'bg-slate-800 text-[#7BB1B4] font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="terminal-grid-bg select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block cursor-crosshair touch-pan-y"
          role="img"
          aria-label={`${fundName} simulated NAV chart`}
          onPointerDown={handlePointerMove}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="mfNavAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6FAEB0" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#6FAEB0" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {yTicks.map((tick, idx) => {
            const y = toY(tick);
            return (
              <g key={idx}>
                <line
                  x1={PAD_L}
                  y1={y}
                  x2={W - PAD_R}
                  y2={y}
                  stroke="#222B3A"
                  strokeDasharray="3 4"
                />
                <text
                  x={W - PAD_R + 8}
                  y={y + 4}
                  fill="#7B8A9E"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  ₹{tick.toFixed(tick >= 200 ? 0 : 1)}
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill="url(#mfNavAreaGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="#6FAEB0"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />

          {/* Start & End X-axis dates */}
          <text
            x={PAD_L + 4}
            y={H - 8}
            fill="#7B8A9E"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {visiblePoints[0].date}
          </text>
          <text
            x={W / 2}
            y={H - 8}
            textAnchor="middle"
            fill="#7B8A9E"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {visiblePoints[Math.floor(visiblePoints.length / 2)].date}
          </text>
          <text
            x={W - PAD_R - 4}
            y={H - 8}
            textAnchor="end"
            fill="#7B8A9E"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {visiblePoints[visiblePoints.length - 1].date}
          </text>

          {hoverIdx !== null && visiblePoints[hoverIdx] && (
            <g pointerEvents="none">
              <line
                x1={toX(hoverIdx)}
                y1={PAD_T}
                x2={toX(hoverIdx)}
                y2={PAD_T + plotH}
                stroke="#94A3B8"
                strokeDasharray="3 3"
                opacity="0.7"
              />
              <circle
                cx={toX(hoverIdx)}
                cy={toY(visiblePoints[hoverIdx].nav)}
                r="4"
                fill="#6FAEB0"
                stroke="#0F141C"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
