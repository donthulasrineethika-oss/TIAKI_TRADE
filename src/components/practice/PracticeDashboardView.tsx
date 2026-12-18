import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Newspaper,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  INDEX_EDUCATION_ITEMS,
  PRACTICE_NEWS,
  PRACTICE_SECTORS,
} from '../../data/practicePortalData';
import {
  PracticeCompany,
  PracticeIndex,
  PracticeSectorName,
  PracticeSectionId,
} from '../../types/practice';
import { formatPrice, formatSignedPercent, formatVolume } from '../../utils/format';
import { MarketDataNotice } from '../common/MarketDataNotice';

interface PracticeDashboardViewProps {
  indices: PracticeIndex[];
  companies: PracticeCompany[];
  marketOpen: boolean;
  onToggleMarketOpen: () => void;
  onSimulateTick: () => void;
  onSelectStock: (companyId: string, targetSection?: PracticeSectionId) => void;
  onSelectSector: (sector: PracticeSectorName) => void;
  onNavigateSection: (section: PracticeSectionId) => void;
}

export const PracticeDashboardView: React.FC<PracticeDashboardViewProps> = ({
  indices,
  companies,
  marketOpen,
  onToggleMarketOpen,
  onSimulateTick,
  onSelectStock,
  onSelectSector,
  onNavigateSection,
}) => {
  const [showIndexGuide, setShowIndexGuide] = useState(false);

  // Market breadth counts computed live from simulated companies
  const breadth = useMemo(() => {
    let advancing = 0;
    let declining = 0;
    let unchanged = 0;
    companies.forEach((c) => {
      const diff = Number((c.ltp - c.prevClose).toFixed(2));
      if (diff > 0) advancing++;
      else if (diff < 0) declining++;
      else unchanged++;
    });
    const totalTurnoverCr = PRACTICE_SECTORS.reduce(
      (sum, s) => sum + s.sampleTurnoverCr,
      0
    );
    return { advancing, declining, unchanged, totalTurnoverCr };
  }, [companies]);

  const gainers = useMemo(
    () =>
      [...companies]
        .filter((c) => c.ltp > c.prevClose)
        .sort(
          (a, b) =>
            (b.ltp - b.prevClose) / b.prevClose -
            (a.ltp - a.prevClose) / a.prevClose
        )
        .slice(0, 5),
    [companies]
  );

  const losers = useMemo(
    () =>
      [...companies]
        .filter((c) => c.ltp < c.prevClose)
        .sort(
          (a, b) =>
            (a.ltp - a.prevClose) / a.prevClose -
            (b.ltp - b.prevClose) / b.prevClose
        )
        .slice(0, 5),
    [companies]
  );

  const sectorPerf = useMemo(() => {
    return PRACTICE_SECTORS.map((sec) => {
      const members = companies.filter((c) => c.sector === sec.name);
      const avgChangePct =
        members.length > 0
          ? members.reduce(
              (acc, m) => acc + ((m.ltp - m.prevClose) / m.prevClose) * 100,
              0
            ) / members.length
          : 0;
      return {
        ...sec,
        companyCount: members.length,
        avgChangePct,
      };
    });
  }, [companies]);

  return (
    <div className="space-y-6">
      {/* Dashboard Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            Market Dashboard · Simulated Educational Data
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100 mt-1 text-balance">
            Indian Stock Market Overview
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Explore benchmark indices, market breadth, sector performance, and
            fictional company movers. Click any stock row to inspect it further.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onSimulateTick}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-[#7BB1B4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" />
            <span>Simulate Price Move</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('markets')}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Explore All Sectors</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      <MarketDataNotice contextLabel="Market Dashboard" />

      {/* A. MARKET INDICES */}
      <section aria-label="Market indices" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Benchmark Market Indices
            </h2>
            <p className="text-xs text-slate-400">
              Simulated educational sample values showing broad market direction
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowIndexGuide((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161E2A] border border-slate-800 hover:border-slate-700 text-xs text-[#7BB1B4] whitespace-nowrap cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            <span>How Indices Work</span>
            {showIndexGuide ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {indices.map((idx) => {
            const absChange = idx.value - idx.prevClose;
            const pctChange = (absChange / idx.prevClose) * 100;
            const isUp = absChange >= 0;

            return (
              <div
                key={idx.id}
                className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>
                      {idx.exchange} · {idx.constituentCount} Companies
                    </span>
                    <span>SIMULATED EDUCATIONAL DATA</span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2 mt-2">
                    <h3 className="text-lg font-semibold text-slate-100">
                      {idx.name}
                    </h3>
                    <div className="text-xl font-mono font-bold text-slate-100 tabular-nums">
                      {idx.value.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 text-xs font-mono tabular-nums">
                    <span
                      className={
                        isUp ? 'text-[#68AD87] font-medium' : 'text-[#CC7B82] font-medium'
                      }
                    >
                      {isUp ? '▲ +' : '▼ '}
                      {absChange.toFixed(2)} ({formatSignedPercent(pctChange)})
                    </span>
                    <span className="text-slate-400">
                      Prev Close:{' '}
                      {idx.prevClose.toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-400 pt-3 border-t border-slate-800/80 leading-relaxed">
                  {idx.description}
                </p>
              </div>
            );
          })}

          {/* Simulated Market Session Status Card */}
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between space-y-4">
            <div>
              <div className="text-xs font-mono text-slate-400">
                Exchange Session Status (Simulated)
              </div>
              <div
                className={`text-lg font-semibold mt-1.5 ${
                  marketOpen ? 'text-[#68AD87]' : 'text-[#C89F5D]'
                }`}
              >
                {marketOpen ? 'Market Open (Simulated)' : 'Market Closed (Simulated)'}
              </div>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Real NSE and BSE equity sessions run Monday to Friday, 9:15 AM
                – 3:30 PM IST. Toggle Closed to test how portals behave after
                hours.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleMarketOpen}
              className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              Switch Status to {marketOpen ? 'Closed' : 'Open'}
            </button>
          </div>
        </div>

        {/* Beginner Index Guide Drawer */}
        {showIndexGuide && (
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {INDEX_EDUCATION_ITEMS.map((item) => (
              <div key={item.question} className="space-y-1">
                <div className="text-xs font-semibold text-[#7BB1B4]">
                  {item.question}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* B. MARKET OVERVIEW (BREADTH & TURNOVER) */}
      <section aria-label="Market breadth overview" className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Market Overview &amp; Breadth
          </h2>
          <p className="text-xs text-slate-400">
            Tracks how many sample stocks rose, fell, or stayed flat today
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
            <div className="text-xs text-slate-400">Advancing Stocks</div>
            <div className="text-2xl font-mono font-bold text-[#68AD87] tabular-nums">
              {breadth.advancing}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Trading above previous close. Broad advances signal wider buying
              interest.
            </p>
          </div>

          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
            <div className="text-xs text-slate-400">Declining Stocks</div>
            <div className="text-2xl font-mono font-bold text-[#CC7B82] tabular-nums">
              {breadth.declining}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Trading below previous close. Helps spot when selling pressure is
              widespread.
            </p>
          </div>

          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
            <div className="text-xs text-slate-400">Unchanged Stocks</div>
            <div className="text-2xl font-mono font-bold text-slate-200 tabular-nums">
              {breadth.unchanged}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Last sample price equals previous close—buyers and sellers are
              balanced.
            </p>
          </div>

          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
            <div className="text-xs text-slate-400">
              Sample Market Turnover
            </div>
            <div className="text-2xl font-mono font-bold text-[#7BB1B4] tabular-nums">
              ₹{breadth.totalTurnoverCr.toLocaleString('en-IN')} Cr
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Educational sample of total rupee value traded across sectors
              today.
            </p>
          </div>
        </div>
      </section>

      {/* C. TOP GAINERS AND LOSERS TABLES */}
      <section
        aria-label="Top gainers and losers"
        className="grid grid-cols-1 xl:grid-cols-2 gap-5"
      >
        {/* Top Gainers */}
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#68AD87] shrink-0" />
                <span>Top Sample Gainers</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Highest sample % moves today · Never a guarantee of tomorrow’s
                return
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-500 shrink-0">
              SIMULATED DATA
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs text-slate-400">
                  <th className="py-2.5 px-4 font-medium">Company</th>
                  <th className="py-2.5 px-3 font-medium">Ticker</th>
                  <th className="py-2.5 px-3 text-right font-medium">Price</th>
                  <th className="py-2.5 px-3 text-right font-medium">Change</th>
                  <th className="py-2.5 px-3 text-right font-medium">%</th>
                  <th className="py-2.5 px-4 text-right font-medium">Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {gainers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 px-4 text-center text-slate-400">
                      No sample stocks are positive right now—click Simulate
                      Price Move.
                    </td>
                  </tr>
                ) : (
                  gainers.map((s) => {
                    const chg = s.ltp - s.prevClose;
                    const pct = (chg / s.prevClose) * 100;
                    return (
                      <tr
                        key={s.id}
                        onClick={() => onSelectStock(s.id, 'details')}
                        className="hover:bg-slate-900/60 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-medium text-slate-100 whitespace-nowrap">
                          {s.name}
                        </td>
                        <td className="py-3 px-3 font-mono text-[#6EA3A7] whitespace-nowrap">
                          {s.ticker}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100 whitespace-nowrap">
                          {formatPrice(s.ltp, '₹')}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#68AD87] whitespace-nowrap">
                          +{chg.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#68AD87] font-semibold whitespace-nowrap">
                          ▲ {formatSignedPercent(pct)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                          {formatVolume(s.volume)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Losers */}
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-[#CC7B82] shrink-0" />
                <span>Top Sample Decliners</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Stocks below yesterday’s close · Losses are a normal part of
                market risk
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-500 shrink-0">
              SIMULATED DATA
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs text-slate-400">
                  <th className="py-2.5 px-4 font-medium">Company</th>
                  <th className="py-2.5 px-3 font-medium">Ticker</th>
                  <th className="py-2.5 px-3 text-right font-medium">Price</th>
                  <th className="py-2.5 px-3 text-right font-medium">Change</th>
                  <th className="py-2.5 px-3 text-right font-medium">%</th>
                  <th className="py-2.5 px-4 text-right font-medium">Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {losers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 px-4 text-center text-slate-400">
                      No sample stocks are negative right now—click Simulate
                      Price Move.
                    </td>
                  </tr>
                ) : (
                  losers.map((s) => {
                    const chg = s.ltp - s.prevClose;
                    const pct = (chg / s.prevClose) * 100;
                    return (
                      <tr
                        key={s.id}
                        onClick={() => onSelectStock(s.id, 'details')}
                        className="hover:bg-slate-900/60 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-medium text-slate-100 whitespace-nowrap">
                          {s.name}
                        </td>
                        <td className="py-3 px-3 font-mono text-[#6EA3A7] whitespace-nowrap">
                          {s.ticker}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100 whitespace-nowrap">
                          {formatPrice(s.ltp, '₹')}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#CC7B82] whitespace-nowrap">
                          {chg.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#CC7B82] font-semibold whitespace-nowrap">
                          ▼ {formatSignedPercent(pct)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                          {formatVolume(s.volume)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* E. SECTOR OVERVIEW */}
      <section aria-label="Sector overview" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Sector Overview (7 Indian Market Sectors)
            </h2>
            <p className="text-xs text-slate-400">
              A sector groups companies in the same line of business—click any
              sector to inspect its companies and drivers.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            SIMULATED EDUCATIONAL DATA
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sectorPerf.map((sec) => {
            const isUp = sec.avgChangePct >= 0;
            return (
              <button
                key={sec.name}
                type="button"
                onClick={() => onSelectSector(sec.name)}
                className="bg-[#161E2A] border border-slate-800/90 hover:border-[#4B8288]/70 rounded-xl p-4 text-left space-y-2 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-100">
                    {sec.name}
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums font-semibold ${
                      isUp ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                    }`}
                  >
                    {isUp ? '▲' : '▼'} {formatSignedPercent(sec.avgChangePct)}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                  {sec.summary}
                </p>
                <div className="text-[11px] font-mono text-slate-500 pt-1">
                  {sec.companyCount} sample stock{sec.companyCount === 1 ? '' : 's'} ·
                  Turnover ₹{sec.sampleTurnoverCr.toLocaleString('en-IN')} Cr
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* D. FICTIONAL EDUCATIONAL MARKET NEWS */}
      <section
        aria-label="Fictional educational market news"
        className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-[#6EA3A7] shrink-0" />
              <span>Market News (Fictional Educational Headlines)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Demonstrates how Earnings, Corporate, Economic, and Regulatory
              updates shape market expectations. None of these are real-world
              news events.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('markets')}
            className="text-xs font-medium text-[#6EA3A7] hover:text-[#96C2C4] whitespace-nowrap cursor-pointer"
          >
            View All Categories →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {PRACTICE_NEWS.map((item) => (
            <article
              key={item.id}
              className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-4 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-[#6EA3A7]">{item.category}</span>
                  <span className="text-slate-500">{item.sector}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-100 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {item.summary}
                </p>
              </div>
              <div className="pt-2.5 border-t border-slate-800/80 space-y-1">
                <div className="text-xs text-slate-300 leading-relaxed">
                  <span className="text-[#C89F5D] font-medium">
                    Why expectations shift:{' '}
                  </span>
                  {item.impactNote}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  {item.timestampLabel}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
