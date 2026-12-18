import React, { useMemo, useRef, useState } from 'react';
import { PortalTimeframe } from '../data/introAcademyData';
import { Candle } from '../types/game';
import { formatPrice, formatSignedPercent, formatVolume } from '../utils/format';

interface PortalStockChartProps {
  ticker: string;
  candles: Candle[];
  timeframe: PortalTimeframe;
  onTimeframeChange: (tf: PortalTimeframe) => void;
  showMa: boolean;
  showSupportResistance: boolean;
}

const CHART_WIDTH = 920;
const CHART_HEIGHT = 380;
const PAD_LEFT = 16;
const PAD_RIGHT = 72;
const PAD_TOP = 18;
const PAD_BOTTOM = 26;
const VOLUME_HEIGHT = 56;
const PRICE_AREA_BOTTOM = CHART_HEIGHT - PAD_BOTTOM - VOLUME_HEIGHT - 12;

export const PortalStockChart: React.FC<PortalStockChartProps> = ({
  ticker,
  candles,
  timeframe,
  onTimeframeChange,
  showMa,
  showSupportResistance,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const maValues = useMemo(() => {
    const period = 8;
    return candles.map((_, idx) => {
      const start = Math.max(0, idx - period + 1);
      const slice = candles.slice(start, idx + 1);
      const sum = slice.reduce((acc, c) => acc + c.close, 0);
      return sum / slice.length;
    });
  }, [candles]);

  const { minPrice, maxPrice, maxVolume, supportLevel, resistanceLevel } =
    useMemo(() => {
      if (candles.length === 0) {
        return {
          minPrice: 0,
          maxPrice: 100,
          maxVolume: 1,
          supportLevel: 0,
          resistanceLevel: 100,
        };
      }
      let low = Infinity;
      let high = -Infinity;
      let vol = 1;
      candles.forEach((c) => {
        if (c.low < low) low = c.low;
        if (c.high > high) high = c.high;
        if (c.volume > vol) vol = c.volume;
      });
      const span = Math.max(high - low, high * 0.04, 1);
      return {
        minPrice: Math.max(0, low - span * 0.12),
        maxPrice: high + span * 0.12,
        maxVolume: vol,
        supportLevel: low + span * 0.08,
        resistanceLevel: high - span * 0.08,
      };
    }, [candles]);

  const plotWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = PRICE_AREA_BOTTOM - PAD_TOP;
  const slotWidth = plotWidth / Math.max(1, candles.length);
  const bodyWidth = Math.max(5, Math.min(20, slotWidth * 0.62));

  const priceToY = (price: number) => {
    const ratio = (price - minPrice) / Math.max(0.0001, maxPrice - minPrice);
    return PAD_TOP + plotHeight * (1 - ratio);
  };

  const slotToX = (idx: number) => PAD_LEFT + idx * slotWidth + slotWidth / 2;

  const yTicks = useMemo(() => {
    const ticks: number[] = [];
    for (let i = 0; i <= 4; i++) {
      ticks.push(minPrice + ((maxPrice - minPrice) * i) / 4);
    }
    return ticks;
  }, [minPrice, maxPrice]);

  const maPath = useMemo(() => {
    if (!showMa || maValues.length < 2) return '';
    return maValues
      .map((val, idx) => {
        const x = slotToX(idx);
        const y = priceToY(val);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [maValues, showMa, minPrice, maxPrice]);

  const activeCandle =
    hoverIndex !== null && candles[hoverIndex]
      ? candles[hoverIndex]
      : candles[candles.length - 1];

  const activeChangePct = activeCandle
    ? ((activeCandle.close - activeCandle.open) / activeCandle.open) * 100
    : 0;

  const handlePointerMove = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0) return;
    const relX = ((clientX - rect.left) / rect.width) * CHART_WIDTH;
    const idx = Math.floor((relX - PAD_LEFT) / slotWidth);
    if (idx >= 0 && idx < candles.length) {
      setHoverIndex(idx);
    } else {
      setHoverIndex(null);
    }
  };

  return (
    <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
      {/* Top Bar: Timeframe + Live OHLCV Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800/80 bg-[#131A24]">
        {activeCandle ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
            <span className="text-[#7BB1B4] font-semibold">
              {ticker} · {activeCandle.label}
            </span>
            <span className="text-slate-300">
              <span className="text-slate-500 mr-1">O</span>
              {formatPrice(activeCandle.open, '₹')}
            </span>
            <span className="text-slate-300">
              <span className="text-slate-500 mr-1">H</span>
              {formatPrice(activeCandle.high, '₹')}
            </span>
            <span className="text-slate-300">
              <span className="text-slate-500 mr-1">L</span>
              {formatPrice(activeCandle.low, '₹')}
            </span>
            <span className="text-slate-100 font-semibold">
              <span className="text-slate-500 font-normal mr-1">C</span>
              {formatPrice(activeCandle.close, '₹')}
            </span>
            <span
              className={
                activeChangePct >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
              }
            >
              {activeChangePct >= 0 ? '▲' : '▼'}{' '}
              {formatSignedPercent(activeChangePct)}
            </span>
            <span className="text-slate-400">
              <span className="text-slate-500 mr-1">Vol</span>
              {formatVolume(activeCandle.volume)}
            </span>
          </div>
        ) : null}

        <div className="flex items-center gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
          {(['1D', '1W', '1M', '1Y'] as PortalTimeframe[]).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => {
                setHoverIndex(null);
                onTimeframeChange(tf);
              }}
              className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition-colors whitespace-nowrap cursor-pointer ${
                timeframe === tf
                  ? 'bg-slate-800 text-[#7BB1B4]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Candlestick Stage */}
      <div className="terminal-grid-bg select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full h-auto block touch-pan-y cursor-crosshair"
          role="img"
          aria-label={`${ticker} sample candlestick chart`}
          onMouseMove={(e) => handlePointerMove(e.clientX)}
          onMouseLeave={() => setHoverIndex(null)}
          onTouchMove={(e) => {
            if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
          }}
          onTouchEnd={() => setHoverIndex(null)}
        >
          {yTicks.map((tick, i) => {
            const y = priceToY(tick);
            return (
              <g key={i}>
                <line
                  x1={PAD_LEFT}
                  y1={y}
                  x2={CHART_WIDTH - PAD_RIGHT}
                  y2={y}
                  stroke="#222B3A"
                  strokeDasharray="3 4"
                />
                <text
                  x={CHART_WIDTH - PAD_RIGHT + 8}
                  y={y + 4}
                  fill="#7B8A9E"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  ₹{tick >= 1000 ? Math.round(tick).toLocaleString('en-IN') : tick.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Conceptual Support & Resistance Zone Lines */}
          {showSupportResistance && (
            <g>
              <line
                x1={PAD_LEFT}
                y1={priceToY(resistanceLevel)}
                x2={CHART_WIDTH - PAD_RIGHT}
                y2={priceToY(resistanceLevel)}
                stroke="#CA7C83"
                strokeDasharray="5 4"
                opacity="0.65"
              />
              <text
                x={PAD_LEFT + 6}
                y={priceToY(resistanceLevel) - 6}
                fill="#CA7C83"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                Sample Resistance Zone (Concept)
              </text>

              <line
                x1={PAD_LEFT}
                y1={priceToY(supportLevel)}
                x2={CHART_WIDTH - PAD_RIGHT}
                y2={priceToY(supportLevel)}
                stroke="#6DB08D"
                strokeDasharray="5 4"
                opacity="0.65"
              />
              <text
                x={PAD_LEFT + 6}
                y={priceToY(supportLevel) + 13}
                fill="#6DB08D"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                Sample Support Zone (Concept)
              </text>
            </g>
          )}

          {/* Moving Average Line */}
          {showMa && maPath && (
            <path
              d={maPath}
              fill="none"
              stroke="#C29852"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          )}

          {/* Volume Divider */}
          <line
            x1={PAD_LEFT}
            y1={PRICE_AREA_BOTTOM + 6}
            x2={CHART_WIDTH - PAD_RIGHT}
            y2={PRICE_AREA_BOTTOM + 6}
            stroke="#222B3A"
          />

          {/* Candles & Volume */}
          {candles.map((candle, idx) => {
            const x = slotToX(idx);
            const isBull = candle.close >= candle.open;
            const color = isBull ? '#529D78' : '#B9656D';

            const yHigh = priceToY(candle.high);
            const yLow = priceToY(candle.low);
            const yOpen = priceToY(candle.open);
            const yClose = priceToY(candle.close);
            const bodyTop = Math.min(yOpen, yClose);
            const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));

            const volHeight = Math.max(
              2,
              (candle.volume / Math.max(1, maxVolume)) * (VOLUME_HEIGHT - 6)
            );
            const volY = CHART_HEIGHT - PAD_BOTTOM - volHeight;

            return (
              <g key={candle.index}>
                <rect
                  x={x - bodyWidth / 2}
                  y={volY}
                  width={bodyWidth}
                  height={volHeight}
                  fill={color}
                  opacity="0.32"
                  rx="1"
                />
                <line
                  x1={x}
                  y1={yHigh}
                  x2={x}
                  y2={yLow}
                  stroke={color}
                  strokeWidth="1.35"
                />
                <rect
                  x={x - bodyWidth / 2}
                  y={bodyTop}
                  width={bodyWidth}
                  height={bodyHeight}
                  fill={color}
                  rx="1"
                />
              </g>
            );
          })}

          {hoverIndex !== null && candles[hoverIndex] && (
            <g pointerEvents="none">
              <line
                x1={slotToX(hoverIndex)}
                y1={PAD_TOP}
                x2={slotToX(hoverIndex)}
                y2={CHART_HEIGHT - PAD_BOTTOM}
                stroke="#94A3B8"
                strokeDasharray="3 3"
                opacity="0.65"
              />
              <circle
                cx={slotToX(hoverIndex)}
                cy={priceToY(candles[hoverIndex].close)}
                r="3.5"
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
