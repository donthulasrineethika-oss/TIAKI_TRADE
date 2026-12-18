import {
  BlindHolding,
  RoundResult,
  SkipHypotheticalOutcome,
  StockScenario,
  TradeDecision,
} from '../types/game';

export interface BlindTradeValidationResult {
  valid: boolean;
  error: string | null;
  normalizedQty: number;
  orderValue: number;
  maxBuyQty: number;
  heldShares: number;
}

export interface BlindTradeExecutionResult {
  nextCash: number;
  nextHoldings: BlindHolding[];
  roundResult: RoundResult;
  updatedHolding: BlindHolding | null;
}

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function getHoldingForScenario(
  holdings: BlindHolding[],
  scenarioId: string
): BlindHolding | null {
  return holdings.find((h) => h.scenarioId === scenarioId && h.shares > 0) ?? null;
}

export function computeHoldingsMarketValue(holdings: BlindHolding[]): number {
  return roundCurrency(
    holdings.reduce((sum, h) => sum + h.shares * h.lastKnownPrice, 0)
  );
}

export function computeTotalUnrealisedPnl(holdings: BlindHolding[]): number {
  return roundCurrency(
    holdings.reduce(
      (sum, h) => sum + (h.lastKnownPrice - h.avgBuyPrice) * h.shares,
      0
    )
  );
}

export function computeMaxAffordableShares(
  virtualCash: number,
  price: number
): number {
  if (!Number.isFinite(virtualCash) || !Number.isFinite(price) || price <= 0) {
    return 0;
  }
  return Math.max(0, Math.floor(virtualCash / price));
}

export function validateBlindTradeInput(params: {
  decision: TradeDecision;
  rawQuantity: string | number;
  entryPrice: number;
  virtualCash: number;
  heldShares: number;
}): BlindTradeValidationResult {
  const { decision, rawQuantity, entryPrice, virtualCash, heldShares } = params;
  const maxBuyQty = computeMaxAffordableShares(virtualCash, entryPrice);

  if (decision === 'SKIP') {
    return {
      valid: true,
      error: null,
      normalizedQty: 0,
      orderValue: 0,
      maxBuyQty,
      heldShares,
    };
  }

  if (!Number.isFinite(entryPrice) || entryPrice <= 0) {
    return {
      valid: false,
      error: 'Unable to determine a valid reference share price for this chart.',
      normalizedQty: 0,
      orderValue: 0,
      maxBuyQty,
      heldShares,
    };
  }

  if (decision === 'SELL' && heldShares <= 0) {
    return {
      valid: false,
      error:
        'You do not own any virtual shares in this stock yet. Choose BUY to build a position first, or SKIP to stay in cash.',
      normalizedQty: 0,
      orderValue: 0,
      maxBuyQty,
      heldShares,
    };
  }

  const parsed =
    typeof rawQuantity === 'number'
      ? rawQuantity
      : Number(String(rawQuantity).trim());

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return {
      valid: false,
      error: 'Enter a positive whole number of shares (minimum 1 share).',
      normalizedQty: 0,
      orderValue: 0,
      maxBuyQty,
      heldShares,
    };
  }

  if (!Number.isInteger(parsed)) {
    return {
      valid: false,
      error: 'Fractional shares are not supported. Enter a whole number of shares.',
      normalizedQty: 0,
      orderValue: 0,
      maxBuyQty,
      heldShares,
    };
  }

  const orderValue = roundCurrency(parsed * entryPrice);

  if (decision === 'BUY') {
    if (maxBuyQty <= 0) {
      return {
        valid: false,
        error: `Insufficient virtual cash (₹${virtualCash.toLocaleString('en-IN')}) to buy even 1 share at ${entryPrice.toFixed(2)}. Choose SKIP or free up cash by selling an existing holding.`,
        normalizedQty: parsed,
        orderValue,
        maxBuyQty,
        heldShares,
      };
    }
    if (orderValue > virtualCash + 0.001) {
      return {
        valid: false,
        error: `Insufficient virtual cash. ${parsed} shares cost ₹${orderValue.toLocaleString('en-IN')}, exceeding your available cash of ₹${virtualCash.toLocaleString('en-IN')} (max ${maxBuyQty} shares).`,
        normalizedQty: parsed,
        orderValue,
        maxBuyQty,
        heldShares,
      };
    }
  }

  if (decision === 'SELL' && parsed > heldShares) {
    return {
      valid: false,
      error: `Cannot sell ${parsed} shares — you only own ${heldShares} virtual ${heldShares === 1 ? 'share' : 'shares'} in this stock.`,
      normalizedQty: parsed,
      orderValue,
      maxBuyQty,
      heldShares,
    };
  }

  return {
    valid: true,
    error: null,
    normalizedQty: parsed,
    orderValue,
    maxBuyQty,
    heldShares,
  };
}

