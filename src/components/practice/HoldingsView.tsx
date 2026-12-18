import React, { useMemo } from 'react';
import {
  Briefcase,
  PieChart,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  OrderSide,
  PracticeCompany,
  PracticePortfolioState,
  PracticeSectorName,
  PracticeSectionId,
} from '../../types/practice';
import {
  formatINR,
  formatPrice,
  formatSignedINR,
  formatSignedPercent,
} from '../../utils/format';

interface HoldingsViewProps {
  companies: PracticeCompany[];
  portfolioState: PracticePortfolioState;
  onSimulateTick: () => void;
  onSelectStock: (companyId: string, targetSection?: PracticeSectionId) => void;
  onOpenOrderTicket: (companyId: string, side: OrderSide) => void;
  onNavigateSection: (section: PracticeSectionId) => void;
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

export const HoldingsView: React.FC<HoldingsViewProps> = ({
  companies,
  portfolioState,
  onSimulateTick,
  onSelectStock,
  onOpenOrderTicket,
  onNavigateSection,
}) => {
  const companyMap = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies]
  );

  const enrichedHoldings = useMemo(() => {
    return portfolioState.holdings
      .map((h) => {
        const live = companyMap.get(h.companyId);
        const currentPrice = live?.ltp ?? h.avgBuyPrice;
        const investedValue = Number((h.quantity * h.avgBuyPrice).toFixed(2));
        const marketValue = Number((h.quantity * currentPrice).toFixed(2));
        const unrealisedPnl = Number((marketValue - investedValue).toFixed(2));
        const unrealisedPct =
          investedValue > 0 ? (unrealisedPnl / investedValue) * 100 : 0;

        return {
          ...h,
          currentPrice,
          investedValue,
          marketValue,
          unrealisedPnl,
          unrealisedPct,
        };
      })
      .sort((a, b) => b.marketValue - a.marketValue);
  }, [companyMap, portfolioState.holdings]);

  const totals = useMemo(() => {
    const invested = enrichedHoldings.reduce(
      (sum, h) => sum + h.investedValue,
      0
    );
    const marketValue = enrichedHoldings.reduce(
      (sum, h) => sum + h.marketValue,
      0
    );
    const unrealisedPnl = Number((marketValue - invested).toFixed(2));
    const unrealisedPct = invested > 0 ? (unrealisedPnl / invested) * 100 : 0;
    return {
      invested: Number(invested.toFixed(2)),
      marketValue: Number(marketValue.toFixed(2)),
      unrealisedPnl,
      unrealisedPct,
    };
  }, [enrichedHoldings]);

  const sectorAllocation = useMemo(() => {
    const map = new Map<
      PracticeSectorName,
      { sector: PracticeSectorName; value: number; count: number }
    >();
    enrichedHoldings.forEach((h) => {
      const existing = map.get(h.sector);
      if (existing) {
        existing.value = Number((existing.value + h.marketValue).toFixed(2));
        existing.count += 1;
      } else {
        map.set(h.sector, {
          sector: h.sector,
          value: h.marketValue,
          count: 1,
        });
      }
    });

    const list = Array.from(map.values()).sort((a, b) => b.value - a.value);
    let cursor = 0;
    return list.map((item) => {
      const pct =
        totals.marketValue > 0 ? (item.value / totals.marketValue) * 100 : 0;
      const startPct = cursor;
      cursor += pct;
      return {
        ...item,
        pct,
        startPct,
        color: SECTOR_COLORS[item.sector] ?? '#6FAEB0',
      };
    });
  }, [enrichedHoldings, totals.marketValue]);

  const defaultCompanyId = companies[0]?.id ?? 'abc-tech';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            Virtual Holdings · Simulated Educational Data
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100 mt-1 text-balance">
            Your Virtual Stock Holdings
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Inspect every fictional company you currently own, weighted-average
            buy cost, unrealised gain or loss against simulated market prices,
            and sector concentration.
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
            onClick={() => onOpenOrderTicket(defaultCompanyId, 'BUY')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Virtual BUY</span>
          </button>
        </div>
      </div>

      {enrichedHoldings.length === 0 ? (
        <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-8 text-center space-y-4">
          <div className="w-11 h-11 rounded-xl bg-[#0F141C] border border-slate-800 flex items-center justify-center mx-auto">
            <Briefcase className="w-5 h-5 text-[#6EA3A7]" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-base font-semibold text-slate-100">
              You Do Not Own Any Virtual Shares Yet
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              When you execute a virtual BUY order, your shares appear here with
              their weighted-average purchase price, simulated market value, and
              unrealised P&amp;L.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onOpenOrderTicket(defaultCompanyId, 'BUY')}
              className="px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold text-xs cursor-pointer"
            >
              Place First Virtual BUY
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('stocks')}
              className="px-4 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-slate-200 font-medium text-xs cursor-pointer"
            >
              Explore Stock Directory
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Holdings Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
              <div className="text-[11px] font-mono text-slate-400">
                Total Invested Cost
              </div>
              <div className="text-lg font-mono font-bold text-slate-100 tabular-nums">
                {formatINR(totals.invested, true)}
              </div>
            </div>

            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
              <div className="text-[11px] font-mono text-slate-400">
                Current Market Value
              </div>
              <div className="text-lg font-mono font-bold text-[#7BB1B4] tabular-nums">
                {formatINR(totals.marketValue, true)}
              </div>
            </div>

            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
              <div className="text-[11px] font-mono text-slate-400">
                Total Unrealised P&amp;L
              </div>
              <div
                className={`text-lg font-mono font-bold tabular-nums ${
                  totals.unrealisedPnl >= 0
                    ? 'text-[#68AD87]'
                    : 'text-[#CC7B82]'
                }`}
              >
                {formatSignedINR(totals.unrealisedPnl)} (
                {formatSignedPercent(totals.unrealisedPct)})
              </div>
            </div>

            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
              <div className="text-[11px] font-mono text-slate-400">
                Active Positions
              </div>
              <div className="text-lg font-mono font-bold text-slate-100 tabular-nums">
                {enrichedHoldings.length}{' '}
                {enrichedHoldings.length === 1 ? 'Stock' : 'Stocks'}
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Across {sectorAllocation.length}{' '}
                {sectorAllocation.length === 1 ? 'sector' : 'sectors'}
              </div>
            </div>
          </div>

          {/* Holdings Table */}
          <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Briefcase className="w-4 h-4 text-[#6EA3A7] shrink-0" />
                <span>Held Positions ({enrichedHoldings.length})</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Click any company to inspect details
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400">
                    <th className="py-2.5 pr-4">Company &amp; Ticker</th>
                    <th className="py-2.5 px-3">Sector</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Avg Buy</th>
                    <th className="py-2.5 px-3 text-right">Sim LTP</th>
                    <th className="py-2.5 px-3 text-right">Market Value</th>
                    <th className="py-2.5 px-3 text-right">Unrealised P&amp;L</th>
                    <th className="py-2.5 pl-3 text-right">Trade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-xs">
                  {enrichedHoldings.map((h) => (
                    <tr key={h.companyId} className="hover:bg-slate-900/40">
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => onSelectStock(h.companyId, 'details')}
                          className="text-left hover:text-[#96C2C4] cursor-pointer"
                        >
                          <div className="font-medium text-slate-100">
                            {h.companyName}
                          </div>
                          <div className="text-[11px] font-mono text-[#6EA3A7]">
                            {h.ticker}
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-3 text-slate-300 whitespace-nowrap">
                        {h.sector}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100">
                        {h.quantity}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300">
                        {formatPrice(h.avgBuyPrice, '₹')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100">
                        {formatPrice(h.currentPrice, '₹')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-100 whitespace-nowrap">
                        {formatINR(h.marketValue, true)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                          h.unrealisedPnl >= 0
                            ? 'text-[#68AD87]'
                            : 'text-[#CC7B82]'
                        }`}
                      >
                        <div>{formatSignedINR(h.unrealisedPnl)}</div>
                        <div className="text-[11px]">
                          {formatSignedPercent(h.unrealisedPct)}
                        </div>
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenOrderTicket(h.companyId, 'BUY')}
                            className="px-2.5 py-1 rounded bg-[#172B23] hover:bg-[#357D60]/30 border border-[#2D5544] text-[11px] font-semibold text-[#9BC7AE] cursor-pointer"
                          >
                            BUY
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenOrderTicket(h.companyId, 'SELL')
                            }
                            className="px-2.5 py-1 rounded bg-[#291B1F] hover:bg-[#9D4C56]/30 border border-[#59333A] text-[11px] font-semibold text-[#DFA0A5] cursor-pointer"
                          >
                            SELL
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Sector Allocation Section */}
          <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <PieChart className="w-4 h-4 text-[#6EA3A7] shrink-0" />
                <span>Sector Allocation of Holdings</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Based on current simulated market value
              </span>
            </div>

            <svg
              viewBox="0 0 100 6"
              className="w-full h-3.5 rounded overflow-hidden block"
              role="img"
              aria-label="Holdings sector allocation bar"
            >
              {sectorAllocation.map((seg) => (
                <rect
                  key={seg.sector}
                  x={seg.startPct}
                  y="0"
                  width={Math.max(0.5, seg.pct)}
                  height="6"
                  fill={seg.color}
                />
              ))}
            </svg>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sectorAllocation.map((seg) => (
                <div
                  key={seg.sector}
                  className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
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
                    <div className="min-w-0">
                      <div className="font-medium text-slate-100 truncate">
                        {seg.sector}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {seg.count} {seg.count === 1 ? 'stock' : 'stocks'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-slate-100 font-semibold">
                      {seg.pct.toFixed(1)}%
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatINR(seg.value, true)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
