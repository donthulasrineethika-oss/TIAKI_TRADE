import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  ClipboardList,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  OrderSide,
  OrderStatus,
  PracticeCompany,
  PracticePortfolioState,
  PracticeSectionId,
} from '../../types/practice';
import {
  formatINR,
  formatPrice,
  formatSignedINR,
  formatSignedPercent,
} from '../../utils/format';
import {
  getAvailableCash,
  getReservedCash,
  SubmitOrderInput,
  SubmitOrderResult,
} from '../../utils/practiceOrderEngine';
import { VirtualOrderTicket } from './VirtualOrderTicket';

interface OrdersViewProps {
  companies: PracticeCompany[];
  selectedCompanyId: string;
  onSelectCompanyId: (companyId: string) => void;
  initialSide?: OrderSide;
  portfolioState: PracticePortfolioState;
  onSubmitOrder: (input: SubmitOrderInput) => SubmitOrderResult;
  onCancelOrder: (orderId: string) => void;
  onSimulateTick: () => void;
  onResetPortfolio: () => void;
  onSelectStock: (companyId: string, targetSection?: PracticeSectionId) => void;
}

type OrderFilter = 'ALL' | OrderStatus;

function formatTimeLabel(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  companies,
  selectedCompanyId,
  onSelectCompanyId,
  initialSide = 'BUY',
  portfolioState,
  onSubmitOrder,
  onCancelOrder,
  onSimulateTick,
  onResetPortfolio,
  onSelectStock,
}) => {
  const [filter, setFilter] = useState<OrderFilter>('ALL');
  const [ticketSide, setTicketSide] = useState<OrderSide>(initialSide);
  const [sideTriggerKey, setSideTriggerKey] = useState<number>(0);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  const companyMap = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies]
  );

  const availableCash = getAvailableCash(portfolioState);
  const reservedCash = getReservedCash(portfolioState.orders);

  const holdingsSummary = useMemo(() => {
    let marketValue = 0;
    let costBasis = 0;
    const rows = portfolioState.holdings.map((h) => {
      const live = companyMap.get(h.companyId);
      const ltp = live?.ltp ?? h.avgBuyPrice;
      const currentValue = Number((h.quantity * ltp).toFixed(2));
      const invested = Number((h.quantity * h.avgBuyPrice).toFixed(2));
      const unrealisedPnl = Number((currentValue - invested).toFixed(2));
      const unrealisedPct =
        invested > 0 ? (unrealisedPnl / invested) * 100 : 0;
      marketValue += currentValue;
      costBasis += invested;
      return {
        ...h,
        ltp,
        currentValue,
        invested,
        unrealisedPnl,
        unrealisedPct,
      };
    });

    return {
      rows,
      marketValue: Number(marketValue.toFixed(2)),
      unrealisedPnl: Number((marketValue - costBasis).toFixed(2)),
    };
  }, [companyMap, portfolioState.holdings]);

  const filteredOrders = useMemo(() => {
    if (filter === 'ALL') return portfolioState.orders;
    return portfolioState.orders.filter((o) => o.status === filter);
  }, [filter, portfolioState.orders]);

  const pendingCount = portfolioState.orders.filter(
    (o) => o.status === 'PENDING'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            Virtual Order Engine · Simulated Educational Data
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100 mt-1 text-balance">
            Place &amp; Manage Virtual BUY / SELL Orders
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Practice Market and Limit orders using virtual money. Market orders
            execute immediately, while Limit orders wait until a simulated price
            move meets your target price.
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

          {confirmReset ? (
            <div className="inline-flex items-center gap-1.5 bg-[#161E2A] border border-[#54462D] rounded-lg px-2.5 py-1.5 text-xs">
              <span className="text-[#C89F5D]">Reset to ₹1,00,000?</span>
              <button
                type="button"
                onClick={() => {
                  onResetPortfolio();
                  setConfirmReset(false);
                }}
                className="px-2 py-1 rounded bg-[#7D602F] hover:bg-[#8D6D36] text-slate-100 font-semibold cursor-pointer transition-colors"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 rounded bg-slate-800 text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161E2A] hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset Practice Cash</span>
            </button>
          )}
        </div>
      </div>

      {/* Top Virtual Account Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-mono text-slate-400">
            Available Virtual Cash
          </div>
          <div className="text-lg font-mono font-bold text-[#68AD87] tabular-nums">
            {formatINR(availableCash, true)}
          </div>
          {reservedCash > 0 && (
            <div className="text-[11px] font-mono text-[#C89F5D] tabular-nums">
              {formatINR(reservedCash, true)} reserved in pending orders
            </div>
          )}
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-mono text-slate-400">
            Holdings Market Value
          </div>
          <div className="text-lg font-mono font-bold text-slate-100 tabular-nums">
            {formatINR(holdingsSummary.marketValue, true)}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            {portfolioState.holdings.length} active{' '}
            {portfolioState.holdings.length === 1 ? 'position' : 'positions'}
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-mono text-slate-400">
            Realised P&amp;L (Closed Trades)
          </div>
          <div
            className={`text-lg font-mono font-bold tabular-nums ${
              portfolioState.realisedPnl > 0
                ? 'text-[#68AD87]'
                : portfolioState.realisedPnl < 0
                  ? 'text-[#CC7B82]'
                  : 'text-slate-200'
            }`}
          >
            {formatSignedINR(portfolioState.realisedPnl)}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Unrealised:{' '}
            <span
              className={
                holdingsSummary.unrealisedPnl >= 0
                  ? 'text-[#68AD87]'
                  : 'text-[#CC7B82]'
              }
            >
              {formatSignedINR(holdingsSummary.unrealisedPnl)}
            </span>
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-mono text-slate-400">
            Order Activity
          </div>
          <div className="text-lg font-mono font-bold text-[#7BB1B4] tabular-nums">
            {portfolioState.orders.length} Total
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            {pendingCount} pending · {portfolioState.transactions.length}{' '}
            executions
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace: Order Ticket + Order Blotter / Holdings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Virtual Order Ticket */}
        <div className="lg:col-span-5">
          <VirtualOrderTicket
            companies={companies}
            selectedCompanyId={selectedCompanyId}
            onSelectCompanyId={onSelectCompanyId}
            initialSide={ticketSide}
            sideTriggerKey={sideTriggerKey}
            portfolioState={portfolioState}
            onSubmitOrder={onSubmitOrder}
          />
        </div>

        {/* Right: Order Book + Active Holdings */}
        <div className="lg:col-span-7 space-y-6">
          {/* Orders Blotter */}
          <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <ClipboardList className="w-4 h-4 text-[#6EA3A7] shrink-0" />
                <span>Virtual Orders Blotter</span>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
                {(
                  [
                    { id: 'ALL', label: 'All' },
                    { id: 'PENDING', label: `Pending (${pendingCount})` },
                    { id: 'EXECUTED', label: 'Executed' },
                    { id: 'CANCELLED', label: 'Cancelled' },
                  ] as { id: OrderFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer whitespace-nowrap ${
                      filter === tab.id
                        ? 'bg-slate-800 text-[#7BB1B4]'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <p className="text-sm text-slate-300 font-medium">
                  No virtual orders in this view yet.
                </p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Use the order ticket on the left to review and place a
                  Market or Limit order with virtual cash.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400">
                      <th className="py-2 pr-3">Time</th>
                      <th className="py-2 px-3">Stock</th>
                      <th className="py-2 px-3">Side / Type</th>
                      <th className="py-2 px-3 text-right">Qty</th>
                      <th className="py-2 px-3 text-right">Price</th>
                      <th className="py-2 px-3 text-right">Value</th>
                      <th className="py-2 pl-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-xs">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-900/40">
                        <td className="py-3 pr-3 font-mono text-slate-400 whitespace-nowrap">
                          {formatTimeLabel(order.updatedAt)}
                        </td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() =>
                              onSelectStock(order.companyId, 'details')
                            }
                            className="text-left hover:text-[#96C2C4] cursor-pointer"
                          >
                            <div className="font-medium text-slate-100">
                              {order.ticker}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
                              {order.companyName}
                            </div>
                          </button>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`font-mono font-semibold ${
                              order.side === 'BUY'
                                ? 'text-[#68AD87]'
                                : 'text-[#CC7B82]'
                            }`}
                          >
                            {order.side}
                          </span>
                          <span className="text-slate-500 mx-1">·</span>
                          <span className="font-mono text-slate-300">
                            {order.orderType}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                          {order.quantity}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                          {order.executionPrice !== null
                            ? formatPrice(order.executionPrice, '₹')
                            : order.limitPrice !== null
                              ? `Lim ${formatPrice(order.limitPrice, '₹')}`
                              : '—'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100 whitespace-nowrap">
                          {formatINR(order.totalValue, true)}
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            <span
                              className={`font-mono text-[11px] font-semibold ${
                                order.status === 'EXECUTED'
                                  ? 'text-[#68AD87]'
                                  : order.status === 'PENDING'
                                    ? 'text-[#C89F5D]'
                                    : 'text-slate-400'
                              }`}
                            >
                              {order.status}
                            </span>
                            {order.status === 'PENDING' && (
                              <button
                                type="button"
                                onClick={() => onCancelOrder(order.id)}
                                title="Cancel pending order"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0F141C] hover:bg-[#291B1F] border border-slate-700 text-[11px] text-[#D68B92] cursor-pointer"
                              >
                                <XCircle className="w-3 h-3 shrink-0" />
                                <span>Cancel</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Active Holdings Snapshot (Immediate BUY/SELL verification) */}
          <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Briefcase className="w-4 h-4 text-[#68AD87] shrink-0" />
                <span>Current Virtual Holdings</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Updated automatically on BUY &amp; SELL
              </span>
            </div>

            {holdingsSummary.rows.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No virtual shares held yet. Executing a BUY order adds shares
                here immediately.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400">
                      <th className="py-2 pr-3">Company</th>
                      <th className="py-2 px-3 text-right">Shares</th>
                      <th className="py-2 px-3 text-right">Avg Buy</th>
                      <th className="py-2 px-3 text-right">Sim LTP</th>
                      <th className="py-2 px-3 text-right">Unrealised P&amp;L</th>
                      <th className="py-2 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-xs">
                    {holdingsSummary.rows.map((h) => (
                      <tr key={h.companyId} className="hover:bg-slate-900/40">
                        <td className="py-3 pr-3">
                          <div className="font-medium text-slate-100">
                            {h.ticker}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {h.companyName}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100">
                          {h.quantity}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300">
                          {formatPrice(h.avgBuyPrice, '₹')}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100">
                          {formatPrice(h.ltp, '₹')}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                            h.unrealisedPnl >= 0
                              ? 'text-[#68AD87]'
                              : 'text-[#CC7B82]'
                          }`}
                        >
                          {formatSignedINR(h.unrealisedPnl)} (
                          {formatSignedPercent(h.unrealisedPct)})
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectCompanyId(h.companyId);
                              setTicketSide('SELL');
                              setSideTriggerKey((k) => k + 1);
                            }}
                            className="px-2.5 py-1 rounded bg-[#291B1F] hover:bg-[#9D4C56]/30 border border-[#59333A] text-[11px] font-semibold text-[#DFA0A5] cursor-pointer"
                          >
                            Load SELL
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