export function buildSkipHypothetical(params: {
  virtualCash: number;
  entryPrice: number;
  exitPrice: number;
  heldShares: number;
  avgBuyPrice: number;
  currencySymbol: string;
}): SkipHypotheticalOutcome {
  const {
    virtualCash,
    entryPrice,
    exitPrice,
    heldShares,
    avgBuyPrice,
    currencySymbol,
  } = params;

  const returnRatio = (exitPrice - entryPrice) / Math.max(0.01, entryPrice);
  const marketPct = roundCurrency(returnRatio * 100);

  // Use a realistic 25%-of-cash hypothetical position (min 1 share if affordable)
  const targetCapital = virtualCash * 0.25;
  const maxBuy = computeMaxAffordableShares(virtualCash, entryPrice);
  const hypotheticalBuyShares =
    maxBuy <= 0
      ? 0
      : Math.min(maxBuy, Math.max(1, Math.floor(targetCapital / entryPrice)));
  const hypotheticalBuyCost = roundCurrency(hypotheticalBuyShares * entryPrice);
  const hypotheticalBuyPnl = roundCurrency(
    (exitPrice - entryPrice) * hypotheticalBuyShares
  );

  // For hypothetical SELL: use owned shares if held, otherwise show benchmark 10-share exit/downside impact
  const hadExistingHolding = heldShares > 0;
  const hypotheticalSellShares = hadExistingHolding ? heldShares : 10;
  const hypotheticalSellImpact = roundCurrency(
    (entryPrice - exitPrice) * hypotheticalSellShares
  );
  const hypotheticalSellReturnPct = roundCurrency(-marketPct);

  const fmtPrice = (v: number) => `${currencySymbol}${v.toFixed(2)}`;
  const buyActionNote =
    hypotheticalBuyShares > 0
      ? `If you had BOUGHT ${hypotheticalBuyShares} shares at ${fmtPrice(entryPrice)} (virtual cost ₹${hypotheticalBuyCost.toLocaleString('en-IN')}), the move to ${fmtPrice(exitPrice)} would have generated ${hypotheticalBuyPnl >= 0 ? '+' : '-'}₹${Math.abs(hypotheticalBuyPnl).toLocaleString('en-IN')} (${marketPct >= 0 ? '+' : ''}${marketPct.toFixed(2)}%).`
      : `Available virtual cash was insufficient to buy 1 share at ${fmtPrice(entryPrice)}.`;

  const sellActionNote = hadExistingHolding
    ? `Because you held ${heldShares} shares (avg ${fmtPrice(avgBuyPrice)}), SELLING at ${fmtPrice(entryPrice)} would have ${hypotheticalSellImpact >= 0 ? `protected ₹${hypotheticalSellImpact.toLocaleString('en-IN')} from the subsequent drop` : `forgone ₹${Math.abs(hypotheticalSellImpact).toLocaleString('en-IN')} of further upside`} over the next 20 sessions.`
    : `Without an existing holding, SELL is blocked (short-selling is disabled). For comparison, exiting a hypothetical ${hypotheticalSellShares}-share position at ${fmtPrice(entryPrice)} would have ${marketPct < 0 ? `avoided a ${Math.abs(marketPct).toFixed(2)}% drop (₹${Math.abs(hypotheticalSellImpact).toLocaleString('en-IN')} protected)` : `missed a +${marketPct.toFixed(2)}% gain`}.`;

  return {
    hypotheticalBuyShares,
    hypotheticalBuyCost,
    hypotheticalBuyPnl,
    hypotheticalBuyReturnPct: marketPct,
    hypotheticalSellShares,
    hypotheticalSellImpact,
    hypotheticalSellReturnPct,
    hadExistingHolding,
    summaryText: `${buyActionNote} ${sellActionNote}`,
  };
}

