import React, { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Columns2,
  FileText,
  Info,
  LineChart,
  PieChart,
  Sparkles,
} from 'lucide-react';
import { MF_CONCEPT_LIBRARY } from '../../../data/mutualFundsData';
import {
  MfPortfolioState,
  MfRiskLevel,
  MutualFundScheme,
} from '../../../types/mutualFunds';
import { formatINR, formatPrice, formatSignedPercent } from '../../../utils/format';
import { MfNavChart } from './MfNavChart';

interface MfDetailsViewProps {
  fund: MutualFundScheme;
  portfolioState: MfPortfolioState;
  isSaved: boolean;
  isCompared: boolean;
  onToggleSaved: (fundId: string) => void;
  onToggleCompare: (fundId: string) => void;
  onOpenTrade: (fund: MutualFundScheme, mode: 'PURCHASE' | 'REDEMPTION') => void;
  onAskAiEducator: (fundId: string) => void;
  onBackToDirectory: () => void;
}

type FundDetailsTab =
  | 'overview'
  | 'performance'
  | 'portfolio'
  | 'info'
  | 'education';

const RISKOMETER_STEPS: MfRiskLevel[] = [
  'Low',
  'Low to Moderate',
  'Moderate',
  'Moderately High',
  'High',
  'Very High',
];

