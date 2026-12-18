import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { LEARNING_COURSES, LEARNING_LESSONS } from '../data/learningCentreData';
import { SIMULATED_MUTUAL_FUNDS } from '../data/mutualFundsData';
import { PRACTICE_COMPANIES } from '../data/practicePortalData';
import {
  AiTutorConversation,
  AiTutorMessage,
  AiTutorOriginMode,
  AiTutorScope,
} from '../types/aiTutor';
import { LearningCentreState } from '../types/learningCentre';
import { MfPortfolioState } from '../types/mutualFunds';
import { PracticeCompany, PracticePortfolioState } from '../types/practice';
import { createInitialLearningCentreState } from './learningCentreEngine';
import { loadLearningCentreFromSupabase } from './learningCentreSupabaseSync';
import { createInitialMfPortfolioState } from './mutualFundEngine';
import { loadMfPortfolioFromSupabase } from './mutualFundSupabaseSync';
import { createInitialPracticePortfolioState } from './practiceOrderEngine';
import { loadPracticePortfolioFromSupabase, PracticeSyncMode } from './practiceSupabaseSync';

const TUTOR_STORAGE_PREFIX = 'tiaki_learn_ai_tutor_v1_';

interface TutorConversationRow {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface TutorMessageRow {
  id: string;
  conversation_id: string;
  user_id: string;
  role: string;
  content: string;
  origin_mode: string;
  origin_section: string;
  scope: string;
  disclaimer: string | null;
  created_at: string;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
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

export function createEmptyTutorConversation(
  title = 'New Tutor Session'
): AiTutorConversation {
  const now = new Date().toISOString();
  return {
    id: generateUuid(),
    title,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

export function getTutorStorageKey(ownerKey: string): string {
  return `${TUTOR_STORAGE_PREFIX}${ownerKey}`;
}

export function loadLocalTutorConversations(ownerKey: string): AiTutorConversation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getTutorStorageKey(ownerKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (c): c is AiTutorConversation =>
          Boolean(c) &&
          typeof (c as AiTutorConversation).id === 'string' &&
          Array.isArray((c as AiTutorConversation).messages)
      )
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  } catch {
    return [];
  }
}

export function saveLocalTutorConversations(
  ownerKey: string,
  conversations: AiTutorConversation[]
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getTutorStorageKey(ownerKey),
      JSON.stringify(conversations.slice(0, 30))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadTutorConversationsFromSupabase(userId: string): Promise<{
  conversations: AiTutorConversation[] | null;
  mode: PracticeSyncMode;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { conversations: null, mode: 'guest_local' };
  }

  try {
    const [convRes, msgRes] = await Promise.all([
      supabase
        .from('ai_tutor_conversations')
        .select('id, user_id, title, created_at, updated_at')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .returns<TutorConversationRow[]>(),
      supabase
        .from('ai_tutor_messages')
        .select(
          'id, conversation_id, user_id, role, content, origin_mode, origin_section, scope, disclaimer, created_at'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
        .returns<TutorMessageRow[]>(),
    ]);

    const firstErr = convRes.error || msgRes.error;
    if (firstErr) {
      if (isMissingTableError(firstErr)) {
        return { conversations: null, mode: 'cloud_pending_schema' };
      }
      return {
        conversations: null,
        mode: 'cloud_pending_schema',
        error: firstErr.message,
      };
    }

    const msgsByConv = new Map<string, AiTutorMessage[]>();
    for (const row of msgRes.data ?? []) {
      const list = msgsByConv.get(row.conversation_id) ?? [];
      list.push({
        id: row.id,
        conversationId: row.conversation_id,
        role: row.role === 'assistant' ? 'assistant' : 'user',
        content: row.content,
        originMode: (['main', 'blind', 'practice'].includes(row.origin_mode)
          ? row.origin_mode
          : 'main') as AiTutorOriginMode,
        originSection: row.origin_section || 'tutor',
        scope: ([
          'all',
          'blind',
          'stocks',
          'mutual-funds',
          'learning',
          'verification',
        ].includes(row.scope)
          ? row.scope
          : 'all') as AiTutorScope,
        createdAt: row.created_at,
        disclaimer: row.disclaimer ?? undefined,
      });
      msgsByConv.set(row.conversation_id, list);
    }

    const conversations: AiTutorConversation[] = (convRes.data ?? []).map((c) => ({
      id: c.id,
      title: c.title,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
      messages: msgsByConv.get(c.id) ?? [],
    }));

    return { conversations, mode: 'cloud_synced' };
  } catch (err) {
    return {
      conversations: null,
      mode: 'cloud_pending_schema',
      error: err instanceof Error ? err.message : 'Unable to reach Supabase.',
    };
  }
}

export async function persistTutorMessagesToSupabase(
  userId: string,
  conversation: AiTutorConversation,
  newMessages: AiTutorMessage[]
): Promise<{ mode: PracticeSyncMode; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { mode: 'guest_local' };
  }

  try {
    const convId = isUuid(conversation.id) ? conversation.id : generateUuid();
    const { error: convErr } = await supabase
      .from('ai_tutor_conversations')
      .upsert(
        {
          id: convId,
          user_id: userId,
          title: conversation.title.slice(0, 120) || 'Tutor Session',
          created_at: conversation.createdAt,
          updated_at: conversation.updatedAt,
        },
        { onConflict: 'id' }
      );

    if (convErr) {
      return {
        mode: isMissingTableError(convErr) ? 'cloud_pending_schema' : 'cloud_pending_schema',
        error: convErr.message,
      };
    }

    if (newMessages.length > 0) {
      const rows = newMessages.map((m) => ({
        id: isUuid(m.id) ? m.id : generateUuid(),
        conversation_id: convId,
        user_id: userId,
        role: m.role,
        content: m.content,
        origin_mode: m.originMode,
        origin_section: m.originSection,
        scope: m.scope,
        disclaimer: m.disclaimer ?? null,
        created_at: m.createdAt,
      }));
      const { error: msgErr } = await supabase
        .from('ai_tutor_messages')
        .upsert(rows, { onConflict: 'id', ignoreDuplicates: true });

      if (msgErr) {
        return { mode: 'cloud_pending_schema', error: msgErr.message };
      }
    }

    return { mode: 'cloud_synced' };
  } catch (err) {
    return {
      mode: 'cloud_pending_schema',
      error: err instanceof Error ? err.message : 'Unable to sync conversation.',
    };
  }
}

export async function deleteTutorConversationFromSupabase(
  userId: string,
  conversationId: string
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isUuid(conversationId)) return;
  try {
    await supabase
      .from('ai_tutor_conversations')
      .delete()
      .eq('id', conversationId)
      .eq('user_id', userId);
  } catch {
    // Ignore errors on deletion
  }
}

function loadLocalPracticeFallback(
  userId: string | null,
  userEmail: string | null,
  isGuest: boolean
): { portfolio: PracticePortfolioState; watchlistIds: string[] } {
  const ownerKey = userId ?? userEmail ?? (isGuest ? 'guest' : 'learner');
  const tradeKey = `time_machine_practice_trade_v1_${ownerKey}`;
  const wlKey = `time_machine_practice_wl_v1_${userEmail ?? (isGuest ? 'guest' : 'learner')}`;

  let portfolio = createInitialPracticePortfolioState();
  let watchlistIds: string[] = [];

  if (typeof window !== 'undefined') {
    try {
      const rawTrade = window.localStorage.getItem(tradeKey);
      if (rawTrade) {
        const parsed = JSON.parse(rawTrade) as Partial<PracticePortfolioState>;
        if (
          typeof parsed.cashBalance === 'number' &&
          Array.isArray(parsed.holdings) &&
          Array.isArray(parsed.orders) &&
          Array.isArray(parsed.transactions)
        ) {
          portfolio = {
            cashBalance: parsed.cashBalance,
            realisedPnl:
              typeof parsed.realisedPnl === 'number' ? parsed.realisedPnl : 0,
            holdings: parsed.holdings,
            orders: parsed.orders,
            transactions: parsed.transactions,
          };
        }
      }
    } catch {
      // Fallback
    }

    try {
      const rawWl = window.localStorage.getItem(wlKey);
      if (rawWl) {
        const parsedWl = JSON.parse(rawWl);
        if (Array.isArray(parsedWl)) {
          watchlistIds = parsedWl.filter((x): x is string => typeof x === 'string');
        }
      }
    } catch {
      // Fallback
    }
  }

  return { portfolio, watchlistIds };
}

function loadLocalMfFallback(
  userId: string | null,
  userEmail: string | null,
  isGuest: boolean
): MfPortfolioState {
  const ownerKey =
    !isGuest && (userId || userEmail) ? userId ?? userEmail ?? 'user' : 'guest';
  const key = `tiaki_learn_mf_v1_${ownerKey}`;
  if (typeof window === 'undefined') return createInitialMfPortfolioState();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return createInitialMfPortfolioState();
    const parsed = JSON.parse(raw) as Partial<MfPortfolioState>;
    if (
      typeof parsed.cashBalance === 'number' &&
      Array.isArray(parsed.holdings) &&
      Array.isArray(parsed.transactions)
    ) {
      return {
        cashBalance: parsed.cashBalance,
        realisedPnl:
          typeof parsed.realisedPnl === 'number' ? parsed.realisedPnl : 0,
        holdings: parsed.holdings,
        transactions: parsed.transactions,
        savedFundIds: Array.isArray(parsed.savedFundIds) ? parsed.savedFundIds : [],
        recentlyViewedIds: Array.isArray(parsed.recentlyViewedIds)
          ? parsed.recentlyViewedIds
          : [],
        quizProgress: parsed.quizProgress ?? {
          completedActivityIds: [],
          quizScores: {},
        },
      };
    }
  } catch {
    // Fallback
  }
  return createInitialMfPortfolioState();
}

