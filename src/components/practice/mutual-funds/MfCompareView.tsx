import React, { useMemo } from 'react';
import { Columns2, Info, Plus, X } from 'lucide-react';
import { MutualFundScheme } from '../../../types/mutualFunds';
import { formatPrice, formatSignedPercent } from '../../../utils/format';

interface MfCompareViewProps {
  funds: MutualFundScheme[];
  compareIds: string[];
  onAddFund: (fundId: string) => void;
  onRemoveFund: (fundId: string) => void;
  onOpenDetails: (fundId: string) => void;
}

export const MfCompareView: React.FC<MfCompareViewProps> = ({
  funds,
  compareIds,
  onAddFund,
  onRemoveFund,
  onOpenDetails,
}) => {
  const comparedFunds = useMemo(
    () =>
      compareIds
        .map((id) => funds.find((f) => f.id === id))
        .filter((f): f is MutualFundScheme => Boolean(f))
        .slice(0, 4),
    [compareIds, funds]
  );

  const availableToAdd = useMemo(
    () => funds.filter((f) => !compareIds.includes(f.id)),
    [compareIds, funds]
  );

  const comparisonSummary = useMemo(() => {
    if (comparedFunds.length < 2) return null;
    const minExp = Math.min(...comparedFunds.map((f) => f.expenseRatioPct));
    const maxExp = Math.max(...comparedFunds.map((f) => f.expenseRatioPct));
    const categories = Array.from(
      new Set(comparedFunds.map((f) => f.broadCategory))
    );
    const risks = Array.from(new Set(comparedFunds.map((f) => f.riskLevel)));

    return {
      expenseSpreadPct: Number((maxExp - minExp).toFixed(2)),
      minExp,
      maxExp,
      categories,
      risks,
    };
  }, [comparedFunds]);

  return (
    <div className="space-y-5">
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#6EA3A7]">
              <Columns2 className="w-3.5 h-3.5 shrink-0" />
              <span>COMPARE UP TO 4 FUNDS · SIMULATED EDUCATIONAL DATA</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-100 mt-1">
              Side-by-Side Mutual Fund Comparison
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Compare costs, riskometer levels, AUM, benchmarks, and trailing
              simulated returns without ranking any scheme as a guaranteed
              winner.
            </p>
          </div>

          {comparedFunds.length < 4 && availableToAdd.length > 0 && (
            <label className="flex items-center gap-2 bg-[#0F141C] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200">
              <Plus className="w-3.5 h-3.5 text-[#6EA3A7] shrink-0" />
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) onAddFund(e.target.value);
                }}
                aria-label="Add mutual fund to comparison"
                className="bg-transparent focus:outline-none cursor-pointer max-w-[240px]"
              >
                <option value="" className="bg-[#161E2A]">
                  Add fund to compare ({comparedFunds.length}/4)...
                </option>
                {availableToAdd.map((f) => (
                  <option key={f.id} value={f.id} className="bg-[#161E2A]">
                    {f.name} ({f.planType})
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {comparedFunds.length === 0 ? (
          <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-8 text-center text-xs text-slate-400 space-y-2">
            <p>
              No mutual funds selected for comparison yet. Use the dropdown above
              or click <strong>Compare</strong> on any fund in the Directory.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#131A24]">
                  <th className="py-3 px-3 text-slate-400 font-medium min-w-[150px]">
                    Metric
                  </th>
                  {comparedFunds.map((f) => (
                    <th
                      key={f.id}
                      className="py-3 px-3 min-w-[180px] align-top"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenDetails(f.id)}
                          className="text-left font-semibold text-slate-100 hover:text-[#96C2C4] cursor-pointer"
                        >
                          {f.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveFund(f.id)}
                          aria-label={`Remove ${f.name} from comparison`}
                          className="text-slate-500 hover:text-slate-200 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="font-mono text-[11px] font-normal text-[#6EA3A7] mt-0.5">
                        {f.amcName}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                {[
                  {
                    label: 'Fund Category',
                    fn: (f: MutualFundScheme) =>
                      `${f.broadCategory} · ${f.subCategory}`,
                    isText: true,
                  },
                  {
                    label: 'Plan Type',
                    fn: (f: MutualFundScheme) => f.planType,
                    isText: true,
                  },
                  {
                    label: 'Latest Simulated NAV',
                    fn: (f: MutualFundScheme) => formatPrice(f.nav, '₹'),
                  },
                  {
                    label: 'Expense Ratio',
                    fn: (f: MutualFundScheme) =>
                      `${f.expenseRatioPct.toFixed(2)}%`,
                  },
                  {
                    label: 'Sample AUM',
                    fn: (f: MutualFundScheme) =>
                      `₹${f.aumCr.toLocaleString('en-IN')} Cr`,
                  },
                  {
                    label: 'Riskometer',
                    fn: (f: MutualFundScheme) => f.riskLevel,
                    isText: true,
                  },
                  {
                    label: 'Benchmark',
                    fn: (f: MutualFundScheme) => f.benchmark,
                    isText: true,
                  },
                  {
                    label: '1M Return (Sim)',
                    fn: (f: MutualFundScheme) =>
                      f.returnsPct.m1 === null
                        ? 'N/A'
                        : formatSignedPercent(f.returnsPct.m1),
                  },
                  {
                    label: '6M Return (Sim)',
                    fn: (f: MutualFundScheme) =>
                      f.returnsPct.m6 === null
                        ? 'N/A'
                        : formatSignedPercent(f.returnsPct.m6),
                  },
                  {
                    label: '1Y Return (Sim)',
                    fn: (f: MutualFundScheme) =>
                      f.returnsPct.y1 === null
                        ? 'N/A'
                        : formatSignedPercent(f.returnsPct.y1),
                  },
                  {
                    label: '3Y CAGR (Sim)',
                    fn: (f: MutualFundScheme) =>
                      f.returnsPct.y3 === null
                        ? 'N/A (<3Y history)'
                        : formatSignedPercent(f.returnsPct.y3),
                  },
                ].map((row) => (
                  <tr key={row.label} className="hover:bg-slate-900/40">
                    <td className="py-2.5 px-3 font-sans text-slate-400">
                      {row.label}
                    </td>
                    {comparedFunds.map((f) => (
                      <td
                        key={f.id}
                        className={`py-2.5 px-3 text-slate-200 ${
                          row.isText ? 'font-sans' : ''
                        }`}
                      >
                        {row.fn(f)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Educational Explanation of Differences */}
      {comparisonSummary && (
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex items-start gap-3 text-xs text-slate-300 leading-relaxed">
          <Info className="w-4 h-4 text-[#6EA3A7] shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-100">
              Educational Reading of Differences (Not a Winner Ranking)
            </div>
            <p>
              • <strong>Cost Spread:</strong> Expense ratios among these
              selected schemes range from{' '}
              <span className="font-mono text-[#7BB1B4]">
                {comparisonSummary.minExp.toFixed(2)}%
              </span>{' '}
              to{' '}
              <span className="font-mono text-[#7BB1B4]">
                {comparisonSummary.maxExp.toFixed(2)}%
              </span>{' '}
              (a {comparisonSummary.expenseSpreadPct.toFixed(2)}% yearly
              difference). Lower annual expenses compound favorably over long
              holding periods.
            </p>
            <p>
              • <strong>Categories &amp; Riskometer:</strong> You are comparing{' '}
              {comparisonSummary.categories.join(', ')} fund(s) spanning{' '}
              {comparisonSummary.risks.join(', ')} risk profile(s). Higher
              trailing simulated returns often reflect higher equity risk, not
              guaranteed future gains.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
