import {
  OrderSide,
  OrderType,
  PracticeCompany,
  PracticePortfolioState,
  VirtualHolding,
  VirtualOrder,
  VirtualTransaction,
} from '../types/practice';

export const PRACTICE_STARTING_CASH = 100_000;

export function createInitialPracticePortfolioState(): PracticePortfolioState {
  return {
    cashBalance: PRACTICE_STARTING_CASH,
    realisedPnl: 0,
    holdings: [],
    orders: [],
    transactions: [],
  };
}

export function resetPracticePortfolio(
  state: PracticePortfolioState
): PracticePortfolioState {
  const now = new Date().toISOString();
  return {
    cashBalance: PRACTICE_STARTING_CASH,
    realisedPnl: 0,
    holdings: [],
    orders: state.orders.map((o) =>
      o.status === 'PENDING'
        ? {
            ...o,
            status: 'CANCELLED',
            statusNote: 'Cancelled during virtual portfolio reset.',
            updatedAt: now,
          }
        : o
    ),
    transactions: state.transactions,
  };
}

export function getReservedCash(orders: VirtualOrder[]): number {
  return Number(
    orders
      .filter((o) => o.status === 'PENDING' && o.side === 'BUY')
      .reduce((sum, o) => sum + o.totalValue, 0)
      .toFixed(2)
  );
}

export function getAvailableCash(state: PracticePortfolioState): number {
  return Math.max(
    0,
    Number((state.cashBalance - getReservedCash(state.orders)).toFixed(2))
  );
}

export function getHeldShares(
  holdings: VirtualHolding[],
  companyId: string
): number {
  return holdings.find((h) => h.companyId === companyId)?.quantity ?? 0;
}

export function getReservedSellShares(
  orders: VirtualOrder[],
  companyId: string
): number {
  return orders
    .filter(
      (o) =>
        o.status === 'PENDING' &&
        o.side === 'SELL' &&
        o.companyId === companyId
    )
    .reduce((sum, o) => sum + o.quantity, 0);
}

