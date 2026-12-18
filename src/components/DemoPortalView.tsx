import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  Info,
  LineChart,
  Newspaper,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  DEMO_INDICES,
  DEMO_NEWS,
  DEMO_STOCKS,
  DemoStock,
  PortalTimeframe,
} from '../data/introAcademyData';
import { PortalStockChart } from './PortalStockChart';
import {
  formatINR,
  formatPrice,
  formatSignedINR,
  formatSignedPercent,
  formatVolume,
} from '../utils/format';

export type PortalSubTab =
  | 'overview'
  | 'watchlist'
  | 'details'
  | 'chart'
  | 'fundamentals'
  | 'portfolio';

interface VirtualHolding {
  stockId: string;
  ticker: string;
  name: string;
  shares: number;
  avgPrice: number;
}

interface VirtualOrderLog {
  id: string;
  side: 'BUY' | 'SELL';
  orderType: 'MARKET' | 'LIMIT';
  ticker: string;
  shares: number;
  price: number;
  totalValue: number;
  note: string;
}

interface DemoPortalViewProps {
  practiceMode?: boolean;
  onProceedToPartThree?: () => void;
  onSwitchToBlindMode?: () => void;
}

const STARTING_PRACTICE_CASH = 100_000;

export const DemoPortalView: React.FC<DemoPortalViewProps> = ({
  practiceMode = false,
  onProceedToPartThree,
  onSwitchToBlindMode,
}) => {
  const [subTab, setSubTab] = useState<PortalSubTab>('overview');
  const [marketOpen, setMarketOpen] = useState<boolean>(true);
  const [selectedStockId, setSelectedStockId] = useState<string>(
    DEMO_STOCKS[0].id
  );
  const [timeframe, setTimeframe] = useState<PortalTimeframe>('1M');
  const [showMa, setShowMa] = useState<boolean>(true);
  const [showSupportResistance, setShowSupportResistance] =
    useState<boolean>(true);

  // Simulated price overrides for Smart Investment Practice mode
  const [priceMoves, setPriceMoves] = useState<Record<string, number>>({});
  const [tickCount, setTickCount] = useState<number>(0);

  // Virtual Portfolio Sandbox state (used in Smart Investment Practice mode)
  const [virtualCash, setVirtualCash] = useState<number>(
    STARTING_PRACTICE_CASH
  );
  const [holdings, setHoldings] = useState<Record<string, VirtualHolding>>(
    {}
  );
  const [orderLogs, setOrderLogs] = useState<VirtualOrderLog[]>([]);
  const [orderSide, setOrderSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [orderQty, setOrderQty] = useState<number>(10);
  const [limitPriceInput, setLimitPriceInput] = useState<string>('');
  const [orderMessage, setOrderMessage] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const stocksWithLiveSample = useMemo<DemoStock[]>(() => {
    return DEMO_STOCKS.map((s) => {
      const ltp = priceMoves[s.id] ?? s.ltp;
      return {
        ...s,
        ltp,
        dayHigh: Math.max(s.dayHigh, ltp),
        dayLow: Math.min(s.dayLow, ltp),
      };
    });
  }, [priceMoves]);

  const selectedStock =
    stocksWithLiveSample.find((s) => s.id === selectedStockId) ??
    stocksWithLiveSample[0];

  const gainers = useMemo(
    () =>
      [...stocksWithLiveSample]
        .filter((s) => s.ltp >= s.prevClose)
        .sort(
          (a, b) =>
            (b.ltp - b.prevClose) / b.prevClose -
            (a.ltp - a.prevClose) / a.prevClose
        ),
    [stocksWithLiveSample]
  );

  const losers = useMemo(
    () =>
      [...stocksWithLiveSample]
        .filter((s) => s.ltp < s.prevClose)
        .sort(
          (a, b) =>
            (a.ltp - a.prevClose) / a.prevClose -
            (b.ltp - b.prevClose) / b.prevClose
        ),
    [stocksWithLiveSample]
  );

  const selectStockAndOpen = (
    stockId: string,
    targetTab: PortalSubTab = 'details'
  ) => {
    const target = stocksWithLiveSample.find((s) => s.id === stockId);
    setSelectedStockId(stockId);
    if (target) {
      setLimitPriceInput(target.ltp.toFixed(2));
    }
    setOrderMessage(null);
    setSubTab(targetTab);
  };

  // Simulate realistic up/down sample moves in Smart Investment Practice
  const handleSimulateMarketTick = () => {
    const nextTick = tickCount + 1;
    setTickCount(nextTick);
    setPriceMoves((prev) => {
      const updated: Record<string, number> = { ...prev };
      DEMO_STOCKS.forEach((s, idx) => {
        const current = prev[s.id] ?? s.ltp;
        const pctSwing = Math.sin(nextTick * 1.7 + idx * 2.3) * 0.032;
        updated[s.id] = Number(Math.max(20, current * (1 + pctSwing)).toFixed(2));
      });
      return updated;
    });
    setOrderMessage({
      kind: 'ok',
      text: 'Simulated market session updated: sample prices moved both up and down to reflect real market volatility.',
    });
  };

  const handlePlaceVirtualOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setOrderMessage(null);

    if (!marketOpen) {
      setOrderMessage({
        kind: 'err',
        text: 'Simulated market is currently Closed. Toggle Market Status to Open to practice placing an order.',
      });
      return;
    }

    const qty = Math.floor(Number(orderQty));
    if (!Number.isFinite(qty) || qty <= 0) {
      setOrderMessage({
        kind: 'err',
        text: 'Enter a quantity of at least 1 share.',
      });
      return;
    }

    const parsedLimit = Number(limitPriceInput || selectedStock.ltp);
    if (
      orderType === 'LIMIT' &&
      (!Number.isFinite(parsedLimit) || parsedLimit <= 0)
    ) {
      setOrderMessage({
        kind: 'err',
        text: 'Enter a valid positive limit price.',
      });
      return;
    }

    const execPrice =
      orderType === 'MARKET'
        ? selectedStock.ltp
        : Number(parsedLimit.toFixed(2));

    if (orderSide === 'BUY') {
      if (orderType === 'LIMIT' && execPrice < selectedStock.ltp) {
        setOrderMessage({
          kind: 'err',
          text: `Limit Buy at ${formatPrice(execPrice, '₹')} would wait because current sample price (${formatPrice(selectedStock.ltp, '₹')}) is higher. Raise your limit or use a Market Order for this demo.`,
        });
        return;
      }
      const fillPrice =
        orderType === 'LIMIT' ? Math.min(execPrice, selectedStock.ltp) : execPrice;
      const orderValue = Number((fillPrice * qty).toFixed(2));
      if (orderValue > virtualCash) {
        setOrderMessage({
          kind: 'err',
          text: `Insufficient virtual cash. Order needs ${formatINR(orderValue)}, available virtual balance is ${formatINR(virtualCash)}.`,
        });
        return;
      }

      const existing = holdings[selectedStock.id];
      const totalShares = (existing?.shares ?? 0) + qty;
      const totalCost =
        (existing ? existing.shares * existing.avgPrice : 0) + orderValue;
      const nextAvg = totalCost / totalShares;

      setVirtualCash((c) => Number((c - orderValue).toFixed(2)));
      setHoldings((prev) => ({
        ...prev,
        [selectedStock.id]: {
          stockId: selectedStock.id,
          ticker: selectedStock.ticker,
          name: selectedStock.name,
          shares: totalShares,
          avgPrice: Number(nextAvg.toFixed(2)),
        },
      }));
      setOrderLogs((prev) => [
        {
          id: `${Date.now()}`,
          side: 'BUY',
          orderType,
          ticker: selectedStock.ticker,
          shares: qty,
          price: fillPrice,
          totalValue: orderValue,
          note: 'Virtual educational purchase recorded',
        },
        ...prev,
      ]);
      setOrderMessage({
        kind: 'ok',
        text: `Virtual BUY filled: ${qty} shares of ${selectedStock.ticker} at ${formatPrice(fillPrice, '₹')} (${formatINR(orderValue)}).`,
      });
    } else {
      const existing = holdings[selectedStock.id];
      if (!existing || existing.shares < qty) {
        setOrderMessage({
          kind: 'err',
          text: `You currently hold ${existing?.shares ?? 0} virtual shares of ${selectedStock.ticker}. You cannot sell ${qty}.`,
        });
        return;
      }
      if (orderType === 'LIMIT' && execPrice > selectedStock.ltp) {
        setOrderMessage({
          kind: 'err',
          text: `Limit Sell at ${formatPrice(execPrice, '₹')} would wait because current sample price (${formatPrice(selectedStock.ltp, '₹')}) is lower. Lower your limit or use Market Order.`,
        });
        return;
      }
      const fillPrice =
        orderType === 'LIMIT' ? Math.max(execPrice, selectedStock.ltp) : execPrice;
      const proceeds = Number((fillPrice * qty).toFixed(2));
      const remainingShares = existing.shares - qty;

      setVirtualCash((c) => Number((c + proceeds).toFixed(2)));
      setHoldings((prev) => {
        const next = { ...prev };
        if (remainingShares <= 0) {
          delete next[selectedStock.id];
        } else {
          next[selectedStock.id] = { ...existing, shares: remainingShares };
        }
        return next;
      });
      setOrderLogs((prev) => [
        {
          id: `${Date.now()}`,
          side: 'SELL',
          orderType,
          ticker: selectedStock.ticker,
          shares: qty,
          price: fillPrice,
          totalValue: proceeds,
          note: 'Virtual educational sale recorded',
        },
        ...prev,
      ]);
      setOrderMessage({
        kind: 'ok',
        text: `Virtual SELL filled: ${qty} shares of ${selectedStock.ticker} at ${formatPrice(fillPrice, '₹')} (${formatINR(proceeds)}).`,
      });
    }
  };

  const holdingList = Object.values(holdings);
  const holdingsValue = holdingList.reduce((sum, h) => {
    const live = stocksWithLiveSample.find((s) => s.id === h.stockId);
    return sum + h.shares * (live?.ltp ?? h.avgPrice);
  }, 0);
  const totalPracticeValue = virtualCash + holdingsValue;
  const totalPracticePnl = totalPracticeValue - STARTING_PRACTICE_CASH;

  const dayDiff = selectedStock.ltp - selectedStock.prevClose;
  const dayDiffPct = (dayDiff / selectedStock.prevClose) * 100;

  return (
    <div className="space-y-6">
      {/* Mandatory Educational Disclaimer Banner */}
      <div className="bg-[#161E2A] border border-[#54462D] rounded-xl px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-mono font-semibold text-[#C89F5D]">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>EDUCATIONAL SIMULATION — VIRTUAL MONEY ONLY</span>
        </div>
        <div className="text-xs text-slate-400">
          Fictional companies & sample prices for learning only · Not a real
          brokerage or investment advice
        </div>
      </div>

      {/* Header & Sub-Portal Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            {practiceMode
              ? 'Mode 2 · Smart Investment Practice'
              : 'Part 2 of 3 · Interactive Demo Stock Market Portal'}
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-100 mt-1 text-balance">
            {practiceMode
              ? 'Analyze Sample Companies & Practice Virtual Investing'
              : 'Explore What Real Stock Market Portals Show'}
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            {practiceMode
              ? 'Review market indices, watchlists, candlestick charts, and company fundamentals before placing virtual practice orders.'
              : 'Click through Market Overview, Watchlist, Stock Details, Interactive Charts, and Company Fundamentals—every number includes a plain-English explanation.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {practiceMode && (
            <button
              type="button"
              onClick={handleSimulateMarketTick}
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-[#7BB1B4] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>Simulate Price Move</span>
            </button>
          )}
          {!practiceMode && onProceedToPartThree && (
            <button
              type="button"
              onClick={onProceedToPartThree}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Continue to Part 3: Virtual Trade Demo</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
          {practiceMode && onSwitchToBlindMode && (
            <button
              type="button"
              onClick={onSwitchToBlindMode}
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Switch to Blind Time Machine</span>
            </button>
          )}
        </div>
      </div>

      {/* Portal Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#161E2A] border border-slate-800/90 rounded-xl w-fit max-w-full overflow-x-auto">
        {(
          [
            { id: 'overview', label: 'A. Market Overview' },
            { id: 'watchlist', label: 'B. Watchlist' },
            { id: 'details', label: 'C. Stock Details' },
            { id: 'chart', label: 'D. Stock Chart & Candles' },
            { id: 'fundamentals', label: 'E. Company Fundamentals' },
            ...(practiceMode
              ? [{ id: 'portfolio' as PortalSubTab, label: 'F. Virtual Holdings & Orders' }]
              : []),
          ] as { id: PortalSubTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === tab.id
                ? 'bg-slate-800 text-[#7BB1B4]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Practice Mode Mini Virtual Portfolio Bar */}
      {practiceMode && (
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl px-5 py-3.5 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-slate-400">Virtual Cash</div>
            <div className="text-base font-mono font-bold text-slate-100 tabular-nums mt-0.5">
              {formatINR(virtualCash)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Holdings Value</div>
            <div className="text-base font-mono font-bold text-slate-100 tabular-nums mt-0.5">
              {formatINR(holdingsValue)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Total Portfolio</div>
            <div className="text-base font-mono font-bold text-[#7BB1B4] tabular-nums mt-0.5">
              {formatINR(totalPracticeValue)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Virtual P&amp;L</div>
            <div
              className={`text-base font-mono font-bold tabular-nums mt-0.5 ${
                totalPracticePnl > 0
                  ? 'text-[#68AD87]'
                  : totalPracticePnl < 0
                    ? 'text-[#CC7B82]'
                    : 'text-slate-300'
              }`}
            >
              {totalPracticePnl > 0 ? '▲ ' : totalPracticePnl < 0 ? '▼ ' : ''}
              {formatSignedINR(totalPracticePnl)}
            </div>
          </div>
        </div>
      )}

      {/* ==================== A. MARKET OVERVIEW ==================== */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* Indices + Simulated Market Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DEMO_INDICES.map((idx) => (
              <div
                key={idx.name}
                className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-2"
              >
                <div className="text-xs font-mono text-slate-400">
                  {idx.exchange}
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-lg font-semibold text-slate-100">
                    {idx.name}
                  </div>
                  <div className="text-xl font-mono font-bold text-slate-100 tabular-nums">
                    {idx.value.toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                    })}
                  </div>
                </div>
                <div className="text-xs font-mono text-[#68AD87] tabular-nums">
                  ▲ +{idx.change.toFixed(2)} (+{idx.changePct.toFixed(2)}%)
                </div>
                <p className="text-xs text-slate-400 pt-2 border-t border-slate-800/70 leading-relaxed">
                  {idx.note}
                </p>
              </div>
            ))}

            {/* Market Status Card */}
            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-xs font-mono text-slate-400">
                  Exchange Session Status (Simulated)
                </div>
                <div
                  className={`text-lg font-semibold mt-1 ${
                    marketOpen ? 'text-[#68AD87]' : 'text-[#C89F5D]'
                  }`}
                >
                  {marketOpen ? 'Market Open (Simulated)' : 'Market Closed (Simulated)'}
                </div>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  Real Indian equity markets (NSE/BSE) normally trade Monday to
                  Friday, 9:15 AM – 3:30 PM IST. Outside those hours, live order
                  matching pauses.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMarketOpen((v) => !v)}
                className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
              >
                Toggle Simulated Status ({marketOpen ? 'Set Closed' : 'Set Open'})
              </button>
            </div>
          </div>

          {/* Top Gaining & Top Declining Sample Stocks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#68AD87] shrink-0" />
                    <span>Top Gaining Sample Stocks</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Shows which companies rose most compared to yesterday’s
                    closing price—never a guarantee they will keep rising.
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-800/70">
                {gainers.map((s) => {
                  const pct = ((s.ltp - s.prevClose) / s.prevClose) * 100;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectStockAndOpen(s.id, 'details')}
                      className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-900/50 px-2 rounded transition-colors cursor-pointer"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-100">
                          {s.name}
                        </div>
                        <div className="text-xs font-mono text-slate-400">
                          {s.ticker} · {s.sector}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-sm text-slate-100 font-semibold">
                          {formatPrice(s.ltp, '₹')}
                        </div>
                        <div className="text-xs text-[#68AD87]">
                          ▲ {formatSignedPercent(pct)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-[#CC7B82] shrink-0" />
                  <span>Top Declining Sample Stocks</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Shows stocks trading below yesterday’s close—helps investors
                  check whether a drop reflects temporary volatility or deeper
                  business risks.
                </p>
              </div>
              <div className="divide-y divide-slate-800/70">
                {losers.map((s) => {
                  const pct = ((s.ltp - s.prevClose) / s.prevClose) * 100;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectStockAndOpen(s.id, 'details')}
                      className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-900/50 px-2 rounded transition-colors cursor-pointer"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-100">
                          {s.name}
                        </div>
                        <div className="text-xs font-mono text-slate-400">
                          {s.ticker} · {s.sector}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-sm text-slate-100 font-semibold">
                          {formatPrice(s.ltp, '₹')}
                        </div>
                        <div className="text-xs text-[#CC7B82]">
                          ▼ {formatSignedPercent(pct)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Fictional Educational News Headlines */}
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                  <Newspaper className="w-4 h-4 text-[#6EA3A7] shrink-0" />
                  <span>Market News (Fictional Educational Headlines)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Investors read news to understand business updates—not to react
                  blindly to a single headline.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {DEMO_NEWS.map((item) => (
                <article
                  key={item.id}
                  className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-4 space-y-2"
                >
                  <div className="text-xs font-mono text-[#6EA3A7]">
                    {item.category}
                  </div>
                  <h4 className="text-sm font-semibold text-slate-100 leading-snug">
                    {item.headline}
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {item.summary}
                  </p>
                  <div className="pt-2 border-t border-slate-800/70 text-xs text-slate-300 leading-relaxed">
                    <span className="text-[#C89F5D] font-medium">
                      Why learners watch:{' '}
                    </span>
                    {item.whyReadersWatch}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== B. WATCHLIST ==================== */}
      {subTab === 'watchlist' && (
        <div className="space-y-5">
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-100">
                  Sample Stock Watchlist (Click Any Company to Inspect)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  A watchlist lets you track companies you are studying in one
                  table before making any decision.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800/80 text-xs text-slate-400 font-medium">
                    <th className="py-3 px-4">Company &amp; Ticker</th>
                    <th className="py-3 px-4 text-right">Last Traded Price</th>
                    <th className="py-3 px-4 text-right">Change (₹)</th>
                    <th className="py-3 px-4 text-right">Change (%)</th>
                    <th className="py-3 px-4 text-right">Volume</th>
                    <th className="py-3 px-4 text-right">Day High</th>
                    <th className="py-3 px-4 text-right">Day Low</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm">
                  {stocksWithLiveSample.map((s) => {
                    const chg = s.ltp - s.prevClose;
                    const chgPct = (chg / s.prevClose) * 100;
                    const isUp = chg >= 0;
                    return (
                      <tr
                        key={s.id}
                        onClick={() => selectStockAndOpen(s.id, 'details')}
                        className="hover:bg-slate-900/50 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-100">
                            {s.name}
                          </div>
                          <div className="text-xs font-mono text-[#6EA3A7]">
                            {s.ticker}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-100">
                          {formatPrice(s.ltp, '₹')}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-mono tabular-nums text-xs ${
                            isUp ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                          }`}
                        >
                          {chg >= 0 ? '+' : ''}
                          {chg.toFixed(2)}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium ${
                            isUp ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                          }`}
                        >
                          {isUp ? '▲' : '▼'} {formatSignedPercent(chgPct)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-300">
                          {formatVolume(s.volume)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-300">
                          {formatPrice(s.dayHigh, '₹')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-300">
                          {formatPrice(s.dayLow, '₹')}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <span className="text-xs font-medium text-[#6EA3A7] hover:text-[#96C2C4]">
                            Inspect →
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Column Definitions Guide */}
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs leading-relaxed">
            <div>
              <div className="font-semibold text-slate-200">
                Ticker Symbol
              </div>
              <p className="text-slate-400 mt-1">
                Short unique code identifying the company on an exchange (e.g.,{' '}
                <span className="font-mono text-[#7BB1B4]">ABCTECH</span>).
              </p>
            </div>
            <div>
              <div className="font-semibold text-slate-200">
                Last Traded Price (LTP)
              </div>
              <p className="text-slate-400 mt-1">
                The most recent price at which a buyer and seller matched one
                share.
              </p>
            </div>
            <div>
              <div className="font-semibold text-slate-200">
                Change &amp; % Change
              </div>
              <p className="text-slate-400 mt-1">
                How much the price moved compared to yesterday’s closing price.
              </p>
            </div>
            <div>
              <div className="font-semibold text-slate-200">
                Volume &amp; Day High/Low
              </div>
              <p className="text-slate-400 mt-1">
                Total shares traded today, plus the highest and lowest prices
                reached during the day.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== C. STOCK DETAILS PAGE ==================== */}
      {subTab === 'details' && (
        <div className="space-y-6">
          {/* Quick Company Picker Strip */}
          <div className="flex flex-wrap items-center gap-2">
            {stocksWithLiveSample.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => selectStockAndOpen(s.id, 'details')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer ${
                  s.id === selectedStock.id
                    ? 'bg-slate-800 text-[#7BB1B4] border-slate-700'
                    : 'bg-[#161E2A] text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {s.ticker}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 cols: Quote Metrics with Beginner Explanations */}
            <div className="lg:col-span-8 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-800/80">
                <div>
                  <div className="text-xs font-mono text-[#6EA3A7]">
                    {selectedStock.ticker} · {selectedStock.sector}
                  </div>
                  <h3 className="text-2xl font-semibold text-slate-100 mt-1">
                    {selectedStock.name}
                  </h3>
                  <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
                    {selectedStock.description}
                  </p>
                </div>
                <div className="text-left sm:text-right font-mono tabular-nums shrink-0">
                  <div className="text-xs text-slate-400">
                    Current Sample Price
                  </div>
                  <div className="text-2xl font-bold text-slate-100 mt-0.5">
                    {formatPrice(selectedStock.ltp, '₹')}
                  </div>
                  <div
                    className={`text-xs font-medium mt-0.5 ${
                      dayDiff >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                    }`}
                  >
                    {dayDiff >= 0 ? '▲' : '▼'} {dayDiff >= 0 ? '+' : ''}
                    {dayDiff.toFixed(2)} ({formatSignedPercent(dayDiffPct)})
                  </div>
                </div>
              </div>

              {/* Explained Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    label: 'Previous Close',
                    value: formatPrice(selectedStock.prevClose, '₹'),
                    help: 'Final price from the previous trading session; used as today’s baseline.',
                  },
                  {
                    label: "Day's Change",
                    value: `${dayDiff >= 0 ? '+' : ''}₹${dayDiff.toFixed(2)} (${formatSignedPercent(dayDiffPct)})`,
                    help: 'Price difference between current sample price and previous close.',
                  },
                  {
                    label: 'Day High / Day Low',
                    value: `${formatPrice(selectedStock.dayHigh, '₹')} / ${formatPrice(selectedStock.dayLow, '₹')}`,
                    help: 'Highest and lowest traded prices reached during today’s session.',
                  },
                  {
                    label: '52-Week High / Low',
                    value: `${formatPrice(selectedStock.week52High, '₹')} / ${formatPrice(selectedStock.week52Low, '₹')}`,
                    help: 'Highest and lowest prices seen over the past 1 year (52 weeks).',
                  },
                  {
                    label: 'Market Capitalisation',
                    value: `₹${selectedStock.marketCapCr.toLocaleString('en-IN')} Cr`,
                    help: 'Total market value of all company shares combined (Share Price × Total Shares).',
                  },
                  {
                    label: 'Volume',
                    value: `${formatVolume(selectedStock.volume)} shares`,
                    help: 'Number of shares traded today—higher volume means more market activity.',
                  },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-4 space-y-1.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs text-slate-400">
                        {metric.label}
                      </span>
                      <span className="text-sm font-mono font-semibold text-slate-100 tabular-nums">
                        {metric.value}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {metric.help}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubTab('chart')}
                  className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-[#7BB1B4] transition-colors cursor-pointer"
                >
                  <LineChart className="w-3.5 h-3.5 shrink-0" />
                  <span>Open Candlestick Chart</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('fundamentals')}
                  className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Study Company Fundamentals</span>
                </button>
              </div>
            </div>

            {/* Right 4 cols: Practice Order Ticket (in Practice Mode) or Checklist Guide */}
            <div className="lg:col-span-4 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
              {practiceMode ? (
                <form onSubmit={handlePlaceVirtualOrder} className="space-y-4">
                  <div>
                    <div className="text-xs font-mono text-[#C89F5D]">
                      Virtual Practice Ticket
                    </div>
                    <h4 className="text-base font-semibold text-slate-100 mt-0.5">
                      {selectedStock.name} ({selectedStock.ticker})
                    </h4>
                  </div>

                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
                    {(['BUY', 'SELL'] as const).map((side) => (
                      <button
                        key={side}
                        type="button"
                        onClick={() => {
                          setOrderSide(side);
                          setOrderMessage(null);
                        }}
                        className={`py-2 rounded text-xs font-semibold transition-colors cursor-pointer ${
                          orderSide === side
                            ? side === 'BUY'
                              ? 'bg-[#2C6B52] text-slate-100'
                              : 'bg-[#8A424B] text-slate-100'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {side}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
                    {(['MARKET', 'LIMIT'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setOrderType(type)}
                        className={`py-1.5 rounded text-xs font-mono transition-colors cursor-pointer ${
                          orderType === type
                            ? 'bg-slate-800 text-[#7BB1B4]'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {type === 'MARKET' ? 'Market' : 'Limit'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="practice-qty"
                      className="block text-xs text-slate-300"
                    >
                      Quantity (Shares)
                    </label>
                    <input
                      id="practice-qty"
                      type="number"
                      min={1}
                      max={500}
                      value={orderQty}
                      onChange={(e) =>
                        setOrderQty(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-full px-3 py-2 text-sm font-mono bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-[#538F94]"
                    />
                  </div>

                  {orderType === 'LIMIT' && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="practice-limit"
                        className="block text-xs text-slate-300"
                      >
                        Limit Price (₹)
                      </label>
                      <input
                        id="practice-limit"
                        type="number"
                        step="0.05"
                        value={limitPriceInput}
                        onChange={(e) => setLimitPriceInput(e.target.value)}
                        placeholder={selectedStock.ltp.toFixed(2)}
                        className="w-full px-3 py-2 text-sm font-mono bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-[#538F94]"
                      />
                    </div>
                  )}

                  <div className="py-3 border-y border-slate-800/80 space-y-1.5 text-xs font-mono tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sample Price</span>
                      <span className="text-slate-200">
                        {formatPrice(selectedStock.ltp, '₹')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Estimated Value</span>
                      <span className="text-slate-100 font-semibold">
                        {formatINR(
                          (orderType === 'LIMIT'
                            ? Number(limitPriceInput || selectedStock.ltp)
                            : selectedStock.ltp) * Math.max(1, orderQty)
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Virtual Cash</span>
                      <span className="text-[#7BB1B4]">
                        {formatINR(virtualCash)}
                      </span>
                    </div>
                  </div>

                  {orderMessage && (
                    <div
                      className={`rounded-lg border p-3 text-xs leading-relaxed ${
                        orderMessage.kind === 'ok'
                          ? 'bg-[#172B23]/90 border-[#264739] text-[#9BC7AE]'
                          : 'bg-[#291B1F]/90 border-[#4A2B31] text-[#DFA0A5]'
                      }`}
                    >
                      {orderMessage.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-lg font-semibold text-xs text-white transition-colors cursor-pointer ${
                      orderSide === 'BUY'
                        ? 'bg-[#2C6B52] hover:bg-[#357D60]'
                        : 'bg-[#8A424B] hover:bg-[#9D4C56]'
                    }`}
                  >
                    Place Virtual {orderSide} Order
                  </button>
                  <p className="text-[11px] text-slate-500 text-center">
                    Virtual simulation only · Prices can rise or fall
                  </p>
                </form>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#7BB1B4]">
                    <Info className="w-4 h-4 shrink-0" />
                    <span>How Beginners Read This Page</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Before studying charts or orders, learners check three
                    things on a Stock Details page:
                  </p>
                  <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
                    <li>
                      01. Compare today’s price against the{' '}
                      <strong className="text-slate-100">52-week range</strong>{' '}
                      to see recent context.
                    </li>
                    <li>
                      02. Check <strong className="text-slate-100">Volume</strong>{' '}
                      to confirm active trading interest.
                    </li>
                    <li>
                      03. Read the{' '}
                      <strong className="text-slate-100">Sector &amp; Business</strong>{' '}
                      before looking at fundamentals.
                    </li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== D. STOCK CHART & CANDLES ==================== */}
      {subTab === 'chart' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {stocksWithLiveSample.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedStockId(s.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer ${
                    s.id === selectedStock.id
                      ? 'bg-slate-800 text-[#7BB1B4] border-slate-700'
                      : 'bg-[#161E2A] text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {s.ticker}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMa((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  showMa
                    ? 'bg-slate-800 text-[#C89F5D] border-slate-700'
                    : 'bg-[#161E2A] text-slate-400 border-slate-800'
                }`}
              >
                Moving Average
              </button>
              <button
                type="button"
                onClick={() => setShowSupportResistance((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  showSupportResistance
                    ? 'bg-slate-800 text-[#7BB1B4] border-slate-700'
                    : 'bg-[#161E2A] text-slate-400 border-slate-800'
                }`}
              >
                Support / Resistance
              </button>
            </div>
          </div>

          <PortalStockChart
            ticker={selectedStock.ticker}
            candles={selectedStock.charts[timeframe]}
            timeframe={timeframe}
            onTimeframeChange={setTimeframe}
            showMa={showMa}
            showSupportResistance={showSupportResistance}
          />

          {/* Sample Candle Anatomy: Open ₹100, High ₹115, Low ₹95, Close ₹110 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
              <div className="text-xs font-mono text-[#68AD87]">
                Sample Candle Walkthrough
              </div>
              <h3 className="text-lg font-semibold text-slate-100">
                Reading One Candle: Open ₹100 → Close ₹110
              </h3>
              <svg
                viewBox="0 0 360 195"
                className="w-full h-48 bg-[#0F141C] border border-slate-800/80 rounded-lg"
                role="img"
                aria-label="Sample green candle with Open 100, High 115, Low 95, Close 110"
              >
                <line x1="115" y1="24" x2="115" y2="170" stroke="#529D78" strokeWidth="2.5" />
                <rect x="93" y="54" width="44" height="80" fill="#529D78" rx="2" />

                <line x1="115" y1="24" x2="168" y2="24" stroke="#475569" strokeDasharray="3 3" />
                <text x="174" y="28" fill="#E2E8F0" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  High: ₹115 (Upper wick peak)
                </text>

                <line x1="137" y1="54" x2="168" y2="54" stroke="#529D78" strokeDasharray="3 3" />
                <text x="174" y="58" fill="#6DB08D" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  Close: ₹110 (Top of body)
                </text>

                <line x1="137" y1="134" x2="168" y2="134" stroke="#529D78" strokeDasharray="3 3" />
                <text x="174" y="138" fill="#CBD5E1" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  Open: ₹100 (Bottom of body)
                </text>

                <line x1="115" y1="170" x2="168" y2="170" stroke="#475569" strokeDasharray="3 3" />
                <text x="174" y="174" fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  Low: ₹95 (Lower wick bottom)
                </text>
              </svg>
              <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-[#68AD87]">Why is it green?</strong>{' '}
                  Because the closing price (₹110) finished higher than the
                  opening price (₹100). If Close had been lower than Open, it
                  would be red.
                </p>
                <p>
                  <strong className="text-slate-100">What is the body?</strong>{' '}
                  The solid rectangle between ₹100 and ₹110 shows the net gain
                  from start to finish.
                </p>
                <p>
                  <strong className="text-slate-100">What are the wicks?</strong>{' '}
                  The thin upper wick (₹110–₹115) shows buyers pushed as high as
                  ₹115 before some selling pulled it back. The lower wick
                  (₹95–₹100) shows prices dipped to ₹95 before buyers stepped in.
                </p>
              </div>
            </div>

            {/* Chart Patterns & Learning Concepts */}
            <div className="lg:col-span-7 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-5">
              <div>
                <h3 className="text-lg font-semibold text-slate-100">
                  Trends, Reference Zones &amp; Chart Limits
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Charts visualize past buyer-and-seller behavior; they never
                  guarantee what happens next.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-3.5 space-y-2">
                  <div className="text-xs font-semibold text-[#68AD87]">
                    Uptrend
                  </div>
                  <svg viewBox="0 0 140 50" className="w-full h-12">
                    <polyline
                      fill="none"
                      stroke="#529D78"
                      strokeWidth="2"
                      points="10,42 38,28 56,34 86,18 104,22 130,8"
                    />
                  </svg>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Price forms higher peaks and higher dips over time.
                  </p>
                </div>

                <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-3.5 space-y-2">
                  <div className="text-xs font-semibold text-[#CC7B82]">
                    Downtrend
                  </div>
                  <svg viewBox="0 0 140 50" className="w-full h-12">
                    <polyline
                      fill="none"
                      stroke="#B9656D"
                      strokeWidth="2"
                      points="10,10 38,24 56,18 86,34 104,28 130,42"
                    />
                  </svg>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Price forms lower peaks and lower lows over time.
                  </p>
                </div>

                <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-3.5 space-y-2">
                  <div className="text-xs font-semibold text-[#7BB1B4]">
                    Sideways Range
                  </div>
                  <svg viewBox="0 0 140 50" className="w-full h-12">
                    <polyline
                      fill="none"
                      stroke="#6FAEB0"
                      strokeWidth="2"
                      points="10,28 34,16 58,34 82,18 106,32 130,22"
                    />
                  </svg>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Buyers and sellers balance in a flat range without a clear trend.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed pt-2 border-t border-slate-800/80">
                <p>
                  <strong className="text-[#79B895]">Support (Concept):</strong>{' '}
                  A price area where buyers previously stepped in and slowed a
                  decline. It is a historical reference area—not an unbreakable
                  floor.
                </p>
                <p>
                  <strong className="text-[#D68B92]">Resistance (Concept):</strong>{' '}
                  A price area where selling previously increased and paused a
                  rally. Prices can break above or drop away from resistance.
                </p>
                <p>
                  <strong className="text-[#C89F5D]">Moving Average:</strong>{' '}
                  A smoothed line showing the average closing price over recent
                  periods so short-term noise is easier to read.
                </p>
                <p className="text-[#DEC089] bg-[#262016]/80 border border-[#473B26]/50 rounded-lg p-3">
                  <strong>Why one candle cannot predict the future:</strong> A
                  single candle only summarizes one past period. Surprise news,
                  volume shifts, and broader market moves can quickly reverse
                  any single-candle pattern.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== E. COMPANY FUNDAMENTALS ==================== */}
      {subTab === 'fundamentals' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {stocksWithLiveSample.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedStockId(s.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer ${
                  s.id === selectedStock.id
                    ? 'bg-slate-800 text-[#7BB1B4] border-slate-700'
                    : 'bg-[#161E2A] text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {s.name} ({s.ticker})
              </button>
            ))}
          </div>

          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-6">
            <div className="pb-4 border-b border-slate-800/80 flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-[#6EA3A7]">
                  Sample Company Analysis · {selectedStock.ticker}
                </div>
                <h3 className="text-xl font-semibold text-slate-100 mt-0.5">
                  {selectedStock.name} — Fundamental Snapshot
                </h3>
              </div>
              <span className="text-xs text-[#C89F5D] font-medium">
                Never judge a company from one metric alone
              </span>
            </div>

            {/* Explained Financial Ratios & Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  name: 'Revenue',
                  value: `₹${selectedStock.fundamentals.revenueCr.toLocaleString('en-IN')} Cr`,
                  desc: 'Total annual sales brought in before subtracting business expenses.',
                },
                {
                  name: 'Net Profit',
                  value: `₹${selectedStock.fundamentals.netProfitCr.toLocaleString('en-IN')} Cr`,
                  desc: 'Money left over after paying salaries, materials, interest, and taxes.',
                },
                {
                  name: 'Profit Growth',
                  value: `+${selectedStock.fundamentals.profitGrowthPct.toFixed(1)}% YoY`,
                  desc: 'How fast annual net profit grew compared with the prior year.',
                },
                {
                  name: 'Total Debt',
                  value: `₹${selectedStock.fundamentals.debtCr.toLocaleString('en-IN')} Cr`,
                  desc: 'Borrowed money the company owes; very high debt adds risk if sales slow.',
                },
                {
                  name: 'Operating Cash Flow',
                  value: `₹${selectedStock.fundamentals.cashFlowCr.toLocaleString('en-IN')} Cr`,
                  desc: 'Actual cash generated by core operations (confirms profits are real cash).',
                },
                {
                  name: 'Earnings Per Share (EPS)',
                  value: `₹${selectedStock.fundamentals.eps.toFixed(2)}`,
                  desc: 'Company net profit divided by total number of shares.',
                },
                {
                  name: 'Price-to-Earnings (P/E)',
                  value: `${selectedStock.fundamentals.peRatio.toFixed(1)}x`,
                  desc: 'Share price divided by EPS—shows how much investors pay per ₹1 of annual profit.',
                },
                {
                  name: 'Market Capitalisation',
                  value: `₹${selectedStock.marketCapCr.toLocaleString('en-IN')} Cr`,
                  help: '',
                  desc: 'Total value of all shares combined—indicates company size (small, mid, or large).',
                },
              ].map((m) => (
                <div
                  key={m.name}
                  className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-4 space-y-1.5"
                >
                  <div className="text-xs text-slate-400">{m.name}</div>
                  <div className="text-lg font-mono font-semibold text-slate-100 tabular-nums">
                    {m.value}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {m.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* Business Model, Competitors, Risks */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-2 border-t border-slate-800/80">
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold text-[#7BB1B4]">
                  Business Model (How it earns money)
                </h4>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {selectedStock.fundamentals.businessModel}
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold text-slate-200">
                  Competitors (Who else serves this market)
                </h4>
                <ul className="space-y-1 text-sm text-slate-400">
                  {selectedStock.fundamentals.competitors.map((comp) => (
                    <li key={comp}>· {comp}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold text-[#D68B92]">
                  Business Risks (What could go wrong)
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                  {selectedStock.fundamentals.risks.map((risk) => (
                    <li key={risk}>· {risk}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* How an Investor Studies a Company */}
            <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#C89F5D]">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>
                  Balanced Study Example: Reading {selectedStock.name} Together
                </span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
                {selectedStock.fundamentals.studyNotes.map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-[#6EA3A7] mt-0.5">
                      0{idx + 1}.
                    </span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-slate-400 pt-2 border-t border-slate-800/70">
                Key principle: A low P/E alone does not make a stock safe (profits
                could shrink), and high growth alone does not guarantee gains (if
                debt or price expectations are too high).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== F. VIRTUAL HOLDINGS & ORDERS (Practice Mode) ==================== */}
      {practiceMode && subTab === 'portfolio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100">
                Virtual Holdings &amp; Live P&amp;L
              </h3>
              <span className="text-xs text-slate-400">
                Click Simulate Price Move above to test gains &amp; losses
              </span>
            </div>
            {holdingList.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-slate-400">
                  You hold no virtual shares yet. Open any company under Stock
                  Details to place a practice order.
                </p>
                <button
                  type="button"
                  onClick={() => setSubTab('watchlist')}
                  className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
                >
                  Browse Sample Watchlist
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800/80 text-xs text-slate-400">
                      <th className="py-3 px-4">Company</th>
                      <th className="py-3 px-4 text-right">Qty</th>
                      <th className="py-3 px-4 text-right">Avg Price</th>
                      <th className="py-3 px-4 text-right">Sample LTP</th>
                      <th className="py-3 px-4 text-right">Unrealized P&amp;L</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-sm">
                    {holdingList.map((h) => {
                      const live =
                        stocksWithLiveSample.find((s) => s.id === h.stockId)
                          ?.ltp ?? h.avgPrice;
                      const pnl = (live - h.avgPrice) * h.shares;
                      return (
                        <tr
                          key={h.stockId}
                          onClick={() => selectStockAndOpen(h.stockId, 'details')}
                          className="hover:bg-slate-900/50 cursor-pointer"
                        >
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-100">
                              {h.name}
                            </div>
                            <div className="text-xs font-mono text-[#6EA3A7]">
                              {h.ticker}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                            {h.shares}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                            {formatPrice(h.avgPrice, '₹')}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-100">
                            {formatPrice(live, '₹')}
                          </td>
                          <td
                            className={`py-3 px-4 text-right font-mono tabular-nums font-medium ${
                              pnl > 0
                                ? 'text-[#68AD87]'
                                : pnl < 0
                                  ? 'text-[#CC7B82]'
                                  : 'text-slate-300'
                            }`}
                          >
                            {formatSignedINR(pnl)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-100">
              Recent Virtual Order Activity
            </h3>
            {orderLogs.length === 0 ? (
              <p className="text-xs text-slate-400">
                No virtual orders placed yet in this practice session.
              </p>
            ) : (
              <div className="space-y-2.5">
                {orderLogs.slice(0, 8).map((log) => (
                  <div
                    key={log.id}
                    className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-3 text-xs flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-mono font-semibold text-slate-100">
                        <span
                          className={
                            log.side === 'BUY'
                              ? 'text-[#68AD87]'
                              : 'text-[#CC7B82]'
                          }
                        >
                          {log.side}
                        </span>{' '}
                        {log.shares} {log.ticker} ({log.orderType})
                      </div>
                      <div className="text-slate-500 mt-0.5">{log.note}</div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-slate-200">
                        {formatPrice(log.price, '₹')}
                      </div>
                      <div className="text-slate-400">
                        {formatINR(log.totalValue)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Next Action in Mandatory Intro */}
      {!practiceMode && onProceedToPartThree && (
        <div className="pt-2 flex items-center justify-end">
          <button
            type="button"
            onClick={onProceedToPartThree}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Continue to Part 3: Virtual Investment Walkthrough</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}
    </div>
  );
};
