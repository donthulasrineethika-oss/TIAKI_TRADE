import React, { useMemo, useState } from 'react';
import {
  Columns2,
  Eye,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_WATCHLIST_IDS } from '../../data/practicePortalData';
import { PracticeCompany, PracticeSectionId } from '../../types/practice';
import {
  formatPrice,
  formatSignedPercent,
  formatVolume,
} from '../../utils/format';

interface WatchlistViewProps {
  companies: PracticeCompany[];
  watchlistIds: string[];
  onToggleWatchlist: (companyId: string) => void;
  onResetWatchlist: () => void;
  onSelectStock: (companyId: string, targetSection?: PracticeSectionId) => void;
  onNavigateSection: (section: PracticeSectionId) => void;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({
  companies,
  watchlistIds,
  onToggleWatchlist,
  onResetWatchlist,
  onSelectStock,
  onNavigateSection,
}) => {
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const watchlistedCompanies = useMemo(
    () => companies.filter((c) => watchlistIds.includes(c.id)),
    [companies, watchlistIds]
  );

  const availableToAdd = useMemo(
    () => companies.filter((c) => !watchlistIds.includes(c.id)),
    [companies, watchlistIds]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const compared = compareIds
    .map((id) => companies.find((c) => c.id === id))
    .filter((c): c is PracticeCompany => Boolean(c));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            Personal Watchlist · Simulated Educational Data
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100 mt-1 text-balance">
            Track Companies You Are Studying
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Add or remove fictional companies, monitor sample price swings, and
            compare two stocks before reading their full details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {watchlistIds.length !== DEFAULT_WATCHLIST_IDS.length && (
            <button
              type="button"
              onClick={onResetWatchlist}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161E2A] border border-slate-800 hover:border-slate-700 text-xs text-slate-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Restore Default List</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateSection('stocks')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>Browse Full Directory</span>
          </button>
        </div>
      </div>

      {/* Side-by-Side Watchlist Comparison */}
      {compared.length > 0 && (
        <section className="bg-[#161E2A] border border-[#284850] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#7BB1B4]">
              <Columns2 className="w-4 h-4 shrink-0" />
              <span>Watchlist Comparison ({compared.length}/2)</span>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
          {compared.length === 1 ? (
            <p className="text-xs text-slate-300">
              Select one more company from your watchlist to compare side by
              side.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-4 font-medium">Metric</th>
                    {compared.map((c) => (
                      <th key={c.id} className="py-2 px-4 font-semibold text-slate-100">
                        {c.name} ({c.ticker})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                  <tr>
                    <td className="py-2 pr-4 font-sans text-slate-400">
                      Sample Price
                    </td>
                    {compared.map((c) => (
                      <td key={c.id} className="py-2 px-4 text-slate-100">
                        {formatPrice(c.ltp, '₹')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-sans text-slate-400">
                      Day Range (Low – High)
                    </td>
                    {compared.map((c) => (
                      <td key={c.id} className="py-2 px-4 text-slate-300">
                        {formatPrice(c.dayLow, '₹')} –{' '}
                        {formatPrice(c.dayHigh, '₹')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-sans text-slate-400">
                      52-Week Range
                    </td>
                    {compared.map((c) => (
                      <td key={c.id} className="py-2 px-4 text-slate-300">
                        {formatPrice(c.week52Low, '₹')} –{' '}
                        {formatPrice(c.week52High, '₹')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-sans text-slate-400">
                      P/E Ratio
                    </td>
                    {compared.map((c) => {
                      const eps =
                        c.fundamentals.netProfitCr / c.sharesOutstandingCr;
                      return (
                        <td key={c.id} className="py-2 px-4 text-[#7BB1B4]">
                          {(c.ltp / eps).toFixed(1)}x
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Watchlist Table */}
      {watchlistedCompanies.length === 0 ? (
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-slate-300">
            Your sample watchlist is currently empty. Add companies below or
            restore the default list.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onResetWatchlist}
              className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
            >
              Restore Default Watchlist
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('stocks')}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer"
            >
              Open Stock Directory
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-200">
              Saved Watchlist ({watchlistedCompanies.length})
            </span>
            <span className="font-mono text-slate-500">
              SIMULATED EDUCATIONAL DATA
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs text-slate-400">
                  <th className="py-3 px-4 font-medium">Company Name</th>
                  <th className="py-3 px-3 font-medium">Ticker</th>
                  <th className="py-3 px-3 text-right font-medium">Last Price</th>
                  <th className="py-3 px-3 text-right font-medium">Price Change</th>
                  <th className="py-3 px-3 text-right font-medium">% Change</th>
                  <th className="py-3 px-3 text-right font-medium">Volume</th>
                  <th className="py-3 px-3 text-right font-medium">Day High</th>
                  <th className="py-3 px-3 text-right font-medium">Day Low</th>
                  <th className="py-3 px-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {watchlistedCompanies.map((c) => {
                  const chg = c.ltp - c.prevClose;
                  const pct = (chg / c.prevClose) * 100;
                  const isUp = chg >= 0;
                  const isCmp = compareIds.includes(c.id);

                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-900/50 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectStock(c.id, 'details')}
                          className="font-medium text-slate-100 hover:text-[#96C2C4] text-left cursor-pointer"
                        >
                          {c.name}
                        </button>
                      </td>
                      <td className="py-3 px-3 font-mono text-[#6EA3A7] whitespace-nowrap">
                        {c.ticker}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-100 whitespace-nowrap">
                        {formatPrice(c.ltp, '₹')}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                          isUp ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                        }`}
                      >
                        {chg >= 0 ? '+' : ''}
                        {chg.toFixed(2)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                          isUp ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                        }`}
                      >
                        {isUp ? '▲' : '▼'} {formatSignedPercent(pct)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        {formatVolume(c.volume)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        {formatPrice(c.dayHigh, '₹')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        {formatPrice(c.dayLow, '₹')}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleCompare(c.id)}
                            className={`px-2 py-1 rounded border text-[11px] cursor-pointer ${
                              isCmp
                                ? 'bg-slate-800 border-[#3B6D73] text-[#7BB1B4]'
                                : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            {isCmp ? 'Comparing' : 'Compare'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectStock(c.id, 'details')}
                            className="px-2.5 py-1 rounded bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-[11px] cursor-pointer"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleWatchlist(c.id)}
                            aria-label={`Remove ${c.name} from watchlist`}
                            className="p-1.5 rounded bg-[#0F141C] border border-slate-800 hover:border-[#59333A] text-slate-400 hover:text-[#D68B92] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Add Companies Not Yet in Watchlist */}
      {availableToAdd.length > 0 && (
        <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
          <div className="text-xs font-semibold text-slate-200">
            Quick Add Sample Companies to Watchlist
          </div>
          <div className="flex flex-wrap gap-2">
            {availableToAdd.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onToggleWatchlist(c.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F141C] border border-slate-800 hover:border-[#4B8288]/70 text-xs text-slate-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#6EA3A7] shrink-0" />
                <span>{c.name}</span>
                <span className="font-mono text-slate-400">({c.ticker})</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Watchlist Column Definitions Guide */}
      <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
        <div className="text-sm font-semibold text-slate-100">
          What Each Watchlist Column Means
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs leading-relaxed">
          <div>
            <div className="font-semibold text-[#7BB1B4]">
              Company Name &amp; Ticker
            </div>
            <p className="text-slate-400 mt-1">
              The business name and its unique short exchange symbol (such as{' '}
              <span className="font-mono text-slate-200">ABCTECH</span>) used to
              identify it on NSE or BSE.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#7BB1B4]">
              Last Price (LTP)
            </div>
            <p className="text-slate-400 mt-1">
              Last Traded Price—the most recent price agreed upon between a
              buyer and seller in this educational simulation.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#7BB1B4]">
              Price Change &amp; % Change
            </div>
            <p className="text-slate-400 mt-1">
              Shows rupee and percentage movement compared with yesterday’s
              closing price. Percentage helps compare ₹200 and ₹1,400 stocks
              fairly.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#7BB1B4]">Volume</div>
            <p className="text-slate-400 mt-1">
              Total number of shares traded during the day. Higher volume means
              more active participation and liquidity.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#7BB1B4]">
              Day High &amp; Day Low
            </div>
            <p className="text-slate-400 mt-1">
              The highest and lowest traded prices reached since the start of
              today’s simulated session.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
