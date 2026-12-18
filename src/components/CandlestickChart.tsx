import React, { useMemo, useRef, useState } from 'react';
import { Candle, GamePhase, TradeDecision } from '../types/game';
import { formatPrice, formatSignedPercent, formatVolume } from '../utils/format';

interface CandlestickChartProps {
  candles: Candle[];
  visibleCount: number;
  decisionCandleIndex: number;
  currencySymbol: string;
  phase: GamePhase;
  decision: TradeDecision | null;
  showEma: boolean;
  showVolume: boolean;
}

const CHART_WIDTH = 960;
const CHART_HEIGHT = 430;
const PAD_LEFT = 16;
const PAD_RIGHT = 74;
const PAD_TOP = 20;
const PAD_BOTTOM = 28;
const VOLUME_HEIGHT = 64;
const PRICE_AREA_BOTTOM = CHART_HEIGHT - PAD_BOTTOM - VOLUME_HEIGHT - 14;

export const CandlestickChart: React.FC<CandlestickChartProps> = ({
  candles,
  visibleCount,
  decisionCandleIndex,
  currencySymbol,
  phase,
  decision,
  showEma,
  showVolume,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const totalSlots = candles.length; // 70 total slots (50 blind + 20 reveal)
  const shownCandles = useMemo(
    () => candles.slice(0, Math.min(visibleCount, candles.length)),
    [candles, visibleCount]
  );

  // Compute 20-period Exponential Moving Average across shown candles
  const emaValues = useMemo(() => {
    const k = 2 / (20 + 1);
    const result: number[] = [];
    shownCandles.forEach((c, idx) => {
      if (idx === 0) {
        result.push(c.close);
      } else {
        result.push(c.close * k + result[idx - 1] * (1 - k));
      }
    });
    return result;
  }, [shownCandles]);

  // Price & Volume bounds derived only from currently visible candles
  const { minPrice, maxPrice, maxVolume } = useMemo(() => {
    if (shownCandles.length === 0) {
      return { minPrice: 0, maxPrice: 100, maxVolume: 1 };
    }
    let low = Infinity;
    let high = -Infinity;
    let vol = 1;
    shownCandles.forEach((c, idx) => {
      if (c.low < low) low = c.low;
      if (c.high > high) high = c.high;
      if (showEma && emaValues[idx] !== undefined) {
        if (emaValues[idx] < low) low = emaValues[idx];
        if (emaValues[idx] > high) high = emaValues[idx];
      }
      if (c.volume > vol) vol = c.volume;
    });
    const span = Math.max(high - low, high * 0.04, 1);
    return {
      minPrice: Math.max(0, low - span * 0.1),
      maxPrice: high + span * 0.1,
      maxVolume: vol,
    };
  }, [shownCandles, emaValues, showEma]);

  const plotWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = (showVolume ? PRICE_AREA_BOTTOM : CHART_HEIGHT - PAD_BOTTOM) - PAD_TOP;
  const slotWidth = plotWidth / totalSlots;
  const candleBodyWidth = Math.max(4, Math.min(18, slotWidth * 0.64));

  const priceToY = (price: number) => {
    const ratio = (price - minPrice) / Math.max(0.0001, maxPrice - minPrice);
    return PAD_TOP + plotHeight * (1 - ratio);
  };

  const slotToX = (idx: number) => PAD_LEFT + idx * slotWidth + slotWidth / 2;

  const yTicks = useMemo(() => {
    const ticks: number[] = [];
    const steps = 5;
    for (let i = 0; i <= steps; i++) {
      ticks.push(minPrice + ((maxPrice - minPrice) * i) / steps);
    }
    return ticks;
  }, [minPrice, maxPrice]);

  const emaPath = useMemo(() => {
    if (!showEma || emaValues.length < 2) return '';
    return emaValues
      .map((val, idx) => {
        const x = slotToX(idx);
        const y = priceToY(val);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [emaValues, showEma, minPrice, maxPrice]);

  const decisionCandle = candles[decisionCandleIndex - 1];
  const latestShown = shownCandles[shownCandles.length - 1];
  const activeCandle =
    hoverIndex !== null && shownCandles[hoverIndex]
      ? shownCandles[hoverIndex]
      : latestShown;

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
    if (idx >= 0 && idx < shownCandles.length) {
      setHoverIndex(idx);
    } else {
      setHoverIndex(null);
    }
  };

  const horizonX = PAD_LEFT + decisionCandleIndex * slotWidth;
  const futureZoneWidth = CHART_WIDTH - PAD_RIGHT - horizonX;

  return (
    <div className="relative flex flex-col w-full bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
      {/* Top OHLC Live Telemetry Readout Bar */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 border-b border-slate-800/80 bg-[#131A24]">
        {activeCandle ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
            <span className="text-slate-400 font-medium">
              {phase === 'revealed'
                ? `${activeCandle.label} (${activeCandle.index}/${totalSlots})`
                : `Candle ${activeCandle.index}/${totalSlots}`}
            </span>
            <span className="text-slate-300">
              <span className="text-slate-500 mr-1">O</span>
              {formatPrice(activeCandle.open, currencySymbol)}
            </span>
            <span className="text-slate-300">
              <span className="text-slate-500 mr-1">H</span>
              {formatPrice(activeCandle.high, currencySymbol)}
            </span>
            <span className="text-slate-300">
              <span className="text-slate-500 mr-1">L</span>
              {formatPrice(activeCandle.low, currencySymbol)}
            </span>
            <span className="text-slate-100 font-semibold">
              <span className="text-slate-500 font-normal mr-1">C</span>
              {formatPrice(activeCandle.close, currencySymbol)}
            </span>
            <span
              className={
                activeChangePct >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
              }
            >
              {activeChangePct >= 0 ? '▲' : '▼'}{' '}
              {formatSignedPercent(activeChangePct)}
            </span>
            <span className="text-slate-400 hidden sm:inline">
              <span className="text-slate-500 mr-1">Vol</span>
              {formatVolume(activeCandle.volume)}
            </span>
          </div>
        ) : null}

        <div className="flex items-center gap-3 text-xs text-slate-400">
          {showEma && (
            <span className="inline-flex items-center gap-1.5 font-mono">
              <span className="w-3 h-0.5 bg-[#B38B4D] inline-block rounded-full" />
              20 EMA
            </span>
          )}
          <span className="text-slate-500 hidden md:inline">
            {phase === 'analyzing'
              ? 'Next 20 sessions locked'
              : `Revealed ${Math.max(0, visibleCount - decisionCandleIndex)}/20`}
          </span>
        </div>
      </div>

      {/* Interactive SVG Chart Stage */}
      <div className="relative w-full terminal-grid-bg select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full h-auto block touch-pan-y cursor-crosshair"
          role="img"
          aria-label="Historical stock candlestick chart"
          onMouseMove={(e) => handlePointerMove(e.clientX)}
          onMouseLeave={() => setHoverIndex(null)}
          onTouchMove={(e) => {
            if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
          }}
          onTouchEnd={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id="futureCurtain" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#5A999C" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#0F141C" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id="revealHighlight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5A999C" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#5A999C" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Price Grid Lines & Right Axis Labels */}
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
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
                <text
                  x={CHART_WIDTH - PAD_RIGHT + 8}
                  y={y + 4}
                  fill="#7B8A9E"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {currencySymbol}
                  {tick >= 1000
                    ? Math.round(tick).toLocaleString('en-IN')
                    : tick.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Locked / Revealed Future Horizon Zone (Candles 51-70) */}
          {futureZoneWidth > 0 && (
            <rect
              x={horizonX}
              y={PAD_TOP}
              width={futureZoneWidth}
              height={CHART_HEIGHT - PAD_BOTTOM - PAD_TOP}
              fill={
                phase === 'analyzing'
                  ? 'url(#futureCurtain)'
                  : 'url(#revealHighlight)'
              }
            />
          )}

          {/* Decision Point Horizontal Reference Line (during & after reveal) */}
          {phase !== 'analyzing' && decisionCandle && (
            <g>
              <line
                x1={PAD_LEFT}
                y1={priceToY(decisionCandle.close)}
                x2={CHART_WIDTH - PAD_RIGHT}
                y2={priceToY(decisionCandle.close)}
                stroke={
                  decision === 'BUY'
                    ? '#529D78'
                    : decision === 'SELL'
                      ? '#B9656D'
                      : '#94A3B8'
                }
                strokeWidth="1"
                strokeDasharray="5 4"
                opacity="0.75"
              />
              <rect
                x={CHART_WIDTH - PAD_RIGHT + 2}
                y={priceToY(decisionCandle.close) - 10}
                width={PAD_RIGHT - 6}
                height={20}
                rx="4"
                fill={
                  decision === 'BUY'
                    ? '#3D7D5D'
                    : decision === 'SELL'
                      ? '#9B4D56'
                      : '#334155'
                }
              />
              <text
                x={CHART_WIDTH - PAD_RIGHT + 8}
                y={priceToY(decisionCandle.close) + 4}
                fill="#EEF2F6"
                fontSize="10.5"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
              >
                {decision === 'BUY'
                  ? 'BUY'
                  : decision === 'SELL'
                    ? 'SELL'
                    : 'REF'}
              </text>
            </g>
          )}

          {/* 20 EMA Overlay */}
          {showEma && emaPath && (
            <path
              d={emaPath}
              fill="none"
              stroke="#C29852"
              strokeWidth="1.75"
              strokeLinejoin="round"
              opacity="0.88"
            />
          )}

          {/* Volume Divider */}
          {showVolume && (
            <line
              x1={PAD_LEFT}
              y1={PRICE_AREA_BOTTOM + 8}
              x2={CHART_WIDTH - PAD_RIGHT}
              y2={PRICE_AREA_BOTTOM + 8}
              stroke="#222B3A"
              strokeWidth="1"
            />
          )}

          {/* Candlesticks & Volume Bars */}
          {shownCandles.map((candle, idx) => {
            const x = slotToX(idx);
            const isBull = candle.close >= candle.open;
            const isRevealedCandle = idx >= decisionCandleIndex;
            const color = isBull ? '#529D78' : '#B9656D';

            const yHigh = priceToY(candle.high);
            const yLow = priceToY(candle.low);
            const yOpen = priceToY(candle.open);
            const yClose = priceToY(candle.close);
            const bodyTop = Math.min(yOpen, yClose);
            const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));

            const volHeight = showVolume
              ? Math.max(
                  2,
                  (candle.volume / Math.max(1, maxVolume)) * (VOLUME_HEIGHT - 6)
                )
              : 0;
            const volY = CHART_HEIGHT - PAD_BOTTOM - volHeight;

            return (
              <g
                key={candle.index}
                opacity={isRevealedCandle ? 1 : 0.94}
              >
                {/* Volume Bar */}
                {showVolume && (
                  <rect
                    x={x - candleBodyWidth / 2}
                    y={volY}
                    width={candleBodyWidth}
                    height={volHeight}
                    fill={color}
                    opacity={isRevealedCandle ? 0.36 : 0.24}
                    rx="1"
                  />
                )}

                {/* Wick */}
                <line
                  x1={x}
                  y1={yHigh}
                  x2={x}
                  y2={yLow}
                  stroke={color}
                  strokeWidth="1.35"
                />

                {/* Body */}
                <rect
                  x={x - candleBodyWidth / 2}
                  y={bodyTop}
                  width={candleBodyWidth}
                  height={bodyHeight}
                  fill={color}
                  rx="1"
                />
              </g>
            );
          })}

          {/* Time Horizon Vertical Divider at Candle 50 */}
          <g>
            <line
              x1={horizonX}
              y1={PAD_TOP}
              x2={horizonX}
              y2={CHART_HEIGHT - PAD_BOTTOM}
              stroke="#6FAEB0"
              strokeWidth="1.5"
              strokeDasharray={phase === 'analyzing' ? '4 4' : undefined}
              opacity="0.75"
            />
            <text
              x={horizonX + (phase === 'analyzing' ? 10 : 8)}
              y={PAD_TOP + 14}
              fill="#8CC0C2"
              fontSize="11"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              {phase === 'analyzing'
                ? 'FUTURE HORIZON · +20 CANDLES'
                : 'DECISION POINT'}
            </text>
          </g>

          {/* Locked Zone Prompt Label */}
          {phase === 'analyzing' && futureZoneWidth > 120 && (
            <g>
              <text
                x={horizonX + futureZoneWidth / 2}
                y={PAD_TOP + plotHeight / 2 - 6}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="13"
                fontWeight="600"
                fontFamily="Outfit, sans-serif"
              >
                Choose Buy, Sell, or Skip
              </text>
              <text
                x={horizonX + futureZoneWidth / 2}
                y={PAD_TOP + plotHeight / 2 + 14}
                textAnchor="middle"
                fill="#7B8A9E"
                fontSize="11"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                Fast-forwards 20 sessions
              </text>
            </g>
          )}

          {/* Live Price Tag on Right Axis for Latest Candle */}
          {latestShown && (
            <g>
              <rect
                x={CHART_WIDTH - PAD_RIGHT + 2}
                y={priceToY(latestShown.close) - 10}
                width={PAD_RIGHT - 6}
                height={20}
                rx="4"
                fill={
                  latestShown.close >= latestShown.open ? '#3D7D5D' : '#9B4D56'
                }
              />
              <text
                x={CHART_WIDTH - PAD_RIGHT + 8}
                y={priceToY(latestShown.close) + 4}
                fill="#F1F5F9"
                fontSize="10.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {latestShown.close >= 1000
                  ? Math.round(latestShown.close).toLocaleString('en-IN')
                  : latestShown.close.toFixed(1)}
              </text>
            </g>
          )}

          {/* Hover Crosshair */}
          {hoverIndex !== null && shownCandles[hoverIndex] && (
            <g pointerEvents="none">
              <line
                x1={slotToX(hoverIndex)}
                y1={PAD_TOP}
                x2={slotToX(hoverIndex)}
                y2={CHART_HEIGHT - PAD_BOTTOM}
                stroke="#94A3B8"
                strokeWidth="1"
                strokeDasharray="3 3"
                opacity="0.65"
              />
              <line
                x1={PAD_LEFT}
                y1={priceToY(shownCandles[hoverIndex].close)}
                x2={CHART_WIDTH - PAD_RIGHT}
                y2={priceToY(shownCandles[hoverIndex].close)}
                stroke="#94A3B8"
                strokeWidth="1"
                strokeDasharray="3 3"
                opacity="0.45"
              />
              <circle
                cx={slotToX(hoverIndex)}
                cy={priceToY(shownCandles[hoverIndex].close)}
                r="3.5"
                fill="#6FAEB0"
                stroke="#0F141C"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* Bottom X-axis Session Markers */}
          {(totalSlots <= 25
            ? [1, 5, 10, 15, totalSlots]
            : [1, 15, 30, 50, 70]
          ).map((marker) => {
            if (marker > totalSlots) return null;
            const x = slotToX(marker - 1);
            return (
              <text
                key={marker}
                x={x}
                y={CHART_HEIGHT - 8}
                textAnchor="middle"
                fill={marker === decisionCandleIndex ? '#6FAEB0' : '#7B8A9E'}
                fontSize="10.5"
                fontFamily="JetBrains Mono, monospace"
              >
                T{marker}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
