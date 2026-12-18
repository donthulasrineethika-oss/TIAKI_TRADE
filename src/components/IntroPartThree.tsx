import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { DEMO_STOCKS } from '../data/introAcademyData';
import { PortalStockChart } from './PortalStockChart';
import {
  formatINR,
  formatPrice,
  formatSignedINR,
  formatSignedPercent,
} from '../utils/format';

interface IntroPartThreeProps {
  onCompleteIntroduction: () => void;
}

const ABC_STOCK = DEMO_STOCKS[0]; // ABC Technologies (₹200.00)
const STARTING_VIRTUAL_CASH = 100_000;

export const IntroPartThree: React.FC<IntroPartThreeProps> = ({
  onCompleteIntroduction,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [orderSide, setOrderSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [quantity, setQuantity] = useState<number>(10);
  const [limitPrice, setLimitPrice] = useState<number>(ABC_STOCK.ltp);
  const [simulatedExitPrice, setSimulatedExitPrice] = useState<number>(220);

  const entryPrice =
    orderType === 'LIMIT' ? Math.min(limitPrice, ABC_STOCK.ltp) : ABC_STOCK.ltp;
  const orderValue = Number((entryPrice * quantity).toFixed(2));
  const remainingCashAfterBuy = Math.max(0, STARTING_VIRTUAL_CASH - orderValue);
  const currentHoldingsValue = Number(
    (simulatedExitPrice * quantity).toFixed(2)
  );
  const unrealizedPnl = Number((currentHoldingsValue - orderValue).toFixed(2));
  const unrealizedPct = orderValue > 0 ? (unrealizedPnl / orderValue) * 100 : 0;
  const finalCashAfterSell = Number(
    (remainingCashAfterBuy + currentHoldingsValue).toFixed(2)
  );

  return (
    <div className="space-y-6">
      {/* Visible Educational Simulation Banner */}
      <div className="bg-[#161E2A] border border-[#54462D] rounded-xl px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-mono font-semibold text-[#C89F5D]">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>EDUCATIONAL SIMULATION — VIRTUAL MONEY ONLY</span>
        </div>
        <div className="text-xs text-slate-400">
          Step-by-step practice demonstration using fictional ABC Technologies
          (₹200) · No real orders
        </div>
      </div>

      {/* Header + 5-Step Progress Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            Part 3 of 3 · Virtual Investment Demonstration
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-100 mt-1 text-balance">
            What Happens When Someone Invests in a Stock
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Walk through all 5 stages from researching ABC Technologies at ₹200
            to reviewing your order, tracking Holdings &amp; P&amp;L, and
            exiting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { num: 1 as const, label: '1. Select Stock' },
            { num: 2 as const, label: '2. Order Window' },
            { num: 3 as const, label: '3. Review' },
            { num: 4 as const, label: '4. Holdings & P&L' },
            { num: 5 as const, label: '5. Exit & Recap' },
          ].map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => setStep(item.num)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                step === item.num
                  ? 'bg-slate-800 text-[#7BB1B4] border-slate-700'
                  : step > item.num
                    ? 'bg-[#172B23]/85 text-[#79B895] border-[#264739]'
                    : 'bg-[#161E2A] text-slate-400 border-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* STEP 1: SELECT A STOCK */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-slate-800/80">
                <div>
                  <div className="text-xs font-mono text-[#6EA3A7]">
                    STEP 1 · Select &amp; Study a Stock
                  </div>
                  <h3 className="text-xl font-semibold text-slate-100 mt-1">
                    {ABC_STOCK.name} ({ABC_STOCK.ticker})
                  </h3>
                  <p className="text-sm text-slate-400 mt-1">
                    {ABC_STOCK.description}
                  </p>
                </div>
                <div className="text-left sm:text-right font-mono tabular-nums shrink-0">
                  <div className="text-xs text-slate-400">
                    Sample Share Price
                  </div>
                  <div className="text-2xl font-bold text-slate-100">
                    {formatPrice(ABC_STOCK.ltp, '₹')}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
                  <div className="text-slate-400 font-sans">Revenue</div>
                  <div className="text-sm font-semibold text-slate-100 mt-0.5">
                    ₹{ABC_STOCK.fundamentals.revenueCr.toLocaleString('en-IN')} Cr
                  </div>
                </div>
                <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
                  <div className="text-slate-400 font-sans">Net Profit</div>
                  <div className="text-sm font-semibold text-slate-100 mt-0.5">
                    ₹{ABC_STOCK.fundamentals.netProfitCr} Cr
                  </div>
                </div>
                <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
                  <div className="text-slate-400 font-sans">P/E Ratio</div>
                  <div className="text-sm font-semibold text-slate-100 mt-0.5">
                    {ABC_STOCK.fundamentals.peRatio.toFixed(1)}x
                  </div>
                </div>
                <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
                  <div className="text-slate-400 font-sans">Debt</div>
                  <div className="text-sm font-semibold text-slate-100 mt-0.5">
                    ₹{ABC_STOCK.fundamentals.debtCr} Cr
                  </div>
                </div>
              </div>
            </div>

            <PortalStockChart
              ticker={ABC_STOCK.ticker}
              candles={ABC_STOCK.charts['1M']}
              timeframe="1M"
              onTimeframeChange={() => {}}
              showMa={true}
              showSupportResistance={false}
            />
          </div>

          <div className="lg:col-span-4 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-5">
            <div>
              <div className="text-xs font-mono text-[#C89F5D]">
                Before Opening an Order
              </div>
              <h4 className="text-base font-semibold text-slate-100 mt-1">
                Review Key Business Risks
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-slate-300 leading-relaxed">
                {ABC_STOCK.fundamentals.risks.map((risk, idx) => (
                  <li key={idx}>· {risk}</li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-800/80 space-y-2 text-xs text-slate-400 leading-relaxed">
              <div>
                Virtual Starting Balance:{' '}
                <strong className="font-mono text-slate-100">
                  {formatINR(STARTING_VIRTUAL_CASH)}
                </strong>
              </div>
              <p>
                Notice we study the business, chart, and risks first—never
                buying blindly just because a price looks low.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
            >
              <span>Step 2: Open Buy Order Window</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: OPEN THE BUY ORDER WINDOW */}
      {step === 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 space-y-5">
            <div>
              <div className="text-xs font-mono text-[#6EA3A7]">
                STEP 2 · Interactive Demo Order Panel (No Real Broker)
              </div>
              <h3 className="text-xl font-semibold text-slate-100 mt-1">
                {ABC_STOCK.name} ({ABC_STOCK.ticker}) ·{' '}
                <span className="font-mono">
                  {formatPrice(ABC_STOCK.ltp, '₹')}
                </span>
              </h3>
            </div>

            {/* BUY / SELL Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
              {(['BUY', 'SELL'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => setOrderSide(side)}
                  className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    orderSide === side
                      ? side === 'BUY'
                        ? 'bg-[#2C6B52] text-slate-100'
                        : 'bg-[#8A424B] text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {side}
                </button>
              ))}
            </div>

            {orderSide === 'SELL' && (
              <div className="bg-[#262016]/90 border border-[#473B26] rounded-lg p-3 text-xs text-[#DEC089] leading-relaxed">
                For Step 2 of this walkthrough, you do not own ABC Technologies
                shares yet—switch back to <strong>BUY</strong> to practice
                purchasing 10 virtual shares first (we demonstrate selling in
                Step 5).
              </div>
            )}

            {/* Quantity */}
            <div className="space-y-1.5">
              <label
                htmlFor="demo-qty"
                className="block text-xs font-medium text-slate-300"
              >
                Quantity (Example: 10 shares)
              </label>
              <input
                id="demo-qty"
                type="number"
                min={1}
                max={200}
                value={quantity}
                onChange={(e) =>
                  setQuantity(Math.max(1, Math.min(200, Number(e.target.value) || 1)))
                }
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-[#538F94]"
              />
            </div>

            {/* Order Type */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-300">
                Order Type
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['MARKET', 'LIMIT'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setOrderType(type)}
                    className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      orderType === type
                        ? 'bg-slate-800 text-[#7BB1B4] border-slate-700'
                        : 'bg-[#0F141C] text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {type === 'MARKET' ? 'Market Order' : 'Limit Order'}
                  </button>
                ))}
              </div>
            </div>

            {orderType === 'LIMIT' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="demo-limit"
                  className="block text-xs font-medium text-slate-300"
                >
                  Limit Price (₹)
                </label>
                <input
                  id="demo-limit"
                  type="number"
                  min={1}
                  step="0.5"
                  value={limitPrice}
                  onChange={(e) =>
                    setLimitPrice(Math.max(1, Number(e.target.value) || 200))
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-[#538F94]"
                />
              </div>
            )}

            {/* Order Summary Strip */}
            <div className="py-4 border-y border-slate-800/80 space-y-2 text-xs font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Sample Share Price</span>
                <span className="text-slate-200">
                  {formatPrice(entryPrice, '₹')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Estimated Order Value</span>
                <span className="text-slate-100 font-semibold">
                  {formatINR(orderValue)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Virtual Available Balance</span>
                <span className="text-[#7BB1B4] font-semibold">
                  {formatINR(STARTING_VIRTUAL_CASH)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={orderSide !== 'BUY' || orderValue > STARTING_VIRTUAL_CASH}
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-50 text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
              >
                <span>Review Order</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>

          {/* Right Explanations for Market vs Limit Order */}
          <div className="lg:col-span-6 bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 space-y-5">
            <h4 className="text-base font-semibold text-slate-100">
              Understanding Every Field in an Order Window
            </h4>
            <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
              <div>
                <div className="text-xs font-semibold text-[#68AD87]">
                  Market Order
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Buys or sells immediately at whatever best price is currently
                  available on the exchange. Fast execution, though the exact
                  fill price can shift slightly while markets move.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-800/80">
                <div className="text-xs font-semibold text-[#7BB1B4]">
                  Limit Order
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Lets you set the maximum price you are willing to pay (when
                  buying) or minimum price you accept (when selling). Gives
                  price control, though the order will wait if the market never
                  reaches your price.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-800/80">
                <div className="text-xs font-semibold text-slate-200">
                  Estimated Order Value vs. Available Balance
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Buying {quantity} shares at ₹{entryPrice.toFixed(2)} uses{' '}
                  <strong className="font-mono text-slate-200">
                    {formatINR(orderValue)}
                  </strong>{' '}
                  out of your virtual{' '}
                  <strong className="font-mono text-slate-200">
                    {formatINR(STARTING_VIRTUAL_CASH)}
                  </strong>{' '}
                  balance—leaving the rest safely in cash so you do not risk
                  everything on one company.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: REVIEW THE ORDER */}
      {step === 3 && (
        <div className="max-w-2xl mx-auto bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <div className="text-xs font-mono text-[#6EA3A7]">
              STEP 3 · Order Confirmation Screen
            </div>
            <h3 className="text-xl font-semibold text-slate-100 mt-1">
              Review Your Virtual Order Before Confirming
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              Real portals display a final summary so you can verify ticker,
              quantity, order type, and cash impact before submitting.
            </p>
          </div>

          <div className="bg-[#0F141C] border border-slate-800 rounded-xl divide-y divide-slate-800/80 text-sm">
            {[
              ['Company', `${ABC_STOCK.name} (${ABC_STOCK.ticker})`],
              ['Action', 'BUY (Educational Simulation Only)'],
              ['Quantity', `${quantity} shares`],
              [
                'Order Type & Sample Price',
                `${orderType === 'MARKET' ? 'Market Order' : 'Limit Order'} · ${formatPrice(entryPrice, '₹')}`,
              ],
              ['Estimated Order Value', formatINR(orderValue)],
              ['Virtual Cash Before', formatINR(STARTING_VIRTUAL_CASH)],
              ['Virtual Cash Remaining', formatINR(remainingCashAfterBuy)],
            ].map(([label, val]) => (
              <div
                key={label}
                className="px-4 py-3 flex items-center justify-between gap-4"
              >
                <span className="text-xs text-slate-400">{label}</span>
                <span className="font-mono text-xs sm:text-sm font-semibold text-slate-100 tabular-nums text-right">
                  {val}
                </span>
              </div>
            ))}
          </div>

          <div className="bg-[#262016]/80 border border-[#473B26] rounded-lg p-3.5 text-xs text-[#DEC089] leading-relaxed">
            Reminder: Educational transaction only using virtual money. Once
            shares are purchased, their market value can rise or fall—losses are
            possible.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Edit Order</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Confirm Virtual Buy Order</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: VIRTUAL ORDER EXECUTED & LIVE HOLDINGS P&L */}
      {step === 4 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 space-y-5">
            <div>
              <div className="text-xs font-mono text-[#68AD87]">
                STEP 4 · Virtual Holdings &amp; Unrealized P&amp;L
              </div>
              <h3 className="text-xl font-semibold text-slate-100 mt-1">
                What Your Virtual Portfolio Shows Now
              </h3>
              <p className="text-sm text-slate-400 mt-1">
                Your virtual cash decreased by {formatINR(orderValue)}, and{' '}
                {quantity} virtual shares of {ABC_STOCK.ticker} now appear in
                your Holdings.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-slate-800/80 font-mono tabular-nums">
              <div>
                <div className="text-xs text-slate-400 font-sans">
                  Virtual Cash Left
                </div>
                <div className="text-lg font-bold text-slate-100 mt-0.5">
                  {formatINR(remainingCashAfterBuy)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400 font-sans">
                  Holdings Value
                </div>
                <div className="text-lg font-bold text-[#7BB1B4] mt-0.5">
                  {formatINR(currentHoldingsValue)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400 font-sans">
                  Unrealized P&amp;L
                </div>
                <div
                  className={`text-lg font-bold mt-0.5 ${
                    unrealizedPnl > 0
                      ? 'text-[#68AD87]'
                      : unrealizedPnl < 0
                        ? 'text-[#CC7B82]'
                        : 'text-slate-300'
                  }`}
                >
                  {formatSignedINR(unrealizedPnl)} (
                  {formatSignedPercent(unrealizedPct)})
                </div>
              </div>
            </div>

            {/* Interactive Market Price Simulator */}
            <div className="bg-[#0F141C] border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="text-xs font-semibold text-slate-200">
                Test How Price Changes Affect Your Holding
              </div>
              <p className="text-xs text-slate-400">
                Pick a sample future price to see both upside gains and downside
                losses:
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Falls to ₹180 (-10%)', price: 180, tone: 'rose' },
                  { label: 'Flat at ₹200 (0%)', price: 200, tone: 'slate' },
                  { label: 'Rises to ₹220 (+10%)', price: 220, tone: 'emerald' },
                ].map((opt) => (
                  <button
                    key={opt.price}
                    type="button"
                    onClick={() => setSimulatedExitPrice(opt.price)}
                    className={`py-2 px-2.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer ${
                      simulatedExitPrice === opt.price
                        ? 'bg-slate-800 text-[#7BB1B4] border-slate-700'
                        : 'bg-[#161E2A] text-slate-300 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(5)}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
              >
                <span>Step 5: Simulate Selling &amp; Finish</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 space-y-4">
            <h4 className="text-base font-semibold text-slate-100">
              Unrealized vs. Realized P&amp;L
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              While you still hold the {quantity} shares, any gain or loss is{' '}
              <strong className="text-[#7BB1B4]">unrealized</strong>—it moves up
              and down with the market price every second.
            </p>
            <div className="flex items-start gap-2.5 text-xs text-slate-300 bg-[#0F141C] border border-slate-800 rounded-lg p-3.5">
              {unrealizedPnl >= 0 ? (
                <TrendingUp className="w-4 h-4 text-[#68AD87] shrink-0 mt-0.5" />
              ) : (
                <TrendingDown className="w-4 h-4 text-[#CC7B82] shrink-0 mt-0.5" />
              )}
              <span>
                At a sample price of {formatPrice(simulatedExitPrice, '₹')}, your{' '}
                {quantity} shares are worth {formatINR(currentHoldingsValue)}{' '}
                (bought for {formatINR(orderValue)}), showing{' '}
                {formatSignedINR(unrealizedPnl)}.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* STEP 5: SELLING & COMPLETION */}
      {step === 5 && (
        <div className="max-w-3xl mx-auto bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <div className="text-xs font-mono text-[#68AD87]">
              STEP 5 · Simulated Exit &amp; Learning Summary
            </div>
            <h3 className="text-2xl font-semibold text-slate-100 mt-1 text-balance">
              Closing the Loop: Selling Virtual Shares Back to Cash
            </h3>
            <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
              If you sell all {quantity} shares of {ABC_STOCK.ticker} at{' '}
              <span className="font-mono text-slate-200">
                {formatPrice(simulatedExitPrice, '₹')}
              </span>
              , the shares leave your virtual Demat holdings and{' '}
              <span className="font-mono text-slate-200">
                {formatINR(currentHoldingsValue)}
              </span>{' '}
              returns to your virtual cash balance:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-slate-800/80 font-mono tabular-nums">
            <div>
              <div className="text-xs text-slate-400 font-sans">
                Starting Cash
              </div>
              <div className="text-lg font-bold text-slate-200 mt-0.5">
                {formatINR(STARTING_VIRTUAL_CASH)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400 font-sans">
                Realized P&amp;L
              </div>
              <div
                className={`text-lg font-bold mt-0.5 ${
                  unrealizedPnl > 0
                    ? 'text-[#68AD87]'
                    : unrealizedPnl < 0
                      ? 'text-[#CC7B82]'
                      : 'text-slate-300'
                }`}
              >
                {formatSignedINR(unrealizedPnl)} (
                {formatSignedPercent(unrealizedPct)})
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400 font-sans">
                Ending Virtual Cash
              </div>
              <div className="text-lg font-bold text-[#7BB1B4] mt-0.5">
                {formatINR(finalCashAfterSell)}
              </div>
            </div>
          </div>

          <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
            <li>
              01. Every investment starts with understanding the business, price
              history, and risks—not guessing.
            </li>
            <li>
              02. Stock prices can rise or fall after you buy; position sizing
              (risking ₹2,000 out of ₹1,00,000) protects you from one bad
              outcome.
            </li>
            <li>
              03. You have now completed Parts 1, 2, and 3 and are ready to
              enter TIAKI_LEARN’s two practice modes.
            </li>
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Step 4</span>
            </button>
            <button
              type="button"
              onClick={onCompleteIntroduction}
              className="inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Finish Introduction &amp; Choose Practice Mode</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
