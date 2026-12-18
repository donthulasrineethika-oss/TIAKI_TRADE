import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Info,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PracticeCompany, PracticeTimeframe } from '../../types/practice';
import {
  formatPrice,
  formatSignedPercent,
  formatVolume,
} from '../../utils/format';
import {
  calculateEMA,
  calculateRSI,
  calculateSMA,
  syncCandlesWithLiveLtp,
} from '../../utils/technicalIndicators';

type ChartStyle = 'candlestick' | 'line';
type PointerMode = 'inspect' | 'pan';
type ChartExplainKey = 'chartType' | 'sma' | 'ema' | 'rsi' | 'volume';

interface AdvancedTechnicalChartProps {
  company: PracticeCompany;
  timeframe: PracticeTimeframe;
  onTimeframeChange: (tf: PracticeTimeframe) => void;
}

const ALL_TIMEFRAMES: PracticeTimeframe[] = [
  '1D',
  '1W',
  '1M',
  '3M',
  '6M',
  '1Y',
  '5Y',
];

const CHART_WIDTH = 960;
const PAD_LEFT = 16;
const PAD_RIGHT = 76;
const PAD_TOP = 18;
const PRICE_HEIGHT = 250;
const VOLUME_HEIGHT = 58;
const RSI_HEIGHT = 96;
const X_AXIS_HEIGHT = 28;
const PANE_GAP = 14;

function buildPath(
  values: (number | null)[],
  slotToX: (idx: number) => number,
  valToY: (val: number) => number
): string {
  let d = '';
  let started = false;
  values.forEach((v, idx) => {
    if (v === null || !Number.isFinite(v)) {
      started = false;
      return;
    }
    const x = slotToX(idx).toFixed(1);
    const y = valToY(v).toFixed(1);
    d += `${started ? 'L' : 'M'} ${x} ${y} `;
    started = true;
  });
  return d.trim();
}

