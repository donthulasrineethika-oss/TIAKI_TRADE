import React, { useMemo, useState } from 'react';
import { CheckCircle2, ShieldAlert, X } from 'lucide-react';
import {
  MfPortfolioState,
  MutualFundScheme,
} from '../../../types/mutualFunds';
import { formatINR, formatPrice } from '../../../utils/format';
import { MfTradeResult, roundUnits } from '../../../utils/mutualFundEngine';

interface MfOrderModalProps {
  fund: MutualFundScheme;
  initialMode: 'PURCHASE' | 'REDEMPTION';
  portfolioState: MfPortfolioState;
  onExecutePurchase: (fund: MutualFundScheme, amount: number) => MfTradeResult;
  onExecuteRedemption: (fund: MutualFundScheme, units: number) => MfTradeResult;
  onClose: () => void;
}

export const MfOrderModal: React.FC<MfOrderModalProps> = ({
  fund,
  initialMode,
  portfolioState,
  onExecutePurchase,
  onExecuteRedemption,
  onClose,
}) => {
  const [mode, setMode] = useState<'PURCHASE' | 'REDEMPTION'>(initialMode);
  const [amountInput, setAmountInput] = useState<string>(
    String(Math.max(fund.minimumInvestment, 2000))
  );
  const [unitsInput, setUnitsInput] = useState<string>('');
  const [confirmStep, setConfirmStep] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receiptMsg, setReceiptMsg] = useState<string | null>(null);

  const existingHolding = useMemo(
    () => portfolioState.holdings.find((h) => h.fundId === fund.id),
    [fund.id, portfolioState.holdings]
  );

  const parsedAmount = Number(amountInput);
  const estimatedBuyUnits =
    Number.isFinite(parsedAmount) && parsedAmount > 0
      ? roundUnits(parsedAmount / fund.nav, fund.unitPrecision)
      : 0;
  const settledBuyAmount = Number((estimatedBuyUnits * fund.nav).toFixed(2));

  const parsedUnits = Number(unitsInput);
  const roundedRedeemUnits =
    Number.isFinite(parsedUnits) && parsedUnits > 0
      ? roundUnits(parsedUnits, fund.unitPrecision)
      : 0;
  const estimatedRedeemValue = Number(
    (roundedRedeemUnits * fund.nav).toFixed(2)
  );

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setReceiptMsg(null);

    if (mode === 'PURCHASE') {
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        setErrorMsg('Enter a positive investment amount in ₹.');
        return;
      }
      if (parsedAmount < fund.minimumInvestment) {
        setErrorMsg(
          `Minimum simulated investment is ₹${fund.minimumInvestment.toLocaleString('en-IN')}.`
        );
        return;
      }
      if (parsedAmount > portfolioState.cashBalance + 0.005) {
        setErrorMsg(
          `Insufficient virtual mutual fund balance (${formatINR(portfolioState.cashBalance)} available).`
        );
        return;
      }
      setConfirmStep(true);
    } else {
      if (!existingHolding || existingHolding.units <= 0) {
        setErrorMsg(`You do not own any units in ${fund.name}.`);
        return;
      }
      if (!Number.isFinite(parsedUnits) || roundedRedeemUnits <= 0) {
        setErrorMsg('Enter a positive number of units to redeem.');
        return;
      }
      if (roundedRedeemUnits > existingHolding.units + 0.0005) {
        setErrorMsg(
          `Only ${existingHolding.units.toFixed(fund.unitPrecision)} units are available to redeem.`
        );
        return;
      }
      setConfirmStep(true);
    }
  };

  const handleConfirmExecute = () => {
    setErrorMsg(null);
    if (mode === 'PURCHASE') {
      const result = onExecutePurchase(fund, parsedAmount);
      if (!result.ok || !result.transaction) {
        setErrorMsg(result.error ?? 'Unable to complete simulated purchase.');
        setConfirmStep(false);
        return;
      }
      setReceiptMsg(
        `Simulated Purchase Completed: Allotted ${result.transaction.units.toFixed(fund.unitPrecision)} units at NAV ${formatPrice(result.transaction.nav, '₹')} (${formatINR(result.transaction.amount)}).`
      );
      setConfirmStep(false);
    } else {
      const result = onExecuteRedemption(fund, roundedRedeemUnits);
      if (!result.ok || !result.transaction) {
        setErrorMsg(result.error ?? 'Unable to complete simulated redemption.');
        setConfirmStep(false);
        return;
      }
      setReceiptMsg(
        `Simulated Redemption Completed: Redeemed ${result.transaction.units.toFixed(fund.unitPrecision)} units at NAV ${formatPrice(result.transaction.nav, '₹')} for ${formatINR(result.transaction.amount)}.`
      );
      setUnitsInput('');
      setConfirmStep(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Simulated mutual fund transaction for ${fund.name}`}
      className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4"
    >
      <div className="bg-[#161E2A] border border-slate-700 rounded-xl max-w-lg w-full p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <div className="text-[11px] font-mono text-[#6EA3A7]">
              SIMULATED EDUCATIONAL TRANSACTION · NO REAL MONEY
            </div>
            <h2 className="text-base font-semibold text-slate-100 mt-0.5">
              {fund.name}
            </h2>
            <div className="text-xs text-slate-400 mt-0.5">
              {fund.amcName} · {fund.planType} · NAV{' '}
              <span className="font-mono text-slate-200">
                {formatPrice(fund.nav, '₹')}
              </span>{' '}
              ({fund.navDate})
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close mutual fund transaction modal"
            className="p-1.5 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('PURCHASE');
              setConfirmStep(false);
              setErrorMsg(null);
            }}
            className={`py-2 rounded text-xs font-semibold cursor-pointer ${
              mode === 'PURCHASE'
                ? 'bg-[#2C6B52] text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Virtual Purchase
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('REDEMPTION');
              setConfirmStep(false);
              setErrorMsg(null);
            }}
            className={`py-2 rounded text-xs font-semibold cursor-pointer ${
              mode === 'REDEMPTION'
                ? 'bg-[#8A424B] text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Virtual Redemption
          </button>
        </div>

        {/* Balances Summary */}
        <div className="grid grid-cols-2 gap-3 text-xs bg-[#0F141C] border border-slate-800/80 rounded-lg p-3 font-mono tabular-nums">
          <div>
            <span className="text-slate-400 font-sans block text-[11px]">
              MF Virtual Cash
            </span>
            <span className="text-slate-100 font-semibold">
              {formatINR(portfolioState.cashBalance)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-slate-400 font-sans block text-[11px]">
              Units Owned ({fund.unitPrecision} dec)
            </span>
            <span className="text-[#7BB1B4] font-semibold">
              {existingHolding
                ? existingHolding.units.toFixed(fund.unitPrecision)
                : `0.${'0'.repeat(fund.unitPrecision)}`}
            </span>
          </div>
        </div>

        {receiptMsg && (
          <div className="bg-[#172B23] border border-[#2D5544] rounded-lg p-3 text-xs text-[#9BC7AE] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#68AD87] shrink-0 mt-0.5" />
            <span>{receiptMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="bg-[#291B1F] border border-[#59333A] rounded-lg p-3 text-xs text-[#DFA0A5] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-[#CC7B82] shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!confirmStep ? (
          <form onSubmit={handleReview} className="space-y-4">
            {mode === 'PURCHASE' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="mf-purchase-amount"
                    className="font-medium text-slate-200"
                  >
                    Simulated Investment Amount (₹)
                  </label>
                  <span className="font-mono text-slate-400">
                    Min ₹{fund.minimumInvestment.toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  id="mf-purchase-amount"
                  type="number"
                  min={fund.minimumInvestment}
                  step="100"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0F141C] border border-slate-700 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-[#538F94]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[1000, 5000, 10000, 25000].map((presetAmt) => (
                    <button
                      key={presetAmt}
                      type="button"
                      onClick={() => setAmountInput(String(presetAmt))}
                      className="px-2.5 py-1 rounded bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-[11px] font-mono text-slate-300 cursor-pointer"
                    >
                      ₹{presetAmt.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
                <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 text-xs space-y-1 font-mono tabular-nums">
                  <div className="flex justify-between text-slate-400">
                    <span>Estimated Units (Amount ÷ NAV):</span>
                    <span className="text-[#7BB1B4] font-semibold">
                      {estimatedBuyUnits.toFixed(fund.unitPrecision)} units
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Exact Unit Valuation:</span>
                    <span className="text-slate-200">
                      {formatINR(settledBuyAmount)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="mf-redeem-units"
                    className="font-medium text-slate-200"
                  >
                    Units to Redeem (precision: {fund.unitPrecision} decimals)
                  </label>
                  {existingHolding && existingHolding.units > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setUnitsInput(
                          existingHolding.units.toFixed(fund.unitPrecision)
                        )
                      }
                      className="text-[#6EA3A7] hover:text-[#96C2C4] font-mono cursor-pointer"
                    >
                      Redeem All ({existingHolding.units.toFixed(fund.unitPrecision)})
                    </button>
                  )}
                </div>
                <input
                  id="mf-redeem-units"
                  type="number"
                  min={Math.pow(10, -fund.unitPrecision)}
                  step={Math.pow(10, -fund.unitPrecision)}
                  value={unitsInput}
                  onChange={(e) => setUnitsInput(e.target.value)}
                  placeholder={`e.g. 10.${'0'.repeat(fund.unitPrecision)}`}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0F141C] border border-slate-700 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-[#538F94]"
                />
                <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 text-xs space-y-1 font-mono tabular-nums">
                  <div className="flex justify-between text-slate-400">
                    <span>Estimated Redemption Value:</span>
                    <span className="text-[#79B895] font-semibold">
                      {formatINR(estimatedRedeemValue)}
                    </span>
                  </div>
                  <div className="text-[11px] font-sans text-slate-500">
                    Exit load note: {fund.exitLoad}
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#0F141C] border border-slate-700 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
              >
                Review Simulated Order
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="bg-[#0F141C] border border-[#2E555E] rounded-lg p-4 space-y-2 text-xs">
              <div className="font-semibold text-[#7BB1B4]">
                Confirm Simulated {mode === 'PURCHASE' ? 'Purchase' : 'Redemption'}
              </div>
              <div className="space-y-1.5 font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Fund</span>
                  <span className="text-slate-100 font-sans font-medium">
                    {fund.name} ({fund.planType})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Simulated NAV</span>
                  <span className="text-slate-100">
                    {formatPrice(fund.nav, '₹')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">
                    {mode === 'PURCHASE' ? 'Units Allotted' : 'Units Redeemed'}
                  </span>
                  <span className="text-[#7BB1B4] font-semibold">
                    {(mode === 'PURCHASE'
                      ? estimatedBuyUnits
                      : roundedRedeemUnits
                    ).toFixed(fund.unitPrecision)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Total Value</span>
                  <span className="text-slate-100 font-semibold">
                    {formatINR(
                      mode === 'PURCHASE'
                        ? settledBuyAmount
                        : estimatedRedeemValue
                    )}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-1.5">
                  <span className="text-slate-400 font-sans">
                    MF Cash After Transaction
                  </span>
                  <span className="text-[#79B895]">
                    {formatINR(
                      mode === 'PURCHASE'
                        ? Math.max(
                            0,
                            portfolioState.cashBalance - settledBuyAmount
                          )
                        : portfolioState.cashBalance + estimatedRedeemValue
                    )}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-[#C89F5D] pt-1">
                Simulated educational transaction only — no real payment,
                brokerage, or AMC allotment occurs.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmStep(false)}
                className="px-4 py-2 rounded-lg bg-[#0F141C] border border-slate-700 text-xs text-slate-300 cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={handleConfirmExecute}
                className={`px-4 py-2 rounded-lg font-semibold text-xs cursor-pointer ${
                  mode === 'PURCHASE'
                    ? 'bg-[#2C6B52] hover:bg-[#357D60] text-slate-100'
                    : 'bg-[#8A424B] hover:bg-[#9D4C56] text-slate-100'
                }`}
              >
                Confirm &amp; Execute Simulated{' '}
                {mode === 'PURCHASE' ? 'Purchase' : 'Redemption'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