export function getAvailableSellShares(
  state: PracticePortfolioState,
  companyId: string
): number {
  return Math.max(
    0,
    getHeldShares(state.holdings, companyId) -
      getReservedSellShares(state.orders, companyId)
  );
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface SubmitOrderInput {
  company: PracticeCompany;
  side: OrderSide;
  orderType: OrderType;
  quantity: number;
  limitPrice: number | null;
}

export interface SubmitOrderResult {
  ok: boolean;
  error?: string;
  order?: VirtualOrder;
  nextState: PracticePortfolioState;
}

function executeBuyFill(
  state: PracticePortfolioState,
  company: PracticeCompany,
  quantity: number,
  execPrice: number,
  order: VirtualOrder
): PracticePortfolioState {
  const totalValue = Number((quantity * execPrice).toFixed(2));
  const cashAfter = Number((state.cashBalance - totalValue).toFixed(2));

  const existing = state.holdings.find((h) => h.companyId === company.id);
  let nextHoldings: VirtualHolding[];
  if (existing) {
    const newQty = existing.quantity + quantity;
    const newAvg = Number(
      ((existing.quantity * existing.avgBuyPrice + totalValue) / newQty).toFixed(
        2
      )
    );
    nextHoldings = state.holdings.map((h) =>
      h.companyId === company.id
        ? { ...h, quantity: newQty, avgBuyPrice: newAvg }
        : h
    );
  } else {
    nextHoldings = [
      ...state.holdings,
      {
        companyId: company.id,
        ticker: company.ticker,
        companyName: company.name,
        sector: company.sector,
        quantity,
        avgBuyPrice: execPrice,
      },
    ];
  }

  const tx: VirtualTransaction = {
    id: createId('tx'),
    orderId: order.id,
    companyId: company.id,
    ticker: company.ticker,
    companyName: company.name,
    side: 'BUY',
    orderType: order.orderType,
    quantity,
    price: execPrice,
    totalValue,
    simulatedFee: 0,
    realisedPnl: null,
    cashAfter,
    timestamp: order.updatedAt,
  };

  return {
    ...state,
    cashBalance: cashAfter,
    holdings: nextHoldings,
    orders: [order, ...state.orders.filter((o) => o.id !== order.id)],
    transactions: [tx, ...state.transactions],
  };
}

function executeSellFill(
  state: PracticePortfolioState,
  company: PracticeCompany,
  quantity: number,
  execPrice: number,
  order: VirtualOrder
): PracticePortfolioState {
  const existing = state.holdings.find((h) => h.companyId === company.id);
  const avgBuy = existing?.avgBuyPrice ?? execPrice;
  const totalValue = Number((quantity * execPrice).toFixed(2));
  const realisedPnl = Number(((execPrice - avgBuy) * quantity).toFixed(2));
  const cashAfter = Number((state.cashBalance + totalValue).toFixed(2));
  const nextRealisedTotal = Number(
    (state.realisedPnl + realisedPnl).toFixed(2)
  );

  const nextHoldings = state.holdings
    .map((h) =>
      h.companyId === company.id ? { ...h, quantity: h.quantity - quantity } : h
    )
    .filter((h) => h.quantity > 0);

  const completedOrder: VirtualOrder = {
    ...order,
    realisedPnl,
  };

  const tx: VirtualTransaction = {
    id: createId('tx'),
    orderId: completedOrder.id,
    companyId: company.id,
    ticker: company.ticker,
    companyName: company.name,
    side: 'SELL',
    orderType: completedOrder.orderType,
    quantity,
    price: execPrice,
    totalValue,
    simulatedFee: 0,
    realisedPnl,
    cashAfter,
    timestamp: completedOrder.updatedAt,
  };

  return {
    ...state,
    cashBalance: cashAfter,
    realisedPnl: nextRealisedTotal,
    holdings: nextHoldings,
    orders: [
      completedOrder,
      ...state.orders.filter((o) => o.id !== completedOrder.id),
    ],
    transactions: [tx, ...state.transactions],
  };
}

export function submitVirtualOrder(
  state: PracticePortfolioState,
  input: SubmitOrderInput
): SubmitOrderResult {
  const { company, side, orderType, quantity, limitPrice } = input;

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return {
      ok: false,
      error: 'Quantity must be a positive whole number of shares.',
      nextState: state,
    };
  }

  if (orderType === 'LIMIT') {
    if (limitPrice === null || !Number.isFinite(limitPrice) || limitPrice <= 0) {
      return {
        ok: false,
        error: 'Limit orders require a valid positive limit price.',
        nextState: state,
      };
    }
  }

  const normalizedLimit =
    orderType === 'LIMIT' && limitPrice !== null
      ? Number(limitPrice.toFixed(2))
      : null;

  const targetPrice =
    orderType === 'MARKET'
      ? company.ltp
      : (normalizedLimit as number);

  if (side === 'BUY') {
    const requiredCash = Number((quantity * targetPrice).toFixed(2));
    const availableCash = getAvailableCash(state);
    if (requiredCash > availableCash) {
      return {
        ok: false,
        error: `Insufficient available virtual cash. Need ₹${requiredCash.toLocaleString('en-IN')} but only ₹${availableCash.toLocaleString('en-IN')} is available.`,
        nextState: state,
      };
    }
  } else {
    const availableShares = getAvailableSellShares(state, company.id);
    if (quantity > availableShares) {
      return {
        ok: false,
        error:
          availableShares === 0
            ? `You do not hold any available shares of ${company.ticker} to sell.`
            : `You only have ${availableShares} available shares of ${company.ticker} to sell.`,
        nextState: state,
      };
    }
  }

  const now = new Date().toISOString();
  const canFillImmediately =
    orderType === 'MARKET' ||
    (side === 'BUY' &&
      normalizedLimit !== null &&
      company.ltp <= normalizedLimit) ||
    (side === 'SELL' &&
      normalizedLimit !== null &&
      company.ltp >= normalizedLimit);

  if (!canFillImmediately) {
    const pendingTotal = Number(
      (quantity * (normalizedLimit as number)).toFixed(2)
    );
    const pendingOrder: VirtualOrder = {
      id: createId('ord'),
      companyId: company.id,
      ticker: company.ticker,
      companyName: company.name,
      side,
      orderType,
      quantity,
      limitPrice: normalizedLimit,
      executionPrice: null,
      totalValue: pendingTotal,
      simulatedFee: 0,
      status: 'PENDING',
      realisedPnl: null,
      statusNote:
        side === 'BUY'
          ? `Pending: executes if simulated price falls to ₹${(normalizedLimit as number).toFixed(2)} or lower.`
          : `Pending: executes if simulated price rises to ₹${(normalizedLimit as number).toFixed(2)} or higher.`,
      createdAt: now,
      updatedAt: now,
    };

    return {
      ok: true,
      order: pendingOrder,
      nextState: {
        ...state,
        orders: [pendingOrder, ...state.orders],
      },
    };
  }

  const execPrice = company.ltp;
  const execTotal = Number((quantity * execPrice).toFixed(2));
  const executedOrder: VirtualOrder = {
    id: createId('ord'),
    companyId: company.id,
    ticker: company.ticker,
    companyName: company.name,
    side,
    orderType,
    quantity,
    limitPrice: normalizedLimit,
    executionPrice: execPrice,
    totalValue: execTotal,
    simulatedFee: 0,
    status: 'EXECUTED',
    realisedPnl: null,
    statusNote:
      orderType === 'MARKET'
        ? `Executed immediately at simulated market price ₹${execPrice.toFixed(2)}.`
        : `Limit condition already met; filled at simulated price ₹${execPrice.toFixed(2)}.`,
    createdAt: now,
    updatedAt: now,
  };

  const nextState =
    side === 'BUY'
      ? executeBuyFill(state, company, quantity, execPrice, executedOrder)
      : executeSellFill(state, company, quantity, execPrice, executedOrder);

  return {
    ok: true,
    order: nextState.orders[0],
    nextState,
  };
}