function loadLocalLearningFallback(
  userId: string | null,
  userEmail: string | null,
  isGuest: boolean
): LearningCentreState {
  const ownerKey =
    !isGuest && (userId || userEmail) ? userId ?? userEmail ?? 'user' : 'guest';
  const key = `tiaki_learn_lc_v1_${ownerKey}`;
  const defaultName = userEmail ? userEmail.split('@')[0] : 'Tiaki Learner';
  if (typeof window === 'undefined') {
    return createInitialLearningCentreState(defaultName);
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return createInitialLearningCentreState(defaultName);
    const parsed = JSON.parse(raw) as Partial<LearningCentreState>;
    if (Array.isArray(parsed.enrollments) && Array.isArray(parsed.quizAttempts)) {
      return {
        studentDisplayName:
          typeof parsed.studentDisplayName === 'string' && parsed.studentDisplayName.trim()
            ? parsed.studentDisplayName
            : defaultName,
        enrollments: parsed.enrollments,
        lessonProgress: parsed.lessonProgress ?? {},
        quizAttempts: parsed.quizAttempts,
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        certificates: Array.isArray(parsed.certificates) ? parsed.certificates : [],
        activityProgress: parsed.activityProgress ?? {},
        activityHistory: Array.isArray(parsed.activityHistory)
          ? parsed.activityHistory
          : [],
      };
    }
  } catch {
    // Fallback
  }
  return createInitialLearningCentreState(defaultName);
}

