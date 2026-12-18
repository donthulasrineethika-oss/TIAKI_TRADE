import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Bot,
  ClipboardList,
  HelpCircle,
  PieChart,
  RefreshCw,
  Wallet,
  X,
} from 'lucide-react';
import {
  PracticeCompany,
  PracticePortfolioState,
  PracticeSectorName,
  PracticeSectionId,
} from '../../types/practice';
import {
  formatINR,
  formatSignedINR,
  formatSignedPercent,
} from '../../utils/format';
import {
  getAvailableCash,
  getReservedCash,
  PRACTICE_STARTING_CASH,
} from '../../utils/practiceOrderEngine';
import { PracticeSyncMode } from '../../utils/practiceSupabaseSync';

interface PortfolioViewProps {
  companies: PracticeCompany[];
  portfolioState: PracticePortfolioState;
  syncMode: PracticeSyncMode;
  onSimulateTick: () => void;
  onNavigateSection: (section: PracticeSectionId) => void;
  onAskAiTutor?: (prompt?: string) => void;
}

type PortfolioExplainKey =
  | 'startingCash'
  | 'availableCash'
  | 'investedValue'
  | 'marketValue'
  | 'realisedPnl'
  | 'unrealisedPnl'
  | 'netWorth'
  | 'allocation';

interface ExplainLesson {
  title: string;
  definition: string;
  liveExample: string;
  takeaway: string;
}

const SECTOR_COLORS: Record<PracticeSectorName, string> = {
  Banking: '#6FAEB0',
  IT: '#6DB08D',
  Automobile: '#C29852',
  Pharmaceuticals: '#9A8FB8',
  Energy: '#CA7C83',
  FMCG: '#7A9CC6',
  'Financial Services': '#CCA462',
};

