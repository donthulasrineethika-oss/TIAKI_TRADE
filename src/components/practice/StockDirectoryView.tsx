import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Building2,
  Columns2,
  LayoutGrid,
  List,
  Search,
  Star,
  X,
} from 'lucide-react';
import { PRACTICE_SECTORS } from '../../data/practicePortalData';
import {
  PracticeCompany,
  PracticeSectorName,
  PracticeSectionId,
} from '../../types/practice';
import {
  formatPrice,
  formatSignedPercent,
  formatVolume,
} from '../../utils/format';
import { MarketDataNotice } from '../common/MarketDataNotice';

type SortField = 'name' | 'price' | 'changePct' | 'marketCap';

interface StockDirectoryViewProps {
  companies: PracticeCompany[];
  watchlistIds: string[];
  onToggleWatchlist: (companyId: string) => void;
  onSelectStock: (companyId: string, targetSection?: PracticeSectionId) => void;
}

export const StockDirectoryView: React.FC<StockDirectoryViewProps> = ({
  companies,
  watchlistIds,
  onToggleWatchlist,
  onSelectStock,
}) => {
  const [query, setQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState<'All' | PracticeSectorName>(
    'All'
  );
  const [exchangeFilter, setExchangeFilter] = useState<'All' | 'NSE' | 'BSE'>(
    'All'
  );
  const [sortField, setSortField] = useState<SortField>('marketCap');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = companies.filter((c) => {
      if (sectorFilter !== 'All' && c.sector !== sectorFilter) return false;
      if (exchangeFilter !== 'All' && c.exchange !== exchangeFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.ticker.toLowerCase().includes(q) &&
        !c.sector.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortField === 'price') {
        cmp = a.ltp - b.ltp;
      } else if (sortField === 'changePct') {
        const pctA = (a.ltp - a.prevClose) / a.prevClose;
        const pctB = (b.ltp - b.prevClose) / b.prevClose;
        cmp = pctA - pctB;
      } else {
        const mcapA = a.ltp * a.sharesOutstandingCr;
        const mcapB = b.ltp * b.sharesOutstandingCr;
        cmp = mcapA - mcapB;
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [companies, exchangeFilter, query, sectorFilter, sortAsc, sortField]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedCompanies = compareIds
    .map((id) => companies.find((c) => c.id === id))
    .filter((c): c is PracticeCompany => Boolean(c));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            Stock Directory · Simulated Educational Data
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100 mt-1 text-balance">
            Browse, Filter &amp; Compare Sample Stocks
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Search fictional companies by name or ticker, filter by sector or
            exchange label (NSE/BSE), sort by price or size, add stocks to your
            watchlist, or compare two companies side by side.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#161E2A] border border-slate-800 rounded-lg self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
              viewMode === 'table'
                ? 'bg-slate-800 text-[#7BB1B4]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <List className="w-3.5 h-3.5 shrink-0" />
            <span>Table</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
              viewMode === 'cards'
                ? 'bg-slate-800 text-[#7BB1B4]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
            <span>Cards</span>
          </button>
        </div>
      </div>

      <MarketDataNotice contextLabel="Stock Directory" />

      {/* Filter & Sort Controls */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search Input */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by company name or ticker..."
              aria-label="Filter directory by name or ticker"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
            />
          </div>

          {/* Exchange Filter */}
          <div className="md:col-span-3 flex items-center gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
            {(['All', 'NSE', 'BSE'] as const).map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setExchangeFilter(ex)}
                className={`flex-1 py-1.5 px-2 rounded text-xs font-mono transition-colors cursor-pointer whitespace-nowrap ${
                  exchangeFilter === ex
                    ? 'bg-slate-800 text-[#7BB1B4] font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {ex === 'All' ? 'All Exchanges' : ex}
              </button>
            ))}
          </div>

          {/* Sort Field + Direction */}
          <div className="md:col-span-4 flex items-center gap-2">
            <select
              value={sortField}
              onChange={(e) => setSortField(e.target.value as SortField)}
              aria-label="Sort companies by"
              className="flex-1 px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-[#538F94]"
            >
              <option value="marketCap">Sort: Market Cap</option>
              <option value="name">Sort: Company Name</option>
              <option value="price">Sort: Sample Price</option>
              <option value="changePct">Sort: % Change</option>
            </select>
            <button
              type="button"
              onClick={() => setSortAsc((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 hover:border-slate-700 text-xs font-mono text-slate-200 whitespace-nowrap cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#6EA3A7] shrink-0" />
              <span>{sortAsc ? 'Asc' : 'Desc'}</span>
            </button>
          </div>
        </div>

        {/* Sector Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => setSectorFilter('All')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              sectorFilter === 'All'
                ? 'bg-slate-800 text-[#7BB1B4]'
                : 'bg-[#0F141C] text-slate-400 hover:text-slate-200'
            }`}
          >
            All Sectors ({companies.length})
          </button>
          {PRACTICE_SECTORS.map((sec) => (
            <button
              key={sec.name}
              type="button"
              onClick={() => setSectorFilter(sec.name)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                sectorFilter === sec.name
                  ? 'bg-slate-800 text-[#7BB1B4]'
                  : 'bg-[#0F141C] text-slate-400 hover:text-slate-200'
              }`}
            >
              {sec.name}
            </button>
          ))}
        </div>
      </div>

      {/* Side-by-Side Comparison Bar */}
      {comparedCompanies.length > 0 && (
        <section
          aria-label="Stock comparison"
          className="bg-[#161E2A] border border-[#284850] rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#7BB1B4]">
              <Columns2 className="w-4 h-4 shrink-0" />
              <span>
                Compare Selected Stocks ({comparedCompanies.length}/2)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear Comparison</span>
            </button>
          </div>

          {comparedCompanies.length === 1 ? (
            <p className="text-xs text-slate-300">
              Selected <strong>{comparedCompanies[0].name}</strong>. Click{' '}
              <strong>Compare</strong> on one more company below to compare both
              side by side.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-4 font-medium">Metric</th>
                    {comparedCompanies.map((c) => (
                      <th key={c.id} className="py-2 px-4 font-semibold text-slate-100">
                        {c.name} ({c.ticker})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                  {[
                    {
                      label: 'Sector / Exchange',
                      fn: (c: PracticeCompany) => `${c.sector} · ${c.exchange}`,
                    },
                    {
                      label: 'Sample Price',
                      fn: (c: PracticeCompany) => formatPrice(c.ltp, '₹'),
                    },
                    {
                      label: 'Day Change %',
                      fn: (c: PracticeCompany) =>
                        formatSignedPercent(
                          ((c.ltp - c.prevClose) / c.prevClose) * 100
                        ),
                    },
                    {
                      label: 'Market Cap',
                      fn: (c: PracticeCompany) =>
                        `₹${Math.round(c.ltp * c.sharesOutstandingCr).toLocaleString('en-IN')} Cr`,
                    },
                    {
                      label: 'Annual Revenue',
                      fn: (c: PracticeCompany) =>
                        `₹${c.fundamentals.revenueCr.toLocaleString('en-IN')} Cr`,
                    },
                    {
                      label: 'Net Profit',
                      fn: (c: PracticeCompany) =>
                        `₹${c.fundamentals.netProfitCr.toLocaleString('en-IN')} Cr`,
                    },
                    {
                      label: 'P/E Ratio',
                      fn: (c: PracticeCompany) => {
                        const eps = c.fundamentals.netProfitCr / c.sharesOutstandingCr;
                        return `${(c.ltp / eps).toFixed(1)}x`;
                      },
                    },
                    {
                      label: 'ROE (%)',
                      fn: (c: PracticeCompany) => `${c.fundamentals.roePct.toFixed(1)}%`,
                    },
                    {
                      label: 'Total Debt',
                      fn: (c: PracticeCompany) =>
                        `₹${c.fundamentals.totalDebtCr.toLocaleString('en-IN')} Cr`,
                    },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td className="py-2.5 pr-4 font-sans text-slate-400">
                        {row.label}
                      </td>
                      {comparedCompanies.map((c) => (
                        <td key={c.id} className="py-2.5 px-4 text-slate-200">
                          {row.fn(c)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Empty Search Result */}
      {filteredAndSorted.length === 0 ? (
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-slate-300">
            No sample companies match your active search or filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSectorFilter('All');
              setExchangeFilter('All');
            }}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-[#7BB1B4] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-300">
              Showing {filteredAndSorted.length} fictional sample companies
            </span>
            <span className="font-mono text-slate-500">
              SIMULATED EDUCATIONAL DATA
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs text-slate-400">
                  <th className="py-3 px-4 font-medium">Company &amp; Ticker</th>
                  <th className="py-3 px-3 font-medium">Sector</th>
                  <th className="py-3 px-3 font-medium">Exchange</th>
                  <th className="py-3 px-3 text-right font-medium">Sample Price</th>
                  <th className="py-3 px-3 text-right font-medium">Change (%)</th>
                  <th className="py-3 px-3 text-right font-medium">Market Cap</th>
                  <th className="py-3 px-3 text-right font-medium">Volume</th>
                  <th className="py-3 px-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {filteredAndSorted.map((c) => {
                  const chg = c.ltp - c.prevClose;
                  const pct = (chg / c.prevClose) * 100;
                  const isUp = chg >= 0;
                  const mcapCr = Math.round(c.ltp * c.sharesOutstandingCr);
                  const inWl = watchlistIds.includes(c.id);
                  const inCmp = compareIds.includes(c.id);

                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-900/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onSelectStock(c.id, 'details')}
                          className="text-left cursor-pointer group"
                        >
                          <div className="font-medium text-slate-100 group-hover:text-[#96C2C4]">
                            {c.name}
                          </div>
                          <div className="font-mono text-[11px] text-[#6EA3A7]">
                            {c.ticker}
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-3 text-slate-300 whitespace-nowrap">
                        {c.sector}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-400 whitespace-nowrap">
                        {c.exchange} (Edu)
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-100 whitespace-nowrap">
                        {formatPrice(c.ltp, '₹')}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                          isUp ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                        }`}
                      >
                        {isUp ? '▲' : '▼'} {formatSignedPercent(pct)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        ₹{mcapCr.toLocaleString('en-IN')} Cr
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-400 whitespace-nowrap">
                        {formatVolume(c.volume)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleWatchlist(c.id)}
                            title={inWl ? 'Remove from Watchlist' : 'Add to Watchlist'}
                            className={`px-2.5 py-1.5 rounded border text-[11px] cursor-pointer ${
                              inWl
                                ? 'bg-slate-800 border-[#54462D] text-[#C89F5D]'
                                : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            {inWl ? 'Saved' : '+ Watch'}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(c.id)}
                            className={`px-2.5 py-1.5 rounded border text-[11px] cursor-pointer ${
                              inCmp
                                ? 'bg-slate-800 border-[#3B6D73] text-[#7BB1B4]'
                                : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            {inCmp ? 'Comparing' : 'Compare'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectStock(c.id, 'details')}
                            className="px-2.5 py-1.5 rounded bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-[11px] cursor-pointer"
                          >
                            Details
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredAndSorted.map((c) => {
            const pct = ((c.ltp - c.prevClose) / c.prevClose) * 100;
            const isUp = pct >= 0;
            const mcapCr = Math.round(c.ltp * c.sharesOutstandingCr);
            const inWl = watchlistIds.includes(c.id);
            const inCmp = compareIds.includes(c.id);

            return (
              <article
                key={c.id}
                className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {c.exchange} (Educational) · {c.sector}
                      </div>
                      <h2 className="text-base font-semibold text-slate-100 mt-0.5">
                        {c.name}
                      </h2>
                      <div className="text-xs font-mono text-[#6EA3A7]">
                        {c.ticker}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-base font-bold text-slate-100">
                        {formatPrice(c.ltp, '₹')}
                      </div>
                      <div
                        className={`text-xs font-medium ${
                          isUp ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                        }`}
                      >
                        {isUp ? '▲' : '▼'} {formatSignedPercent(pct)}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {c.description}
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/70 text-xs font-mono tabular-nums">
                    <div>
                      <span className="text-slate-500 block font-sans text-[11px]">
                        Market Cap
                      </span>
                      <span className="text-slate-200">
                        ₹{mcapCr.toLocaleString('en-IN')} Cr
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 block font-sans text-[11px]">
                        Volume
                      </span>
                      <span className="text-slate-200">
                        {formatVolume(c.volume)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleWatchlist(c.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        inWl
                          ? 'bg-slate-800 border-[#54462D] text-[#C89F5D]'
                          : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <Star className="w-3 h-3 shrink-0" />
                      <span>{inWl ? 'Saved' : 'Watch'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompare(c.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        inCmp
                          ? 'bg-slate-800 border-[#3B6D73] text-[#7BB1B4]'
                          : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {inCmp ? 'Comparing' : 'Compare'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectStock(c.id, 'details')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Details</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