export async function loadUnifiedMode2Data(params: {
  userId: string | null;
  userEmail: string | null;
  isGuest: boolean;
  liveCompaniesOverride?: PracticeCompany[];
}) {
  const { userId, userEmail, isGuest, liveCompaniesOverride } = params;
  const localStock = loadLocalPracticeFallback(userId, userEmail, isGuest);
  let stockPortfolio = localStock.portfolio;
  let mfPortfolio = loadLocalMfFallback(userId, userEmail, isGuest);
  let lcState = loadLocalLearningFallback(userId, userEmail, isGuest);
  const defaultName = userEmail ? userEmail.split('@')[0] : 'Tiaki Learner';

  if (userId && !isGuest && isSupabaseConfigured && supabase) {
    const [stockRes, mfRes, lcRes] = await Promise.all([
      loadPracticePortfolioFromSupabase(userId),
      loadMfPortfolioFromSupabase(userId),
      loadLearningCentreFromSupabase(userId, defaultName),
    ]);
    if (stockRes.mode === 'cloud_synced' && stockRes.state) {
      stockPortfolio = stockRes.state;
    }
    if (mfRes.mode === 'cloud_synced' && mfRes.state) {
      mfPortfolio = mfRes.state;
    }
    if (lcRes.mode === 'cloud_synced' && lcRes.state) {
      lcState = lcRes.state;
    }
  }

  return {
    mode2Stocks: {
      portfolio: stockPortfolio,
      companies: liveCompaniesOverride ?? PRACTICE_COMPANIES,
      watchlistIds: localStock.watchlistIds,
    },
    mode2MutualFunds: {
      portfolio: mfPortfolio,
      funds: SIMULATED_MUTUAL_FUNDS,
    },
    learningCentre: {
      state: lcState,
      courses: LEARNING_COURSES,
      lessons: LEARNING_LESSONS,
    },
  };
}
