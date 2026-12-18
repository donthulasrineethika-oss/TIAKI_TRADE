import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  ShieldCheck,
} from 'lucide-react';
import {
  OrderSide,
  OrderType,
  PracticeCompany,
  PracticePortfolioState,
  VirtualOrder,
} from '../../types/practice';
import { formatINR, formatPrice, formatSignedPercent } from '../../utils/format';
import {
  getAvailableCash,
  getAvailableSellShares,
  getHeldShares,
  getReservedCash,
  getReservedSellShares,
  SubmitOrderInput,
  SubmitOrderResult,
} from '../../utils/practiceOrderEngine';

interface VirtualOrderTicketProps {
  companies: PracticeCompany[];
  selectedCompanyId: string;
  onSelectCompanyId: (companyId: string) => void;
  initialSide?: OrderSide;
  sideTriggerKey?: number;
  portfolioState: PracticePortfolioState;
  onSubmitOrder: (input: SubmitOrderInput) => SubmitOrderResult;
  onViewOrders?: () => void;
  compact?: boolean;
}

export const VirtualOrderTicket: React.FC<VirtualOrderTicketProps> = ({
  companies,
  selectedCompanyId,
  onSelectCompanyId,
  initialSide = 'BUY',
  sideTriggerKey = 0,
  portfolioState,
  onSubmitOrder,
  onViewOrders,
  compact = false,
}) => {
  const company = useMemo(
    () => companies.find((c) => c.id === selectedCompanyId) ?? companies[0],
    [companies, selectedCompanyId]
  );

  const [side, setSide] = useState<OrderSide>(initialSide);
  const [orderType, setOrderType] = useState<OrderType>('MARKET');
  const [quantityInput, setQuantityInput] = useState<string>('5');
  const [limitPriceInput, setLimitPriceInput] = useState<string>(() =>
    company.ltp.toFixed(2)
  );
  const [reviewOpen, setReviewOpen] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [lastOrderFeedback, setLastOrderFeedback] =
    useState<VirtualOrder | null>(null);

  // Sync external initialSide changes (e.g. clicking Virtual Buy vs Virtual Sell)
  useEffect(() => {
    setSide(initialSide);
    setReviewOpen(false);
    setValidationError(null);
  }, [initialSide, selectedCompanyId, sideTriggerKey]);

  // Reset limit price default when switching company
  useEffect(() => {
    setLimitPriceInput(company.ltp.toFixed(2));
    setReviewOpen(false);
    setValidationError(null);
  }, [company.id]);

  const availableCash = getAvailableCash(portfolioState);
  const reservedCash = getReservedCash(portfolioState.orders);
  const heldShares = getHeldShares(portfolioState.holdings, company.id);
  const reservedSellShares = getReservedSellShares(
    portfolioState.orders,
    company.id
  );
  const availableSellShares = getAvailableSellShares(portfolioState, company.id);

  // Parse positive whole-number shares strictly
  const parsedQuantity = useMemo(() => {
    const trimmed = quantityInput.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const n = Number(trimmed);
    return Number.isInteger(n) && n > 0 ? n : null;
  }, [quantityInput]);

  const parsedLimitPrice = useMemo(() => {
    if (orderType !== 'LIMIT') return null;
    const trimmed = limitPriceInput.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) && n > 0 ? Number(n.toFixed(2)) : null;
  }, [limitPriceInput, orderType]);

  const effectiveEstimatedPrice =
    orderType === 'MARKET'
      ? company.ltp
      : (parsedLimitPrice ?? company.ltp);

  const estimatedOrderValue =
    parsedQuantity !== null
      ? Number((parsedQuantity * effectiveEstimatedPrice).toFixed(2))
      : 0;

  const simulatedFee = 0;
  const estimatedTotalValue = Number(
    (estimatedOrderValue + simulatedFee).toFixed(2)
  );

  const maxAffordableShares = Math.floor(
    availableCash / Math.max(0.01, effectiveEstimatedPrice)
  );

  const dayDiff = company.ltp - company.prevClose;
  const dayPct = (dayDiff / company.prevClose) * 100;

  const willFillImmediately =
    orderType === 'MARKET' ||
    (side === 'BUY' &&
      parsedLimitPrice !== null &&
      company.ltp <= parsedLimitPrice) ||
    (side === 'SELL' &&
      parsedLimitPrice !== null &&
      company.ltp >= parsedLimitPrice);

  const validateBeforeReview = (): string | null => {
    if (parsedQuantity === null) {
      return 'Enter a positive whole number of shares (no decimals or zero).';
    }
    if (orderType === 'LIMIT' && parsedLimitPrice === null) {
      return 'Enter a valid positive limit price for a LIMIT order.';
    }
    if (side === 'BUY') {
      if (estimatedTotalValue > availableCash) {
        return `Estimated order value (${formatINR(estimatedTotalValue, true)}) exceeds your available virtual cash (${formatINR(availableCash, true)}).`;
      }
    } else {
      if (availableSellShares <= 0) {
        return `You currently hold 0 available shares of ${company.ticker}. Buy virtual shares first before placing a SELL order.`;
      }
      if (parsedQuantity > availableSellShares) {
        return `You only have ${availableSellShares} available shares of ${company.ticker} to sell.`;
      }
    }
    return null;
  };

  const handleRequestReview = (e: React.FormEvent) => {
    e.preventDefault();
    setLastOrderFeedback(null);
    const err = validateBeforeReview();
    if (err) {
      setValidationError(err);
      setReviewOpen(false);
      return;
    }
    setValidationError(null);
    setReviewOpen(true);
  };

  const handleConfirmSubmit = () => {
    if (parsedQuantity === null) return;
    const result = onSubmitOrder({
      company,
      side,
      orderType,
      quantity: parsedQuantity,
      limitPrice: orderType === 'LIMIT' ? parsedLimitPrice : null,
    });

    if (!result.ok) {
      setValidationError(result.error ?? 'Order could not be placed.');
      setReviewOpen(false);
      return;
    }

    setValidationError(null);
    setReviewOpen(false);
    setLastOrderFeedback(result.order ?? null);
  };

  return (
    <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
      {/* Ticket Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div>
          <div className="text-[11px] font-mono text-[#6EA3A7]">
            Virtual Order Ticket · Educational Practice Only
          </div>
          <h2 className="text-base font-semibold text-slate-100 mt-0.5">
            Simulate BUY / SELL Order
          </h2>
        </div>
        <span className="text-[11px] font-mono text-[#C89F5D]">
          VIRTUAL CASH ONLY
        </span>
      </div>

      {/* Selected Stock + Simulated Price */}
      <div className="space-y-2">
        <label
          htmlFor={compact ? 'quick-order-stock' : 'orders-ticket-stock'}
          className="block text-xs font-medium text-slate-300"
        >
          Selected Company
        </label>
        <select
          id={compact ? 'quick-order-stock' : 'orders-ticket-stock'}
          value={company.id}
          onChange={(e) => {
            onSelectCompanyId(e.target.value);
            setLastOrderFeedback(null);
          }}
          className="w-full px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-[#538F94] cursor-pointer"
        >
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.ticker}) · {formatPrice(c.ltp, '₹')}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0F141C] border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs">
          <div>
            <span className="font-mono font-semibold text-[#7BB1B4]">
              {company.ticker}
            </span>
            <span className="text-slate-500 mx-1.5">·</span>
            <span className="text-slate-400">
              {company.exchange} (Educational)
            </span>
          </div>
          <div className="font-mono tabular-nums text-right">
            <span className="text-slate-100 font-semibold mr-2">
              {formatPrice(company.ltp, '₹')}
            </span>
            <span
              className={dayDiff >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'}
            >
              {formatSignedPercent(dayPct)}
            </span>
          </div>
        </div>
      </div>

      {/* Explicit Review & Confirmation Step */}
      {reviewOpen && parsedQuantity !== null ? (
        <div
          aria-live="polite"
          className="bg-[#0F141C] border border-[#2E555E] rounded-xl p-4 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#7BB1B4]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Review &amp; Confirm Virtual Order</span>
          </div>

          <div className="divide-y divide-slate-800/80 text-xs">
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-400">Company</span>
              <span className="font-medium text-slate-100 text-right">
                {company.name} ({company.ticker})
              </span>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-400">Order Side</span>
              <span
                className={`font-mono font-semibold ${
                  side === 'BUY' ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                }`}
              >
                {side}
              </span>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-400">Order Type</span>
              <span className="font-mono text-slate-100">{orderType}</span>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-400">Quantity</span>
              <span className="font-mono tabular-nums text-slate-100">
                {parsedQuantity} {parsedQuantity === 1 ? 'share' : 'shares'}
              </span>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-400">
                Estimated Execution Price
              </span>
              <span className="font-mono tabular-nums text-slate-100">
                {formatPrice(
                  willFillImmediately ? company.ltp : effectiveEstimatedPrice,
                  '₹'
                )}
              </span>
            </div>
            {orderType === 'LIMIT' && parsedLimitPrice !== null && (
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-400">Target Limit Price</span>
                <span className="font-mono tabular-nums text-[#C89F5D]">
                  {formatPrice(parsedLimitPrice, '₹')}
                </span>
              </div>
            )}
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-400">
                Simulated Costs (Educational)
              </span>
              <span className="font-mono tabular-nums text-slate-300">
                ₹0.00 (No real brokerage fee)
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2 font-semibold">
              <span className="text-slate-200">Estimated Total Value</span>
              <span className="font-mono tabular-nums text-[#7BB1B4]">
                {formatINR(
                  willFillImmediately
                    ? Number((parsedQuantity * company.ltp).toFixed(2))
                    : estimatedTotalValue,
                  true
                )}
              </span>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-400">
                {side === 'BUY'
                  ? 'Available Virtual Cash'
                  : 'Available Shares Held'}
              </span>
              <span className="font-mono tabular-nums text-slate-200">
                {side === 'BUY'
                  ? formatINR(availableCash, true)
                  : `${availableSellShares} shares`}
              </span>
            </div>
          </div>

          <div className="bg-[#161E2A] border border-slate-800 rounded-lg p-3 text-xs text-slate-300 leading-relaxed">
            {willFillImmediately ? (
              <>
                <strong className="text-[#79B895]">Immediate Fill:</strong>{' '}
                {orderType === 'MARKET'
                  ? `This Market ${side} order will execute immediately at the current simulated price (${formatPrice(company.ltp, '₹')}).`
                  : `Your limit condition is already met at ${formatPrice(company.ltp, '₹')}, so it will fill immediately.`}
              </>
            ) : (
              <>
                <strong className="text-[#C89F5D]">
                  Will Place as Pending Limit Order:
                </strong>{' '}
                Because {formatPrice(company.ltp, '₹')} has not reached{' '}
                {formatPrice(parsedLimitPrice ?? company.ltp, '₹')}, this order
                will stay <strong className="text-slate-100">Pending</strong>{' '}
                until a simulated price tick satisfies your limit price (or you
                cancel it).
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setReviewOpen(false)}
              className="px-4 py-2 rounded-lg bg-[#161E2A] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
            >
              Edit Order
            </button>
            <button
              type="button"
              onClick={handleConfirmSubmit}
              className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                side === 'BUY'
                  ? 'bg-[#2C6B52] hover:bg-[#357D60] text-slate-100'
                  : 'bg-[#8A424B] hover:bg-[#9D4C56] text-slate-100'
              }`}
            >
              Confirm Virtual {side}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleRequestReview} className="space-y-4">
          {/* Order Side: BUY / SELL */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-300">
              Order Side
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setSide('BUY');
                  setValidationError(null);
                  setLastOrderFeedback(null);
                }}
                className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  side === 'BUY'
                    ? 'bg-[#2C6B52] text-slate-100'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                BUY (Virtual)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSide('SELL');
                  setValidationError(null);
                  setLastOrderFeedback(null);
                }}
                className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  side === 'SELL'
                    ? 'bg-[#8A424B] text-slate-100'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                SELL (Virtual)
              </button>
            </div>
          </div>

          {/* Order Type: MARKET / LIMIT */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-300">
              Order Type
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setOrderType('MARKET');
                  setValidationError(null);
                }}
                className={`py-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  orderType === 'MARKET'
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                MARKET
              </button>
              <button
                type="button"
                onClick={() => {
                  setOrderType('LIMIT');
                  setLimitPriceInput(company.ltp.toFixed(2));
                  setValidationError(null);
                }}
                className={`py-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  orderType === 'LIMIT'
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                LIMIT
              </button>
            </div>
          </div>

          {/* Quantity Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label
                htmlFor={compact ? 'quick-order-qty' : 'orders-ticket-qty'}
                className="font-medium text-slate-300"
              >
                Quantity (Whole Shares)
              </label>
              <span className="font-mono text-slate-400 tabular-nums">
                {side === 'BUY'
                  ? `Max afford: ${maxAffordableShares}`
                  : `Avail to sell: ${availableSellShares}`}
              </span>
            </div>

            <input
              id={compact ? 'quick-order-qty' : 'orders-ticket-qty'}
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={quantityInput}
              onChange={(e) => {
                setQuantityInput(e.target.value);
                setValidationError(null);
                setLastOrderFeedback(null);
              }}
              placeholder="Enter whole shares (e.g. 5)"
              className="w-full px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-700 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-[#538F94]"
            />

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {[1, 5, 10, 25].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setQuantityInput(String(preset));
                    setValidationError(null);
                  }}
                  className="px-2.5 py-1 rounded bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-[11px] font-mono text-slate-300 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
              {side === 'SELL' && availableSellShares > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuantityInput(String(availableSellShares));
                    setValidationError(null);
                  }}
                  className="px-2.5 py-1 rounded bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-[11px] font-mono text-[#D68B92] cursor-pointer"
                >
                  Sell All ({availableSellShares})
                </button>
              )}
            </div>
          </div>

          {/* Limit Price (Only displayed for LIMIT orders) */}
          {orderType === 'LIMIT' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor={
                    compact ? 'quick-order-limit' : 'orders-ticket-limit'
                  }
                  className="font-medium text-slate-300"
                >
                  Limit Price (₹)
                </label>
                <span className="font-mono text-slate-400 tabular-nums">
                  Current LTP: {formatPrice(company.ltp, '₹')}
                </span>
              </div>

              <input
                id={compact ? 'quick-order-limit' : 'orders-ticket-limit'}
                type="number"
                min={0.05}
                step={0.05}
                inputMode="decimal"
                value={limitPriceInput}
                onChange={(e) => {
                  setLimitPriceInput(e.target.value);
                  setValidationError(null);
                  setLastOrderFeedback(null);
                }}
                placeholder="Enter positive limit price"
                className="w-full px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-700 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-[#538F94]"
              />

              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
                <Info className="w-4 h-4 text-[#6EA3A7] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-100">
                    How a Limit Order Works:
                  </strong>{' '}
                  {side === 'BUY'
                    ? 'A BUY LIMIT sets the maximum price you are willing to pay. If the simulated price is still above your limit, the order remains Pending until the price drops to your limit or below.'
                    : 'A SELL LIMIT sets the minimum price you are willing to accept. If the simulated price is still below your limit, the order remains Pending until the price rises to your limit or above.'}
                </div>
              </div>
            </div>
          )}

          {/* Live Order Value & Balances Box */}
          <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Estimated Order Value</span>
              <span className="font-mono font-semibold text-slate-100 tabular-nums">
                {parsedQuantity !== null
                  ? formatINR(estimatedOrderValue, true)
                  : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Available Virtual Cash</span>
              <span className="font-mono text-[#68AD87] tabular-nums">
                {formatINR(availableCash, true)}
              </span>
            </div>
            {reservedCash > 0 && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">
                  Reserved in Pending BUY Limits
                </span>
                <span className="font-mono text-[#C89F5D] tabular-nums">
                  {formatINR(reservedCash, true)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">
                Shares Held ({company.ticker})
              </span>
              <span className="font-mono text-slate-200 tabular-nums">
                {heldShares}
                {reservedSellShares > 0
                  ? ` (${reservedSellShares} reserved)`
                  : ''}
              </span>
            </div>
          </div>

          {/* Inline Validation Error */}
          {validationError && (
            <div
              role="alert"
              className="bg-[#291B1F] border border-[#4A2B31] rounded-lg px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#DFA0A5]"
            >
              <AlertCircle className="w-4 h-4 text-[#CC7B82] shrink-0 mt-0.5" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Review Trigger */}
          <button
            type="submit"
            className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              side === 'BUY'
                ? 'bg-[#2C6B52] hover:bg-[#357D60] text-slate-100'
                : 'bg-[#8A424B] hover:bg-[#9D4C56] text-slate-100'
            }`}
          >
            Review Virtual {side} Order
          </button>
        </form>
      )}

      {/* Confirmation Banner After Execution / Placement */}
      {lastOrderFeedback && (
        <div
          aria-live="polite"
          className={`rounded-xl p-3.5 border text-xs space-y-2 ${
            lastOrderFeedback.status === 'EXECUTED'
              ? 'bg-[#172B23]/85 border-[#2D5544] text-[#B2D5C0]'
              : 'bg-[#262016]/85 border-[#54462D] text-[#E8D2A7]'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {lastOrderFeedback.status === 'EXECUTED' ? (
              <CheckCircle2 className="w-4 h-4 text-[#68AD87] shrink-0" />
            ) : (
              <Clock className="w-4 h-4 text-[#BF9452] shrink-0" />
            )}
            <span>
              {lastOrderFeedback.status === 'EXECUTED'
                ? `Virtual ${lastOrderFeedback.side} Executed (${lastOrderFeedback.quantity} ${lastOrderFeedback.ticker})`
                : `Limit Order Placed as Pending (${lastOrderFeedback.quantity} ${lastOrderFeedback.ticker})`}
            </span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            {lastOrderFeedback.statusNote}
          </p>
          {onViewOrders && (
            <button
              type="button"
              onClick={onViewOrders}
              className="inline-flex items-center gap-1 text-[#7BB1B4] hover:text-[#A4CDCF] font-medium cursor-pointer"
            >
              <span>Open Orders Page</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
