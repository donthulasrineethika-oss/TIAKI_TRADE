import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  FastForward,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  BlindHolding,
  GamePhase,
  RoundResult,
  StockScenario,
  TradeDecision,
} from '../types/game';
import {
  computeMaxAffordableShares,
  roundCurrency,
  validateBlindTradeInput,
} from '../utils/blindTimeMachineEngine';
import {
  formatINR,
  formatPrice,
  formatSignedINR,
  formatSignedPercent,
  formatVolume,
} from '../utils/format';

interface DecisionPanelProps {
  scenario: StockScenario;
  phase: GamePhase;
  decision: TradeDecision | null;
  activeQuantity: number;
  virtualCash: number;
  currentHolding: BlindHolding | null;
  onConfirmDecision: (choice: TradeDecision, quantity: number) => void;
  onSkipAnimation: () => void;
  onNextRound: () => void;
  onSellHeldAtReveal: (quantity: number) => void;
  onRetradeCurrentAsset: () => void;
  entryPrice: number;
  currentPrice: number;
  entryCandleIndex: number;
  revealedSteps: number;
  completedResult?: RoundResult;
  isLastRound: boolean;
  onAskAiTutor?: (prompt?: string) => void;
}

export const DecisionPanel: React.FC<DecisionPanelProps> = ({
  scenario,
  phase,
  decision,
  activeQuantity,
  virtualCash,
  currentHolding,
  onConfirmDecision,
  onSkipAnimation,
  onNextRound,
  onSellHeldAtReveal,
  onRetradeCurrentAsset,
  entryPrice,
  currentPrice,
  entryCandleIndex,
  revealedSteps,
  completedResult,
  isLastRound,
  onAskAiTutor,
}) => {
  const heldShares = currentHolding?.shares ?? 0;
  const avgBuyPrice = currentHolding?.avgBuyPrice ?? 0;
  const maxBuyShares = useMemo(
    () => computeMaxAffordableShares(virtualCash, entryPrice),
    [entryPrice, virtualCash]
  );

  const [selectedAction, setSelectedAction] = useState<TradeDecision>('BUY');
  const [quantityInput, setQuantityInput] = useState<string>(() => {
    const suggested = Math.max(1, Math.floor((virtualCash * 0.25) / Math.max(1, entryPrice)));
    return String(Math.min(maxBuyShares || 1, suggested));
  });
  const [pendingConfirm, setPendingConfirm] = useState<{
    choice: TradeDecision;
    quantity: number;
  } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Instant post-reveal exit state when holding shares after reveal
  const [revealSellQty, setRevealSellQty] = useState<string>('1');
  const [revealSellConfirmOpen, setRevealSellConfirmOpen] = useState(false);
  const [revealSellError, setRevealSellError] = useState<string | null>(null);

  // AI Chart Pattern Explanation state
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [aiDisclaimer, setAiDisclaimer] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Reset form state cleanly on round/scenario change
  useEffect(() => {
    if (phase === 'analyzing') {
      const maxQty = computeMaxAffordableShares(virtualCash, entryPrice);
      const defaultQty =
        maxQty > 0
          ? Math.max(1, Math.min(maxQty, Math.floor((virtualCash * 0.25) / Math.max(0.01, entryPrice))))
          : 1;
      setSelectedAction('BUY');
      setQuantityInput(String(defaultQty));
      setPendingConfirm(null);
      setValidationError(null);
      setAiExplanation(null);
      setAiError(null);
      setAiDisclaimer(null);
    }
  }, [phase, scenario.id, entryPrice, virtualCash]);

  useEffect(() => {
    if (phase === 'revealed') {
      setRevealSellQty(heldShares > 0 ? String(heldShares) : '1');
      setRevealSellConfirmOpen(false);
      setRevealSellError(null);
    }
  }, [phase, heldShares]);

  const fetchAiExplanation = async (result: RoundResult) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const blindCandles = scenario.candles.slice(0, entryCandleIndex);
      const revealCandles = scenario.candles.slice(entryCandleIndex);
      const firstBlind = blindCandles[0];
      const lastBlind = blindCandles[blindCandles.length - 1];
      const blindSummary = firstBlind && lastBlind
        ? `${blindCandles.length} candles from ${scenario.currencySymbol}${firstBlind.open.toFixed(2)} to ${scenario.currencySymbol}${lastBlind.close.toFixed(2)}, latest volume ${formatVolume(lastBlind.volume)}`
        : '';
      const revealHigh = revealCandles.length
        ? Math.max(...revealCandles.map((c) => c.high))
        : result.exitPrice;
      const revealLow = revealCandles.length
        ? Math.min(...revealCandles.map((c) => c.low))
        : result.exitPrice;
      const revealSummary = `${revealCandles.length} sessions after entry: high ${scenario.currencySymbol}${revealHigh.toFixed(2)}, low ${scenario.currencySymbol}${revealLow.toFixed(2)}, exit close ${scenario.currencySymbol}${result.exitPrice.toFixed(2)}`;

      const res = await fetch('/api/blind-time-machine/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: scenario.companyName,
          ticker: scenario.ticker,
          historicalPeriod: scenario.historicalPeriod,
          decision: result.decision,
          currencySymbol: scenario.currencySymbol,
          entryPrice: result.entryPrice,
          exitPrice: result.exitPrice,
          quantity: result.quantity ?? 0,
          marketReturnPercent: result.marketReturnPercent,
          pnlAmount: result.pnlAmount,
          chartClue: scenario.chartClue,
          whatHappened: scenario.whatHappened,
          lessonTitle: scenario.lessonTitle,
          blindSummary,
          revealSummary,
        }),
      });
      const data = (await res.json()) as {
        explanation?: string;
        disclaimer?: string;
        error?: string;
      };
      if (!res.ok) {
        setAiError(
          data.error || 'Unable to generate AI chart pattern explanation right now.'
        );
        return;
      }
      setAiExplanation(data.explanation ?? null);
      setAiDisclaimer(data.disclaimer ?? null);
    } catch {
      setAiError('Network error while contacting the AI Chart Educator.');
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (phase === 'revealed' && completedResult) {
      void fetchAiExplanation(completedResult);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, completedResult?.id]);

  const priceReturnRatio = currentPrice / Math.max(0.01, entryPrice) - 1;
  const priceMovePct = priceReturnRatio * 100;

  const liveValidation = useMemo(
    () =>
      validateBlindTradeInput({
        decision: selectedAction,
        rawQuantity: quantityInput,
        entryPrice,
        virtualCash,
        heldShares,
      }),
    [selectedAction, quantityInput, entryPrice, virtualCash, heldShares]
  );

  const handleSelectAction = (action: TradeDecision) => {
    setSelectedAction(action);
    setPendingConfirm(null);
    if (action === 'SELL') {
      if (heldShares <= 0) {
        setValidationError(
          'You do not own any virtual shares in this stock yet. Choose BUY to build a position first, or SKIP to stay in cash.'
        );
        return;
      }
      const currentNum = Number(quantityInput);
      if (!Number.isFinite(currentNum) || currentNum <= 0 || currentNum > heldShares) {
        setQuantityInput(String(heldShares));
      }
    } else if (action === 'BUY') {
      const currentNum = Number(quantityInput);
      if ((!Number.isFinite(currentNum) || currentNum <= 0) && maxBuyShares > 0) {
        setQuantityInput(
          String(Math.max(1, Math.min(maxBuyShares, Math.floor((virtualCash * 0.25) / entryPrice))))
        );
      }
    }
    setValidationError(null);
  };

  const handlePrepareTrade = (choice: TradeDecision) => {
    setSelectedAction(choice);
    const check = validateBlindTradeInput({
      decision: choice,
      rawQuantity: quantityInput,
      entryPrice,
      virtualCash,
      heldShares,
    });
    if (!check.valid) {
      setValidationError(check.error);
      setPendingConfirm(null);
      return;
    }
    setValidationError(null);
    setPendingConfirm({ choice, quantity: check.normalizedQty });
  };

  const handleQuickPct = (pct: 25 | 50 | 100) => {
    setPendingConfirm(null);
    setValidationError(null);
    if (selectedAction === 'BUY') {
      if (maxBuyShares <= 0) {
        setQuantityInput('1');
        return;
      }
      const targetQty =
        pct === 100
          ? maxBuyShares
          : Math.max(1, Math.min(maxBuyShares, Math.floor((maxBuyShares * pct) / 100)));
      setQuantityInput(String(targetQty));
    } else if (selectedAction === 'SELL') {
      if (heldShares <= 0) {
        setValidationError(
          'You do not own any virtual shares in this stock yet. Choose BUY first before choosing SELL.'
        );
        return;
      }
      const targetQty =
        pct === 100
          ? heldShares
          : Math.max(1, Math.min(heldShares, Math.floor((heldShares * pct) / 100)));
      setQuantityInput(String(targetQty));
    }
  };

  if (phase === 'analyzing') {
    const fiftyCandleStart = scenario.candles[0].open;
    const fiftyCandlePct =
      ((entryPrice - fiftyCandleStart) / fiftyCandleStart) * 100;

    const previewQty = Number(quantityInput);
    const validPreviewQty =
      Number.isInteger(previewQty) && previewQty > 0 ? previewQty : 0;
    const previewValue = roundCurrency(validPreviewQty * entryPrice);
    const previewSellPnl =
      selectedAction === 'SELL' && heldShares > 0 && validPreviewQty > 0
        ? roundCurrency((entryPrice - avgBuyPrice) * validPreviewQty)
        : 0;

    return (
      <div className="flex flex-col justify-between h-full bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6">
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
              <span>Blind Historical Setup</span>
              <span className="font-mono tabular-nums text-[#6EA3A7]">
                Identity Locked
              </span>
            </div>
            <h2 className="text-xl font-semibold text-slate-100 tracking-tight text-balance">
              Evaluate the trend before fast-forwarding 20 sessions
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1.5 leading-relaxed">
              {entryCandleIndex === 1
                ? 'Study the entry candle and OHLCV levels. Choose BUY, SELL (if holding), or SKIP.'
                : `Study the ${entryCandleIndex} candles, volume behavior, and 20 EMA. Choose BUY, SELL (if holding), or SKIP.`}
            </p>
          </div>

          {/* Blind Price & Account Metrics Grid */}
          <div className="grid grid-cols-2 gap-3.5 py-3.5 border-y border-slate-800/80">
            <div>
              <div className="text-xs text-slate-400">
                Entry Close (T{entryCandleIndex})
              </div>
              <div className="text-base sm:text-lg font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
                {formatPrice(entryPrice, scenario.currencySymbol)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">
                {entryCandleIndex === 1
                  ? 'Entry Session Move'
                  : `${entryCandleIndex}-Session Trend`}
              </div>
              <div
                className={`text-base sm:text-lg font-mono font-semibold tabular-nums mt-0.5 ${
                  fiftyCandlePct >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                }`}
              >
                {fiftyCandlePct >= 0 ? '▲' : '▼'}{' '}
                {formatSignedPercent(fiftyCandlePct)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Available Virtual Cash</div>
              <div className="text-sm font-mono font-semibold text-[#7BB1B4] tabular-nums mt-0.5">
                {formatINR(virtualCash, true)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Current Asset Holding</div>
              <div className="text-sm font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
                {heldShares > 0
                  ? `${heldShares} sh @ ${formatPrice(avgBuyPrice, scenario.currencySymbol)}`
                  : '0 shares owned'}
              </div>
            </div>
          </div>

          {/* Decision Mode Selector (BUY / SELL / SKIP) */}
          <div className="space-y-2">
            <div className="text-xs text-slate-300 font-medium">
              Select Virtual Decision
            </div>
            <div className="grid grid-cols-3 gap-2 p-1 bg-[#0F141C] border border-slate-800/90 rounded-lg">
              <button
                type="button"
                onClick={() => handleSelectAction('BUY')}
                className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  selectedAction === 'BUY'
                    ? 'bg-[#2C6B52] text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                <span>BUY</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectAction('SELL')}
                className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  selectedAction === 'SELL'
                    ? 'bg-[#8A424B] text-slate-100'
                    : heldShares > 0
                      ? 'text-[#D68B92] hover:text-[#DFA0A5]'
                      : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                <span>SELL</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectAction('SKIP')}
                className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  selectedAction === 'SKIP'
                    ? 'bg-slate-700 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>SKIP</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              {selectedAction === 'BUY'
                ? 'Predict price rises over the next 20 sessions using virtual cash.'
                : selectedAction === 'SELL'
                  ? heldShares > 0
                    ? `Exit ${heldShares} owned virtual ${heldShares === 1 ? 'share' : 'shares'} before a potential drop or to lock profits.`
                    : 'Requires an existing virtual holding in this asset (0 shares currently owned).'
                  : 'Stay in virtual cash with ₹0 risk and inspect what BUY or SELL would have done.'}
            </p>
          </div>

          {/* Quantity Input (for BUY / SELL) */}
          {selectedAction !== 'SKIP' && (
            <div className="space-y-2.5 bg-[#0F141C] border border-slate-800/80 rounded-lg p-3.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="blind-share-qty"
                  className="text-slate-300 font-medium"
                >
                  Virtual Share Quantity
                </label>
                <span className="font-mono tabular-nums text-slate-400">
                  {selectedAction === 'BUY'
                    ? `Max buy: ${maxBuyShares} sh`
                    : `Owned: ${heldShares} sh`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="blind-share-qty"
                  type="number"
                  min={1}
                  step={1}
                  value={quantityInput}
                  onChange={(e) => {
                    setQuantityInput(e.target.value);
                    setPendingConfirm(null);
                    setValidationError(null);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#161E2A] border border-slate-700 text-sm font-mono text-slate-100 tabular-nums focus:outline-none focus:border-[#538F94]"
                  placeholder="Enter shares"
                />
                {([25, 50, 100] as const).map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => handleQuickPct(pct)}
                    className="px-2.5 py-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono text-slate-200 whitespace-nowrap cursor-pointer"
                  >
                    {pct === 100 ? 'MAX' : `${pct}%`}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-800/70">
                <span className="text-slate-400">
                  {selectedAction === 'BUY' ? 'Estimated Cost' : 'Sale Proceeds'}
                </span>
                <span className="font-mono tabular-nums text-slate-100 font-medium">
                  {formatINR(previewValue, true)}
                </span>
              </div>

              {selectedAction === 'SELL' && heldShares > 0 && validPreviewQty > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Realised P&L at Exit</span>
                  <span
                    className={`font-mono tabular-nums font-medium ${
                      previewSellPnl >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                    }`}
                  >
                    {formatSignedINR(previewSellPnl)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Inline Validation Message */}
          {(validationError || (!liveValidation.valid && selectedAction === 'SELL' && heldShares === 0)) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-lg bg-[#291B1F]/90 border border-[#4A2B31] text-xs text-[#DFA0A5] leading-relaxed"
            >
              <AlertTriangle className="w-4 h-4 text-[#CC7B82] shrink-0 mt-0.5" />
              <span>{validationError || liveValidation.error}</span>
            </div>
          )}

          {/* Pre-Trade Confirmation Step */}
          {pendingConfirm && (
            <div className="p-3.5 rounded-lg bg-[#192B32]/85 border border-[#2E555E] space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#7BB1B4]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Confirm Virtual {pendingConfirm.choice} Decision
                </span>
              </div>
              <div className="text-xs text-slate-300 space-y-1 font-mono">
                {pendingConfirm.choice === 'SKIP' ? (
                  <p className="font-sans text-slate-300">
                    Stay in cash with no shares bought or sold, then reveal the next 20 historical sessions.
                  </p>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Action & Qty:</span>
                      <span>
                        {pendingConfirm.choice} {pendingConfirm.quantity}{' '}
                        {pendingConfirm.quantity === 1 ? 'share' : 'shares'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Execution Price:</span>
                      <span>{formatPrice(entryPrice, scenario.currencySymbol)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">
                        {pendingConfirm.choice === 'BUY' ? 'Cash Debited:' : 'Cash Credited:'}
                      </span>
                      <span>
                        {formatINR(roundCurrency(pendingConfirm.quantity * entryPrice), true)}
                      </span>
                    </div>
                  </>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const { choice, quantity } = pendingConfirm;
                    setPendingConfirm(null);
                    onConfirmDecision(choice, quantity);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors ${
                    pendingConfirm.choice === 'BUY'
                      ? 'bg-[#2C6B52] hover:bg-[#357D60]'
                      : pendingConfirm.choice === 'SELL'
                        ? 'bg-[#8A424B] hover:bg-[#9D4C56]'
                        : 'bg-[#2B6E73] hover:bg-[#348086] text-slate-100'
                  }`}
                >
                  Confirm & Reveal
                </button>
                <button
                  type="button"
                  onClick={() => setPendingConfirm(null)}
                  className="py-2 px-3 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Primary Action Buttons */}
        <div className="space-y-2.5 pt-5 mt-5 border-t border-slate-800/80">
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handlePrepareTrade('BUY')}
              className="flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2.5 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] active:scale-[0.99] text-slate-100 font-semibold text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A8869]"
            >
              <TrendingUp className="w-4 h-4 shrink-0" />
              <span>Buy</span>
            </button>
            <button
              type="button"
              onClick={() => handlePrepareTrade('SELL')}
              className={`flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2.5 rounded-lg active:scale-[0.99] font-semibold text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8E4E56] ${
                heldShares > 0
                  ? 'bg-[#8A424B] hover:bg-[#9D4C56] text-slate-100'
                  : 'bg-[#291B1F] hover:bg-[#362126] text-[#DFA0A5] border border-[#4A2B31]'
              }`}
            >
              <TrendingDown className="w-4 h-4 shrink-0" />
              <span>Sell</span>
            </button>
            <button
              type="button"
              onClick={() => handlePrepareTrade('SKIP')}
              className="flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 active:scale-[0.99] text-slate-100 border border-slate-700 font-semibold text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E888E]"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Skip</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500 text-center leading-relaxed">
            Virtual money only · Confirmation required before trade execution
          </p>
          {onAskAiTutor && (
            <button
              type="button"
              onClick={() =>
                onAskAiTutor(
                  'Analyse the visible chart structure and risk clues here without revealing the hidden stock identity.'
                )
              }
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-[#7BB1B4] cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5 shrink-0" />
              <span>Ask Central AI Tutor (Identity Locked)</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'revealing') {
    const liveBuyPnl =
      decision === 'BUY'
        ? roundCurrency((currentPrice - entryPrice) * activeQuantity)
        : 0;
    const liveSellAvoidedOrMissed =
      decision === 'SELL'
        ? roundCurrency((entryPrice - currentPrice) * activeQuantity)
        : 0;

    return (
      <div className="flex flex-col justify-between h-full bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between text-xs text-[#6EA3A7]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Clock className="w-3.5 h-3.5" />
              Time Machine Active
            </span>
            <span className="font-mono tabular-nums">
              Session +{revealedSteps} / 20
            </span>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-slate-100">
              {decision === 'BUY'
                ? `Bought ${activeQuantity} Virtual ${activeQuantity === 1 ? 'Share' : 'Shares'}`
                : decision === 'SELL'
                  ? `Sold ${activeQuantity} Virtual ${activeQuantity === 1 ? 'Share' : 'Shares'}`
                  : 'Staying in Cash (Skipped)'}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Tracking live historical price action across the next 20 trading sessions.
            </p>
          </div>

          <div className="space-y-4 py-5 border-y border-slate-800/80">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-400">Current Price</span>
              <span className="text-lg font-mono font-semibold text-slate-100 tabular-nums">
                {formatPrice(currentPrice, scenario.currencySymbol)}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-400">20-Candle Move</span>
              <span
                className={`text-lg font-mono font-semibold tabular-nums ${
                  priceMovePct >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                }`}
              >
                {priceMovePct >= 0 ? '▲' : '▼'}{' '}
                {formatSignedPercent(priceMovePct)}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-400">
                {decision === 'BUY'
                  ? 'Position P&L'
                  : decision === 'SELL'
                    ? 'Post-Exit Impact'
                    : 'Cash Impact'}
              </span>
              <span
                className={`text-xl font-mono font-bold tabular-nums ${
                  decision === 'SKIP'
                    ? 'text-slate-300'
                    : decision === 'BUY'
                      ? liveBuyPnl >= 0
                        ? 'text-[#68AD87]'
                        : 'text-[#CC7B82]'
                      : liveSellAvoidedOrMissed >= 0
                        ? 'text-[#68AD87]'
                        : 'text-[#C89F5D]'
                }`}
              >
                {decision === 'BUY'
                  ? formatSignedINR(liveBuyPnl)
                  : decision === 'SELL'
                    ? formatSignedINR(liveSellAvoidedOrMissed)
                    : '₹0'}
              </span>
            </div>
          </div>

          {/* SVG Progress Bar (no inline CSS styles) */}
          <div className="space-y-2">
            <svg
              viewBox="0 0 200 6"
              className="w-full h-1.5 rounded-full overflow-hidden bg-slate-800"
              role="progressbar"
              aria-valuenow={revealedSteps}
              aria-valuemin={0}
              aria-valuemax={20}
            >
              <rect
                x={0}
                y={0}
                width={Math.min(200, Math.max(0, (revealedSteps / 20) * 200))}
                height={6}
                rx={3}
                fill="#6FAEB0"
              />
            </svg>
            <div className="text-xs text-slate-500">
              Company identity, P&L breakdown, and AI chart analysis unlock at Session 20.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onSkipAnimation}
          className="mt-6 flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
        >
          <FastForward className="w-4 h-4 shrink-0" />
          <span>Reveal All 20 Candles</span>
        </button>
      </div>
    );
  }

  // Revealed state
  const result = completedResult;
  const qty = result?.quantity ?? activeQuantity;
  const wasGoodCall = result?.wasGoodCall ?? false;
  const pnlDisplay = result?.pnlAmount ?? 0;
  const handleRevealSellConfirm = () => {
    const check = validateBlindTradeInput({
      decision: 'SELL',
      rawQuantity: revealSellQty,
      entryPrice: currentPrice,
      virtualCash,
      heldShares,
    });
    if (!check.valid) {
      setRevealSellError(check.error);
      return;
    }
    setRevealSellError(null);
    setRevealSellConfirmOpen(false);
    onSellHeldAtReveal(check.normalizedQty);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="flex flex-col justify-between h-full bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6"
    >
      <div className="space-y-4">
        {/* Identity Reveal Header */}
        <div className="pb-3.5 border-b border-slate-800/80">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6EA3A7] font-mono">
            <span>{scenario.ticker}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>{scenario.exchange}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="text-slate-300">{scenario.historicalPeriod}</span>
          </div>
          <h2 className="text-xl font-semibold text-slate-100 mt-1 text-balance">
            {scenario.companyName}
          </h2>
          <div className="text-xs text-slate-400 mt-0.5">
            {scenario.sector} · {scenario.decisionDateLabel}
          </div>
        </div>

        {/* Trade Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 pb-3.5 border-b border-slate-800/80 text-xs">
          <div>
            <div className="text-slate-400">Your Decision</div>
            <div className="flex items-center gap-1.5 mt-0.5">
              {wasGoodCall ? (
                <TrendingUp className="w-3.5 h-3.5 text-[#68AD87] shrink-0" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 text-[#CC7B82] shrink-0" />
              )}
              <span
                className={`text-sm font-mono font-semibold ${
                  decision === 'BUY'
                    ? 'text-[#68AD87]'
                    : decision === 'SELL'
                      ? 'text-[#CC7B82]'
                      : 'text-slate-200'
                }`}
              >
                {decision}
                {qty > 0 ? ` · ${qty} sh` : ''}
              </span>
            </div>
          </div>

          <div>
            <div className="text-slate-400">20-Session Return</div>
            <div
              className={`text-sm font-mono font-semibold tabular-nums mt-0.5 ${
                priceMovePct >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
              }`}
            >
              {priceMovePct >= 0 ? '▲' : '▼'}{' '}
              {formatSignedPercent(priceMovePct)}
            </div>
          </div>

          <div>
            <div className="text-slate-400">Entry → Exit Price</div>
            <div className="font-mono text-slate-200 tabular-nums mt-0.5">
              {formatPrice(entryPrice, scenario.currencySymbol)} →{' '}
              {formatPrice(result?.exitPrice ?? currentPrice, scenario.currencySymbol)}
            </div>
          </div>

          <div>
            <div className="text-slate-400">
              {decision === 'SELL' ? 'Realised P&L' : 'Virtual P&L'}
            </div>
            <div
              className={`text-sm font-mono font-semibold tabular-nums mt-0.5 ${
                pnlDisplay > 0
                  ? 'text-[#68AD87]'
                  : pnlDisplay < 0
                    ? 'text-[#CC7B82]'
                    : 'text-slate-300'
              }`}
            >
              {decision === 'SKIP' ? '₹0 (Cash)' : formatSignedINR(pnlDisplay)}
            </div>
          </div>
        </div>

        {/* Appropriateness Evaluation */}
        {result?.evaluationSummary && (
          <div
            className={`p-3 rounded-lg border text-xs leading-relaxed ${
              wasGoodCall
                ? 'bg-[#172B23]/80 border-[#264739] text-[#B2D5C0]'
                : 'bg-[#262016]/80 border-[#473B26] text-[#E8D2A7]'
            }`}
          >
            {result.evaluationSummary}
          </div>
        )}

        {/* SKIP Hypothetical Breakdown */}
        {decision === 'SKIP' && result?.skipHypothetical && (
          <div className="p-3.5 rounded-lg bg-[#0F141C] border border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#7BB1B4]">
                What Would Have Happened (Hypothetical Only)
              </span>
              <span className="font-mono text-slate-400">Cash Unchanged</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              {result.skipHypothetical.summaryText}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-800/80 font-mono tabular-nums">
              <div>
                <div className="text-[11px] text-slate-400">
                  Hypothetical BUY ({result.skipHypothetical.hypotheticalBuyShares} sh)
                </div>
                <div
                  className={
                    result.skipHypothetical.hypotheticalBuyPnl >= 0
                      ? 'text-[#68AD87] font-semibold'
                      : 'text-[#CC7B82] font-semibold'
                  }
                >
                  {formatSignedINR(result.skipHypothetical.hypotheticalBuyPnl)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">
                  Hypothetical SELL ({result.skipHypothetical.hypotheticalSellShares} sh)
                </div>
                <div
                  className={
                    result.skipHypothetical.hypotheticalSellImpact >= 0
                      ? 'text-[#68AD87] font-semibold'
                      : 'text-[#C89F5D] font-semibold'
                  }
                >
                  {result.skipHypothetical.hypotheticalSellImpact >= 0
                    ? `Saved ${formatINR(result.skipHypothetical.hypotheticalSellImpact)}`
                    : `Left ${formatINR(Math.abs(result.skipHypothetical.hypotheticalSellImpact))}`}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Open Holding Management if shares remain owned */}
        {heldShares > 0 && (
          <div className="p-3.5 rounded-lg bg-[#0F141C] border border-[#244047] space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-100">
                Open Virtual Holding: {heldShares} shares
              </span>
              <span className="font-mono text-[#7BB1B4] tabular-nums">
                Avg {formatPrice(avgBuyPrice, scenario.currencySymbol)}
              </span>
            </div>

            {!revealSellConfirmOpen ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={heldShares}
                  step={1}
                  value={revealSellQty}
                  onChange={(e) => {
                    setRevealSellQty(e.target.value);
                    setRevealSellError(null);
                  }}
                  aria-label="Shares to sell at revealed exit price"
                  className="w-20 px-2.5 py-1.5 rounded-md bg-[#161E2A] border border-slate-700 text-xs font-mono text-slate-100 tabular-nums focus:outline-none focus:border-[#538F94]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const check = validateBlindTradeInput({
                      decision: 'SELL',
                      rawQuantity: revealSellQty,
                      entryPrice: currentPrice,
                      virtualCash,
                      heldShares,
                    });
                    if (!check.valid) {
                      setRevealSellError(check.error);
                      return;
                    }
                    setRevealSellError(null);
                    setRevealSellConfirmOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-md bg-[#8A424B] hover:bg-[#9D4C56] text-slate-100 font-semibold cursor-pointer whitespace-nowrap"
                >
                  Sell @ {formatPrice(currentPrice, scenario.currencySymbol)}
                </button>
                <button
                  type="button"
                  onClick={onRetradeCurrentAsset}
                  className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-[#7BB1B4] border border-slate-700 font-medium cursor-pointer whitespace-nowrap"
                >
                  Re-trade Holding
                </button>
              </div>
            ) : (
              <div className="space-y-2 p-2.5 rounded-md bg-[#291B1F]/85 border border-[#4A2B31]">
                <div className="text-[#E8B8BC]">
                  Confirm virtual SELL of {revealSellQty} shares at{' '}
                  {formatPrice(currentPrice, scenario.currencySymbol)}?
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleRevealSellConfirm}
                    className="px-3 py-1.5 rounded bg-[#8A424B] hover:bg-[#9D4C56] text-slate-100 font-semibold cursor-pointer"
                  >
                    Confirm Sell
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevealSellConfirmOpen(false)}
                    className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {revealSellError && (
              <div className="text-[#D68B92] text-[11px]">{revealSellError}</div>
            )}
          </div>
        )}

        {/* AI Chart Pattern Explanation */}
        <div className="p-3.5 rounded-lg bg-[#0F141C] border border-slate-800/90 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#7BB1B4]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>AI Chart Pattern Explanation</span>
            </span>
            {result && !aiLoading && (
              <button
                type="button"
                onClick={() => void fetchAiExplanation(result)}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-[#96C2C4] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refresh</span>
              </button>
            )}
          </div>
          {aiLoading ? (
            <p className="text-slate-400">
              Analyzing candlestick structure and volume signals...
            </p>
          ) : aiExplanation ? (
            <div className="space-y-1.5">
              <p className="text-slate-200 whitespace-pre-line leading-relaxed">
                {aiExplanation}
              </p>
              {aiDisclaimer && (
                <p className="text-[11px] text-slate-500">{aiDisclaimer}</p>
              )}
            </div>
          ) : aiError ? (
            <p className="text-[#C89F5D] leading-relaxed">{aiError}</p>
          ) : null}
        </div>

        {/* Educational Breakdown */}
        <div className="space-y-3 text-sm leading-relaxed">
          <div>
            <h3 className="text-xs font-semibold text-slate-300 tracking-wide mb-1">
              What Happened
            </h3>
            <p className="text-slate-300 text-[13px]">{scenario.whatHappened}</p>
            <p className="text-xs text-slate-400 mt-1">
              Chart clue at T{entryCandleIndex}: {scenario.chartClue}
            </p>
          </div>

          <div className="pt-2.5 border-t border-slate-800/70">
            <h3 className="text-xs font-semibold text-slate-300 tracking-wide mb-1.5">
              Key Drivers Behind the Move
            </h3>
            <ul className="space-y-1 text-slate-400 text-xs">
              {scenario.possibleReasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    className="text-[#6EA3A7] font-mono text-[11px] mt-0.5 shrink-0"
                    aria-hidden="true"
                  >
                    0{idx + 1}.
                  </span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2.5 border-t border-slate-800/70">
            <h3 className="text-xs font-semibold text-[#C89F5D] tracking-wide mb-1">
              Lesson Learned · {scenario.lessonTitle}
            </h3>
            <p className="text-slate-200 text-xs leading-relaxed">
              {scenario.lessonLearned}
            </p>
          </div>
        </div>
      </div>

      {/* Next Round Button */}
      <div className="pt-5 mt-5 border-t border-slate-800/80 space-y-2.5">
        {onAskAiTutor && (
          <button
            type="button"
            onClick={() =>
              onAskAiTutor(
                'Review my Blind Time Machine decisions and explain why this historical setup moved this way.'
              )
            }
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-[#7BB1B4] font-medium text-xs cursor-pointer"
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span>Discuss This Result with Central AI Tutor</span>
          </button>
        )}
        <button
          type="button"
          onClick={onNextRound}
          className="w-full flex items-center justify-center gap-2 min-h-[46px] px-4 py-3 rounded-lg bg-[#2B6E73] hover:bg-[#348086] active:scale-[0.99] text-slate-100 font-semibold text-sm transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E888E]"
        >
          <span>{isLastRound ? 'View Final Report' : 'Next Round'}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </motion.div>
  );
};
