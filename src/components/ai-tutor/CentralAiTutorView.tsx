import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  Lock,
  MessageSquarePlus,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { LEARNING_COURSES, LEARNING_LESSONS } from '../../data/learningCentreData';
import { SIMULATED_MUTUAL_FUNDS } from '../../data/mutualFundsData';
import { PRACTICE_COMPANIES } from '../../data/practicePortalData';
import {
  AiTutorContextHint,
  AiTutorConversation,
  AiTutorMessage,
  AiTutorQuizQuestion,
  AiTutorScope,
} from '../../types/aiTutor';
import { LearningCentreState } from '../../types/learningCentre';
import { MfPortfolioState } from '../../types/mutualFunds';
import { PracticeCompany, PracticePortfolioState } from '../../types/practice';
import {
  buildCentralTutorSnapshot,
  buildSuggestedQuestions,
  generateWeakTopicQuiz,
  UnifiedTutorInput,
} from '../../utils/aiTutorEngine';
import {
  createEmptyTutorConversation,
  deleteTutorConversationFromSupabase,
  loadLocalTutorConversations,
  loadTutorConversationsFromSupabase,
  loadUnifiedMode2Data,
  persistTutorMessagesToSupabase,
  saveLocalTutorConversations,
} from '../../utils/aiTutorSupabaseSync';
import { createInitialLearningCentreState } from '../../utils/learningCentreEngine';
import { createInitialMfPortfolioState } from '../../utils/mutualFundEngine';
import { createInitialPracticePortfolioState } from '../../utils/practiceOrderEngine';
import { formatINR, formatSignedINR, formatSignedPercent } from '../../utils/format';

interface CentralAiTutorViewProps {
  userId?: string | null;
  userEmail: string | null;
  isGuest: boolean;
  accessToken?: string | null;
  mode1Data: UnifiedTutorInput['mode1'];
  introProgress: UnifiedTutorInput['introProgress'];
  livePracticeCompanies?: PracticeCompany[];
  livePracticePortfolio?: PracticePortfolioState;
  liveWatchlistIds?: string[];
  contextHint: AiTutorContextHint;
  onBack?: () => void;
  onBackLabel?: string;
  onOpenLearningCentre?: () => void;
}

const SCOPE_OPTIONS: { id: AiTutorScope; label: string }[] = [
  { id: 'all', label: 'All Modules' },
  { id: 'blind', label: 'Blind Time Machine' },
  { id: 'stocks', label: 'Stocks & Portfolio' },
  { id: 'mutual-funds', label: 'Mutual Funds' },
  { id: 'learning', label: 'Learning Centre' },
  { id: 'verification', label: 'Data Verification' },
];