export const MfDetailsView: React.FC<MfDetailsViewProps> = ({
  fund,
  portfolioState,
  isSaved,
  isCompared,
  onToggleSaved,
  onToggleCompare,
  onOpenTrade,
  onAskAiEducator,
  onBackToDirectory,
}) => {
  const [activeTab, setActiveTab] = useState<FundDetailsTab>('overview');
  const holding = portfolioState.holdings.find((h) => h.fundId === fund.id);
  const riskIdx = Math.max(0, RISKOMETER_STEPS.indexOf(fund.riskLevel));

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToDirectory}
            className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-[#96C2C4] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Fund Directory</span>
          </button>

          <span className="text-[11px] font-mono text-[#6EA3A7]">
            {fund.dataSourceLabel.toUpperCase()} · NOT LIVE AMFI NAV
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-slate-400">
              {fund.amcName} · {fund.broadCategory} ({fund.subCategory}) ·{' '}
              {fund.planType} Plan
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-100">
              {fund.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="text-left lg:text-right font-mono tabular-nums mr-2">
              <div className="text-[11px] font-sans text-slate-400">
                Latest Simulated NAV ({fund.navDate})
              </div>
              <div className="text-2xl font-bold text-slate-100">
                {formatPrice(fund.nav, '₹')}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggleSaved(fund.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs border cursor-pointer ${
                isSaved
                  ? 'bg-slate-800 border-[#5F4E31] text-[#C89F5D]'
                  : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{isSaved ? 'Saved' : 'Save Fund'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleCompare(fund.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs border cursor-pointer ${
                isCompared
                  ? 'bg-slate-800 border-[#3B6D73] text-[#7BB1B4]'
                  : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>{isCompared ? 'In Compare' : 'Compare'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenTrade(fund, 'PURCHASE')}
              className="px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold text-xs cursor-pointer whitespace-nowrap"
            >
              Virtual Invest
            </button>

            {holding && holding.units > 0 && (
              <button
                type="button"
                onClick={() => onOpenTrade(fund, 'REDEMPTION')}
                className="px-4 py-2 rounded-lg bg-[#8A424B] hover:bg-[#9D4C56] text-slate-100 font-semibold text-xs cursor-pointer whitespace-nowrap"
              >
                Virtual Redeem
              </button>
            )}
          </div>
        </div>

        {/* User Holding Strip if owned */}
        {holding && holding.units > 0 && (
          <div className="bg-[#0F141C] border border-[#284850] rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums">
            <span className="font-sans font-medium text-[#7BB1B4]">
              Your Simulated Holding in this Fund:
            </span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <span>
                Units: <strong>{holding.units.toFixed(fund.unitPrecision)}</strong>
              </span>
              <span>
                Avg NAV: <strong>{formatPrice(holding.avgBuyNav, '₹')}</strong>
              </span>
              <span>
                Value:{' '}
                <strong className="text-slate-100">
                  {formatINR(holding.units * fund.nav)}
                </strong>
              </span>
            </div>
          </div>
        )}

        {/* 5 Tabs */}
        <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-slate-800/80">
          {(
            [
              { id: 'overview', label: 'Overview', icon: Info },
              { id: 'performance', label: 'Performance', icon: LineChart },
              { id: 'portfolio', label: 'Portfolio', icon: PieChart },
              { id: 'info', label: 'Fund Information', icon: FileText },
              { id: 'education', label: 'Education', icon: BookOpen },
            ] as {
              id: FundDetailsTab;
              label: string;
              icon: React.ComponentType<{ className?: string }>;
            }[]
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onAskAiEducator(fund.id)}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs text-[#7BB1B4] cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ask AI Educator About This Fund</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-100">
              Fund Objective &amp; Overview
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {fund.objective}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs">
              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
                <div className="text-slate-400">Category</div>
                <div className="text-slate-100 font-semibold mt-0.5">
                  {fund.subCategory} ({fund.broadCategory})
                </div>
              </div>
              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
                <div className="text-slate-400">AMC</div>
                <div className="text-slate-100 font-semibold mt-0.5">
                  {fund.amcName}
                </div>
              </div>
              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
                <div className="text-slate-400">Plan &amp; Type</div>
                <div className="text-slate-100 font-semibold mt-0.5">
                  {fund.planType} · {fund.fundType}
                </div>
              </div>
              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 font-mono tabular-nums">
                <div className="text-slate-400 font-sans">Simulated NAV</div>
                <div className="text-[#7BB1B4] font-bold mt-0.5">
                  {formatPrice(fund.nav, '₹')}
                </div>
              </div>
              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 font-mono tabular-nums">
                <div className="text-slate-400 font-sans">Sample AUM</div>
                <div className="text-slate-100 font-bold mt-0.5">
                  ₹{fund.aumCr.toLocaleString('en-IN')} Cr
                </div>
              </div>
              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 font-mono tabular-nums">
                <div className="text-slate-400 font-sans">Expense Ratio</div>
                <div className="text-slate-100 font-bold mt-0.5">
                  {fund.expenseRatioPct.toFixed(2)}%
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-100">
              Riskometer (Educational Scale)
            </h2>
            <div className="space-y-2">
              {RISKOMETER_STEPS.map((level, idx) => {
                const active = level === fund.riskLevel;
                return (
                  <div
                    key={level}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs border ${
                      active
                        ? 'bg-slate-800 border-[#6A5736] text-[#DEC089] font-semibold'
                        : 'bg-[#0F141C] border-slate-800/70 text-slate-500'
                    }`}
                  >
                    <span>
                      {idx + 1}. {level}
                    </span>
                    {active && <span>Selected Fund Risk</span>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Performance */}
      {activeTab === 'performance' && (
        <div className="space-y-5">
          <MfNavChart
            fundName={fund.name}
            history={fund.navHistory}
            dataSourceLabel={fund.dataSourceLabel}
          />

          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-100">
                Simulated Historical Period Returns
              </h2>
              <span className="text-xs font-mono text-slate-400">
                Source: {fund.dataSourceLabel} (Up to {fund.navDate})
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono tabular-nums text-xs">
              {(
                [
                  { label: '1 Month', val: fund.returnsPct.m1 },
                  { label: '3 Months', val: fund.returnsPct.m3 },
                  { label: '6 Months', val: fund.returnsPct.m6 },
                  { label: '1 Year', val: fund.returnsPct.y1 },
                  { label: '3 Years (CAGR)', val: fund.returnsPct.y3 },
                ] as { label: string; val: number | null }[]
              ).map((item) => (
                <div
                  key={item.label}
                  className="bg-[#0F141C] border border-slate-800 rounded-lg p-3"
                >
                  <div className="text-slate-400 font-sans text-[11px]">
                    {item.label}
                  </div>
                  <div
                    className={`text-base font-bold mt-1 ${
                      item.val === null
                        ? 'text-slate-500'
                        : item.val >= 0
                          ? 'text-[#68AD87]'
                          : 'text-[#CC7B82]'
                    }`}
                  >
                    {item.val === null ? 'N/A' : formatSignedPercent(item.val)}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400">
              Note: Historical returns shown above are calculated strictly from
              the simulated sample NAV series ending {fund.navDate}. Missing
              periods (such as 3Y on newer sample funds) display N/A rather than
              fabricated figures. Past performance does not guarantee future
              results.
            </p>
          </div>
        </div>
      )}

      {/* Tab 3: Portfolio */}
      {activeTab === 'portfolio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Sample Top Holdings
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3 font-medium">Instrument / Stock</th>
                    <th className="py-2 px-3 font-medium">Sector / Type</th>
                    <th className="py-2 pl-3 text-right font-medium">Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {fund.topHoldings.map((h) => (
                    <tr key={h.name}>
                      <td className="py-2.5 pr-3 text-slate-100 font-medium">
                        {h.name}
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">
                        {h.sectorOrType}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-[#7BB1B4]">
                        {h.weightPct.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-100">
                Sample Sector Allocation
              </h2>
              <div className="space-y-2.5 text-xs">
                {fund.sectorAllocation.map((slice) => (
                  <div key={slice.label} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">{slice.label}</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {slice.pct}%
                      </span>
                    </div>
                    <svg
                      viewBox="0 0 100 4"
                      className="w-full h-2 rounded bg-[#0F141C] border border-slate-800 block"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <rect
                        x="0"
                        y="0"
                        width={Math.min(100, Math.max(0, slice.pct))}
                        height="4"
                        fill="#5A999C"
                      />
                    </svg>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-100">
                Asset Allocation
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                {fund.assetAllocation.map((a) => (
                  <div
                    key={a.label}
                    className="bg-[#0F141C] border border-slate-800 rounded-lg p-3"
                  >
                    <div className="font-sans text-slate-400">{a.label}</div>
                    <div className="text-base font-bold text-slate-100 mt-1">
                      {a.pct}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Fund Information */}
      {activeTab === 'info' && (
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-100 mb-4">
            Scheme Details &amp; Operational Rules (Simulated)
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {[
              {
                label: 'Minimum Investment',
                value: formatINR(fund.minimumInvestment),
              },
              { label: 'Exit Load Rule', value: fund.exitLoad },
              { label: 'Benchmark Index', value: fund.benchmark },
              { label: 'Fund Manager', value: fund.fundManager },
              { label: 'Sample Inception Date', value: fund.inceptionDate },
              {
                label: 'Unit Precision',
                value: `${fund.unitPrecision} decimal places`,
              },
            ].map((row) => (
              <div
                key={row.label}
                className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 space-y-1"
              >
                <dt className="text-slate-400">{row.label}</dt>
                <dd className="text-slate-100 font-medium leading-relaxed">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Tab 5: Education */}
      {activeTab === 'education' && (
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              How to Read {fund.name}’s Metrics (Beginner Guide)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Plain-language definitions grounded in this sample scheme’s
              numbers. Educational only—never an investment recommendation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {MF_CONCEPT_LIBRARY.slice(0, 6).map((c) => (
              <div
                key={c.id}
                className="bg-[#0F141C] border border-slate-800 rounded-lg p-4 space-y-1.5"
              >
                <div className="font-semibold text-[#7BB1B4]">{c.title}</div>
                <p className="text-slate-200 leading-relaxed">{c.summary}</p>
                <p className="text-slate-400 leading-relaxed">
                  <strong className="text-slate-300">Example:</strong>{' '}
                  {c.example}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
