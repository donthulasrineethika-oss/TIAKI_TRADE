import React from 'react';
import {
  Award,
  RotateCcw,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { STARTING_BALANCE } from '../data/scenarios';
import { BlindHolding, RoundResult } from '../types/game';
import {
  computeHoldingsMarketValue,
  computeTotalUnrealisedPnl,
} from '../utils/blindTimeMachineEngine';
import {
  formatINR,
  formatPrice,
  formatSignedINR,
  formatSignedPercent,
} from '../utils/format';

interface SessionSummaryProps {
  results: RoundResult[];
  virtualCash: number;
  holdings: BlindHolding[];
  finalBalance: number;
  onPlayAgain: (shuffle: boolean, keepPortfolio?: boolean) => void;
}

export const SessionSummary: React.FC<SessionSummaryProps> = ({
  results,
  virtualCash,
  holdings,
  finalBalance,
  onPlayAgain,
}) => {
  const holdingsValue = computeHoldingsMarketValue(holdings);
  const unrealisedPnl = computeTotalUnrealisedPnl(holdings);
  const realisedPnl = results.reduce(
    (sum, r) => sum + (r.realisedPnl ?? (r.decision === 'SELL' ? r.pnlAmount : 0)),
    0
  );
  const totalNetWorth = virtualCash + holdingsValue || finalBalance;
  const totalPnl = totalNetWorth - STARTING_BALANCE;
  const totalReturnPct = (totalPnl / STARTING_BALANCE) * 100;
  const goodCalls = results.filter((r) => r.wasGoodCall).length;
  const accuracyPct =
    results.length > 0 ? Math.round((goodCalls / results.length) * 100) : 0;

  const buysAndSells = results.filter(
    (r) => r.decision === 'BUY' || r.decision === 'SELL'
  );
  const skips = results.filter((r) => r.decision === 'SKIP');
  const bestTrade = buysAndSells.reduce<RoundResult | null>(
    (best, cur) => (!best || cur.pnlAmount > best.pnlAmount ? cur : best),
    null
  );
  const bestAvoidance = skips.reduce<RoundResult | null>(
    (best, cur) =>
      !best || cur.marketReturnPercent < best.marketReturnPercent ? cur : best,
    null
  );

  // Build simple equity curve points starting from STARTING_BALANCE
  const equityPoints = [
    STARTING_BALANCE,
    ...results.map((r) => r.netWorthAfter ?? r.portfolioAfter),
  ];
  const minEq = Math.min(...equityPoints) * 0.96;
  const maxEq = Math.max(...equityPoints) * 1.04;
  const eqWidth = 640;
  const eqHeight = 140;

  const polylinePoints = equityPoints
    .map((val, idx) => {
      const x =
        equityPoints.length > 1
          ? (idx / (equityPoints.length - 1)) * (eqWidth - 32) + 16
          : eqWidth / 2;
      const ratio = (val - minEq) / Math.max(1, maxEq - minEq);
      const y = eqHeight - 20 - ratio * (eqHeight - 40);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Hero Report Header */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-800/80">
          <div>
            <div className="text-xs font-mono text-[#6EA3A7] mb-1.5">
              Simulation Complete · {results.length} Decisions Recorded
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100 text-balance">
              Final Virtual Portfolio Report
            </h1>
            <p className="text-sm text-slate-400 mt-1.5 max-w-xl">
              Review your BUY, SELL, and SKIP accuracy, cash balance, open
              holdings, and realised/unrealised virtual P&amp;L.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {holdings.length > 0 && (
              <button
                type="button"
                onClick={() => onPlayAgain(true, true)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Next Run (Keep Holdings)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onPlayAgain(true, false)}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Play Shuffled Run</span>
            </button>
            <button
              type="button"
              onClick={() => onPlayAgain(false, false)}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Replay Fresh</span>
            </button>
          </div>
        </div>

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-6">
          <div>
            <div className="text-xs text-slate-400">Total Virtual Net Worth</div>
            <div className="text-2xl font-mono font-bold text-slate-100 tabular-nums mt-1">
              {formatINR(totalNetWorth, true)}
            </div>
            <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
              Cash {formatINR(virtualCash)} · Holdings {formatINR(holdingsValue)}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Net Session Return</div>
            <div
              className={`text-2xl font-mono font-bold tabular-nums mt-1 ${
                totalPnl >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
              }`}
            >
              {totalPnl >= 0 ? '▲' : '▼'} {formatSignedPercent(totalReturnPct)}
            </div>
            <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
              Realised {formatSignedINR(realisedPnl)} · Unrealised{' '}
              {formatSignedINR(unrealisedPnl)}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Decision Accuracy</div>
            <div className="text-2xl font-mono font-bold text-[#7BB1B4] tabular-nums mt-1">
              {goodCalls} / {results.length} ({accuracyPct}%)
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Timed buys, smart exits &amp; skips
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Standout Call</div>
            {bestTrade && bestTrade.pnlAmount > 0 ? (
              <>
                <div className="text-base font-semibold text-[#68AD87] mt-1 truncate">
                  {bestTrade.decision} {bestTrade.ticker} (
                  {formatSignedINR(bestTrade.pnlAmount)})
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Top winning virtual trade
                </div>
              </>
            ) : bestAvoidance && bestAvoidance.marketReturnPercent < 0 ? (
              <>
                <div className="text-base font-semibold text-[#68AD87] mt-1 truncate">
                  Skipped {bestAvoidance.ticker} (
                  {formatSignedPercent(bestAvoidance.marketReturnPercent)})
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Biggest drop avoided
                </div>
              </>
            ) : (
              <div className="text-sm text-slate-400 mt-1">
                Balanced risk control
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Portfolio Equity Curve */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-100">
            Virtual Net Worth Curve
          </h2>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            Baseline {formatINR(STARTING_BALANCE)}
          </span>
        </div>
        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${eqWidth} ${eqHeight}`}
            className="w-full h-36 block"
            role="img"
            aria-label="Virtual portfolio equity curve across decisions"
          >
            <line
              x1="16"
              y1={
                eqHeight -
                20 -
                ((STARTING_BALANCE - minEq) / Math.max(1, maxEq - minEq)) *
                  (eqHeight - 40)
              }
              x2={eqWidth - 16}
              y2={
                eqHeight -
                20 -
                ((STARTING_BALANCE - minEq) / Math.max(1, maxEq - minEq)) *
                  (eqHeight - 40)
              }
              stroke="#334155"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <polyline
              fill="none"
              stroke={totalPnl >= 0 ? '#529D78' : '#B9656D'}
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polylinePoints}
            />
            {equityPoints.map((val, idx) => {
              const x =
                equityPoints.length > 1
                  ? (idx / (equityPoints.length - 1)) * (eqWidth - 32) + 16
                  : eqWidth / 2;
              const ratio = (val - minEq) / Math.max(1, maxEq - minEq);
              const y = eqHeight - 20 - ratio * (eqHeight - 40);
              return (
                <circle
                  key={idx}
                  cx={x}
                  cy={y}
                  r="4"
                  fill="#0F141C"
                  stroke={totalPnl >= 0 ? '#6DB08D' : '#CA7C83'}
                  strokeWidth="2"
                />
              );
            })}
          </svg>
        </div>
      </div>

      {/* Round-by-Round Ledger */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <Award className="w-4 h-4 text-[#6EA3A7]" />
            <span>Decision Breakdown</span>
          </h2>
          <span className="text-xs text-slate-400">
            Educational simulation record
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/80 text-xs text-slate-400 font-medium">
                <th className="py-3 px-4">Round</th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Choice</th>
                <th className="py-3 px-4 text-right">Qty</th>
                <th className="py-3 px-4 text-right">Entry → Exit</th>
                <th className="py-3 px-4 text-right">20-Candle Move</th>
                <th className="py-3 px-4 text-right">Trade P&amp;L</th>
                <th className="py-3 px-4 text-right">Net Worth</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {results.map((r, idx) => {
                const sym = r.currencySymbol || '₹';
                const qty = r.quantity ?? 0;
                const netAfter = r.netWorthAfter ?? r.portfolioAfter;
                return (
                  <tr
                    key={r.id ?? `${r.scenarioId}-${r.roundNumber}-${idx}`}
                    className="hover:bg-slate-900/40"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-slate-400 tabular-nums">
                      R{r.roundNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-100">
                        {r.companyName}
                      </div>
                      <div className="text-xs font-mono text-slate-400">
                        {r.ticker} · {r.historicalPeriod}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-mono font-semibold ${
                          r.decision === 'BUY'
                            ? 'text-[#68AD87]'
                            : r.decision === 'SELL'
                              ? 'text-[#CC7B82]'
                              : 'text-slate-400'
                        }`}
                      >
                        {r.decision === 'BUY' ? (
                          <TrendingUp className="w-3.5 h-3.5" />
                        ) : r.decision === 'SELL' ? (
                          <TrendingDown className="w-3.5 h-3.5" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        )}
                        {r.decision}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-200">
                      {qty > 0 ? qty : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap">
                      {formatPrice(r.entryPrice, sym)} →{' '}
                      {formatPrice(r.exitPrice, sym)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums text-xs ${
                        r.marketReturnPercent >= 0
                          ? 'text-[#68AD87]'
                          : 'text-[#CC7B82]'
                      }`}
                    >
                      {r.marketReturnPercent >= 0 ? '▲' : '▼'}{' '}
                      {formatSignedPercent(r.marketReturnPercent)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-medium ${
                        r.pnlAmount > 0
                          ? 'text-[#68AD87]'
                          : r.pnlAmount < 0
                            ? 'text-[#CC7B82]'
                            : 'text-slate-400'
                      }`}
                    >
                      {r.decision === 'SKIP' ? '₹0' : formatSignedINR(r.pnlAmount)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                      {formatINR(netAfter, true)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Open Holdings Summary if any remain */}
      {holdings.length > 0 && (
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">
              Carried Virtual Holdings ({holdings.length})
            </h2>
            <span className="text-xs text-slate-400">
              Total Value: {formatINR(holdingsValue, true)}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {holdings.map((h) => (
              <div
                key={h.scenarioId}
                className="p-3 rounded-lg bg-[#0F141C] border border-slate-800 flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-slate-100">{h.ticker}</div>
                  <div className="text-slate-400">
                    {h.shares} sh @ {formatPrice(h.avgBuyPrice, h.currencySymbol)}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-slate-100">
                    {formatINR(h.shares * h.lastKnownPrice, true)}
                  </div>
                  <div
                    className={
                      h.lastKnownPrice >= h.avgBuyPrice
                        ? 'text-[#68AD87]'
                        : 'text-[#CC7B82]'
                    }
                  >
                    {formatSignedINR((h.lastKnownPrice - h.avgBuyPrice) * h.shares)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