function inferInitialScope(hint: AiTutorContextHint): AiTutorScope {
  if (hint.originMode === 'blind') return 'blind';
  if (hint.originSection === 'mutual-funds') return 'mutual-funds';
  if (hint.originSection === 'learning-centre') return 'learning';
  if (
    hint.originSection === 'portfolio' ||
    hint.originSection === 'details' ||
    hint.originSection === 'charts' ||
    hint.originSection === 'holdings' ||
    hint.originSection === 'orders'
  ) {
    return 'stocks';
  }
  return 'all';
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const CentralAiTutorView: React.FC<CentralAiTutorViewProps> = ({
  userId = null,
  userEmail,
  isGuest,
  accessToken = null,
  mode1Data,
  introProgress,
  livePracticeCompanies,
  livePracticePortfolio,
  liveWatchlistIds,
  contextHint,
  onBack,
  onBackLabel = 'Return',
  onOpenLearningCentre,
}) => {
  const ownerKey =
    !isGuest && (userId || userEmail) ? userId ?? userEmail ?? 'user' : 'guest';

  const [scope, setScope] = useState<AiTutorScope>(() =>
    inferInitialScope(contextHint)
  );
  const [workspaceTab, setWorkspaceTab] = useState<
    'chat' | 'verification' | 'quiz'
  >('chat');

  // Unified Mode 2 data loaded asynchronously (plus live overrides if mounted in Mode 2)
  const [loadedStocks, setLoadedStocks] = useState<{
    portfolio: PracticePortfolioState;
    companies: PracticeCompany[];
    watchlistIds: string[];
  }>(() => ({
    portfolio: livePracticePortfolio ?? createInitialPracticePortfolioState(),
    companies: livePracticeCompanies ?? PRACTICE_COMPANIES,
    watchlistIds: liveWatchlistIds ?? [],
  }));
  const [loadedMf, setLoadedMf] = useState<MfPortfolioState>(() =>
    createInitialMfPortfolioState()
  );
  const [loadedLc, setLoadedLc] = useState<LearningCentreState>(() =>
    createInitialLearningCentreState(
      userEmail ? userEmail.split('@')[0] : 'Tiaki Learner'
    )
  );
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [loadingContext, setLoadingContext] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoadingContext(true);
    loadUnifiedMode2Data({
      userId,
      userEmail,
      isGuest,
      liveCompaniesOverride: livePracticeCompanies,
    })
      .then((res) => {
        if (cancelled) return;
        setLoadedStocks({
          portfolio: livePracticePortfolio ?? res.mode2Stocks.portfolio,
          companies: livePracticeCompanies ?? res.mode2Stocks.companies,
          watchlistIds: liveWatchlistIds ?? res.mode2Stocks.watchlistIds,
        });
        setLoadedMf(res.mode2MutualFunds.portfolio);
        setLoadedLc(res.learningCentre.state);
      })
      .finally(() => {
        if (!cancelled) setLoadingContext(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    isGuest,
    livePracticeCompanies,
    livePracticePortfolio,
    liveWatchlistIds,
    refreshNonce,
    userEmail,
    userId,
  ]);

  // Update scope automatically when entering from a different page hint
  useEffect(() => {
    setScope(inferInitialScope(contextHint));
  }, [contextHint.originMode, contextHint.originSection, contextHint.selectedCompanyId, contextHint.selectedFundId]);

  const snapshot = useMemo(
    () =>
      buildCentralTutorSnapshot({
        mode1: mode1Data,
        introProgress,
        mode2Stocks: {
          portfolio: livePracticePortfolio ?? loadedStocks.portfolio,
          companies: livePracticeCompanies ?? loadedStocks.companies,
          watchlistIds: liveWatchlistIds ?? loadedStocks.watchlistIds,
        },
        mode2MutualFunds: {
          portfolio: loadedMf,
          funds: SIMULATED_MUTUAL_FUNDS,
        },
        learningCentre: {
          state: loadedLc,
          courses: LEARNING_COURSES,
          lessons: LEARNING_LESSONS,
        },
        contextHint,
      }),
    [
      contextHint,
      introProgress,
      livePracticeCompanies,
      livePracticePortfolio,
      liveWatchlistIds,
      loadedLc,
      loadedMf,
      loadedStocks,
      mode1Data,
    ]
  );

  const suggestedQuestions = useMemo(
    () => buildSuggestedQuestions(contextHint, snapshot),
    [contextHint, snapshot]
  );

  // Per-user unified conversation history
  const [conversations, setConversations] = useState<AiTutorConversation[]>(() => {
    const local = loadLocalTutorConversations(ownerKey);
    return local.length > 0 ? local : [createEmptyTutorConversation('General Learning Session')];
  });
  const [activeConvId, setActiveConvId] = useState<string>(
    () => conversations[0]?.id ?? ''
  );

  useEffect(() => {
    const local = loadLocalTutorConversations(ownerKey);
    const fallbackList =
      local.length > 0
        ? local
        : [createEmptyTutorConversation('General Learning Session')];
    setConversations(fallbackList);
    setActiveConvId(fallbackList[0].id);

    if (!userId || isGuest) return;

    let cancelled = false;
    loadTutorConversationsFromSupabase(userId).then((res) => {
      if (cancelled) return;
      if (res.mode === 'cloud_synced' && res.conversations && res.conversations.length > 0) {
        setConversations(res.conversations);
        setActiveConvId(res.conversations[0].id);
        saveLocalTutorConversations(ownerKey, res.conversations);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isGuest, ownerKey, userId]);

  const activeConversation =
    conversations.find((c) => c.id === activeConvId) ?? conversations[0];

  // Chat composer & request state
  const [inputText, setInputText] = useState<string>(
    () => contextHint.initialPrompt ?? ''
  );
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (contextHint.initialPrompt) {
      setInputText(contextHint.initialPrompt);
      setWorkspaceTab('chat');
    }
  }, [contextHint.initialPrompt]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, sending]);

  // Weak-Topic Quiz state
  const [quizQuestions, setQuizQuestions] = useState<AiTutorQuizQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const handleGenerateQuiz = useCallback(() => {
    setQuizQuestions(generateWeakTopicQuiz(snapshot, loadedLc));
    setQuizAnswers({});
    setQuizSubmitted(false);
    setWorkspaceTab('quiz');
  }, [loadedLc, snapshot]);

  const handleNewConversation = () => {
    const fresh = createEmptyTutorConversation(
      scope === 'blind'
        ? 'Blind Chart Review'
        : scope === 'mutual-funds'
          ? 'Mutual Funds Discussion'
          : scope === 'stocks'
            ? 'Stocks & Portfolio Review'
            : 'Tutor Session'
    );
    const nextList = [fresh, ...conversations];
    setConversations(nextList);
    setActiveConvId(fresh.id);
    saveLocalTutorConversations(ownerKey, nextList);
    setChatError(null);
    setWorkspaceTab('chat');
  };

  const handleDeleteConversation = (convId: string) => {
    const remaining = conversations.filter((c) => c.id !== convId);
    const nextList =
      remaining.length > 0
        ? remaining
        : [createEmptyTutorConversation('General Learning Session')];
    setConversations(nextList);
    if (activeConvId === convId) {
      setActiveConvId(nextList[0].id);
    }
    saveLocalTutorConversations(ownerKey, nextList);
    if (userId && !isGuest) {
      void deleteTutorConversationFromSupabase(userId, convId);
    }
  };

  const sendMessage = async (rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed || sending || !activeConversation) return;

    setChatError(null);
    setLastFailedPrompt(null);
    setSending(true);
    setWorkspaceTab('chat');

    const now = new Date().toISOString();
    const userMsg: AiTutorMessage = {
      id: makeUuid(),
      conversationId: activeConversation.id,
      role: 'user',
      content: trimmed,
      originMode: contextHint.originMode,
      originSection: contextHint.originSection,
      scope,
      createdAt: now,
    };

    const updatedTitle =
      activeConversation.messages.length === 0
        ? trimmed.slice(0, 52) + (trimmed.length > 52 ? '...' : '')
        : activeConversation.title;

    const convWithUser: AiTutorConversation = {
      ...activeConversation,
      title: updatedTitle,
      updatedAt: now,
      messages: [...activeConversation.messages, userMsg],
    };

    const afterUserList = conversations.map((c) =>
      c.id === convWithUser.id ? convWithUser : c
    );
    setConversations(afterUserList);
    saveLocalTutorConversations(ownerKey, afterUserList);
    setInputText('');

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const res = await fetch('/api/ai-tutor/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: trimmed,
          scope,
          originMode: contextHint.originMode,
          originSection: contextHint.originSection,
          snapshot,
          history: convWithUser.messages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = (await res.json()) as {
        answer?: string;
        disclaimer?: string;
        error?: string;
      };

      if (!res.ok || !data.answer) {
        setChatError(
          data.error ||
            'Unable to reach the Central AI Tutor right now. Please try again.'
        );
        setLastFailedPrompt(trimmed);
        return;
      }

      const assistantMsg: AiTutorMessage = {
        id: makeUuid(),
        conversationId: convWithUser.id,
        role: 'assistant',
        content: data.answer,
        originMode: contextHint.originMode,
        originSection: contextHint.originSection,
        scope,
        createdAt: new Date().toISOString(),
        disclaimer: data.disclaimer,
      };

      const convWithReply: AiTutorConversation = {
        ...convWithUser,
        updatedAt: assistantMsg.createdAt,
        messages: [...convWithUser.messages, assistantMsg],
      };

      const finalList = afterUserList.map((c) =>
        c.id === convWithReply.id ? convWithReply : c
      );
      setConversations(finalList);
      saveLocalTutorConversations(ownerKey, finalList);

      if (userId && !isGuest) {
        void persistTutorMessagesToSupabase(userId, convWithReply, [
          userMsg,
          assistantMsg,
        ]);
      }
    } catch {
      setChatError(
        'Network error while contacting the Central AI Tutor server.'
      );
      setLastFailedPrompt(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputText);
  };

  return (
    <div className="space-y-5">
      {/* Header & Origin Breadcrumb */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#7BB1B4]">
                <Bot className="w-4 h-4 shrink-0" />
                <span>CENTRAL AI TUTOR · UNIFIED ACROSS TIAKI_LEARN</span>
              </span>
              {snapshot.mode1.blindLockActive && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#262016] border border-[#54462D] text-[#C89F5D] font-mono text-[11px]">
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>Blind Identity Protected</span>
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-100">
              Personal Financial Literacy &amp; Simulation Analyst
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              One shared AI Tutor reading your live progress across Blind Time Machine,
              Virtual Stocks, Mutual Funds, and the Learning Centre — strictly educational,
              never executes trades.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>{onBackLabel}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setRefreshNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-[#7BB1B4] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${loadingContext ? 'animate-spin' : ''}`}
              />
              <span>Re-verify Data</span>
            </button>
            <button
              type="button"
              onClick={handleNewConversation}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer whitespace-nowrap"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
              <span>New Chat</span>
            </button>
          </div>
        </div>

        {/* Scope Selector Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            {SCOPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setScope(opt.id);
                  if (opt.id === 'verification') {
                    setWorkspaceTab('verification');
                  } else {
                    setWorkspaceTab('chat');
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  scope === opt.id
                    ? 'bg-[#192B32] text-[#7BB1B4] border border-[#3B6D73]'
                    : 'bg-[#0F141C] text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="text-xs font-mono text-slate-400">
            Origin: <span className="text-slate-200">{contextHint.originMode}</span> ·{' '}
            <span className="text-[#7BB1B4]">{contextHint.originSection}</span>
          </div>
        </div>
      </div>

      {/* Top Cross-Module Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
          <div className="text-xs text-slate-400">Mode 1 · Blind Time Machine</div>
          <div className="text-lg font-mono font-bold text-slate-100 tabular-nums">
            {formatINR(snapshot.mode1.netWorth, true)}
          </div>
          <div className="text-xs font-mono text-slate-300 tabular-nums">
            {snapshot.mode1.totalDecisions} rounds · {snapshot.mode1.accuracyPct}% accuracy
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
          <div className="text-xs text-slate-400">Mode 2 · Virtual Stocks</div>
          <div className="text-lg font-mono font-bold text-slate-100 tabular-nums">
            {formatINR(snapshot.mode2Stocks.netWorth, true)}
          </div>
          <div className="text-xs font-mono tabular-nums">
            <span
              className={
                snapshot.mode2Stocks.totalReturnPct >= 0
                  ? 'text-[#68AD87]'
                  : 'text-[#CC7B82]'
              }
            >
              {formatSignedPercent(snapshot.mode2Stocks.totalReturnPct)}
            </span>{' '}
            <span className="text-slate-400">
              · {snapshot.mode2Stocks.holdingsCount} open pos
            </span>
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
          <div className="text-xs text-slate-400">Mode 2 · Mutual Funds</div>
          <div className="text-lg font-mono font-bold text-slate-100 tabular-nums">
            {formatINR(snapshot.mode2MutualFunds.netWorth, true)}
          </div>
          <div className="text-xs font-mono text-slate-300 tabular-nums">
            {snapshot.mode2MutualFunds.holdingsCount} scheme(s) · Exp{' '}
            {snapshot.mode2MutualFunds.weightedExpenseRatioPct !== null
              ? `${snapshot.mode2MutualFunds.weightedExpenseRatioPct.toFixed(2)}%`
              : 'N/A'}
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
          <div className="text-xs text-slate-400">Learning &amp; Audit Health</div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-lg font-semibold text-[#7BB1B4]">
              {snapshot.learnerLevel}
            </span>
            <span
              className={`text-xs font-mono font-semibold ${
                snapshot.anomalyCount > 0 ? 'text-[#CC7B82]' : 'text-[#68AD87]'
              }`}
            >
              {snapshot.anomalyCount > 0
                ? `${snapshot.anomalyCount} mismatch`
                : `${snapshot.verifiedCount} verified`}
            </span>
          </div>
          <div className="text-xs font-mono text-slate-300 tabular-nums">
            {snapshot.learning.completedLessons}/{snapshot.learning.totalLessons}{' '}
            lessons · Quiz avg{' '}
            {snapshot.learning.averageQuizScorePct !== null
              ? `${snapshot.learning.averageQuizScorePct}%`
              : 'N/A'}
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar: Threads, Verification Summary, Strengths & Next Lessons */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Conversation Threads */}
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Conversation History ({conversations.length})
              </h2>
              <button
                type="button"
                onClick={handleNewConversation}
                className="text-xs text-[#7BB1B4] hover:text-[#A4CDCF] font-medium cursor-pointer"
              >
                + New
              </button>
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {conversations.map((conv) => {
                const active = conv.id === activeConversation?.id;
                return (
                  <div
                    key={conv.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs border transition-colors ${
                      active
                        ? 'bg-slate-800/90 border-[#3B6D73] text-slate-100'
                        : 'bg-[#0F141C] border-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveConvId(conv.id);
                        setWorkspaceTab('chat');
                      }}
                      className="flex-1 text-left truncate cursor-pointer"
                    >
                      {conv.title} ({conv.messages.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteConversation(conv.id)}
                      aria-label={`Delete ${conv.title}`}
                      className="text-slate-500 hover:text-[#CC7B82] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Data Verification Snapshot Card */}
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                {snapshot.anomalyCount > 0 ? (
                  <ShieldAlert className="w-4 h-4 text-[#CC7B82] shrink-0" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-[#68AD87] shrink-0" />
                )}
                <span>Data Verification Engine</span>
              </div>
              <button
                type="button"
                onClick={() => setWorkspaceTab('verification')}
                className="text-xs text-[#7BB1B4] hover:text-[#A4CDCF] font-medium cursor-pointer"
              >
                Inspect All
              </button>
            </div>
            <div className="text-xs text-slate-300 space-y-1.5">
              {snapshot.verificationIssues.slice(0, 4).map((issue) => (
                <div
                  key={issue.id}
                  className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/60 last:border-0"
                >
                  <span className="truncate text-slate-300">{issue.title}</span>
                  <span
                    className={`font-mono text-[11px] shrink-0 ${
                      issue.status === 'verified'
                        ? 'text-[#68AD87]'
                        : issue.status === 'warning'
                          ? 'text-[#C89F5D]'
                          : 'text-[#CC7B82]'
                    }`}
                  >
                    {issue.status.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Strengths, Weaknesses & Personalized Next Lessons */}
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                <GraduationCap className="w-4 h-4 text-[#6EA3A7] shrink-0" />
                <span>Personalized Learning Plan</span>
              </div>
              <button
                type="button"
                onClick={handleGenerateQuiz}
                className="text-xs text-[#C89F5D] hover:text-[#DEC089] font-medium cursor-pointer"
              >
                Practice Quiz
              </button>
            </div>

            {snapshot.weaknesses.length > 0 && (
              <div className="space-y-1 text-xs">
                <div className="text-[11px] font-mono text-[#C89F5D]">
                  Focus Areas Spotted
                </div>
                {snapshot.weaknesses.slice(0, 3).map((w, idx) => (
                  <p key={idx} className="text-slate-300 leading-snug">
                    · {w}
                  </p>
                ))}
              </div>
            )}

            <div className="space-y-1.5 pt-1 border-t border-slate-800/70">
              <div className="text-[11px] font-mono text-[#7BB1B4]">
                Recommended Next Lessons
              </div>
              {snapshot.learning.recommendedLessons.slice(0, 3).map((rec) => (
                <div
                  key={rec.lessonId}
                  className="p-2 rounded-lg bg-[#0F141C] border border-slate-800/80 text-xs space-y-0.5"
                >
                  <div className="font-medium text-slate-100">
                    Course {rec.courseCode}: {rec.title}
                  </div>
                  <div className="text-[11px] text-slate-400">{rec.reason}</div>
                </div>
              ))}
              {onOpenLearningCentre && (
                <button
                  type="button"
                  onClick={onOpenLearningCentre}
                  className="w-full mt-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-[#7BB1B4] cursor-pointer"
                >
                  Open Mode 2 Learning Centre
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* Main Right Deck: Chat / Full Verification Report / Weak-Topic Quiz */}
        <section className="lg:col-span-8 bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden flex flex-col">
          {/* Sub-deck Switcher */}
          <div className="px-5 py-3 border-b border-slate-800/90 bg-[#131A24] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWorkspaceTab('chat')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  workspaceTab === 'chat'
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                AI Tutor Chat
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('verification')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  workspaceTab === 'verification'
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Data Verification ({snapshot.verificationIssues.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  if (quizQuestions.length === 0) {
                    handleGenerateQuiz();
                  } else {
                    setWorkspaceTab('quiz');
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  workspaceTab === 'quiz'
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Weakness Quiz
              </button>
            </div>

            <span className="text-[11px] font-mono text-slate-400">
              {userEmail ? userEmail : isGuest ? 'Guest Session (Local)' : 'Learner'}
            </span>
          </div>

          {workspaceTab === 'verification' ? (
            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div>
                  <h2 className="text-base font-semibold text-slate-100">
                    Deterministic Ledger &amp; Formula Audit
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Checks actual Mode 1, Mode 2 Stocks, Mutual Funds, and Learning Centre
                    records without altering any saved values.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void sendMessage(
                      'Summarise my Data Verification Engine audit results, highlighting verified facts and any inconsistencies.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask AI to Explain Audit</span>
                </button>
              </div>

              <div className="space-y-3">
                {snapshot.verificationIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className={`p-4 rounded-xl border text-xs space-y-2 ${
                      issue.status === 'verified'
                        ? 'bg-[#0F141C] border-[#264739]'
                        : issue.status === 'warning'
                          ? 'bg-[#262016]/75 border-[#54462D]'
                          : 'bg-[#291B1F]/80 border-[#59333A]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold text-slate-100">
                        {issue.status === 'verified' ? (
                          <CheckCircle2 className="w-4 h-4 text-[#68AD87] shrink-0" />
                        ) : issue.status === 'warning' ? (
                          <AlertTriangle className="w-4 h-4 text-[#C89F5D] shrink-0" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 text-[#CC7B82] shrink-0" />
                        )}
                        <span>{issue.title}</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {issue.module}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] bg-black/25 rounded-lg p-2.5">
                      <div>
                        <span className="text-slate-400">Expected: </span>
                        <span className="text-slate-200">{issue.expectedValue}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Actual: </span>
                        <span className="text-slate-200">{issue.actualValue}</span>
                      </div>
                    </div>

                    <p className="text-slate-300 leading-relaxed">{issue.explanation}</p>
                    {issue.suggestedCorrection && (
                      <p className="text-[#DEC089] font-medium">
                        Suggested Correction: {issue.suggestedCorrection}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : workspaceTab === 'quiz' ? (
            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div>
                  <h2 className="text-base font-semibold text-slate-100">
                    Personalized Weakness Practice Quiz
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Questions targeted to your quiz history, Mode 1 mistakes, and active simulation modules.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateQuiz}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-[#7BB1B4] border border-slate-700 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>New Questions</span>
                </button>
              </div>

              <div className="space-y-4">
                {quizQuestions.map((q, qIdx) => {
                  const chosen = quizAnswers[q.id];
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl bg-[#0F141C] border border-slate-800/90 space-y-3 text-xs"
                    >
                      <div className="text-[11px] font-mono text-[#6EA3A7]">
                        Q{qIdx + 1} · {q.topic}
                      </div>
                      <div className="text-sm font-medium text-slate-100">
                        {q.prompt}
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = chosen === optIdx;
                          const isCorrect = q.correctIndex === optIdx;
                          let style =
                            'bg-[#161E2A] border-slate-800 text-slate-300 hover:border-slate-600';
                          if (quizSubmitted) {
                            if (isCorrect) {
                              style =
                                'bg-[#172B23] border-[#376852] text-[#B2D5C0]';
                            } else if (isSelected) {
                              style = 'bg-[#291B1F] border-[#6D3D44]/70 text-[#E8B8BC]';
                            }
                          } else if (isSelected) {
                            style = 'bg-[#192B32] border-[#3B6D73] text-[#B8D7D9]';
                          }
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={quizSubmitted}
                              onClick={() =>
                                setQuizAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: optIdx,
                                }))
                              }
                              className={`text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer disabled:cursor-default ${style}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {quizSubmitted && (
                        <p className="text-xs text-slate-300 bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 leading-relaxed">
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                {!quizSubmitted ? (
                  <button
                    type="button"
                    disabled={Object.keys(quizAnswers).length < quizQuestions.length}
                    onClick={() => setQuizSubmitted(true)}
                    className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-50 text-slate-100 font-semibold text-xs cursor-pointer"
                  >
                    Check Answers ({Object.keys(quizAnswers).length}/
                    {quizQuestions.length})
                  </button>
                ) : (
                  <div className="text-xs font-mono text-[#79B895]">
                    Score:{' '}
                    {
                      quizQuestions.filter(
                        (q) => quizAnswers[q.id] === q.correctIndex
                      ).length
                    }
                    /{quizQuestions.length} correct
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Active Context Callout if stock/fund/blind selected */}
              {(snapshot.activeStockContext ||
                snapshot.activeFundContext ||
                snapshot.mode1.activeBlindPromptContext) && (
                <div className="px-5 py-2.5 bg-[#0F141C] border-b border-slate-800/80 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                  <span className="truncate">
                    {snapshot.mode1.blindLockActive
                      ? 'Active Mode 1 Chart Loaded (Identity Locked until Reveal)'
                      : snapshot.activeStockContext
                        ? `Context Active: ${snapshot.activeStockContext.split('\n')[0]}`
                        : snapshot.activeFundContext
                          ? `Context Active: ${snapshot.activeFundContext.split('\n')[0]}`
                          : 'Active Mode 1 Scenario Loaded'}
                  </span>
                  <span className="font-mono text-[11px] text-[#C89F5D] shrink-0">
                    Educational · No Live Orders
                  </span>
                </div>
              )}

              {/* Message Feed */}
              <div className="p-5 space-y-4 min-h-[380px] max-h-[540px] overflow-y-auto">
                {activeConversation?.messages.length === 0 ? (
                  <div className="space-y-4 py-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-[#192B32] border border-[#2E555E] text-[#7BB1B4] shrink-0">
                        <HelpCircle className="w-5 h-5" />
                      </div>
                      <div className="space-y-2 text-sm text-slate-300">
                        <p className="font-semibold text-slate-100">
                          Welcome to your unified TIAKI_LEARN AI Tutor.
                        </p>
                        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                          Ask about your Mode 1 Blind Time Machine decisions, Mode 2 stock
                          fundamentals &amp; charts, portfolio P&amp;L and sector allocation,
                          mutual funds, Learning Centre lessons, or calculation consistency
                          checks. Pick a prompt below or type any question.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                      {suggestedQuestions.map((promptText) => (
                        <button
                          key={promptText}
                          type="button"
                          onClick={() => void sendMessage(promptText)}
                          className="text-left px-3.5 py-2.5 rounded-lg bg-[#0F141C] hover:bg-slate-800/80 border border-slate-800 hover:border-[#4B8288] text-xs text-slate-200 transition-colors cursor-pointer"
                        >
                          {promptText}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {activeConversation?.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex items-start gap-3 ${
                          msg.role === 'user' ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {msg.role === 'assistant' && (
                          <div className="p-2 rounded-lg bg-[#192B32] border border-[#2E555E] text-[#7BB1B4] shrink-0 mt-0.5">
                            <Bot className="w-4 h-4" />
                          </div>
                        )}
                        <div
                          className={`max-w-[85%] rounded-xl px-4 py-3 text-xs sm:text-sm leading-relaxed space-y-1.5 ${
                            msg.role === 'user'
                              ? 'bg-[#192B32] border border-[#3B6D73] text-slate-100'
                              : 'bg-[#0F141C] border border-slate-800/90 text-slate-200'
                          }`}
                        >
                          <div className="whitespace-pre-line">{msg.content}</div>
                          {msg.disclaimer && (
                            <div className="pt-1.5 border-t border-slate-800/80 text-[11px] text-slate-500">
                              {msg.disclaimer}
                            </div>
                          )}
                        </div>
                        {msg.role === 'user' && (
                          <div className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 shrink-0 mt-0.5">
                            <User className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    ))}

                    {sending && (
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-[#192B32] border border-[#2E555E] text-[#7BB1B4] shrink-0">
                          <Bot className="w-4 h-4" />
                        </div>
                        <div className="rounded-xl px-4 py-3 bg-[#0F141C] border border-slate-800/90 text-xs text-slate-400">
                          Analysing your verified portfolio, chart context, and learning history...
                        </div>
                      </div>
                    )}
                  </>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Error Alert */}
              {chatError && (
                <div
                  role="alert"
                  className="mx-5 mb-3 p-3 rounded-lg bg-[#291B1F]/90 border border-[#59333A] flex flex-wrap items-center justify-between gap-2 text-xs text-[#DFA0A5]"
                >
                  <span>{chatError}</span>
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(lastFailedPrompt)}
                      className="px-2.5 py-1 rounded bg-[#592C33] hover:bg-[#6E3740] text-slate-100 font-medium cursor-pointer transition-colors"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}

              {/* Suggested Quick Prompts Strip when conversation active */}
              {activeConversation && activeConversation.messages.length > 0 && (
                <div className="px-5 pb-2 flex items-center gap-2 overflow-x-auto">
                  {suggestedQuestions.slice(0, 4).map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={sending}
                      onClick={() => void sendMessage(q)}
                      className="px-2.5 py-1 rounded-md bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {/* Composer Form */}
              <form
                onSubmit={handleSubmitForm}
                className="p-4 border-t border-slate-800/90 bg-[#131A24] space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    maxLength={1000}
                    placeholder={
                      snapshot.mode1.blindLockActive
                        ? 'Ask about visible candles, volume, or risk rules (identity stays hidden)...'
                        : 'Ask about Mode 1, stocks, P&L, mutual funds, calculations, or next lessons...'
                    }
                    className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#0F141C] border border-slate-700 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !inputText.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-50 text-slate-100 font-semibold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span>Ask Tutor</span>
                  </button>
                </div>
                <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Educational simulation assistant only — never executes orders or gives
                    investment advice.
                  </span>
                  <span>
                    Mode 2 stocks P&amp;L: {formatSignedINR(snapshot.mode2Stocks.unrealisedPnl)} unrealised
                  </span>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
