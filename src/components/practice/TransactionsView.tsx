import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Lock,
  Search,
} from 'lucide-react';
import {
  OrderSide,
  OrderType,
  PracticePortfolioState,
  PracticeSectionId,
} from '../../types/practice';
import {
  formatINR,
  formatPrice,
  formatSignedINR,
} from '../../utils/format';

interface TransactionsViewProps {
  portfolioState: PracticePortfolioState;
  onSelectStock: (companyId: string, targetSection?: PracticeSectionId) => void;
  onNavigateSection: (section: PracticeSectionId) => void;
}

function formatDateTimeLabel(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  portfolioState,
  onSelectStock,
  onNavigateSection,
}) => {
  const [query, setQuery] = useState('');
  const [sideFilter, setSideFilter] = useState<'ALL' | OrderSide>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | OrderType>('ALL');

  const filteredTransactions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return portfolioState.transactions.filter((tx) => {
      if (sideFilter !== 'ALL' && tx.side !== sideFilter) return false;
      if (typeFilter !== 'ALL' && tx.orderType !== typeFilter) return false;
      if (
        q &&
        !tx.companyName.toLowerCase().includes(q) &&
        !tx.ticker.toLowerCase().includes(q) &&
        !tx.orderId.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [portfolioState.transactions, query, sideFilter, typeFilter]);

  const summary = useMemo(() => {
    let buyValue = 0;
    let sellValue = 0;
    let realised = 0;
    filteredTransactions.forEach((tx) => {
      if (tx.side === 'BUY') {
        buyValue += tx.totalValue;
      } else {
        sellValue += tx.totalValue;
        realised += tx.realisedPnl ?? 0;
      }
    });
    return {
      buyValue: Number(buyValue.toFixed(2)),
      sellValue: Number(sellValue.toFixed(2)),
      realised: Number(realised.toFixed(2)),
    };
  }, [filteredTransactions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            Virtual Transaction Ledger · Simulated Educational Data
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100 mt-1 text-balance">
            Historical BUY &amp; SELL Transactions
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Complete read-only audit trail of every executed virtual trade,
            linked to its original order ID, execution price, cash balance
            after settlement, and realised P&amp;L on sells.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateSection('orders')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap self-start lg:self-auto shrink-0"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
          <span>Open Orders Desk</span>
        </button>
      </div>

      {/* Read-Only Immutability Notice */}
      <div className="bg-[#161E2A] border border-slate-800 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-slate-300">
        <Lock className="w-4 h-4 text-[#6EA3A7] shrink-0" />
        <span>
          <strong className="text-slate-100">
            Read-Only Historical Records:
          </strong>{' '}
          Executed virtual transactions are append-only audit logs and cannot be
          altered or deleted, just like real brokerage trade confirmations.
        </span>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-mono text-slate-400">
            Matching Executions
          </div>
          <div className="text-lg font-mono font-bold text-slate-100 tabular-nums">
            {filteredTransactions.length}
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-mono text-slate-400">
            Total Virtual BUY Volume
          </div>
          <div className="text-lg font-mono font-bold text-[#68AD87] tabular-nums">
            {formatINR(summary.buyValue, true)}
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-mono text-slate-400">
            Total Virtual SELL Volume
          </div>
          <div className="text-lg font-mono font-bold text-[#CC7B82] tabular-nums">
            {formatINR(summary.sellValue, true)}
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-mono text-slate-400">
            Realised P&amp;L (Filtered Sells)
          </div>
          <div
            className={`text-lg font-mono font-bold tabular-nums ${
              summary.realised > 0
                ? 'text-[#68AD87]'
                : summary.realised < 0
                  ? 'text-[#CC7B82]'
                  : 'text-slate-200'
            }`}
          >
            {formatSignedINR(summary.realised)}
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by stock, ticker, or order ID..."
            aria-label="Search transaction history"
            className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
            {(['ALL', 'BUY', 'SELL'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSideFilter(s)}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer whitespace-nowrap ${
                  sideFilter === s
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {s === 'ALL' ? 'All Sides' : s}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
            {(['ALL', 'MARKET', 'LIMIT'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer whitespace-nowrap ${
                  typeFilter === t
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t === 'ALL' ? 'All Types' : t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Read-Only Transactions Table */}
      <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5">
        {filteredTransactions.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-200">
              {portfolioState.transactions.length === 0
                ? 'No virtual transactions executed yet.'
                : 'No transactions matched your search or filters.'}
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {portfolioState.transactions.length === 0
                ? 'Execute a virtual BUY or SELL order from the Orders page or Stock Details to generate a historical trade record.'
                : 'Clear your search text or switch filters back to All Sides / All Types.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400">
                  <th className="py-2.5 pr-3">Timestamp</th>
                  <th className="py-2.5 px-3">Order ID</th>
                  <th className="py-2.5 px-3">Stock</th>
                  <th className="py-2.5 px-3">Side / Type</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Exec Price</th>
                  <th className="py-2.5 px-3 text-right">Total Value</th>
                  <th className="py-2.5 px-3 text-right">Realised P&amp;L</th>
                  <th className="py-2.5 pl-3 text-right">Cash After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-xs">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-900/40">
                    <td className="py-3 pr-3 font-mono text-slate-400 whitespace-nowrap">
                      {formatDateTimeLabel(tx.timestamp)}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {tx.orderId}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => onSelectStock(tx.companyId, 'details')}
                        className="text-left hover:text-[#96C2C4] cursor-pointer"
                      >
                        <div className="font-medium text-slate-100">
                          {tx.ticker}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[150px]">
                          {tx.companyName}
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`font-mono font-semibold ${
                          tx.side === 'BUY'
                            ? 'text-[#68AD87]'
                            : 'text-[#CC7B82]'
                        }`}
                      >
                        {tx.side}
                      </span>
                      <span className="text-slate-500 mx-1">·</span>
                      <span className="font-mono text-slate-300">
                        {tx.orderType}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100">
                      {tx.quantity}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                      {formatPrice(tx.price, '₹')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-100 whitespace-nowrap">
                      {formatINR(tx.totalValue, true)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {tx.side === 'SELL' && tx.realisedPnl !== null ? (
                        <span
                          className={
                            tx.realisedPnl >= 0
                              ? 'text-[#68AD87]'
                              : 'text-[#CC7B82]'
                          }
                        >
                          {formatSignedINR(tx.realisedPnl)}
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      {formatINR(tx.cashAfter, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
