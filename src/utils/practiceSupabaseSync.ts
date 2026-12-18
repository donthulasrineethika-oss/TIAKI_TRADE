import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  OrderSide,
  OrderStatus,
  OrderType,
  PracticePortfolioState,
  PracticeSectorName,
  VirtualHolding,
  VirtualOrder,
  VirtualTransaction,
} from '../types/practice';
import { createInitialPracticePortfolioState } from './practiceOrderEngine';

export type PracticeSyncMode = 'guest_local' | 'cloud_synced' | 'cloud_pending_schema';

interface PortfolioRow {
  user_id: string;
  cash_balance: number | string;
  realised_pnl: number | string;
  updated_at: string;
}

interface HoldingRow {
  user_id: string;
  company_id: string;
  ticker: string;
  company_name: string;
  sector: string;
  quantity: number;
  avg_buy_price: number | string;
  updated_at: string;
}

interface OrderRow {
  id: string;
  user_id: string;
  company_id: string;
  ticker: string;
  company_name: string;
  side: string;
  order_type: string;
  quantity: number;
  limit_price: number | string | null;
  execution_price: number | string | null;
  total_value: number | string;
  simulated_fee: number | string;
  status: string;
  realised_pnl: number | string | null;
  status_note: string;
  created_at: string;
  updated_at: string;
}

interface TransactionRow {
  id: string;
  user_id: string;
  order_id: string;
  company_id: string;
  ticker: string;
  company_name: string;
  side: string;
  order_type: string;
  quantity: number;
  price: number | string;
  total_value: number | string;
  simulated_fee: number | string;
  realised_pnl: number | string | null;
  cash_after: number | string;
  timestamp: string;
}

const VALID_SECTORS = new Set<PracticeSectorName>([
  'Banking',
  'IT',
  'Automobile',
  'Pharmaceuticals',
  'Energy',
  'FMCG',
  'Financial Services',
]);