export function executeBlindTrade(params: {
  scenario: StockScenario;
  decision: TradeDecision;
  quantity: number;
  entryPrice: number;
  exitPrice: number;
  virtualCash: number;
  holdings: BlindHolding[];
  roundNumber: number;
  nowIso?: string;
}): BlindTradeExecutionResult {
  const {
    scenario,
    decision,
    quantity,
    entryPrice,
    exitPrice,
    virtualCash,
    holdings,
    roundNumber,
    nowIso = new Date().toISOString(),
  } = params;

  const existing = getHoldingForScenario(holdings, scenario.id);
  const holdingSharesBefore = existing?.shares ?? 0;
  const avgBuyBefore = existing?.avgBuyPrice ?? 0;

  const validation = validateBlindTradeInput({
    decision,
    rawQuantity: quantity,
    entryPrice,
    virtualCash,
    heldShares: holdingSharesBefore,
  });

  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid virtual trade request.');
  }

  const returnRatio = (exitPrice - entryPrice) / Math.max(0.01, entryPrice);
  const marketReturnPercent = roundCurrency(returnRatio * 100);

  let nextCash = roundCurrency(virtualCash);
  let nextHoldings = holdings.map((h) => ({ ...h }));
  let investedAmount = 0;
  let realisedPnl = 0;
  let unrealisedPnlAtExit = 0;
  let pnlAmount = 0;
  let avgBuyAfter = avgBuyBefore;
  let holdingSharesAfter = holdingSharesBefore;
  let updatedHolding: BlindHolding | null = existing ? { ...existing } : null;
  let wasGoodCall = false;
  let evaluationSummary = '';
  let skipHypothetical: SkipHypotheticalOutcome | undefined;

  if (decision === 'BUY') {
    const qty = validation.normalizedQty;
    investedAmount = roundCurrency(qty * entryPrice);
    nextCash = roundCurrency(Math.max(0, nextCash - investedAmount));

    const prevCostBasis = holdingSharesBefore * avgBuyBefore;
    holdingSharesAfter = holdingSharesBefore + qty;
    avgBuyAfter = roundCurrency(
      (prevCostBasis + investedAmount) / holdingSharesAfter
    );

    unrealisedPnlAtExit = roundCurrency(
      (exitPrice - avgBuyAfter) * holdingSharesAfter
    );
    // Round impact across the 20 sessions for the newly bought shares
    pnlAmount = roundCurrency((exitPrice - entryPrice) * qty);

    updatedHolding = {
      scenarioId: scenario.id,
      companyName: scenario.companyName,
      ticker: scenario.ticker,
      currencySymbol: scenario.currencySymbol,
      shares: holdingSharesAfter,
      avgBuyPrice: avgBuyAfter,
      lastKnownPrice: exitPrice,
      updatedAt: nowIso,
    };

    const idx = nextHoldings.findIndex((h) => h.scenarioId === scenario.id);
    if (idx >= 0) {
      nextHoldings[idx] = updatedHolding;
    } else {
      nextHoldings.push(updatedHolding);
    }

    wasGoodCall = marketReturnPercent > 0;
    evaluationSummary = wasGoodCall
      ? `Appropriate BUY: You bought ${qty} virtual ${qty === 1 ? 'share' : 'shares'} at ${scenario.currencySymbol}${entryPrice.toFixed(2)} and the stock climbed ${marketReturnPercent.toFixed(2)}% to ${scenario.currencySymbol}${exitPrice.toFixed(2)}, creating ${pnlAmount >= 0 ? '+' : '-'}₹${Math.abs(pnlAmount).toLocaleString('en-IN')} on this trade.`
      : `Challenging BUY: After buying ${qty} ${qty === 1 ? 'share' : 'shares'} at ${scenario.currencySymbol}${entryPrice.toFixed(2)}, price moved ${marketReturnPercent.toFixed(2)}% to ${scenario.currencySymbol}${exitPrice.toFixed(2)}. Studying the chart clues helps avoid buying into weakness or overhead resistance.`;
  } else if (decision === 'SELL') {
    const qty = validation.normalizedQty;
    investedAmount = roundCurrency(qty * entryPrice);
    nextCash = roundCurrency(nextCash + investedAmount);

    realisedPnl = roundCurrency((entryPrice - avgBuyBefore) * qty);
    holdingSharesAfter = Math.max(0, holdingSharesBefore - qty);
    avgBuyAfter = holdingSharesAfter > 0 ? avgBuyBefore : 0;
    unrealisedPnlAtExit =
      holdingSharesAfter > 0
        ? roundCurrency((exitPrice - avgBuyAfter) * holdingSharesAfter)
        : 0;
    pnlAmount = realisedPnl;

    if (holdingSharesAfter > 0) {
      updatedHolding = {
        scenarioId: scenario.id,
        companyName: scenario.companyName,
        ticker: scenario.ticker,
        currencySymbol: scenario.currencySymbol,
        shares: holdingSharesAfter,
        avgBuyPrice: avgBuyAfter,
        lastKnownPrice: exitPrice,
        updatedAt: nowIso,
      };
      const idx = nextHoldings.findIndex((h) => h.scenarioId === scenario.id);
      if (idx >= 0) {
        nextHoldings[idx] = updatedHolding;
      }
    } else {
      updatedHolding = null;
      nextHoldings = nextHoldings.filter((h) => h.scenarioId !== scenario.id);
    }

    const avoidedDrop = marketReturnPercent < 0;
    wasGoodCall = avoidedDrop || realisedPnl > 0;
    const postMoveAmount = roundCurrency((exitPrice - entryPrice) * qty);
    evaluationSummary = avoidedDrop
      ? `Smart SELL Exit: Selling ${qty} ${qty === 1 ? 'share' : 'shares'} at ${scenario.currencySymbol}${entryPrice.toFixed(2)} realised ${realisedPnl >= 0 ? '+' : '-'}₹${Math.abs(realisedPnl).toLocaleString('en-IN')} and protected ₹${Math.abs(postMoveAmount).toLocaleString('en-IN')} before the ${Math.abs(marketReturnPercent).toFixed(2)}% decline.`
      : realisedPnl > 0
        ? `Profit-Taking SELL: You locked in +₹${realisedPnl.toLocaleString('en-IN')} realised gain on ${qty} ${qty === 1 ? 'share' : 'shares'} at ${scenario.currencySymbol}${entryPrice.toFixed(2)}, though the stock advanced another +${marketReturnPercent.toFixed(2)}% afterward.`
        : `Early SELL: Selling ${qty} ${qty === 1 ? 'share' : 'shares'} at ${scenario.currencySymbol}${entryPrice.toFixed(2)} realised ${realisedPnl >= 0 ? '+' : '-'}₹${Math.abs(realisedPnl).toLocaleString('en-IN')} right before price rallied +${marketReturnPercent.toFixed(2)}% to ${scenario.currencySymbol}${exitPrice.toFixed(2)}.`;
  } else {
    // SKIP: update lastKnownPrice if holding exists without altering cash/shares
    if (existing) {
      const idx = nextHoldings.findIndex((h) => h.scenarioId === scenario.id);
      if (idx >= 0) {
        nextHoldings[idx] = {
          ...nextHoldings[idx],
          lastKnownPrice: exitPrice,
          updatedAt: nowIso,
        };
        updatedHolding = nextHoldings[idx];
      }
      unrealisedPnlAtExit = roundCurrency(
        (exitPrice - existing.avgBuyPrice) * existing.shares
      );
    }

    skipHypothetical = buildSkipHypothetical({
      virtualCash,
      entryPrice,
      exitPrice,
      heldShares: holdingSharesBefore,
      avgBuyPrice: avgBuyBefore,
      currencySymbol: scenario.currencySymbol,
    });

    wasGoodCall = marketReturnPercent <= 0;
    evaluationSummary = wasGoodCall
      ? `Disciplined SKIP: Staying out preserved 100% of your virtual cash while the stock moved ${marketReturnPercent.toFixed(2)}% over the next 20 sessions.`
      : `Cautious SKIP: Your capital stayed safe with ₹0 loss, though skipping meant missing a +${marketReturnPercent.toFixed(2)}% upward move.`;
  }

  // Update any remaining holdings mark-to-market price for this scenario
  nextHoldings = nextHoldings.map((h) =>
    h.scenarioId === scenario.id
      ? { ...h, lastKnownPrice: exitPrice, updatedAt: nowIso }
      : h
  );

  const holdingsValueAfter = computeHoldingsMarketValue(nextHoldings);
  const netWorthAfter = roundCurrency(nextCash + holdingsValueAfter);
  const orderId = `BTM-${String(roundNumber).padStart(3, '0')}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  const approxPct =
    virtualCash > 0 && investedAmount > 0
      ? Math.round((investedAmount / virtualCash) * 100)
      : 25;
  const allocationPercent = approxPct >= 75 ? 100 : approxPct >= 38 ? 50 : 25;

  const roundResult: RoundResult = {
    id: `${scenario.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId,
    timestamp: nowIso,
    roundNumber,
    scenarioId: scenario.id,
    companyName: scenario.companyName,
    ticker: scenario.ticker,
    currencySymbol: scenario.currencySymbol,
    historicalPeriod: scenario.historicalPeriod,
    decision,
    allocationPercent,
    quantity: decision === 'SKIP' ? 0 : validation.normalizedQty,
    entryPrice,
    exitPrice,
    marketReturnPercent,
    investedAmount,
    pnlAmount,
    realisedPnl,
    unrealisedPnlAtExit,
    avgBuyPriceAfter: avgBuyAfter,
    holdingSharesBefore,
    holdingSharesAfter,
    virtualCashAfter: nextCash,
    holdingsValueAfter,
    netWorthAfter,
    portfolioAfter: netWorthAfter,
    wasGoodCall,
    evaluationSummary,
    skipHypothetical,
  };

  return {
    nextCash,
    nextHoldings,
    roundResult,
    updatedHolding,
  };
}

export function executeInstantHoldingSell(params: {
  scenario: StockScenario;
  quantity: number;
  executionPrice: number;
  virtualCash: number;
  holdings: BlindHolding[];
  roundNumber: number;
  nowIso?: string;
}): BlindTradeExecutionResult {
  // Reuses exact SELL accounting when selling a held position at the revealed exit price
  return executeBlindTrade({
    scenario: params.scenario,
    decision: 'SELL',
    quantity: params.quantity,
    entryPrice: params.executionPrice,
    exitPrice: params.executionPrice,
    virtualCash: params.virtualCash,
    holdings: params.holdings,
    roundNumber: params.roundNumber,
    nowIso: params.nowIso,
  });
}
