import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  MfBroadCategory,
  MfPlanType,
  MfPortfolioState,
  MfQuizProgress,
  VirtualMfHolding,
  VirtualMfTransaction,
} from '../types/mutualFunds';
import { createInitialMfPortfolioState } from './mutualFundEngine';
import { PracticeSyncMode } from './practiceSupabaseSync';

interface MfPortfolioRow {
  user_id: string;
  cash_balance: number | string;
  realised_pnl: number | string;
  recently_viewed: string[] | null;
  quiz_progress: MfQuizProgress | null;
  updated_at: string;
}

interface MfHoldingRow {
  user_id: string;
  fund_id: string;
  fund_name: string;
  amc_name: string;
  broad_category: string;
  plan_type: string;
  units: number | string;
  avg_buy_nav: number | string;
  updated_at: string;
}

interface MfTransactionRow {
  id: string;
  user_id: string;
  fund_id: string;
  fund_name: string;
  plan_type: string;
  side: string;
  amount: number | string;
  nav: number | string;
  units: number | string;
  realised_pnl: number | string | null;
  cash_after: number | string;
  data_note: string;
  timestamp: string;
}

interface MfSavedFundRow {
  user_id: string;
  fund_id: string;
}

const VALID_BROAD_CATS = new Set<MfBroadCategory>([
  'Equity',
  'Debt',
  'Hybrid',
  'Index',
]);

