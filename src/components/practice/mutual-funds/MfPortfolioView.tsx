import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  PieChart,
  RotateCcw,
  Search,
} from 'lucide-react';
import { MfPortfolioState, MutualFundScheme } from '../../../types/mutualFunds';
import {
  formatINR,
  formatPrice,
  formatSignedPercent,
} from '../../../utils/format';
import {
  computeMfPortfolioValuation,
  INITIAL_MF_VIRTUAL_CASH,
} from '../../../utils/mutualFundEngine';
import { PracticeSyncMode } from '../../../utils/practiceSupabaseSync';

interface MfPortfolioViewProps {
  funds: MutualFundScheme[];
  portfolioState: MfPortfolioState;
  syncMode: PracticeSyncMode;
  onOpenDetails: (fundId: string) => void;
  onOpenTrade: (fund: MutualFundScheme, mode: 'PURCHASE' | 'REDEMPTION') => void;
  onResetPortfolio: () => void;
  onBrowseDirectory: () => void;
}

export const MfPortfolioView: React.FC<MfPortfolioViewProps> = ({
  funds,
  portfolioState,
  syncMode,
  onOpenDetails,
  onOpenTrade,
  onResetPortfolio,
  onBrowseDirectory,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [txSearch, setTxSearch] = useState('');
  const [txSide, setTxSide] = useState<'ALL' | 'PURCHASE' | 'REDEMPTION'>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const valuation = useMemo(
    () => computeMfPortfolioValuation(portfolioState, funds),
    [funds, portfolioState]
  );

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return portfolioState.transactions.filter((tx) => {
      if (txSide !== 'ALL' && tx.side !== txSide) return false;
      if (
        q &&
        !tx.fundName.toLowerCase().includes(q) &&
        !tx.id.toLowerCase().includes(q)
      ) {
        return false;
      }
      const txDay = tx.timestamp.slice(0, 10);
      if (dateFrom && txDay < dateFrom) return false;
      if (dateTo && txDay > dateTo) return false;
      return true;
    });
  }, [dateFrom, dateTo, portfolioState.transactions, txSearch, txSide]);

  const syncLabel =
    syncMode === 'cloud_synced'
      ? 'Cloud Synced (Supabase)'
      : syncMode === 'cloud_pending_schema'
        ? 'Cloud Schema Pending · Saved Locally'
        : 'Guest / Local Browser Storage';

  return (
    <div className="space-y-5">
      {/* Portfolio KPI Header */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono text-[#6EA3A7]">
              VIRTUAL MUTUAL FUND PORTFOLIO · SEPARATE ₹1,00,000 SANDBOX ·{' '}
              {syncLabel.toUpperCase()}
            </div>
            <h2 className="text-lg font-semibold text-slate-100 mt-1">
              Simulated Holdings, Allocation &amp; Transaction History
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset MF Sandbox</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetPortfolio();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-2 rounded-lg bg-[#8A424B] hover:bg-[#9D4C56] text-slate-100 font-semibold text-xs cursor-pointer"
                >
                  Confirm Reset (₹1,00,000)
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-2 rounded-lg bg-[#0F141C] border border-slate-700 text-xs text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 font-mono tabular-nums text-xs">
          <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
            <div className="font-sans text-slate-400 text-[11px]">
              Starting Virtual Cash
            </div>
            <div className="text-sm font-bold text-slate-200 mt-1">
              {formatINR(INITIAL_MF_VIRTUAL_CASH)}
            </div>
          </div>
          <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
            <div className="font-sans text-slate-400 text-[11px]">
              Available MF Cash
            </div>
            <div className="text-sm font-bold text-[#7BB1B4] mt-1">
              {formatINR(valuation.cashBalance)}
            </div>
          </div>
          <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
            <div className="font-sans text-slate-400 text-[11px]">
              Total Invested Cost
            </div>
            <div className="text-sm font-bold text-slate-100 mt-1">
              {formatINR(valuation.investedValue)}
            </div>
          </div>
          <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
            <div className="font-sans text-slate-400 text-[11px]">
              Current Value ({valuation.totalUnits.toFixed(3)} units)
            </div>
            <div className="text-sm font-bold text-slate-100 mt-1">
              {formatINR(valuation.currentValue)}
            </div>
          </div>
          <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
            <div className="font-sans text-slate-400 text-[11px]">
              Unrealised Gain/Loss
            </div>
            <div
              className={`text-sm font-bold mt-1 ${
                valuation.totalUnrealisedPnl >= 0
                  ? 'text-[#68AD87]'
                  : 'text-[#CC7B82]'
              }`}
            >
              {valuation.totalUnrealisedPnl >= 0 ? '+' : ''}
              {formatINR(valuation.totalUnrealisedPnl)}
            </div>
          </div>
          <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
            <div className="font-sans text-slate-400 text-[11px]">
              Total MF Net Worth
            </div>
            <div className="text-sm font-bold text-[#79B895] mt-1">
              {formatINR(valuation.totalNetWorth)}
            </div>
          </div>
        </div>
      </div>

      {/* Fund-Wise Holdings + Category Allocation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-slate-100">
              <Briefcase className="w-4 h-4 text-[#6EA3A7]" />
              <span>Fund-Wise Virtual Holdings ({valuation.holdingRows.length})</span>
            </span>
            <span className="font-mono text-slate-500">SIMULATED NAV</span>
          </div>

          {valuation.holdingRows.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-slate-400">
                You do not hold any simulated mutual fund units yet. Explore the
                Directory to make your first virtual purchase using your
                ₹1,00,000 mutual fund balance.
              </p>
              <button
                type="button"
                onClick={onBrowseDirectory}
                className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
              >
                Browse Mutual Funds
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#131A24] text-slate-400">
                    <th className="py-2.5 px-4 font-medium">Fund</th>
                    <th className="py-2.5 px-3 text-right font-medium">Units</th>
                    <th className="py-2.5 px-3 text-right font-medium">Avg NAV</th>
                    <th className="py-2.5 px-3 text-right font-medium">Curr NAV</th>
                    <th className="py-2.5 px-3 text-right font-medium">Value</th>
                    <th className="py-2.5 px-3 text-right font-medium">P&amp;L</th>
                    <th className="py-2.5 px-4 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                  {valuation.holdingRows.map((row) => {
                    const isGain = row.unrealisedPnl >= 0;
                    const precision = row.fund?.unitPrecision ?? 3;
                    return (
                      <tr key={row.holding.fundId} className="hover:bg-slate-900/40">
                        <td className="py-3 px-4 font-sans">
                          <button
                            type="button"
                            onClick={() => onOpenDetails(row.holding.fundId)}
                            className="text-left font-medium text-slate-100 hover:text-[#96C2C4] cursor-pointer"
                          >
                            {row.holding.fundName}
                          </button>
                          <div className="text-[11px] font-mono text-slate-400">
                            {row.holding.broadCategory} · {row.holding.planType}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right text-slate-200">
                          {row.holding.units.toFixed(precision)}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-300">
                          {formatPrice(row.holding.avgBuyNav, '₹')}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-100">
                          {formatPrice(row.currentNav, '₹')}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-100 font-semibold">
                          {formatINR(row.currentValue)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-medium ${
                            isGain ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                          }`}
                        >
                          {isGain ? '+' : ''}
                          {formatINR(row.unrealisedPnl)} (
                          {formatSignedPercent(row.unrealisedPct)})
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap font-sans">
                          {row.fund && (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onOpenTrade(row.fund!, 'PURCHASE')}
                                className="px-2.5 py-1 rounded bg-[#172B23] border border-[#376852] text-[#79B895] text-[11px] cursor-pointer"
                              >
                                + Buy
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenTrade(row.fund!, 'REDEMPTION')
                                }
                                className="px-2.5 py-1 rounded bg-[#291B1F] border border-[#6D3D44] text-[#D68B92] text-[11px] cursor-pointer"
                              >
                                Redeem
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
            <PieChart className="w-4 h-4 text-[#6EA3A7]" />
            <span>Category Allocation</span>
          </div>

          {valuation.categoryAllocation.length === 0 ? (
            <p className="text-xs text-slate-400">
              Allocation across Equity, Debt, Hybrid, and Index categories will
              appear once you hold virtual mutual fund units.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              {valuation.categoryAllocation.map((slice) => (
                <div key={slice.category} className="space-y-1">
                  <div className="flex justify-between font-mono tabular-nums">
                    <span className="font-sans text-slate-200">
                      {slice.category}
                    </span>
                    <span className="text-[#7BB1B4]">
                      {slice.pct.toFixed(1)}% ({formatINR(slice.currentValue)})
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
                      fill="#6FAEB0"
                    />
                  </svg>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transaction History with Date Filters */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
            <ArrowLeftRight className="w-4 h-4 text-[#6EA3A7]" />
            <span>
              Read-Only Virtual MF Transaction History ({filteredTransactions.length})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Search fund or TX ID..."
                aria-label="Search mutual fund transactions"
                className="pl-8 pr-3 py-1.5 rounded-lg bg-[#0F141C] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
              />
            </div>

            <select
              value={txSide}
              onChange={(e) =>
                setTxSide(
                  e.target.value as 'ALL' | 'PURCHASE' | 'REDEMPTION'
                )
              }
              aria-label="Filter transactions by type"
              className="px-2.5 py-1.5 rounded-lg bg-[#0F141C] border border-slate-800 text-xs text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Types</option>
              <option value="PURCHASE">Purchases</option>
              <option value="REDEMPTION">Redemptions</option>
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Filter transactions from date"
              className="px-2.5 py-1.5 rounded-lg bg-[#0F141C] border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none"
            />
            <span className="text-slate-500">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Filter transactions to date"
              className="px-2.5 py-1.5 rounded-lg bg-[#0F141C] border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none"
            />
            {(txSearch || txSide !== 'ALL' || dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setTxSearch('');
                  setTxSide('ALL');
                  setDateFrom('');
                  setDateTo('');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs text-[#7BB1B4] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No simulated mutual fund transactions match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#131A24] text-slate-400">
                  <th className="py-2.5 px-4 font-medium">Timestamp &amp; ID</th>
                  <th className="py-2.5 px-3 font-medium">Fund</th>
                  <th className="py-2.5 px-3 font-medium">Type</th>
                  <th className="py-2.5 px-3 text-right font-medium">NAV</th>
                  <th className="py-2.5 px-3 text-right font-medium">Units</th>
                  <th className="py-2.5 px-3 text-right font-medium">Amount</th>
                  <th className="py-2.5 px-4 text-right font-medium">
                    Realised P&amp;L
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="text-slate-200">
                        {new Date(tx.timestamp).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {tx.id} · SIMULATED
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-sans">
                      <div className="text-slate-100 font-medium">
                        {tx.fundName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {tx.planType}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={
                          tx.side === 'PURCHASE'
                            ? 'text-[#68AD87] font-semibold'
                            : 'text-[#CC7B82] font-semibold'
                        }
                      >
                        {tx.side}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {formatPrice(tx.nav, '₹')}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#7BB1B4]">
                      {tx.units.toFixed(3)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-100">
                      {formatINR(tx.amount)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right ${
                        tx.realisedPnl === null
                          ? 'text-slate-500'
                          : tx.realisedPnl >= 0
                            ? 'text-[#68AD87]'
                            : 'text-[#CC7B82]'
                      }`}
                    >
                      {tx.realisedPnl === null
                        ? '—'
                        : `${tx.realisedPnl >= 0 ? '+' : ''}${formatINR(tx.realisedPnl)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