export const AdvancedTechnicalChart: React.FC<AdvancedTechnicalChartProps> = ({
  company,
  timeframe,
  onTimeframeChange,
}) => {
  const [chartStyle, setChartStyle] = useState<ChartStyle>('candlestick');
  const [showSma20, setShowSma20] = useState<boolean>(true);
  const [showSma50, setShowSma50] = useState<boolean>(false);
  const [showEma20, setShowEma20] = useState<boolean>(false);
  const [showEma50, setShowEma50] = useState<boolean>(false);
  const [showVolume, setShowVolume] = useState<boolean>(true);
  const [showRsi, setShowRsi] = useState<boolean>(true);
  const [showSR, setShowSR] = useState<boolean>(false);
  const [pointerMode, setPointerMode] = useState<PointerMode>('inspect');
  const [activeExplain, setActiveExplain] = useState<ChartExplainKey | null>(
    null
  );

  // Synced simulated candles using existing dataset + live simulated LTP
  const fullCandles = useMemo(
    () => syncCandlesWithLiveLtp(company.charts[timeframe], company.ltp),
    [company.charts, company.ltp, timeframe]
  );

  // Zoom window [viewStart, viewEnd)
  const [viewRange, setViewRange] = useState<[number, number]>([
    0,
    fullCandles.length,
  ]);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startRange: [number, number];
  }>({ active: false, startX: 0, startRange: [0, fullCandles.length] });

  // Reset zoom window whenever company or timeframe changes
  useEffect(() => {
    setViewRange([0, fullCandles.length]);
    setHoverIndex(null);
  }, [company.id, timeframe, fullCandles.length]);

  const minWindow = Math.min(10, fullCandles.length);
  const [rawStart, rawEnd] = viewRange;
  const viewStart = Math.max(
    0,
    Math.min(rawStart, Math.max(0, fullCandles.length - minWindow))
  );
  const viewEnd = Math.min(
    fullCandles.length,
    Math.max(viewStart + minWindow, rawEnd)
  );
  const isZoomed = viewStart > 0 || viewEnd < fullCandles.length;

  // Compute indicators on the FULL series first so zoomed windows retain accurate history
  const fullIndicators = useMemo(() => {
    return {
      sma20: calculateSMA(fullCandles, 20),
      sma50: calculateSMA(fullCandles, 50),
      ema20: calculateEMA(fullCandles, 20),
      ema50: calculateEMA(fullCandles, 50),
      rsi14: calculateRSI(fullCandles, 14),
    };
  }, [fullCandles]);

  const visibleCandles = useMemo(
    () => fullCandles.slice(viewStart, viewEnd),
    [fullCandles, viewStart, viewEnd]
  );

  const visibleIndicators = useMemo(
    () => ({
      sma20: fullIndicators.sma20.slice(viewStart, viewEnd),
      sma50: fullIndicators.sma50.slice(viewStart, viewEnd),
      ema20: fullIndicators.ema20.slice(viewStart, viewEnd),
      ema50: fullIndicators.ema50.slice(viewStart, viewEnd),
      rsi14: fullIndicators.rsi14.slice(viewStart, viewEnd),
    }),
    [fullIndicators, viewStart, viewEnd]
  );

  // Dynamic layout heights based on toggled panes
  const priceTop = PAD_TOP;
  const priceBottom = priceTop + PRICE_HEIGHT;
  const volumeTop = showVolume ? priceBottom + PANE_GAP : priceBottom;
  const volumeBottom = showVolume ? volumeTop + VOLUME_HEIGHT : priceBottom;
  const rsiTop = showRsi ? volumeBottom + PANE_GAP : volumeBottom;
  const rsiBottom = showRsi ? rsiTop + RSI_HEIGHT : volumeBottom;
  const totalHeight = rsiBottom + X_AXIS_HEIGHT;

  const plotWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const slotWidth = plotWidth / Math.max(1, visibleCandles.length);
  const bodyWidth = Math.max(4, Math.min(20, slotWidth * 0.62));

  const { minPrice, maxPrice, maxVolume, supportLevel, resistanceLevel } =
    useMemo(() => {
      if (visibleCandles.length === 0) {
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

      visibleCandles.forEach((c, idx) => {
        if (c.low < low) low = c.low;
        if (c.high > high) high = c.high;
        if (c.volume > vol) vol = c.volume;

        const overlays = [
          showSma20 ? visibleIndicators.sma20[idx] : null,
          showSma50 ? visibleIndicators.sma50[idx] : null,
          showEma20 ? visibleIndicators.ema20[idx] : null,
          showEma50 ? visibleIndicators.ema50[idx] : null,
        ];
        overlays.forEach((val) => {
          if (val !== null) {
            if (val < low) low = val;
            if (val > high) high = val;
          }
        });
      });

      const span = Math.max(high - low, high * 0.03, 1);
      return {
        minPrice: Math.max(0, low - span * 0.1),
        maxPrice: high + span * 0.1,
        maxVolume: vol,
        supportLevel: low + span * 0.08,
        resistanceLevel: high - span * 0.08,
      };
    }, [
      showEma20,
      showEma50,
      showSma20,
      showSma50,
      visibleCandles,
      visibleIndicators,
    ]);

  const slotToX = (idx: number) => PAD_LEFT + idx * slotWidth + slotWidth / 2;

  const priceToY = (price: number) => {
    const ratio = (price - minPrice) / Math.max(0.0001, maxPrice - minPrice);
    return priceTop + PRICE_HEIGHT * (1 - ratio);
  };

  const rsiToY = (val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    return rsiTop + RSI_HEIGHT * (1 - clamped / 100);
  };

  const yTicks = useMemo(() => {
    const ticks: number[] = [];
    for (let i = 0; i <= 4; i++) {
      ticks.push(minPrice + ((maxPrice - minPrice) * i) / 4);
    }
    return ticks;
  }, [minPrice, maxPrice]);

  const xTickIndices = useMemo(() => {
    const len = visibleCandles.length;
    if (len === 0) return [];
    const targetTicks = Math.min(6, len);
    const indices: number[] = [];
    for (let i = 0; i < targetTicks; i++) {
      const idx = Math.round((i * (len - 1)) / Math.max(1, targetTicks - 1));
      if (!indices.includes(idx)) indices.push(idx);
    }
    return indices;
  }, [visibleCandles.length]);

  const linePath = useMemo(() => {
    if (visibleCandles.length === 0) return '';
    return visibleCandles
      .map(
        (c, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${slotToX(idx).toFixed(1)} ${priceToY(c.close).toFixed(1)}`
      )
      .join(' ');
  }, [visibleCandles, minPrice, maxPrice, slotWidth]);

  const areaPath = useMemo(() => {
    if (!linePath || visibleCandles.length < 2) return '';
    const firstX = slotToX(0).toFixed(1);
    const lastX = slotToX(visibleCandles.length - 1).toFixed(1);
    const base = priceBottom.toFixed(1);
    return `${linePath} L ${lastX} ${base} L ${firstX} ${base} Z`;
  }, [linePath, priceBottom, visibleCandles.length, slotWidth]);

  const sma20Path = useMemo(
    () =>
      showSma20 ? buildPath(visibleIndicators.sma20, slotToX, priceToY) : '',
    [showSma20, visibleIndicators.sma20, minPrice, maxPrice, slotWidth]
  );
  const sma50Path = useMemo(
    () =>
      showSma50 ? buildPath(visibleIndicators.sma50, slotToX, priceToY) : '',
    [showSma50, visibleIndicators.sma50, minPrice, maxPrice, slotWidth]
  );
  const ema20Path = useMemo(
    () =>
      showEma20 ? buildPath(visibleIndicators.ema20, slotToX, priceToY) : '',
    [showEma20, visibleIndicators.ema20, minPrice, maxPrice, slotWidth]
  );
  const ema50Path = useMemo(
    () =>
      showEma50 ? buildPath(visibleIndicators.ema50, slotToX, priceToY) : '',
    [showEma50, visibleIndicators.ema50, minPrice, maxPrice, slotWidth]
  );
  const rsiPath = useMemo(
    () => (showRsi ? buildPath(visibleIndicators.rsi14, slotToX, rsiToY) : ''),
    [showRsi, visibleIndicators.rsi14, rsiTop, slotWidth]
  );

  // Zoom & Pan helpers
  const zoomBy = (direction: 'in' | 'out', focusRatio = 0.5) => {
    const currentLen = viewEnd - viewStart;
    const step = Math.max(2, Math.round(currentLen * 0.25));
    const nextLen =
      direction === 'in'
        ? Math.max(minWindow, currentLen - step)
        : Math.min(fullCandles.length, currentLen + step);

    if (nextLen === currentLen) return;
    const anchor = viewStart + currentLen * focusRatio;
    let nextStart = Math.round(anchor - nextLen * focusRatio);
    nextStart = Math.max(
      0,
      Math.min(nextStart, fullCandles.length - nextLen)
    );
    setViewRange([nextStart, nextStart + nextLen]);
    setHoverIndex(null);
  };

  const panBy = (deltaBars: number) => {
    const len = viewEnd - viewStart;
    const nextStart = Math.max(
      0,
      Math.min(viewStart + deltaBars, fullCandles.length - len)
    );
    setViewRange([nextStart, nextStart + len]);
    setHoverIndex(null);
  };

  // Non-passive wheel listener for smooth mouse-wheel zoom without console warnings
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 2) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const ratio =
        rect.width > 0
          ? Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
          : 0.5;
      zoomBy(e.deltaY < 0 ? 'in' : 'out', ratio);
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  });

  const updateHoverFromClientX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0) return;
    const relX = ((clientX - rect.left) / rect.width) * CHART_WIDTH;
    const idx = Math.floor((relX - PAD_LEFT) / slotWidth);
    if (idx >= 0 && idx < visibleCandles.length) {
      setHoverIndex(idx);
    } else {
      setHoverIndex(null);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pointerMode === 'pan' && isZoomed) {
      dragRef.current = {
        active: true,
        startX: e.clientX,
        startRange: [viewStart, viewEnd],
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      updateHoverFromClientX(e.clientX);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragRef.current.active && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const pxPerBar = Math.max(4, rect.width / Math.max(1, visibleCandles.length));
      const deltaBars = Math.round((dragRef.current.startX - e.clientX) / pxPerBar);
      const len = dragRef.current.startRange[1] - dragRef.current.startRange[0];
      const nextStart = Math.max(
        0,
        Math.min(
          dragRef.current.startRange[0] + deltaBars,
          fullCandles.length - len
        )
      );
      setViewRange([nextStart, nextStart + len]);
      return;
    }
    updateHoverFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const activeIdx =
    hoverIndex !== null && visibleCandles[hoverIndex]
      ? hoverIndex
      : visibleCandles.length - 1;

  const activeCandle = visibleCandles[activeIdx];
  const activeSma20 = visibleIndicators.sma20[activeIdx] ?? null;
  const activeSma50 = visibleIndicators.sma50[activeIdx] ?? null;
  const activeEma20 = visibleIndicators.ema20[activeIdx] ?? null;
  const activeEma50 = visibleIndicators.ema50[activeIdx] ?? null;
  const activeRsi14 = visibleIndicators.rsi14[activeIdx] ?? null;

  const activeChangePct = activeCandle
    ? ((activeCandle.close - activeCandle.open) / activeCandle.open) * 100
    : 0;

  const needsMoreBarsFor50 =
    (showSma50 || showEma50) && fullCandles.length < 50;

  const explainContent: Record<
    ChartExplainKey,
    { title: string; summary: string; liveNote: string; caution: string }
  > = {
    chartType: {
      title: 'Candlestick vs. Line Chart',
      summary:
        'A Candlestick chart displays Open, High, Low, and Close for each interval (green = closed higher, red = closed lower). A Line chart connects closing prices cleanly to show the overall trend.',
      liveNote: activeCandle
        ? `On the selected bar (${activeCandle.label}), ${company.ticker} opened at ${formatPrice(activeCandle.open)} and closed at ${formatPrice(activeCandle.close)}.`
        : 'Hover any bar to inspect Open, High, Low, and Close.',
      caution:
        'Short-term candlesticks can look noisy; zooming out to 6M, 1Y, or 5Y reveals broader price context.',
    },
    sma: {
      title: 'Simple Moving Average (SMA 20 & SMA 50)',
      summary:
        'SMA calculates the equal-weighted average closing price over the last 20 or 50 intervals, smoothing out daily zigzags.',
      liveNote:
        activeSma20 !== null
          ? `Latest SMA 20 is ${formatPrice(activeSma20)}${activeSma50 !== null ? ` and SMA 50 is ${formatPrice(activeSma50)}` : ' (switch to 1Y or 5Y for 50+ bars to plot SMA 50)'}.`
          : 'Switch to a wider timeframe or hover rightward candles where 20+ bars are available.',
      caution:
        'Moving averages are lagging indicators—they react AFTER prices have already moved.',
    },
    ema: {
      title: 'Exponential Moving Average (EMA 20 & EMA 50)',
      summary:
        'EMA also averages past closing prices, but gives extra weight to the most recent candles so it turns faster than an SMA.',
      liveNote:
        activeEma20 !== null
          ? `Latest EMA 20 is ${formatPrice(activeEma20)}${activeEma50 !== null ? ` and EMA 50 is ${formatPrice(activeEma50)}` : ''}.`
          : 'Hover later sessions in the chart to read EMA 20 / EMA 50 values.',
      caution:
        'Faster reaction can produce false crossovers during sideways, choppy markets.',
    },
    rsi: {
      title: 'Relative Strength Index — RSI (14)',
      summary:
        'RSI measures recent upward vs. downward momentum on a 0–100 scale using Wilder’s 14-period smoothing. Above 70 is commonly called "overbought" and below 30 "oversold".',
      liveNote:
        activeRsi14 !== null
          ? `${company.ticker}’s RSI (14) on ${activeCandle?.label ?? 'this bar'} is ${activeRsi14.toFixed(2)} (${activeRsi14 >= 70 ? 'Overbought Zone ≥ 70' : activeRsi14 <= 30 ? 'Oversold Zone ≤ 30' : 'Neutral 30–70 Zone'}).`
          : 'RSI (14) starts plotting from the 15th session onward.',
      caution:
        'In strong trends, RSI can remain above 70 or below 30 for weeks—it is never an automatic buy or sell signal.',
    },
    volume: {
      title: 'Trading Volume Bars',
      summary:
        'Each vertical bar beneath the chart shows how many sample shares traded during that interval.',
      liveNote: activeCandle
        ? `Sample volume for ${activeCandle.label} was ${formatVolume(activeCandle.volume)} shares.`
        : 'Volume bars help compare activity across sessions.',
      caution:
        'High volume confirms active participation, not future direction.',
    },
  };

  return (
    <div className="space-y-4">
      {/* Main Toolbar: Timeframes, Chart Style, Zoom/Pan */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* 7 Timeframes */}
          <div
            role="group"
            aria-label="Chart timeframe selector"
            className="flex flex-wrap items-center gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg"
          >
            {ALL_TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => onTimeframeChange(tf)}
                className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  timeframe === tf
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Chart Style + Zoom/Pan Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setChartStyle('candlestick')}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer whitespace-nowrap ${
                  chartStyle === 'candlestick'
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Candles
              </button>
              <button
                type="button"
                onClick={() => setChartStyle('line')}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer whitespace-nowrap ${
                  chartStyle === 'line'
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Line
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => zoomBy('in')}
                disabled={viewEnd - viewStart <= minWindow}
                aria-label="Zoom in"
                className="p-1.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-slate-200 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => zoomBy('out')}
                disabled={!isZoomed}
                aria-label="Zoom out"
                className="p-1.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-slate-200 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => panBy(-Math.max(2, Math.round((viewEnd - viewStart) * 0.25)))}
                disabled={viewStart <= 0}
                aria-label="Pan left"
                className="p-1.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => panBy(Math.max(2, Math.round((viewEnd - viewStart) * 0.25)))}
                disabled={viewEnd >= fullCandles.length}
                aria-label="Pan right"
                className="p-1.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-slate-200 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              {isZoomed && (
                <button
                  type="button"
                  onClick={() => setViewRange([0, fullCandles.length])}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Indicator Toggle Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setShowSma20((v) => !v)}
              className={`px-2.5 py-1 rounded border cursor-pointer whitespace-nowrap ${
                showSma20
                  ? 'bg-[#262016] border-[#54462D] text-[#D1AB6B]'
                  : 'bg-[#0F141C] border-slate-800 text-slate-400'
              }`}
            >
              SMA 20
            </button>
            <button
              type="button"
              onClick={() => setShowSma50((v) => !v)}
              className={`px-2.5 py-1 rounded border cursor-pointer whitespace-nowrap ${
                showSma50
                  ? 'bg-[#1B2738] border-[#344A68] text-[#88A7CC]'
                  : 'bg-[#0F141C] border-slate-800 text-slate-400'
              }`}
            >
              SMA 50
            </button>
            <button
              type="button"
              onClick={() => setShowEma20((v) => !v)}
              className={`px-2.5 py-1 rounded border cursor-pointer whitespace-nowrap ${
                showEma20
                  ? 'bg-[#221F30] border-[#433D5C] text-[#A49AC2]'
                  : 'bg-[#0F141C] border-slate-800 text-slate-400'
              }`}
            >
              EMA 20
            </button>
            <button
              type="button"
              onClick={() => setShowEma50((v) => !v)}
              className={`px-2.5 py-1 rounded border cursor-pointer whitespace-nowrap ${
                showEma50
                  ? 'bg-[#2B1F25] border-[#543A47] text-[#C28D9E]'
                  : 'bg-[#0F141C] border-slate-800 text-slate-400'
              }`}
            >
              EMA 50
            </button>
            <button
              type="button"
              onClick={() => setShowVolume((v) => !v)}
              className={`px-2.5 py-1 rounded border cursor-pointer whitespace-nowrap ${
                showVolume
                  ? 'bg-[#172B23] border-[#2D5544] text-[#86BA9C]'
                  : 'bg-[#0F141C] border-slate-800 text-slate-400'
              }`}
            >
              Volume
            </button>
            <button
              type="button"
              onClick={() => setShowRsi((v) => !v)}
              className={`px-2.5 py-1 rounded border cursor-pointer whitespace-nowrap ${
                showRsi
                  ? 'bg-[#192B32] border-[#3B6D73] text-[#8BBEC0]'
                  : 'bg-[#0F141C] border-slate-800 text-slate-400'
              }`}
            >
              RSI 14
            </button>
            <button
              type="button"
              onClick={() => setShowSR((v) => !v)}
              className={`px-2.5 py-1 rounded border cursor-pointer whitespace-nowrap ${
                showSR
                  ? 'bg-slate-800 border-slate-600 text-slate-200'
                  : 'bg-[#0F141C] border-slate-800 text-slate-400'
              }`}
            >
              Support / Resistance
            </button>
          </div>

          {isZoomed && (
            <div className="flex items-center gap-1 p-0.5 bg-[#0F141C] border border-slate-800 rounded-lg text-[11px]">
              <button
                type="button"
                onClick={() => setPointerMode('inspect')}
                className={`px-2 py-1 rounded cursor-pointer whitespace-nowrap ${
                  pointerMode === 'inspect'
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400'
                }`}
              >
                Inspect Touch
              </button>
              <button
                type="button"
                onClick={() => setPointerMode('pan')}
                className={`px-2 py-1 rounded cursor-pointer whitespace-nowrap ${
                  pointerMode === 'pan'
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400'
                }`}
              >
                Drag Pan
              </button>
            </div>
          )}
        </div>

        {needsMoreBarsFor50 && (
          <div className="text-[11px] font-mono text-[#C89F5D]">
            Note: SMA 50 &amp; EMA 50 require at least 50 bars — switch to 1Y (52
            bars) or 5Y (60 bars) to display 50-period lines without inventing
            history.
          </div>
        )}
      </div>

      {/* Main Chart Container */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
        {/* Live OHLCV + Indicator Values Readout */}
        <div className="px-4 py-3 border-b border-slate-800/80 bg-[#131A24] space-y-1.5">
          {activeCandle && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
              <span className="text-[#7BB1B4] font-semibold">
                {company.ticker} · {timeframe} · {activeCandle.label}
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
          )}

          {/* Active Indicator Values */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums">
            {showSma20 && (
              <span className="text-[#C89F5D]">
                SMA(20): {activeSma20 !== null ? formatPrice(activeSma20) : '—'}
              </span>
            )}
            {showSma50 && (
              <span className="text-[#88A7CC]">
                SMA(50): {activeSma50 !== null ? formatPrice(activeSma50) : '—'}
              </span>
            )}
            {showEma20 && (
              <span className="text-[#A49AC2]">
                EMA(20): {activeEma20 !== null ? formatPrice(activeEma20) : '—'}
              </span>
            )}
            {showEma50 && (
              <span className="text-[#C28D9E]">
                EMA(50): {activeEma50 !== null ? formatPrice(activeEma50) : '—'}
              </span>
            )}
            {showRsi && (
              <span
                className={
                  activeRsi14 !== null && activeRsi14 >= 70
                    ? 'text-[#D68B92]'
                    : activeRsi14 !== null && activeRsi14 <= 30
                      ? 'text-[#79B895]'
                      : 'text-[#7BB1B4]'
                }
              >
                RSI(14): {activeRsi14 !== null ? activeRsi14.toFixed(2) : '—'}
              </span>
            )}
            <span className="text-slate-500 ml-auto">
              Bars {viewStart + 1}–{viewEnd} of {fullCandles.length} (Simulated)
            </span>
          </div>
        </div>

        {/* Interactive SVG Canvas */}
        <div ref={stageRef} className="terminal-grid-bg select-none">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${CHART_WIDTH} ${totalHeight}`}
            className={`w-full h-auto block touch-pan-y ${
              pointerMode === 'pan' && isZoomed
                ? 'cursor-grab active:cursor-grabbing'
                : 'cursor-crosshair'
            }`}
            role="img"
            aria-label={`${company.ticker} ${timeframe} interactive technical analysis chart`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => {
              dragRef.current.active = false;
              setHoverIndex(null);
            }}
          >
            <defs>
              <linearGradient
                id={`lineArea-${company.id}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#6FAEB0" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#6FAEB0" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Price Gridlines */}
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
                    ₹
                    {tick >= 1000
                      ? Math.round(tick).toLocaleString('en-IN')
                      : tick.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Support & Resistance Zones */}
            {showSR && (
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
                  y={priceToY(resistanceLevel) - 5}
                  fill="#CA7C83"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Resistance Zone (Concept)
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
                  y={priceToY(supportLevel) + 12}
                  fill="#6DB08D"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Support Zone (Concept)
                </text>
              </g>
            )}

            {/* Price Series: Candlestick or Line */}
            {chartStyle === 'candlestick' ? (
              visibleCandles.map((candle, idx) => {
                const x = slotToX(idx);
                const isBull = candle.close >= candle.open;
                const color = isBull ? '#529D78' : '#B9656D';

                const yHigh = priceToY(candle.high);
                const yLow = priceToY(candle.low);
                const yOpen = priceToY(candle.open);
                const yClose = priceToY(candle.close);
                const bodyTop = Math.min(yOpen, yClose);
                const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));

                return (
                  <g key={candle.index}>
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
              })
            ) : (
              <g>
                {areaPath && (
                  <path
                    d={areaPath}
                    fill={`url(#lineArea-${company.id})`}
                  />
                )}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#6FAEB0"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                )}
              </g>
            )}

            {/* Moving Average Overlays */}
            {sma20Path && (
              <path
                d={sma20Path}
                fill="none"
                stroke="#C29852"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            )}
            {sma50Path && (
              <path
                d={sma50Path}
                fill="none"
                stroke="#7A9CC6"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            )}
            {ema20Path && (
              <path
                d={ema20Path}
                fill="none"
                stroke="#9A8FB8"
                strokeWidth="1.6"
                strokeDasharray="4 2"
                strokeLinejoin="round"
              />
            )}
            {ema50Path && (
              <path
                d={ema50Path}
                fill="none"
                stroke="#B98395"
                strokeWidth="1.6"
                strokeDasharray="4 2"
                strokeLinejoin="round"
              />
            )}

            {/* Volume Pane */}
            {showVolume && (
              <g>
                <line
                  x1={PAD_LEFT}
                  y1={volumeTop - 4}
                  x2={CHART_WIDTH - PAD_RIGHT}
                  y2={volumeTop - 4}
                  stroke="#222B3A"
                />
                <text
                  x={PAD_LEFT + 4}
                  y={volumeTop + 9}
                  fill="#7B8A9E"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  VOLUME
                </text>
                {visibleCandles.map((candle, idx) => {
                  const x = slotToX(idx);
                  const isBull = candle.close >= candle.open;
                  const volH = Math.max(
                    2,
                    (candle.volume / Math.max(1, maxVolume)) * (VOLUME_HEIGHT - 12)
                  );
                  const volY = volumeBottom - volH;
                  return (
                    <rect
                      key={`vol-${candle.index}`}
                      x={x - bodyWidth / 2}
                      y={volY}
                      width={bodyWidth}
                      height={volH}
                      fill={isBull ? '#529D78' : '#B9656D'}
                      opacity="0.38"
                      rx="1"
                    />
                  );
                })}
              </g>
            )}

            {/* Separate RSI (14) Pane */}
            {showRsi && (
              <g>
                <line
                  x1={PAD_LEFT}
                  y1={rsiTop - 4}
                  x2={CHART_WIDTH - PAD_RIGHT}
                  y2={rsiTop - 4}
                  stroke="#222B3A"
                />
                {/* Shaded 30-70 Zone */}
                <rect
                  x={PAD_LEFT}
                  y={rsiToY(70)}
                  width={plotWidth}
                  height={rsiToY(30) - rsiToY(70)}
                  fill="#222B3A"
                  opacity="0.24"
                />
                {[70, 50, 30].map((level) => (
                  <g key={`rsi-lvl-${level}`}>
                    <line
                      x1={PAD_LEFT}
                      y1={rsiToY(level)}
                      x2={CHART_WIDTH - PAD_RIGHT}
                      y2={rsiToY(level)}
                      stroke={
                        level === 70
                          ? '#CA7C83'
                          : level === 30
                            ? '#6DB08D'
                            : '#334155'
                      }
                      strokeDasharray={level === 50 ? '2 3' : '4 3'}
                      opacity={level === 50 ? 0.6 : 0.7}
                    />
                    <text
                      x={CHART_WIDTH - PAD_RIGHT + 8}
                      y={rsiToY(level) + 3.5}
                      fill={
                        level === 70
                          ? '#CA7C83'
                          : level === 30
                            ? '#6DB08D'
                            : '#7B8A9E'
                      }
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {level}
                    </text>
                  </g>
                ))}
                <text
                  x={PAD_LEFT + 4}
                  y={rsiTop + 10}
                  fill="#6FAEB0"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  RSI (14)
                </text>
                {rsiPath && (
                  <path
                    d={rsiPath}
                    fill="none"
                    stroke="#6FAEB0"
                    strokeWidth="1.65"
                    strokeLinejoin="round"
                  />
                )}
              </g>
            )}

            {/* X-Axis Labels */}
            {xTickIndices.map((idx) => {
              const candle = visibleCandles[idx];
              if (!candle) return null;
              return (
                <text
                  key={`x-${candle.index}`}
                  x={slotToX(idx)}
                  y={totalHeight - 8}
                  textAnchor="middle"
                  fill="#7B8A9E"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {candle.label}
                </text>
              );
            })}

            {/* Synchronized Crosshair Across Price, Volume & RSI */}
            {hoverIndex !== null && visibleCandles[hoverIndex] && (
              <g pointerEvents="none">
                <line
                  x1={slotToX(hoverIndex)}
                  y1={priceTop}
                  x2={slotToX(hoverIndex)}
                  y2={rsiBottom}
                  stroke="#94A3B8"
                  strokeDasharray="3 3"
                  opacity="0.7"
                />
                <line
                  x1={PAD_LEFT}
                  y1={priceToY(visibleCandles[hoverIndex].close)}
                  x2={CHART_WIDTH - PAD_RIGHT}
                  y2={priceToY(visibleCandles[hoverIndex].close)}
                  stroke="#475569"
                  strokeDasharray="3 3"
                  opacity="0.7"
                />
                <circle
                  cx={slotToX(hoverIndex)}
                  cy={priceToY(visibleCandles[hoverIndex].close)}
                  r="3.5"
                  fill="#6FAEB0"
                  stroke="#0F141C"
                  strokeWidth="1.5"
                />
                {showRsi && visibleIndicators.rsi14[hoverIndex] !== null && (
                  <circle
                    cx={slotToX(hoverIndex)}
                    cy={rsiToY(visibleIndicators.rsi14[hoverIndex] as number)}
                    r="3.2"
                    fill="#6FAEB0"
                    stroke="#0F141C"
                    strokeWidth="1.5"
                  />
                )}
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Explain This Indicator Bar */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Info className="w-4 h-4 text-[#6EA3A7] shrink-0" />
            <span>
              Click <strong className="text-slate-100">Explain This</strong> on
              any tool to learn how beginners read it:
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'chartType', label: 'Candles vs Line' },
                { key: 'sma', label: 'SMA 20 / 50' },
                { key: 'ema', label: 'EMA 20 / 50' },
                { key: 'rsi', label: 'RSI 14' },
                { key: 'volume', label: 'Volume' },
              ] as { key: ChartExplainKey; label: string }[]
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  setActiveExplain((prev) =>
                    prev === item.key ? null : item.key
                  )
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer whitespace-nowrap ${
                  activeExplain === item.key
                    ? 'bg-[#192B32] text-[#8BBEC0] border-[#3B6D73]'
                    : 'bg-[#0F141C] text-slate-300 hover:text-[#96C2C4] border-slate-800'
                }`}
              >
                <HelpCircle className="w-3 h-3 shrink-0" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {activeExplain && (
          <div className="bg-[#0F141C] border border-[#2E555E] rounded-lg p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#7BB1B4]">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Explain This: {explainContent[activeExplain].title}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveExplain(null)}
                aria-label="Close chart indicator explanation"
                className="text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs leading-relaxed">
              <div className="space-y-1">
                <div className="font-mono text-slate-400">How It Works</div>
                <p className="text-slate-200">
                  {explainContent[activeExplain].summary}
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[#6EA3A7]">Live Reading</div>
                <p className="text-slate-200">
                  {explainContent[activeExplain].liveNote}
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[#C89F5D]">Beginner Caution</div>
                <p className="text-slate-300">
                  {explainContent[activeExplain].caution}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