function toNumber(val: number | string | null | undefined, fallback = 0): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (typeof val === 'string') {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function isMissingTableError(
  error: { code?: string; message?: string } | null
): boolean {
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

export async function loadMfPortfolioFromSupabase(userId: string): Promise<{
  state: MfPortfolioState | null;
  mode: PracticeSyncMode;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { state: null, mode: 'guest_local' };
  }

  try {
    const [portfolioRes, holdingsRes, txRes, savedRes] = await Promise.all([
      supabase
        .from('mf_portfolios')
        .select(
          'user_id, cash_balance, realised_pnl, recently_viewed, quiz_progress, updated_at'
        )
        .eq('user_id', userId)
        .maybeSingle<MfPortfolioRow>(),
      supabase
        .from('mf_holdings')
        .select(
          'user_id, fund_id, fund_name, amc_name, broad_category, plan_type, units, avg_buy_nav, updated_at'
        )
        .eq('user_id', userId)
        .returns<MfHoldingRow[]>(),
      supabase
        .from('mf_transactions')
        .select(
          'id, user_id, fund_id, fund_name, plan_type, side, amount, nav, units, realised_pnl, cash_after, data_note, timestamp'
        )
        .eq('user_id', userId)
        .order('timestamp', { ascending: false })
        .returns<MfTransactionRow[]>(),
      supabase
        .from('mf_saved_funds')
        .select('user_id, fund_id')
        .eq('user_id', userId)
        .returns<MfSavedFundRow[]>(),
    ]);

    const firstError =
      portfolioRes.error || holdingsRes.error || txRes.error || savedRes.error;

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
      const initial = createInitialMfPortfolioState();
      const { error: seedErr } = await supabase.from('mf_portfolios').upsert(
        {
          user_id: userId,
          cash_balance: initial.cashBalance,
          realised_pnl: initial.realisedPnl,
          recently_viewed: initial.recentlyViewedIds,
          quiz_progress: initial.quizProgress,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );

      if (seedErr) {
        return {
          state: null,
          mode: 'cloud_pending_schema',
          error: seedErr.message,
        };
      }

      if (initial.savedFundIds.length > 0) {
        await supabase.from('mf_saved_funds').upsert(
          initial.savedFundIds.map((fundId) => ({
            user_id: userId,
            fund_id: fundId,
          })),
          { onConflict: 'user_id,fund_id', ignoreDuplicates: true }
        );
      }

      return { state: initial, mode: 'cloud_synced' };
    }

    const holdings: VirtualMfHolding[] = (holdingsRes.data ?? [])
      .map((row) => ({
        fundId: row.fund_id,
        fundName: row.fund_name,
        amcName: row.amc_name,
        broadCategory: VALID_BROAD_CATS.has(
          row.broad_category as MfBroadCategory
        )
          ? (row.broad_category as MfBroadCategory)
          : 'Equity',
        planType: (row.plan_type === 'Regular'
          ? 'Regular'
          : 'Direct') as MfPlanType,
        units: toNumber(row.units),
        avgBuyNav: toNumber(row.avg_buy_nav),
      }))
      .filter((h) => h.units > 0.0001);

    const transactions: VirtualMfTransaction[] = (txRes.data ?? []).map(
      (row) => ({
        id: row.id,
        fundId: row.fund_id,
        fundName: row.fund_name,
        planType: (row.plan_type === 'Regular'
          ? 'Regular'
          : 'Direct') as MfPlanType,
        side: row.side === 'REDEMPTION' ? 'REDEMPTION' : 'PURCHASE',
        amount: toNumber(row.amount),
        nav: toNumber(row.nav),
        units: toNumber(row.units),
        realisedPnl:
          row.realised_pnl !== null ? toNumber(row.realised_pnl) : null,
        cashAfter: toNumber(row.cash_after),
        timestamp: row.timestamp,
        dataNote: row.data_note || 'Simulated Educational Transaction',
      })
    );

    const savedFundIds = (savedRes.data ?? []).map((r) => r.fund_id);
    const quizRaw = portfolioRes.data.quiz_progress;

    return {
      state: {
        cashBalance: toNumber(portfolioRes.data.cash_balance, 100_000),
        realisedPnl: toNumber(portfolioRes.data.realised_pnl, 0),
        holdings,
        transactions,
        savedFundIds,
        recentlyViewedIds: Array.isArray(portfolioRes.data.recently_viewed)
          ? portfolioRes.data.recently_viewed
          : [],
        quizProgress: {
          completedActivityIds: Array.isArray(quizRaw?.completedActivityIds)
            ? quizRaw.completedActivityIds
            : [],
          quizScores:
            quizRaw && typeof quizRaw.quizScores === 'object'
              ? quizRaw.quizScores
              : {},
        },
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

export async function syncMfPortfolioToSupabase(
  userId: string,
  state: MfPortfolioState
): Promise<{ mode: PracticeSyncMode; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { mode: 'guest_local' };
  }

  try {
    const now = new Date().toISOString();

    const { error: portErr } = await supabase.from('mf_portfolios').upsert(
      {
        user_id: userId,
        cash_balance: Number(state.cashBalance.toFixed(2)),
        realised_pnl: Number(state.realisedPnl.toFixed(2)),
        recently_viewed: state.recentlyViewedIds.slice(0, 8),
        quiz_progress: state.quizProgress,
        updated_at: now,
      },
      { onConflict: 'user_id' }
    );

    if (portErr) {
      return { mode: 'cloud_pending_schema', error: portErr.message };
    }

    if (state.holdings.length > 0) {
      const rows = state.holdings.map((h) => ({
        user_id: userId,
        fund_id: h.fundId,
        fund_name: h.fundName,
        amc_name: h.amcName,
        broad_category: h.broadCategory,
        plan_type: h.planType,
        units: Number(h.units.toFixed(4)),
        avg_buy_nav: Number(h.avgBuyNav.toFixed(4)),
        updated_at: now,
      }));
      const { error: holdErr } = await supabase
        .from('mf_holdings')
        .upsert(rows, { onConflict: 'user_id,fund_id' });
      if (holdErr) {
        return { mode: 'cloud_pending_schema', error: holdErr.message };
      }
    }

    const { data: existingHoldings } = await supabase
      .from('mf_holdings')
      .select('fund_id')
      .eq('user_id', userId);

    if (existingHoldings) {
      const activeIds = new Set(state.holdings.map((h) => h.fundId));
      const closedIds = existingHoldings
        .map((r) => r.fund_id as string)
        .filter((id) => !activeIds.has(id));
      if (closedIds.length > 0) {
        await supabase
          .from('mf_holdings')
          .delete()
          .eq('user_id', userId)
          .in('fund_id', closedIds);
      }
    }

    if (state.transactions.length > 0) {
      const txRows = state.transactions.map((tx) => ({
        id: tx.id,
        user_id: userId,
        fund_id: tx.fundId,
        fund_name: tx.fundName,
        plan_type: tx.planType,
        side: tx.side,
        amount: Number(tx.amount.toFixed(2)),
        nav: Number(tx.nav.toFixed(4)),
        units: Number(tx.units.toFixed(4)),
        realised_pnl: tx.realisedPnl,
        cash_after: Number(tx.cashAfter.toFixed(2)),
        data_note: tx.dataNote,
        timestamp: tx.timestamp,
      }));

      const { error: txErr } = await supabase
        .from('mf_transactions')
        .upsert(txRows, { onConflict: 'id', ignoreDuplicates: true });
      if (txErr) {
        return { mode: 'cloud_pending_schema', error: txErr.message };
      }
    }

    if (state.savedFundIds.length > 0) {
      await supabase.from('mf_saved_funds').upsert(
        state.savedFundIds.map((fundId) => ({
          user_id: userId,
          fund_id: fundId,
        })),
        { onConflict: 'user_id,fund_id', ignoreDuplicates: true }
      );
    }

    const { data: existingSaved } = await supabase
      .from('mf_saved_funds')
      .select('fund_id')
      .eq('user_id', userId);

    if (existingSaved) {
      const activeSaved = new Set(state.savedFundIds);
      const removed = existingSaved
        .map((r) => r.fund_id as string)
        .filter((id) => !activeSaved.has(id));
      if (removed.length > 0) {
        await supabase
          .from('mf_saved_funds')
          .delete()
          .eq('user_id', userId)
          .in('fund_id', removed);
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