function toNumber(val: number | string | null | undefined, fallback = 0): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (typeof val === 'string') {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

export async function loadPracticePortfolioFromSupabase(
  userId: string
): Promise<{
  state: PracticePortfolioState | null;
  mode: PracticeSyncMode;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { state: null, mode: 'guest_local' };
  }

  try {
    const [portfolioRes, holdingsRes, ordersRes, txRes] = await Promise.all([
      supabase
        .from('practice_portfolios')
        .select('user_id, cash_balance, realised_pnl, updated_at')
        .eq('user_id', userId)
        .maybeSingle<PortfolioRow>(),
      supabase
        .from('practice_holdings')
        .select('user_id, company_id, ticker, company_name, sector, quantity, avg_buy_price, updated_at')
        .eq('user_id', userId)
        .returns<HoldingRow[]>(),
      supabase
        .from('practice_orders')
        .select(
          'id, user_id, company_id, ticker, company_name, side, order_type, quantity, limit_price, execution_price, total_value, simulated_fee, status, realised_pnl, status_note, created_at, updated_at'
        )
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .returns<OrderRow[]>(),
      supabase
        .from('practice_transactions')
        .select(
          'id, user_id, order_id, company_id, ticker, company_name, side, order_type, quantity, price, total_value, simulated_fee, realised_pnl, cash_after, timestamp'
        )
        .eq('user_id', userId)
        .order('timestamp', { ascending: false })
        .returns<TransactionRow[]>(),
    ]);

    const firstError =
      portfolioRes.error || holdingsRes.error || ordersRes.error || txRes.error;
    if (firstError) {
      if (isMissingTableError(firstError)) {
        return { state: null, mode: 'cloud_pending_schema' };
      }
      return {
        state: null,
        mode: 'cloud_pending_schema',
        error: firstError.message,
      };
    }

    if (!portfolioRes.data) {
      const initial = createInitialPracticePortfolioState();
      const { error: seedError } = await supabase
        .from('practice_portfolios')
        .upsert(
          {
            user_id: userId,
            cash_balance: initial.cashBalance,
            realised_pnl: initial.realisedPnl,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );

      if (seedError) {
        return {
          state: null,
          mode: 'cloud_pending_schema',
          error: seedError.message,
        };
      }

      return { state: initial, mode: 'cloud_synced' };
    }

    const holdings: VirtualHolding[] = (holdingsRes.data ?? []).map((row) => ({
      companyId: row.company_id,
      ticker: row.ticker,
      companyName: row.company_name,
      sector: VALID_SECTORS.has(row.sector as PracticeSectorName)
        ? (row.sector as PracticeSectorName)
        : 'IT',
      quantity: Math.max(0, Math.trunc(row.quantity)),
      avgBuyPrice: toNumber(row.avg_buy_price),
    }));

    const orders: VirtualOrder[] = (ordersRes.data ?? []).map((row) => ({
      id: row.id,
      companyId: row.company_id,
      ticker: row.ticker,
      companyName: row.company_name,
      side: (row.side === 'SELL' ? 'SELL' : 'BUY') as OrderSide,
      orderType: (row.order_type === 'LIMIT' ? 'LIMIT' : 'MARKET') as OrderType,
      quantity: Math.max(1, Math.trunc(row.quantity)),
      limitPrice:
        row.limit_price !== null ? toNumber(row.limit_price) : null,
      executionPrice:
        row.execution_price !== null ? toNumber(row.execution_price) : null,
      totalValue: toNumber(row.total_value),
      simulatedFee: toNumber(row.simulated_fee),
      status: (
        row.status === 'PENDING' || row.status === 'CANCELLED'
          ? row.status
          : 'EXECUTED'
      ) as OrderStatus,
      realisedPnl:
        row.realised_pnl !== null ? toNumber(row.realised_pnl) : null,
      statusNote: row.status_note ?? '',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    const transactions: VirtualTransaction[] = (txRes.data ?? []).map((row) => ({
      id: row.id,
      orderId: row.order_id,
      companyId: row.company_id,
      ticker: row.ticker,
      companyName: row.company_name,
      side: (row.side === 'SELL' ? 'SELL' : 'BUY') as OrderSide,
      orderType: (row.order_type === 'LIMIT' ? 'LIMIT' : 'MARKET') as OrderType,
      quantity: Math.max(1, Math.trunc(row.quantity)),
      price: toNumber(row.price),
      totalValue: toNumber(row.total_value),
      simulatedFee: toNumber(row.simulated_fee),
      realisedPnl:
        row.realised_pnl !== null ? toNumber(row.realised_pnl) : null,
      cashAfter: toNumber(row.cash_after),
      timestamp: row.timestamp,
    }));

    return {
      state: {
        cashBalance: toNumber(portfolioRes.data.cash_balance, 100_000),
        realisedPnl: toNumber(portfolioRes.data.realised_pnl, 0),
        holdings: holdings.filter((h) => h.quantity > 0),
        orders,
        transactions,
      },
      mode: 'cloud_synced',
    };
  } catch (err) {
    return {
      state: null,
      mode: 'cloud_pending_schema',
      error: err instanceof Error ? err.message : 'Unable to reach Supabase.',
    };
  }
}

export async function syncPracticePortfolioToSupabase(
  userId: string,
  state: PracticePortfolioState
): Promise<{ mode: PracticeSyncMode; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { mode: 'guest_local' };
  }

  try {
    const now = new Date().toISOString();

    const { error: portfolioError } = await supabase
      .from('practice_portfolios')
      .upsert(
        {
          user_id: userId,
          cash_balance: Number(state.cashBalance.toFixed(2)),
          realised_pnl: Number(state.realisedPnl.toFixed(2)),
          updated_at: now,
        },
        { onConflict: 'user_id' }
      );

    if (portfolioError) {
      return {
        mode: 'cloud_pending_schema',
        error: portfolioError.message,
      };
    }

    // Sync active holdings (upsert active rows, remove closed positions)
    if (state.holdings.length > 0) {
      const holdingRows = state.holdings.map((h) => ({
        user_id: userId,
        company_id: h.companyId,
        ticker: h.ticker,
        company_name: h.companyName,
        sector: h.sector,
        quantity: h.quantity,
        avg_buy_price: Number(h.avgBuyPrice.toFixed(2)),
        updated_at: now,
      }));
      const { error: holdingsUpsertErr } = await supabase
        .from('practice_holdings')
        .upsert(holdingRows, { onConflict: 'user_id,company_id' });
      if (holdingsUpsertErr) {
        return {
          mode: 'cloud_pending_schema',
          error: holdingsUpsertErr.message,
        };
      }
    }

    const { data: existingHoldings, error: fetchHoldingsErr } = await supabase
      .from('practice_holdings')
      .select('company_id')
      .eq('user_id', userId);

    if (!fetchHoldingsErr && existingHoldings) {
      const activeIds = new Set(state.holdings.map((h) => h.companyId));
      const closedIds = existingHoldings
        .map((r) => r.company_id as string)
        .filter((id) => !activeIds.has(id));
      if (closedIds.length > 0) {
        await supabase
          .from('practice_holdings')
          .delete()
          .eq('user_id', userId)
          .in('company_id', closedIds);
      }
    }

    if (state.orders.length > 0) {
      const orderRows = state.orders.map((o) => ({
        id: o.id,
        user_id: userId,
        company_id: o.companyId,
        ticker: o.ticker,
        company_name: o.companyName,
        side: o.side,
        order_type: o.orderType,
        quantity: o.quantity,
        limit_price: o.limitPrice,
        execution_price: o.executionPrice,
        total_value: Number(o.totalValue.toFixed(2)),
        simulated_fee: Number(o.simulatedFee.toFixed(2)),
        status: o.status,
        realised_pnl: o.realisedPnl,
        status_note: o.statusNote,
        created_at: o.createdAt,
        updated_at: o.updatedAt,
      }));

      const { error: ordersErr } = await supabase
        .from('practice_orders')
        .upsert(orderRows, { onConflict: 'id' });
      if (ordersErr) {
        return {
          mode: 'cloud_pending_schema',
          error: ordersErr.message,
        };
      }
    }

    // Read-only immutable transactions: insert new IDs only, ignore duplicates
    if (state.transactions.length > 0) {
      const txRows = state.transactions.map((tx) => ({
        id: tx.id,
        user_id: userId,
        order_id: tx.orderId,
        company_id: tx.companyId,
        ticker: tx.ticker,
        company_name: tx.companyName,
        side: tx.side,
        order_type: tx.orderType,
        quantity: tx.quantity,
        price: Number(tx.price.toFixed(2)),
        total_value: Number(tx.totalValue.toFixed(2)),
        simulated_fee: Number(tx.simulatedFee.toFixed(2)),
        realised_pnl: tx.realisedPnl,
        cash_after: Number(tx.cashAfter.toFixed(2)),
        timestamp: tx.timestamp,
      }));

      const { error: txErr } = await supabase
        .from('practice_transactions')
        .upsert(txRows, { onConflict: 'id', ignoreDuplicates: true });
      if (txErr) {
        return {
          mode: 'cloud_pending_schema',
          error: txErr.message,
        };
      }
    }

    return { mode: 'cloud_synced' };
  } catch (err) {
    return {
      mode: 'cloud_pending_schema',
      error: err instanceof Error ? err.message : 'Unable to sync to Supabase.',
    };
  }
}
