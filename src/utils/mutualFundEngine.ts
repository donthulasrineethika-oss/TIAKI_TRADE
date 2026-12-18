import {
  MfBroadCategory,
  MfPortfolioState,
  MutualFundScheme,
  VirtualMfHolding,
  VirtualMfTransaction,
} from '../types/mutualFunds';

export const INITIAL_MF_VIRTUAL_CASH = 100_000;

export function createInitialMfPortfolioState(): MfPortfolioState {
  return {
    cashBalance: INITIAL_MF_VIRTUAL_CASH,
    realisedPnl: 0,
    holdings: [],
    transactions: [],
    savedFundIds: ['mf-sahyadri-largecap', 'mf-indus-nifty50-index'],
    recentlyViewedIds: [],
    quizProgress: {
      completedActivityIds: [],
      quizScores: {},
    },
  };
}

export function roundUnits(units: number, precision = 3): number {
  const factor = Math.pow(10, precision);
  return Math.round(units * factor) / factor;
}

export function createMfTxId(): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `MF-TX-${Date.now().toString().slice(-6)}-${rand}`;
}

export interface MfTradeResult {
  ok: boolean;
  error?: string;
  nextState: MfPortfolioState;
  transaction?: VirtualMfTransaction;
}

export function executeVirtualMfPurchase(
  state: MfPortfolioState,
  fund: MutualFundScheme,
  requestedAmount: number
): MfTradeResult {
  if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
    return {
      ok: false,
      error: 'Enter a valid positive amount in ₹.',
      nextState: state,
    };
  }
  if (requestedAmount < fund.minimumInvestment) {
    return {
      ok: false,
      error: `Minimum simulated investment for ${fund.name} is ₹${fund.minimumInvestment.toLocaleString('en-IN')}.`,
      nextState: state,
    };
  }
  if (requestedAmount > state.cashBalance + 0.005) {
    return {
      ok: false,
      error: `Insufficient virtual mutual fund cash (available: ₹${state.cashBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}).`,
      nextState: state,
    };
  }

  const rawUnits = requestedAmount / fund.nav;
  const units = roundUnits(rawUnits, fund.unitPrecision);
  if (units <= 0) {
    return {
      ok: false,
      error: 'Amount is too small to allot minimum fractional units.',
      nextState: state,
    };
  }

  const settledAmount = Math.min(
    state.cashBalance,
    Number((units * fund.nav).toFixed(2))
  );
  const nextCash = Number(Math.max(0, state.cashBalance - settledAmount).toFixed(2));

  const existing = state.holdings.find((h) => h.fundId === fund.id);
  let nextHoldings: VirtualMfHolding[];
  if (existing) {
    const newTotalUnits = roundUnits(existing.units + units, fund.unitPrecision);
    const totalCost = existing.units * existing.avgBuyNav + units * fund.nav;
    const newAvgNav = Number((totalCost / Math.max(0.0001, newTotalUnits)).toFixed(4));
    nextHoldings = state.holdings.map((h) =>
      h.fundId === fund.id
        ? { ...h, units: newTotalUnits, avgBuyNav: newAvgNav }
        : h
    );
  } else {
    nextHoldings = [
      ...state.holdings,
      {
        fundId: fund.id,
        fundName: fund.name,
        amcName: fund.amcName,
        broadCategory: fund.broadCategory,
        planType: fund.planType,
        units,
        avgBuyNav: fund.nav,
      },
    ];
  }

  const tx: VirtualMfTransaction = {
    id: createMfTxId(),
    fundId: fund.id,
    fundName: fund.name,
    planType: fund.planType,
    side: 'PURCHASE',
    amount: settledAmount,
    nav: fund.nav,
    units,
    realisedPnl: null,
    cashAfter: nextCash,
    timestamp: new Date().toISOString(),
    dataNote: 'Simulated Educational MF Purchase',
  };

  return {
    ok: true,
    nextState: {
      ...state,
      cashBalance: nextCash,
      holdings: nextHoldings,
      transactions: [tx, ...state.transactions],
    },
    transaction: tx,
  };
}