function getPortfolioExplanation(
  key: PortfolioExplainKey,
  m: {
    startingCash: number;
    availableCash: number;
    reservedCash: number;
    investedValue: number;
    marketValue: number;
    realisedPnl: number;
    unrealisedPnl: number;
    netWorth: number;
    totalReturnPct: number;
  }
): ExplainLesson {
  switch (key) {
    case 'startingCash':
      return {
        title: 'Starting Virtual Cash (₹1,00,000)',
        definition:
          'The fixed virtual practice capital granted at the start of Smart Investment Practice so beginners can learn without risking real rupees.',
        liveExample: `Your benchmark starting capital is ${formatINR(m.startingCash)}. Comparing your current Total Net Worth (${formatINR(m.netWorth, true)}) against ${formatINR(m.startingCash)} shows overall progress (${formatSignedPercent(m.totalReturnPct)}).`,
        takeaway:
          'Beginners should focus on position sizing and understanding businesses rather than trying to double virtual cash quickly.',
      };
    case 'availableCash':
      return {
        title: 'Available Virtual Cash',
        definition:
          'The unspent virtual cash currently free to place new BUY orders, excluding any cash reserved for Pending Limit BUY orders.',
        liveExample: `You have ${formatINR(m.availableCash, true)} available to spend${m.reservedCash > 0 ? `, plus ${formatINR(m.reservedCash, true)} temporarily reserved in pending limit orders` : ''}.`,
        takeaway:
          'Keeping some cash uninvested gives flexibility when prices fluctuate or when you want to avoid putting everything into one sector.',
      };
    case 'investedValue':
      return {
        title: 'Total Invested Value (Cost Basis)',
        definition:
          'The total virtual rupee amount you originally paid for the shares you currently still hold (Quantity × Weighted-Average Buy Price).',
        liveExample: `Your active share holdings cost ${formatINR(m.investedValue, true)}. This figure only changes when you buy more shares or sell existing shares.`,
        takeaway:
          'Invested Value is your historical cost—it does not rise or fall when daily share prices move.',
      };
    case 'marketValue':
      return {
        title: 'Holdings Market Value',
        definition:
          'What your current share holdings are worth at today’s simulated market prices (Quantity × Current Simulated LTP).',
        liveExample: `At current simulated prices, your holdings are valued at ${formatINR(m.marketValue, true)} versus ${formatINR(m.investedValue, true)} invested cost.`,
        takeaway:
          'Market Value moves whenever prices tick up or down, even before you sell.',
      };
    case 'realisedPnl':
      return {
        title: 'Realised P&L',
        definition:
          'Actual virtual profit or loss locked in from completed SELL orders: (Sell Price − Average Buy Price) × Shares Sold.',
        liveExample: `Your closed virtual sells have produced ${formatSignedINR(m.realisedPnl)} in realised P&L.`,
        takeaway:
          'Profit or loss only becomes "realised" after shares are sold and virtual cash returns to your account.',
      };
    case 'unrealisedPnl':
      return {
        title: 'Unrealised P&L (Paper Gain / Loss)',
        definition:
          'The current difference between Holdings Market Value and Total Invested Value on shares you have not sold yet.',
        liveExample: `${formatINR(m.marketValue, true)} − ${formatINR(m.investedValue, true)} = ${formatSignedINR(m.unrealisedPnl)} unrealised P&L.`,
        takeaway:
          'Unrealised P&L is a temporary snapshot—it fluctuates with market prices until you decide to sell.',
      };
    case 'netWorth':
      return {
        title: 'Total Virtual Net Worth',
        definition:
          'Total value of your simulated account: Total Virtual Cash (Available + Reserved) + Holdings Market Value.',
        liveExample: `Your total virtual net worth is ${formatINR(m.netWorth, true)}, representing ${formatSignedINR(m.netWorth - m.startingCash)} (${formatSignedPercent(m.totalReturnPct)}) from your ₹1,00,000 starting cash.`,
        takeaway:
          'Net Worth combines both uninvested cash and live holdings value so you see the complete picture, not just cash left over.',
      };
    case 'allocation':
      return {
        title: 'Portfolio Allocation',
        definition:
          'Shows how your total virtual wealth is divided between Cash and Equity Sectors so you can spot over-concentration risk.',
        liveExample:
          m.netWorth > 0
            ? `Currently ${((m.marketValue / m.netWorth) * 100).toFixed(1)}% of your net worth is invested in simulated stocks and ${(((m.availableCash + m.reservedCash) / m.netWorth) * 100).toFixed(1)}% sits in virtual cash.`
            : 'Allocation percentages update once capital is deployed.',
        takeaway:
          'Putting 100% of capital into one company or sector magnifies single-sector risk if industry news turns negative.',
      };
  }
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  companies,
  portfolioState,
  syncMode,
  onSimulateTick,
  onNavigateSection,
  onAskAiTutor,
}) => {
  const [activeExplain, setActiveExplain] =
    useState<PortfolioExplainKey | null>('netWorth');

  const companyMap = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies]
  );

  const metrics = useMemo(() => {
    const availableCash = getAvailableCash(portfolioState);
    const reservedCash = getReservedCash(portfolioState.orders);
    let investedValue = 0;
    let marketValue = 0;

    const sectorTotals = new Map<PracticeSectorName, number>();

    portfolioState.holdings.forEach((h) => {
      const live = companyMap.get(h.companyId);
      const ltp = live?.ltp ?? h.avgBuyPrice;
      const cost = h.quantity * h.avgBuyPrice;
      const val = h.quantity * ltp;
      investedValue += cost;
      marketValue += val;
      sectorTotals.set(h.sector, (sectorTotals.get(h.sector) ?? 0) + val);
    });

    investedValue = Number(investedValue.toFixed(2));
    marketValue = Number(marketValue.toFixed(2));
    const unrealisedPnl = Number((marketValue - investedValue).toFixed(2));
    const unrealisedPct =
      investedValue > 0 ? (unrealisedPnl / investedValue) * 100 : 0;
    const netWorth = Number(
      (portfolioState.cashBalance + marketValue).toFixed(2)
    );
    const totalReturn = Number((netWorth - PRACTICE_STARTING_CASH).toFixed(2));
    const totalReturnPct = (totalReturn / PRACTICE_STARTING_CASH) * 100;

    return {
      startingCash: PRACTICE_STARTING_CASH,
      availableCash,
      reservedCash,
      investedValue,
      marketValue,
      realisedPnl: portfolioState.realisedPnl,
      unrealisedPnl,
      unrealisedPct,
      netWorth,
      totalReturn,
      totalReturnPct,
      sectorTotals,
    };
  }, [companyMap, portfolioState]);

  const capitalSegments = useMemo(() => {
    const denom = Math.max(1, metrics.netWorth);
    const items = [
      {
        label: 'Available Virtual Cash',
        value: metrics.availableCash,
        pct: (metrics.availableCash / denom) * 100,
        color: '#529D78',
      },
      ...(metrics.reservedCash > 0
        ? [
            {
              label: 'Reserved in Pending BUY Limits',
              value: metrics.reservedCash,
              pct: (metrics.reservedCash / denom) * 100,
              color: '#C29852',
            },
          ]
        : []),
      {
        label: 'Holdings Market Value',
        value: metrics.marketValue,
        pct: (metrics.marketValue / denom) * 100,
        color: '#6FAEB0',
      },
    ];

    let cursor = 0;
    return items.map((item) => {
      const start = cursor;
      cursor += item.pct;
      return { ...item, start };
    });
  }, [metrics]);

  const allocationBars = useMemo(() => {
    const denom = Math.max(1, metrics.netWorth);
    const rows: {
      label: string;
      value: number;
      pct: number;
      color: string;
    }[] = [
      {
        label: 'Virtual Cash (Available + Reserved)',
        value: portfolioState.cashBalance,
        pct: (portfolioState.cashBalance / denom) * 100,
        color: '#529D78',
      },
    ];

    Array.from(metrics.sectorTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .forEach(([sector, val]) => {
        rows.push({
          label: `${sector} Stocks`,
          value: Number(val.toFixed(2)),
          pct: (val / denom) * 100,
          color: SECTOR_COLORS[sector] ?? '#6FAEB0',
        });
      });

    return rows;
  }, [metrics.netWorth, metrics.sectorTotals, portfolioState.cashBalance]);

  const activeLesson = activeExplain
    ? getPortfolioExplanation(activeExplain, metrics)
    : null;

  const renderExplainBtn = (key: PortfolioExplainKey, label: string) => {
    const active = activeExplain === key;
    return (
      <button
        type="button"
        onClick={() => setActiveExplain((prev) => (prev === key ? null : key))}
        aria-label={`Explain ${label}`}
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
          active
            ? 'bg-[#192B32] text-[#7BB1B4] border border-[#3B6D73]'
            : 'bg-[#0F141C] text-slate-400 hover:text-[#96C2C4] border border-slate-800'
        }`}
      >
        <HelpCircle className="w-3 h-3 shrink-0" />
        <span>Explain This</span>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="text-[#6EA3A7]">
              Virtual Portfolio · Simulated Educational Data
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400">
              {syncMode === 'cloud_synced'
                ? 'Synced to Signed-In Account'
                : syncMode === 'cloud_pending_schema'
                  ? 'Saved Locally (Run Mode 2 SQL in Supabase for Cloud Sync)'
                  : 'Guest Mode (Saved in Browser)'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100 mt-1 text-balance">
            Virtual Portfolio &amp; Capital Breakdown
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Track your ₹1,00,000 starting virtual cash, invested cost basis,
            live holdings value, realised vs. unrealised P&amp;L, and allocation.
            Click Explain This beside any metric to learn how it works.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSimulateTick}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#161E2A] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#6EA3A7] shrink-0" />
            <span>Simulate Price Move</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateSection('orders')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <ClipboardList className="w-3.5 h-3.5 shrink-0" />
            <span>Place / View Orders</span>
          </button>

          {onAskAiTutor && (
            <button
              type="button"
              onClick={() =>
                onAskAiTutor(
                  'Analyse my virtual portfolio, sector diversification, and verify my cash & P&L calculations.'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#161E2A] hover:bg-slate-800 border border-[#2E555E] text-[#7BB1B4] text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Bot className="w-3.5 h-3.5 shrink-0" />
              <span>Analyse Portfolio with AI Tutor</span>
            </button>
          )}
        </div>
      </div>

      {/* Explain This Active Panel */}
      {activeLesson && (
        <section
          aria-live="polite"
          className="bg-[#161E2A] border border-[#2E555E] rounded-xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#7BB1B4]">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Explain This: {activeLesson.title}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveExplain(null)}
              aria-label="Close metric explanation"
              className="text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 space-y-1">
              <div className="font-mono text-slate-400">Plain Meaning</div>
              <p className="text-slate-200">{activeLesson.definition}</p>
            </div>
            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 space-y-1">
              <div className="font-mono text-[#6EA3A7]">
                Your Live Virtual Numbers
              </div>
              <p className="text-slate-200">{activeLesson.liveExample}</p>
            </div>
            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 space-y-1">
              <div className="font-mono text-[#C89F5D]">Beginner Takeaway</div>
              <p className="text-slate-300">{activeLesson.takeaway}</p>
            </div>
          </div>
        </section>
      )}

      {/* All 7 Core Portfolio Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#161E2A] border border-[#284850] rounded-xl p-4 space-y-2 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Total Virtual Net Worth</span>
            {renderExplainBtn('netWorth', 'Total Virtual Net Worth')}
          </div>
          <div className="text-2xl font-mono font-bold text-slate-100 tabular-nums">
            {formatINR(metrics.netWorth, true)}
          </div>
          <div
            className={`text-xs font-mono tabular-nums ${
              metrics.totalReturn >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
            }`}
          >
            {formatSignedINR(metrics.totalReturn)} (
            {formatSignedPercent(metrics.totalReturnPct)}) vs Start
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Starting Virtual Cash</span>
            {renderExplainBtn('startingCash', 'Starting Virtual Cash')}
          </div>
          <div className="text-xl font-mono font-bold text-slate-100 tabular-nums">
            {formatINR(metrics.startingCash)}
          </div>
          <div className="text-[11px] text-slate-400">
            Practice benchmark allocation
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Available Virtual Cash</span>
            {renderExplainBtn('availableCash', 'Available Virtual Cash')}
          </div>
          <div className="text-xl font-mono font-bold text-[#68AD87] tabular-nums">
            {formatINR(metrics.availableCash, true)}
          </div>
          <div className="text-[11px] font-mono text-slate-400 tabular-nums">
            {metrics.reservedCash > 0
              ? `${formatINR(metrics.reservedCash, true)} reserved in limits`
              : 'Ready for virtual BUY orders'}
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Total Invested Value</span>
            {renderExplainBtn('investedValue', 'Total Invested Value')}
          </div>
          <div className="text-xl font-mono font-bold text-slate-100 tabular-nums">
            {formatINR(metrics.investedValue, true)}
          </div>
          <div className="text-[11px] text-slate-400">
            Cost basis of active holdings
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Holdings Market Value</span>
            {renderExplainBtn('marketValue', 'Holdings Market Value')}
          </div>
          <div className="text-xl font-mono font-bold text-[#7BB1B4] tabular-nums">
            {formatINR(metrics.marketValue, true)}
          </div>
          <div className="text-[11px] text-slate-400">
            {portfolioState.holdings.length} active{' '}
            {portfolioState.holdings.length === 1 ? 'company' : 'companies'}
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Realised P&amp;L</span>
            {renderExplainBtn('realisedPnl', 'Realised P&L')}
          </div>
          <div
            className={`text-xl font-mono font-bold tabular-nums ${
              metrics.realisedPnl > 0
                ? 'text-[#68AD87]'
                : metrics.realisedPnl < 0
                  ? 'text-[#CC7B82]'
                  : 'text-slate-200'
            }`}
          >
            {formatSignedINR(metrics.realisedPnl)}
          </div>
          <div className="text-[11px] text-slate-400">
            Locked in from virtual SELL trades
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-2 sm:col-span-2">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Unrealised P&amp;L (Paper Gain / Loss)</span>
            {renderExplainBtn('unrealisedPnl', 'Unrealised P&L')}
          </div>
          <div className="flex flex-wrap items-baseline gap-3">
            <span
              className={`text-xl font-mono font-bold tabular-nums ${
                metrics.unrealisedPnl >= 0
                  ? 'text-[#68AD87]'
                  : 'text-[#CC7B82]'
              }`}
            >
              {formatSignedINR(metrics.unrealisedPnl)}
            </span>
            <span
              className={`text-xs font-mono tabular-nums ${
                metrics.unrealisedPnl >= 0
                  ? 'text-[#68AD87]'
                  : 'text-[#CC7B82]'
              }`}
            >
              ({formatSignedPercent(metrics.unrealisedPct)} on open holdings)
            </span>
          </div>
        </div>
      </section>

      {/* Portfolio Allocation Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 1: Cash vs Holdings Breakdown */}
        <section className="lg:col-span-5 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Wallet className="w-4 h-4 text-[#68AD87] shrink-0" />
              <span>Cash vs. Holdings Allocation</span>
            </div>
            {renderExplainBtn('allocation', 'Portfolio Allocation')}
          </div>

          <svg
            viewBox="0 0 100 8"
            className="w-full h-4 rounded overflow-hidden block"
            role="img"
            aria-label="Cash versus holdings allocation bar"
          >
            {capitalSegments.map((seg) => (
              <rect
                key={seg.label}
                x={seg.start}
                y="0"
                width={Math.max(0.5, seg.pct)}
                height="8"
                fill={seg.color}
              />
            ))}
          </svg>

          <div className="space-y-2.5">
            {capitalSegments.map((seg) => (
              <div
                key={seg.label}
                className="flex items-center justify-between gap-3 bg-[#0F141C] border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <svg viewBox="0 0 12 12" className="w-3 h-3 shrink-0">
                    <rect
                      x="0"
                      y="0"
                      width="12"
                      height="12"
                      rx="2"
                      fill={seg.color}
                    />
                  </svg>
                  <span className="text-slate-200">{seg.label}</span>
                </div>
                <div className="font-mono tabular-nums text-right">
                  <span className="text-slate-100 font-semibold mr-2">
                    {formatINR(seg.value, true)}
                  </span>
                  <span className="text-slate-400">{seg.pct.toFixed(1)}%</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Chart 2: Total Net Worth Allocation by Sector + Cash */}
        <section className="lg:col-span-7 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <PieChart className="w-4 h-4 text-[#6EA3A7] shrink-0" />
              <span>Net Worth Distribution (Cash &amp; Sectors)</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('holdings')}
              className="text-xs text-[#6EA3A7] hover:text-[#96C2C4] cursor-pointer"
            >
              Inspect Holdings →
            </button>
          </div>

          <div className="space-y-3">
            {allocationBars.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-200 font-medium">
                    {row.label}
                  </span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {formatINR(row.value, true)} ·{' '}
                    <strong className="text-slate-100">
                      {row.pct.toFixed(1)}%
                    </strong>
                  </span>
                </div>
                <svg
                  viewBox="0 0 100 4"
                  className="w-full h-2.5 rounded overflow-hidden block"
                  role="img"
                  aria-label={`${row.label} ${row.pct.toFixed(1)}%`}
                >
                  <rect
                    x="0"
                    y="0"
                    width="100"
                    height="4"
                    fill="#0F141C"
                  />
                  <rect
                    x="0"
                    y="0"
                    width={Math.max(1, row.pct)}
                    height="4"
                    fill={row.color}
                  />
                </svg>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
