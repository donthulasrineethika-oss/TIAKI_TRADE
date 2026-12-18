import React, { useState } from 'react';
import {
  ArrowLeft,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { BlindHolding, RoundResult } from '../types/game';
import { computeHoldingsMarketValue } from '../utils/blindTimeMachineEngine';
import {
  formatINR,
  formatPrice,
  formatSignedINR,
  formatSignedPercent,
} from '../utils/format';

interface TradeLogViewProps {
  results: RoundResult[];
  virtualCash: number;
  holdings: BlindHolding[];
  onGoToSimulator: () => void;
  onTradeHolding?: (scenarioId: string) => void;
}

type LogFilter = 'ALL' | 'BUY' | 'SELL' | 'SKIP';

export const TradeLogView: React.FC<TradeLogViewProps> = ({
  results,
  virtualCash,
  holdings,
  onGoToSimulator,
  onTradeHolding,
}) => {
  const [filter, setFilter] = useState<LogFilter>('ALL');
  const [query, setQuery] = useState('');

  const holdingsValue = computeHoldingsMarketValue(holdings);
  const netWorth = virtualCash + holdingsValue;

  const filtered = results.filter((item) => {
    const matchesDecision = filter === 'ALL' || item.decision === filter;
    const q = query.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.companyName.toLowerCase().includes(q) ||
      item.ticker.toLowerCase().includes(q) ||
      item.historicalPeriod.toLowerCase().includes(q) ||
      (item.orderId ?? '').toLowerCase().includes(q);
    return matchesDecision && matchesSearch;
  });

  if (results.length === 0) {
    return (
      <div className="max-w-3xl mx-auto bg-[#161E2A] border border-slate-800/90 rounded-xl p-10 text-center space-y-4">
        <h1 className="text-xl font-semibold text-slate-100">
          No Completed Decisions Yet
        </h1>
        <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
          Confirm your first BUY, SELL, or SKIP decision in the Blind Time
          Machine simulator to record virtual trades, share quantities, and
          realised/unrealised P&amp;L here.
        </p>
        <button
          type="button"
          onClick={onGoToSimulator}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to Simulator</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">
            Blind Time Machine Trade Log
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Complete virtual history of BUY, SELL, and SKIP decisions and open holdings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter ticker, company, or order ID"
              className="pl-9 pr-3 py-2 text-xs bg-[#161E2A] border border-slate-800 rounded-lg text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94] min-w-[220px]"
            />
          </div>

          {/* Segmented Decision Filter */}
          <div className="flex items-center gap-1 p-1 bg-[#161E2A] border border-slate-800 rounded-lg">
            {(['ALL', 'BUY', 'SELL', 'SKIP'] as LogFilter[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setFilter(opt)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  filter === opt
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt === 'ALL'
                  ? 'All'
                  : opt === 'BUY'
                    ? 'Buy'
                    : opt === 'SELL'
                      ? 'Sell'
                      : 'Skip'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Portfolio Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">Available Virtual Cash</div>
          <div className="text-lg font-mono font-semibold text-[#7BB1B4] tabular-nums mt-0.5">
            {formatINR(virtualCash, true)}
          </div>
        </div>
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">Active Holdings Value</div>
          <div className="text-lg font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
            {formatINR(holdingsValue, true)}
          </div>
        </div>
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl px-4 py-3.5">
          <div className="text-xs text-slate-400">Total Virtual Net Worth</div>
          <div className="text-lg font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
            {formatINR(netWorth, true)}
          </div>
        </div>
      </div>

      {/* Open Virtual Holdings Table */}
      {holdings.length > 0 && (
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">
              Current Virtual Blind Holdings ({holdings.length})
            </h2>
            <span className="text-xs text-slate-400">
              Holdings can be sold in the simulator
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs text-slate-400 font-medium">
                  <th className="py-2.5 px-4">Stock</th>
                  <th className="py-2.5 px-4 text-right">Shares</th>
                  <th className="py-2.5 px-4 text-right">Avg Buy Price</th>
                  <th className="py-2.5 px-4 text-right">Last Price</th>
                  <th className="py-2.5 px-4 text-right">Market Value</th>
                  <th className="py-2.5 px-4 text-right">Unrealised P&amp;L</th>
                  {onTradeHolding && <th className="py-2.5 px-4 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {holdings.map((h) => {
                  const value = h.shares * h.lastKnownPrice;
                  const unrealised = (h.lastKnownPrice - h.avgBuyPrice) * h.shares;
                  return (
                    <tr key={h.scenarioId} className="hover:bg-slate-900/40">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-100">
                          {h.companyName}
                        </div>
                        <div className="font-mono text-slate-400">{h.ticker}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                        {h.shares}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                        {formatPrice(h.avgBuyPrice, h.currencySymbol)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                        {formatPrice(h.lastKnownPrice, h.currencySymbol)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-100 font-medium">
                        {formatINR(value, true)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-medium ${
                          unrealised >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                        }`}
                      >
                        {formatSignedINR(unrealised)}
                      </td>
                      {onTradeHolding && (
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onTradeHolding(h.scenarioId)}
                            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[#7BB1B4] border border-slate-700 font-medium cursor-pointer whitespace-nowrap"
                          >
                            Trade / Sell
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Historical Trade Records */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/80 text-xs text-slate-400 font-medium">
                <th className="py-3.5 px-4">Order</th>
                <th className="py-3.5 px-4">Asset</th>
                <th className="py-3.5 px-4">Decision</th>
                <th className="py-3.5 px-4 text-right">Qty</th>
                <th className="py-3.5 px-4 text-right">Entry → Exit</th>
                <th className="py-3.5 px-4 text-right">Trade Value</th>
                <th className="py-3.5 px-4 text-right">20-Candle Move</th>
                <th className="py-3.5 px-4 text-right">P&amp;L</th>
                <th className="py-3.5 px-4 text-right">Net Worth</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-8 text-center text-sm text-slate-400"
                  >
                    No trades match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => {
                  const sym = row.currencySymbol || '₹';
                  const qty = row.quantity ?? 0;
                  const netWorthCell = row.netWorthAfter ?? row.portfolioAfter;
                  return (
                    <tr
                      key={row.id ?? `${row.scenarioId}-${row.roundNumber}-${idx}`}
                      className="hover:bg-slate-900/40"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
                        <div>R{row.roundNumber}</div>
                        {row.orderId && (
                          <div className="text-[11px] text-slate-500">
                            {row.orderId}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-100">
                          {row.companyName}
                        </div>
                        <div className="text-xs font-mono text-slate-400">
                          {row.ticker} · {row.historicalPeriod}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-mono font-semibold ${
                            row.decision === 'BUY'
                              ? 'text-[#68AD87]'
                              : row.decision === 'SELL'
                                ? 'text-[#CC7B82]'
                                : 'text-slate-400'
                          }`}
                        >
                          {row.decision === 'BUY' ? (
                            <TrendingUp className="w-3.5 h-3.5" />
                          ) : row.decision === 'SELL' ? (
                            <TrendingDown className="w-3.5 h-3.5" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          )}
                          {row.decision}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-200">
                        {qty > 0 ? qty : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap">
                        {formatPrice(row.entryPrice, sym)} →{' '}
                        {formatPrice(row.exitPrice, sym)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-300">
                        {row.decision !== 'SKIP'
                          ? formatINR(row.investedAmount, true)
                          : '—'}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono tabular-nums text-xs ${
                          row.marketReturnPercent >= 0
                            ? 'text-[#68AD87]'
                            : 'text-[#CC7B82]'
                        }`}
                      >
                        {row.marketReturnPercent >= 0 ? '▲' : '▼'}{' '}
                        {formatSignedPercent(row.marketReturnPercent)}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono tabular-nums font-medium ${
                          row.pnlAmount > 0
                            ? 'text-[#68AD87]'
                            : row.pnlAmount < 0
                              ? 'text-[#CC7B82]'
                              : 'text-slate-400'
                        }`}
                      >
                        {row.decision === 'SKIP'
                          ? '₹0'
                          : formatSignedINR(row.pnlAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                        {formatINR(netWorthCell, true)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