export function executeVirtualMfRedemption(
  state: MfPortfolioState,
  fund: MutualFundScheme,
  requestedUnits: number
): MfTradeResult {
  const existing = state.holdings.find((h) => h.fundId === fund.id);
  if (!existing || existing.units <= 0) {
    return {
      ok: false,
      error: `You currently hold 0 units of ${fund.name}.`,
      nextState: state,
    };
  }
  if (!Number.isFinite(requestedUnits) || requestedUnits <= 0) {
    return {
      ok: false,
      error: 'Enter a positive unit count to redeem.',
      nextState: state,
    };
  }

  const units = roundUnits(requestedUnits, fund.unitPrecision);
  if (units <= 0) {
    return {
      ok: false,
      error: `Enter at least ${Math.pow(10, -fund.unitPrecision)} units.`,
      nextState: state,
    };
  }
  if (units > existing.units + 0.0005) {
    return {
      ok: false,
      error: `Cannot redeem ${units.toFixed(fund.unitPrecision)} units; you hold ${existing.units.toFixed(fund.unitPrecision)} units.`,
      nextState: state,
    };
  }

  const actualUnits = Math.min(existing.units, units);
  const proceeds = Number((actualUnits * fund.nav).toFixed(2));
  const costBasis = actualUnits * existing.avgBuyNav;
  const realisedPnl = Number((proceeds - costBasis).toFixed(2));
  const nextCash = Number((state.cashBalance + proceeds).toFixed(2));
  const nextRealised = Number((state.realisedPnl + realisedPnl).toFixed(2));

  const remainingUnits = roundUnits(
    Math.max(0, existing.units - actualUnits),
    fund.unitPrecision
  );

  const nextHoldings =
    remainingUnits > 0.0001
      ? state.holdings.map((h) =>
          h.fundId === fund.id ? { ...h, units: remainingUnits } : h
        )
      : state.holdings.filter((h) => h.fundId !== fund.id);

  const tx: VirtualMfTransaction = {
    id: createMfTxId(),
    fundId: fund.id,
    fundName: fund.name,
    planType: fund.planType,
    side: 'REDEMPTION',
    amount: proceeds,
    nav: fund.nav,
    units: actualUnits,
    realisedPnl,
    cashAfter: nextCash,
    timestamp: new Date().toISOString(),
    dataNote: 'Simulated Educational MF Redemption',
  };

  return {
    ok: true,
    nextState: {
      ...state,
      cashBalance: nextCash,
      realisedPnl: nextRealised,
      holdings: nextHoldings,
      transactions: [tx, ...state.transactions],
    },
    transaction: tx,
  };
}

export interface MfHoldingValuationRow {
  holding: VirtualMfHolding;
  fund: MutualFundScheme | undefined;
  currentNav: number;
  investedValue: number;
  currentValue: number;
  unrealisedPnl: number;
  unrealisedPct: number;
}

export interface MfCategoryAllocationRow {
  category: MfBroadCategory;
  currentValue: number;
  pct: number;
}

export function computeMfPortfolioValuation(
  state: MfPortfolioState,
  funds: MutualFundScheme[]
) {
  const fundMap = new Map(funds.map((f) => [f.id, f]));

  const holdingRows: MfHoldingValuationRow[] = state.holdings.map((h) => {
    const fund = fundMap.get(h.fundId);
    const currentNav = fund?.nav ?? h.avgBuyNav;
    const investedValue = h.units * h.avgBuyNav;
    const currentValue = h.units * currentNav;
    const unrealisedPnl = currentValue - investedValue;
    const unrealisedPct =
      investedValue > 0 ? (unrealisedPnl / investedValue) * 100 : 0;

    return {
      holding: h,
      fund,
      currentNav,
      investedValue,
      currentValue,
      unrealisedPnl,
      unrealisedPct,
    };
  });

  const investedValue = holdingRows.reduce(
    (sum, r) => sum + r.investedValue,
    0
  );
  const currentValue = holdingRows.reduce(
    (sum, r) => sum + r.currentValue,
    0
  );
  const totalUnits = holdingRows.reduce((sum, r) => sum + r.holding.units, 0);
  const totalUnrealisedPnl = currentValue - investedValue;
  const totalNetWorth = state.cashBalance + currentValue;

  const byCat = new Map<MfBroadCategory, number>();
  for (const r of holdingRows) {
    const prev = byCat.get(r.holding.broadCategory) ?? 0;
    byCat.set(r.holding.broadCategory, prev + r.currentValue);
  }

  const categoryAllocation: MfCategoryAllocationRow[] = Array.from(
    byCat.entries()
  )
    .map(([category, val]) => ({
      category,
      currentValue: val,
      pct: currentValue > 0 ? (val / currentValue) * 100 : 0,
    }))
    .sort((a, b) => b.currentValue - a.currentValue);

  return {
    cashBalance: state.cashBalance,
    investedValue,
    currentValue,
    totalUnits,
    totalRealisedPnl: state.realisedPnl,
    totalUnrealisedPnl,
    totalNetWorth,
    holdingRows,
    categoryAllocation,
  };
}

export function resetMfPortfolio(prev: MfPortfolioState): MfPortfolioState {
  return {
    ...prev,
    cashBalance: INITIAL_MF_VIRTUAL_CASH,
    realisedPnl: 0,
    holdings: [],
    transactions: [],
  };
}