export function cancelVirtualOrder(
  state: PracticePortfolioState,
  orderId: string
): PracticePortfolioState {
  const target = state.orders.find((o) => o.id === orderId);
  if (!target || target.status !== 'PENDING') return state;
  const now = new Date().toISOString();
  return {
    ...state,
    orders: state.orders.map((o) =>
      o.id === orderId
        ? {
            ...o,
            status: 'CANCELLED',
            statusNote: 'Cancelled by learner before execution.',
            updatedAt: now,
          }
        : o
    ),
  };
}

export function processPendingOrdersOnTick(
  state: PracticePortfolioState,
  companies: PracticeCompany[]
): { nextState: PracticePortfolioState; filledSummaries: string[] } {
  const pendingOrders = [...state.orders]
    .filter((o) => o.status === 'PENDING')
    .reverse();

  if (pendingOrders.length === 0) {
    return { nextState: state, filledSummaries: [] };
  }

  let workingState = state;
  const filledSummaries: string[] = [];
  const companyMap = new Map(companies.map((c) => [c.id, c]));

  for (const order of pendingOrders) {
    const company = companyMap.get(order.companyId);
    if (!company || order.limitPrice === null) continue;

    if (order.side === 'BUY' && company.ltp <= order.limitPrice) {
      const execPrice = company.ltp;
      const execTotal = Number((order.quantity * execPrice).toFixed(2));
      if (execTotal <= workingState.cashBalance) {
        const now = new Date().toISOString();
        const filledOrder: VirtualOrder = {
          ...order,
          executionPrice: execPrice,
          totalValue: execTotal,
          status: 'EXECUTED',
          statusNote: `Limit BUY triggered at ₹${execPrice.toFixed(2)} (target ≤ ₹${order.limitPrice.toFixed(2)}).`,
          updatedAt: now,
        };
        workingState = executeBuyFill(
          workingState,
          company,
          order.quantity,
          execPrice,
          filledOrder
        );
        filledSummaries.push(
          `BUY ${order.quantity} ${order.ticker} @ ₹${execPrice.toFixed(2)}`
        );
      }
    } else if (order.side === 'SELL' && company.ltp >= order.limitPrice) {
      const heldQty = getHeldShares(workingState.holdings, company.id);
      if (order.quantity <= heldQty) {
        const execPrice = company.ltp;
        const execTotal = Number((order.quantity * execPrice).toFixed(2));
        const now = new Date().toISOString();
        const filledOrder: VirtualOrder = {
          ...order,
          executionPrice: execPrice,
          totalValue: execTotal,
          status: 'EXECUTED',
          statusNote: `Limit SELL triggered at ₹${execPrice.toFixed(2)} (target ≥ ₹${order.limitPrice.toFixed(2)}).`,
          updatedAt: now,
        };
        workingState = executeSellFill(
          workingState,
          company,
          order.quantity,
          execPrice,
          filledOrder
        );
        filledSummaries.push(
          `SELL ${order.quantity} ${order.ticker} @ ₹${execPrice.toFixed(2)}`
        );
      }
    }
  }

  return { nextState: workingState, filledSummaries };
}
