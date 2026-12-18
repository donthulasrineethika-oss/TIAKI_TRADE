import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { BarChart3, Bot, Layers, LineChart, LogIn, LogOut, RotateCcw } from 'lucide-react';
import { AuthView } from './components/AuthView';
import { CentralAiTutorView } from './components/ai-tutor/CentralAiTutorView';
import { CandlestickChart } from './components/CandlestickChart';
import { DecisionPanel } from './components/DecisionPanel';
import { GuideView } from './components/GuideView';
import { LearningIntroFlow } from './components/LearningIntroFlow';
import type { RecordTutorAttemptPayload } from './components/IntroPartOne';
import { LessonsView } from './components/LessonsView';
import { ModeSelector } from './components/ModeSelector';
import { PracticePortalShell } from './components/practice/PracticePortalShell';
import { MarketDataNotice } from './components/common/MarketDataNotice';
import { SessionSummary } from './components/SessionSummary';
import { TradeLogView } from './components/TradeLogView';
import { TUTOR_LESSONS } from './data/tutorCurriculum';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { AiTutorContextHint, AiTutorOriginMode } from './types/aiTutor';
import {
  REVEAL_CANDLES_COUNT,
  STARTING_BALANCE,
  STOCK_SCENARIOS,
  VISIBLE_CANDLES_COUNT,
} from './data/scenarios';
import {
  ActiveTab,
  BlindHolding,
  GamePhase,
  RoundResult,
  SavedGameState,
  StockScenario,
  TradeDecision,
} from './types/game';
import {
  computeHoldingsMarketValue,
  executeBlindTrade,
  executeInstantHoldingSell,
  getHoldingForScenario,
  roundCurrency,
} from './utils/blindTimeMachineEngine';
import {
  formatINR,
  formatSignedINR,
  formatSignedPercent,
} from './utils/format';

const STORAGE_KEY = 'time_machine_session_v1';
const INTRO_STORAGE_PREFIX = 'time_machine_intro_v1_';

type AppStage = 'intro' | 'mode_select' | 'blind' | 'practice' | 'tutor';

interface IntroProgressState {
  completed: boolean;
  completedConceptIds: string[];
  questionsAttempted: number;
  correctAnswers: number;
  incorrectAnswers: number;
  topicsNeedingRevision: string[];
}

function emptyIntroProgress(): IntroProgressState {
  return {
    completed: false,
    completedConceptIds: [],
    questionsAttempted: 0,
    correctAnswers: 0,
    incorrectAnswers: 0,
    topicsNeedingRevision: [],
  };
}

function loadIntroProgress(ownerKey: string): IntroProgressState {
  try {
    const raw = localStorage.getItem(`${INTRO_STORAGE_PREFIX}${ownerKey}`);
    if (!raw) return emptyIntroProgress();
    const parsed = JSON.parse(raw) as Partial<IntroProgressState>;
    const validMicroIds = new Set(
      TUTOR_LESSONS.flatMap((lesson) => lesson.concepts.map((c) => c.id))
    );
    return {
      completed: Boolean(parsed.completed),
      completedConceptIds: Array.isArray(parsed.completedConceptIds)
        ? parsed.completedConceptIds.filter(
            (id): id is string => typeof id === 'string' && validMicroIds.has(id)
          )
        : [],
      questionsAttempted:
        typeof parsed.questionsAttempted === 'number' &&
        parsed.questionsAttempted >= 0
          ? parsed.questionsAttempted
          : 0,
      correctAnswers:
        typeof parsed.correctAnswers === 'number' && parsed.correctAnswers >= 0
          ? parsed.correctAnswers
          : 0,
      incorrectAnswers:
        typeof parsed.incorrectAnswers === 'number' &&
        parsed.incorrectAnswers >= 0
          ? parsed.incorrectAnswers
          : 0,
      topicsNeedingRevision: Array.isArray(parsed.topicsNeedingRevision)
        ? parsed.topicsNeedingRevision.filter(
            (id): id is string => typeof id === 'string'
          )
        : [],
    };
  } catch {
    return emptyIntroProgress();
  }
}

function shuffleIds(ids: string[]): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function loadSavedSession(): SavedGameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameState;
    if (
      typeof parsed.roundIndex === 'number' &&
      typeof parsed.portfolioBalance === 'number' &&
      Array.isArray(parsed.results) &&
      Array.isArray(parsed.scenarioOrder) &&
      parsed.scenarioOrder.length === STOCK_SCENARIOS.length
    ) {
      const seenKeys = new Set<string>();
      const cleanResults = parsed.results.filter((r, idx) => {
        if (!r || typeof r.scenarioId !== 'string') return false;
        const dedupeKey = r.id ?? `legacy-${r.scenarioId}-${r.roundNumber ?? idx}`;
        if (seenKeys.has(dedupeKey)) return false;
        seenKeys.add(dedupeKey);
        return true;
      });

      const cleanHoldings: BlindHolding[] = Array.isArray(parsed.holdings)
        ? parsed.holdings.filter(
            (h): h is BlindHolding =>
              Boolean(h) &&
              typeof h.scenarioId === 'string' &&
              typeof h.shares === 'number' &&
              h.shares > 0 &&
              typeof h.avgBuyPrice === 'number' &&
              h.avgBuyPrice > 0
          )
        : [];

      const lastResult = cleanResults[cleanResults.length - 1];
      const reconciledCash =
        typeof parsed.virtualCash === 'number' && Number.isFinite(parsed.virtualCash)
          ? roundCurrency(parsed.virtualCash)
          : lastResult && typeof lastResult.virtualCashAfter === 'number'
            ? roundCurrency(lastResult.virtualCashAfter)
            : cleanResults.length > 0
              ? roundCurrency(lastResult.portfolioAfter)
              : STARTING_BALANCE;

      const reconciledBalance = roundCurrency(
        reconciledCash + computeHoldingsMarketValue(cleanHoldings)
      );

      return {
        ...parsed,
        results: cleanResults,
        holdings: cleanHoldings,
        virtualCash: reconciledCash,
        portfolioBalance: reconciledBalance,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const initialSaved = useMemo(() => loadSavedSession(), []);

  const [scenarioOrder, setScenarioOrder] = useState<string[]>(
    () => initialSaved?.scenarioOrder ?? STOCK_SCENARIOS.map((s) => s.id)
  );
  const [roundIndex, setRoundIndex] = useState<number>(
    () => initialSaved?.roundIndex ?? 0
  );
  const [virtualCash, setVirtualCash] = useState<number>(
    () => initialSaved?.virtualCash ?? initialSaved?.portfolioBalance ?? STARTING_BALANCE
  );
  const [holdings, setHoldings] = useState<BlindHolding[]>(
    () => initialSaved?.holdings ?? []
  );
  const [results, setResults] = useState<RoundResult[]>(
    () => initialSaved?.results ?? []
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');
  const [phase, setPhase] = useState<GamePhase>(() =>
    initialSaved && initialSaved.roundIndex >= STOCK_SCENARIOS.length
      ? 'summary'
      : 'analyzing'
  );
  const [decision, setDecision] = useState<TradeDecision | null>(null);
  const [activeQuantity, setActiveQuantity] = useState<number>(0);
  const [revealedSteps, setRevealedSteps] = useState<number>(0);

  const [showEma, setShowEma] = useState<boolean>(true);
  const [showVolume, setShowVolume] = useState<boolean>(true);

  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(() =>
    Boolean(isSupabaseConfigured && supabase)
  );
  const [guestMode, setGuestMode] = useState<boolean>(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash.includes('type=recovery');
  });
  const [authBanner, setAuthBanner] = useState<string | null>(null);
  const [authUrlError, setAuthUrlError] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(window.location.search);
    return (
      hashParams.get('error_description') ||
      searchParams.get('error_description') ||
      null
    );
  });
  const [signingOut, setSigningOut] = useState<boolean>(false);

  const [introProgress, setIntroProgress] = useState<IntroProgressState>(() =>
    loadIntroProgress('guest')
  );
  const [appStage, setAppStage] = useState<AppStage>(() =>
    loadIntroProgress('guest').completed ? 'mode_select' : 'intro'
  );
  const [tutorReturnStage, setTutorReturnStage] = useState<'mode_select' | 'blind'>('mode_select');
  const [tutorHint, setTutorHint] = useState<AiTutorContextHint>({
    originMode: 'main',
    originSection: 'mode_select',
  });

  const timerRef = useRef<number | null>(null);
  const decisionLockedRef = useRef<boolean>(false);

  // Sync Supabase Auth session & handle verification / password-recovery callbacks
  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      setAuthChecking(false);
      return;
    }

    const hadSignupRedirect = window.location.hash.includes('type=signup');

    client.auth
      .getSession()
      .then(({ data }) => {
        setSession(data.session);
        if (data.session && hadSignupRedirect) {
          setAuthBanner('Email verified and signed in.');
        }
      })
      .finally(() => {
        setAuthChecking(false);
      });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setGuestMode(false);
      } else if (event === 'SIGNED_IN') {
        setGuestMode(false);
        setAuthUrlError(null);
        if (hadSignupRedirect) {
          setAuthBanner('Email verified and signed in.');
        }
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const introOwnerKey = session?.user?.id ?? 'guest';

  useEffect(() => {
    const loaded = loadIntroProgress(introOwnerKey);
    setIntroProgress(loaded);
    setAppStage((prev) => {
      if (!loaded.completed) return 'intro';
      return prev === 'intro' ? 'mode_select' : prev;
    });
  }, [introOwnerKey]);

  const saveIntroProgress = useCallback(
    (next: IntroProgressState) => {
      setIntroProgress(next);
      try {
        localStorage.setItem(
          `${INTRO_STORAGE_PREFIX}${introOwnerKey}`,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage errors
      }
    },
    [introOwnerKey]
  );

  const handleRecordTutorAttempt = useCallback(
    ({ conceptId, lessonId, isCorrect, isRetry }: RecordTutorAttemptPayload) => {
      setIntroProgress((prev) => {
        const nextCompletedIds =
          isCorrect && !prev.completedConceptIds.includes(conceptId)
            ? [...prev.completedConceptIds, conceptId]
            : prev.completedConceptIds;

        const lesson = TUTOR_LESSONS.find((l) => l.id === lessonId);
        const lessonFullyCompleted = lesson
          ? lesson.concepts.every((c) => nextCompletedIds.includes(c.id))
          : false;

        let nextRevision = prev.topicsNeedingRevision;
        if (!isCorrect) {
          if (!nextRevision.includes(lessonId)) {
            nextRevision = [...nextRevision, lessonId];
          }
        } else if (isRetry || lessonFullyCompleted) {
          nextRevision = nextRevision.filter((id) => id !== lessonId);
        }

        const next: IntroProgressState = {
          ...prev,
          completedConceptIds: nextCompletedIds,
          questionsAttempted: prev.questionsAttempted + 1,
          correctAnswers: prev.correctAnswers + (isCorrect ? 1 : 0),
          incorrectAnswers: prev.incorrectAnswers + (isCorrect ? 0 : 1),
          topicsNeedingRevision: nextRevision,
        };

        try {
          localStorage.setItem(
            `${INTRO_STORAGE_PREFIX}${introOwnerKey}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    },
    [introOwnerKey]
  );

  const handleCompleteIntroduction = useCallback(() => {
    saveIntroProgress({
      ...introProgress,
      completed: true,
    });
    setAppStage('mode_select');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [introProgress, saveIntroProgress]);

  const handleSignOut = useCallback(async () => {
    if (!supabase) return;
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
      setSession(null);
      setGuestMode(false);
      setIsPasswordRecovery(false);
      setAuthBanner(null);
    } finally {
      setSigningOut(false);
    }
  }, []);

  const orderedScenarios = useMemo(() => {
    const map = new Map<string, StockScenario>();
    STOCK_SCENARIOS.forEach((s) => map.set(s.id, s));
    return scenarioOrder
      .map((id) => map.get(id))
      .filter((s): s is StockScenario => Boolean(s));
  }, [scenarioOrder]);

  const currentScenario =
    orderedScenarios[Math.min(roundIndex, orderedScenarios.length - 1)];

  const portfolioBalance = useMemo(
    () => roundCurrency(virtualCash + computeHoldingsMarketValue(holdings)),
    [virtualCash, holdings]
  );

  // Persist session progress in localStorage
  useEffect(() => {
    const stateToSave: SavedGameState = {
      roundIndex,
      portfolioBalance,
      virtualCash,
      holdings,
      results,
      scenarioOrder,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore storage quota errors
    }
  }, [roundIndex, portfolioBalance, virtualCash, holdings, results, scenarioOrder]);

  const clearRevealTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearRevealTimer, [clearRevealTimer]);

  const scenarioEntryCount =
    currentScenario?.decisionCandleCount ?? VISIBLE_CANDLES_COUNT;

  const currentHolding = useMemo(
    () =>
      currentScenario
        ? getHoldingForScenario(holdings, currentScenario.id)
        : null,
    [holdings, currentScenario]
  );

  const finalizeRound = useCallback(
    (chosen: TradeDecision, qty: number) => {
      if (!currentScenario) return;
      const entryIndex = scenarioEntryCount - 1;
      const exitIndex = scenarioEntryCount + REVEAL_CANDLES_COUNT - 1;
      const entryPrice = currentScenario.candles[entryIndex].close;
      const exitPrice = currentScenario.candles[exitIndex].close;

      try {
        const executed = executeBlindTrade({
          scenario: currentScenario,
          decision: chosen,
          quantity: qty,
          entryPrice,
          exitPrice,
          virtualCash,
          holdings,
          roundNumber: results.length + 1,
        });

        setVirtualCash(executed.nextCash);
        setHoldings(executed.nextHoldings);
        setResults((prev) => [...prev, executed.roundResult]);
        setPhase('revealed');
      } catch {
        decisionLockedRef.current = false;
        setPhase('analyzing');
      }
    },
    [currentScenario, holdings, results.length, scenarioEntryCount, virtualCash]
  );

  const handleConfirmDecision = useCallback(
    (choice: TradeDecision, quantity: number) => {
      if (phase !== 'analyzing' || decisionLockedRef.current) return;
      decisionLockedRef.current = true;
      clearRevealTimer();
      setDecision(choice);
      setActiveQuantity(quantity);
      setRevealedSteps(0);
      setPhase('revealing');

      let step = 0;
      timerRef.current = window.setInterval(() => {
        step += 1;
        setRevealedSteps(step);
        if (step >= REVEAL_CANDLES_COUNT) {
          clearRevealTimer();
          finalizeRound(choice, quantity);
        }
      }, 95);
    },
    [clearRevealTimer, finalizeRound, phase]
  );

  const handleSkipAnimation = useCallback(() => {
    if (phase !== 'revealing' || !decision) return;
    clearRevealTimer();
    setRevealedSteps(REVEAL_CANDLES_COUNT);
    finalizeRound(decision, activeQuantity);
  }, [activeQuantity, clearRevealTimer, decision, finalizeRound, phase]);

  const handleSellHeldAtReveal = useCallback(
    (quantity: number) => {
      if (!currentScenario || phase !== 'revealed') return;
      const exitIndex = scenarioEntryCount + REVEAL_CANDLES_COUNT - 1;
      const executionPrice = currentScenario.candles[exitIndex].close;
      try {
        const executed = executeInstantHoldingSell({
          scenario: currentScenario,
          quantity,
          executionPrice,
          virtualCash,
          holdings,
          roundNumber: results.length + 1,
        });
        setVirtualCash(executed.nextCash);
        setHoldings(executed.nextHoldings);
        setResults((prev) => [...prev, executed.roundResult]);
      } catch {
        // Validation already surfaces in DecisionPanel
      }
    },
    [currentScenario, holdings, phase, results.length, scenarioEntryCount, virtualCash]
  );

  const handleRetradeCurrentAsset = useCallback(() => {
    clearRevealTimer();
    decisionLockedRef.current = false;
    setDecision(null);
    setActiveQuantity(0);
    setRevealedSteps(0);
    setPhase('analyzing');
  }, [clearRevealTimer]);

  const handleTradeHoldingFromLog = useCallback(
    (scenarioId: string) => {
      const idx = orderedScenarios.findIndex((s) => s.id === scenarioId);
      if (idx < 0) return;
      clearRevealTimer();
      decisionLockedRef.current = false;
      setRoundIndex(idx);
      setDecision(null);
      setActiveQuantity(0);
      setRevealedSteps(0);
      setPhase('analyzing');
      setActiveTab('simulator');
    },
    [clearRevealTimer, orderedScenarios]
  );

  const handleNextRound = useCallback(() => {
    if (roundIndex + 1 >= orderedScenarios.length) {
      setRoundIndex(orderedScenarios.length);
      setPhase('summary');
      return;
    }
    decisionLockedRef.current = false;
    setRoundIndex((prev) => prev + 1);
    setDecision(null);
    setActiveQuantity(0);
    setRevealedSteps(0);
    setPhase('analyzing');
  }, [orderedScenarios.length, roundIndex]);

  const handleResetGame = useCallback(
    (shuffle = false, keepPortfolio = false) => {
      clearRevealTimer();
      decisionLockedRef.current = false;
      const nextOrder = shuffle
        ? shuffleIds(STOCK_SCENARIOS.map((s) => s.id))
        : STOCK_SCENARIOS.map((s) => s.id);
      setScenarioOrder(nextOrder);
      setRoundIndex(0);
      if (!keepPortfolio) {
        setVirtualCash(STARTING_BALANCE);
        setHoldings([]);
        setResults([]);
      }
      setDecision(null);
      setActiveQuantity(0);
      setRevealedSteps(0);
      setPhase('analyzing');
      setActiveTab('simulator');
    },
    [clearRevealTimer]
  );

  const showAuthGate = isPasswordRecovery || (!session && !guestMode);

  // Keyboard shortcut: Enter advances after reveal (never bypasses trade confirmation)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        showAuthGate ||
        authChecking ||
        appStage !== 'blind' ||
        activeTab !== 'simulator'
      ) {
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (phase === 'revealed' && e.key === 'Enter') {
        handleNextRound();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, appStage, authChecking, handleNextRound, phase, showAuthGate]);

  const visibleCandlesCount = scenarioEntryCount + revealedSteps;
  const entryCandle = currentScenario?.candles[scenarioEntryCount - 1];
  const latestCandle =
    currentScenario?.candles[
      Math.min(visibleCandlesCount - 1, currentScenario.candles.length - 1)
    ];

  // Live unrealized net worth preview while animating reveal
  const liveDisplayBalance = useMemo(() => {
    if (
      phase === 'revealing' &&
      decision === 'BUY' &&
      entryCandle &&
      latestCandle &&
      activeQuantity > 0
    ) {
      const liveTradeDelta = roundCurrency(
        (latestCandle.close - entryCandle.close) * activeQuantity
      );
      return roundCurrency(Math.max(0, portfolioBalance + liveTradeDelta));
    }
    return portfolioBalance;
  }, [
    activeQuantity,
    decision,
    entryCandle,
    latestCandle,
    phase,
    portfolioBalance,
  ]);

  const holdingsValue = useMemo(
    () => computeHoldingsMarketValue(holdings),
    [holdings]
  );
  const totalPnl = liveDisplayBalance - STARTING_BALANCE;
  const totalPnlPct = (totalPnl / STARTING_BALANCE) * 100;
  const displayRoundNumber = Math.min(roundIndex + 1, orderedScenarios.length);

  const mode1TutorPayload = useMemo(
    () => ({
      virtualCash,
      holdings,
      results,
      scenarios: orderedScenarios,
      roundIndex,
    }),
    [holdings, orderedScenarios, results, roundIndex, virtualCash]
  );

  const openCentralTutorFromTop = useCallback(
    (
      originMode: AiTutorOriginMode,
      originSection: string,
      prompt?: string
    ) => {
      setTutorReturnStage(originMode === 'blind' ? 'blind' : 'mode_select');
      setTutorHint({
        originMode,
        originSection,
        activeBlindScenarioId:
          originMode === 'blind' ? currentScenario?.id ?? null : null,
        activeBlindPhase: originMode === 'blind' ? phase : null,
        initialPrompt: prompt ?? null,
      });
      setAppStage('tutor');
    },
    [currentScenario?.id, phase]
  );

  if (
    !authChecking &&
    !showAuthGate &&
    introProgress.completed &&
    appStage === 'practice'
  ) {
    return (
      <PracticePortalShell
        userId={session?.user?.id ?? null}
        userEmail={session?.user?.email ?? null}
        isGuest={guestMode}
        accessToken={session?.access_token ?? null}
        mode1Data={mode1TutorPayload}
        introProgress={introProgress}
        onBackToModeSelector={() => setAppStage('mode_select')}
        onSwitchToBlindMode={() => {
          setActiveTab('simulator');
          setAppStage('blind');
        }}
        onSignOut={handleSignOut}
        onRequestSignIn={() => setGuestMode(false)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0F141C] text-slate-100">
      {/* Top Bar Contract: 3 zones (Wordmark — Nav Links — Primary Action) */}
      <header className="border-b border-slate-800/90 bg-[#131A24]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => {
              if (!introProgress.completed) {
                setAppStage('intro');
              } else {
                setAppStage('mode_select');
              }
            }}
            className="font-display text-lg font-bold tracking-wider text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E888E] rounded"
          >
            TIAKI_LEARN
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          {!showAuthGate && !authChecking && appStage === 'blind' ? (
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-sm font-medium"
            >
              {(
                [
                  { id: 'simulator', label: 'Simulator' },
                  { id: 'log', label: 'Trade Log' },
                  { id: 'lessons', label: 'Market Lessons' },
                  { id: 'guide', label: 'Chart Guide' },
                ] as { id: ActiveTab; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === item.id
                      ? 'text-[#7BB1B4] border-[#538F94]'
                      : 'text-slate-400 border-transparent hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => openCentralTutorFromTop('blind', activeTab)}
                className="inline-flex items-center gap-1.5 py-1 border-b-2 border-transparent text-[#7BB1B4] hover:text-[#A4CDCF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5 shrink-0" />
                <span>AI Tutor</span>
              </button>
            </nav>
          ) : !showAuthGate && !authChecking && introProgress.completed ? (
            <nav
              aria-label="Mode navigation"
              className="hidden md:flex items-center gap-6 text-sm font-medium"
            >
              <button
                type="button"
                onClick={() => setAppStage('blind')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  appStage === 'blind'
                    ? 'text-[#7BB1B4] border-[#538F94]'
                    : 'text-slate-400 border-transparent hover:text-slate-100'
                }`}
              >
                Blind Time Machine
              </button>
              <button
                type="button"
                onClick={() => setAppStage('practice')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  appStage === 'practice'
                    ? 'text-[#7BB1B4] border-[#538F94]'
                    : 'text-slate-400 border-transparent hover:text-slate-100'
                }`}
              >
                Smart Investment Practice
              </button>
              <button
                type="button"
                onClick={() => openCentralTutorFromTop('main', appStage)}
                className={`inline-flex items-center gap-1.5 py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  appStage === 'tutor'
                    ? 'text-[#7BB1B4] border-[#538F94]'
                    : 'text-[#6EA3A7] border-transparent hover:text-[#A4CDCF]'
                }`}
              >
                <Bot className="w-3.5 h-3.5 shrink-0" />
                <span>Central AI Tutor</span>
              </button>
            </nav>
          ) : (
            <div className="hidden md:block" />
          )}

          {/* Zone 3: Single primary auth action */}
          <div className="shrink-0">
            {session && !isPasswordRecovery ? (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800/90 hover:bg-slate-700 disabled:opacity-60 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E888E]"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
              </button>
            ) : !showAuthGate ? (
              <button
                type="button"
                onClick={() => setGuestMode(false)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-100 bg-[#2B6E73] hover:bg-[#348086] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E888E]"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Sign In</span>
              </button>
            ) : !isPasswordRecovery && !authChecking ? (
              <button
                type="button"
                onClick={() => setGuestMode(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E888E]"
              >
                <span>Guest Mode</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Mobile Navigation Strip */}
        {!showAuthGate && !authChecking && appStage === 'blind' && (
          <nav
            aria-label="Mobile navigation"
            className="flex md:hidden items-center justify-between border-t border-slate-800/80 px-4 py-2 gap-2 overflow-x-auto"
          >
            {(
              [
                { id: 'simulator', label: 'Simulator' },
                { id: 'log', label: 'Trade Log' },
                { id: 'lessons', label: 'Lessons' },
                { id: 'guide', label: 'Guide' },
              ] as { id: ActiveTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'text-slate-400'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => openCentralTutorFromTop('blind', activeTab)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium text-[#7BB1B4] bg-[#161E2A] border border-[#284850] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5 shrink-0" />
              <span>AI Tutor</span>
            </button>
          </nav>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {authChecking ? (
          <div className="max-w-md mx-auto my-12 bg-[#161E2A] border border-slate-800/90 rounded-xl p-8 text-center">
            <div className="text-sm font-mono text-slate-300">
              Checking account session...
            </div>
          </div>
        ) : showAuthGate ? (
          <AuthView
            initialMode={isPasswordRecovery ? 'update_password' : 'login'}
            initialError={authUrlError}
            onContinueAsGuest={
              isPasswordRecovery ? undefined : () => setGuestMode(true)
            }
            onPasswordUpdated={() => {
              setIsPasswordRecovery(false);
              setAuthBanner('Password updated successfully.');
            }}
          />
        ) : (
          <>
            {authBanner && (
              <div className="mb-4 bg-[#172B23]/90 border border-[#264739] rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#9BC7AE]">
                <span>{authBanner}</span>
                <button
                  type="button"
                  onClick={() => setAuthBanner(null)}
                  className="text-[#79B895] hover:text-[#B2D5C0] font-medium cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}
            {appStage === 'intro' || !introProgress.completed ? (
              <LearningIntroFlow
                introCompleted={introProgress.completed}
                tutorMetrics={{
                  completedConceptIds: introProgress.completedConceptIds,
                  questionsAttempted: introProgress.questionsAttempted,
                  correctAnswers: introProgress.correctAnswers,
                  incorrectAnswers: introProgress.incorrectAnswers,
                  topicsNeedingRevision: introProgress.topicsNeedingRevision,
                }}
                onRecordTutorAttempt={handleRecordTutorAttempt}
                onCompleteIntroduction={handleCompleteIntroduction}
                onReturnToModes={
                  introProgress.completed
                    ? () => setAppStage('mode_select')
                    : undefined
                }
              />
            ) : appStage === 'mode_select' ? (
              <ModeSelector
                onSelectBlindMode={() => {
                  setActiveTab('simulator');
                  setAppStage('blind');
                }}
                onSelectPracticeMode={() => setAppStage('practice')}
                onReviewIntroduction={() => setAppStage('intro')}
                onOpenCentralTutor={() =>
                  openCentralTutorFromTop('main', 'mode_select')
                }
              />
            ) : appStage === 'tutor' ? (
              <CentralAiTutorView
                userId={session?.user?.id ?? null}
                userEmail={session?.user?.email ?? null}
                isGuest={guestMode}
                accessToken={session?.access_token ?? null}
                mode1Data={mode1TutorPayload}
                introProgress={introProgress}
                contextHint={tutorHint}
                onBack={() => setAppStage(tutorReturnStage)}
                onBackLabel={
                  tutorReturnStage === 'blind'
                    ? 'Back to Blind Time Machine'
                    : 'Back to Mode Selector'
                }
                onOpenLearningCentre={() => setAppStage('practice')}
              />
            ) : (
              <>
                {activeTab === 'simulator' && (
                  <>
                    {/* Visible Simulation Disclaimer */}
                    <div className="mb-3 bg-[#161E2A] border border-[#54462D] rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#C89F5D]">
                        EDUCATIONAL SIMULATION — VIRTUAL MONEY ONLY
                      </span>
                      <span className="text-slate-400">
                        Mode 1 · Blind Time Machine
                      </span>
                    </div>
                {/* Workspace Telemetry Toolbar: Round Progress & Virtual Portfolio Balance */}
                <div className="mb-5 bg-[#161E2A] border border-slate-800/90 rounded-xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
                  {/* Round Progress */}
                  <div className="flex items-center gap-4">
                    <div>
                      <div className="text-xs text-slate-400">
                        Round Progress
                      </div>
                      <div className="text-sm font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
                        {phase === 'summary'
                          ? `Completed ${orderedScenarios.length} of ${orderedScenarios.length}`
                          : `Round ${displayRoundNumber} of ${orderedScenarios.length}`}
                      </div>
                    </div>
                    <div
                      className="hidden sm:flex items-center gap-1.5"
                      aria-label="Round progress indicator"
                    >
                      {orderedScenarios.map((sc, idx) => {
                        const done = idx < roundIndex;
                        const current =
                          idx === roundIndex && phase !== 'summary';
                        return (
                          <span
                            key={sc.id}
                            className={`h-1.5 rounded-full transition-all ${
                              current
                                ? 'w-6 bg-[#5A9A9D]'
                                : done
                                  ? 'w-3 bg-[#3D8262]/80'
                                  : 'w-3 bg-slate-800'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Portfolio Balance, Cash, Total Return & Session Controls */}
                  <div className="flex flex-wrap items-center gap-5 sm:gap-7">
                    <div>
                      <div className="text-xs text-slate-400">
                        Virtual Net Worth
                      </div>
                      <div className="text-base sm:text-lg font-mono font-bold text-slate-100 tabular-nums">
                        {formatINR(liveDisplayBalance, true)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">
                        Available Cash
                      </div>
                      <div className="text-sm sm:text-base font-mono font-semibold text-[#7BB1B4] tabular-nums">
                        {formatINR(virtualCash, true)}
                      </div>
                    </div>
                    {holdings.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('log')}
                        className="text-left cursor-pointer hover:opacity-90"
                      >
                        <div className="text-xs text-slate-400">
                          Holdings ({holdings.length})
                        </div>
                        <div className="text-sm sm:text-base font-mono font-semibold text-slate-200 tabular-nums underline decoration-slate-700 underline-offset-4">
                          {formatINR(holdingsValue, true)}
                        </div>
                      </button>
                    )}
                    <div>
                      <div className="text-xs text-slate-400">
                        Session Return
                      </div>
                      <div
                        className={`text-sm sm:text-base font-mono font-semibold tabular-nums ${
                          totalPnl > 0
                            ? 'text-[#68AD87]'
                            : totalPnl < 0
                              ? 'text-[#CC7B82]'
                              : 'text-slate-300'
                        }`}
                      >
                        {totalPnl > 0 ? '▲ ' : totalPnl < 0 ? '▼ ' : ''}
                        {formatSignedINR(totalPnl)} (
                        {formatSignedPercent(totalPnlPct)})
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {session?.user?.email && (
                        <span className="hidden xl:inline text-xs font-mono text-slate-400 truncate max-w-[190px]">
                          {session.user.email}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setAppStage('mode_select')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#7BB1B4] bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E888E]"
                      >
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span>Switch Mode</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetGame(false)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E888E]"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>Reset Session</span>
                      </button>
                    </div>
                  </div>
                </div>

            {phase === 'summary' ? (
              <SessionSummary
                results={results}
                virtualCash={virtualCash}
                holdings={holdings}
                finalBalance={portfolioBalance}
                onPlayAgain={(shuffle, keepPortfolio) =>
                  handleResetGame(shuffle, keepPortfolio)
                }
              />
            ) : currentScenario && entryCandle && latestCandle ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Left / Main Chart Stage (8 cols on desktop) */}
                <div className="lg:col-span-8 flex flex-col gap-3">
                  {/* Chart Context Header + Indicator Toggles */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                      <span className="font-display font-semibold text-slate-100">
                        {phase === 'revealed'
                          ? `${currentScenario.companyName} (${currentScenario.ticker})`
                          : currentScenario.anonymousCode}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="text-xs text-slate-400 font-mono">
                        {phase === 'revealed'
                          ? currentScenario.historicalPeriod
                          : currentScenario.timeframeLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowEma((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                          showEma
                            ? 'bg-slate-800 text-[#C89F5D] border-slate-700'
                            : 'bg-[#161E2A] text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        <LineChart className="w-3.5 h-3.5 shrink-0" />
                        <span>20 EMA</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowVolume((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                          showVolume
                            ? 'bg-slate-800 text-[#7BB1B4] border-slate-700'
                            : 'bg-[#161E2A] text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                        <span>Volume</span>
                      </button>
                    </div>
                  </div>

                  <CandlestickChart
                    candles={currentScenario.candles}
                    visibleCount={visibleCandlesCount}
                    decisionCandleIndex={scenarioEntryCount}
                    currencySymbol={currentScenario.currencySymbol}
                    phase={phase}
                    decision={decision}
                    showEma={showEma}
                    showVolume={showVolume}
                  />
                  <MarketDataNotice
                    variant="inline"
                    instrumentIdentifier={currentScenario.id}
                    blindLockActive={phase !== 'revealed'}
                    hideArchiveStaleWarning
                  />
                </div>

                {/* Right Decision & Educational Debrief Deck (4 cols on desktop) */}
                <div className="lg:col-span-4">
                  <DecisionPanel
                    scenario={currentScenario}
                    phase={phase}
                    decision={decision}
                    activeQuantity={activeQuantity}
                    virtualCash={virtualCash}
                    currentHolding={currentHolding}
                    onConfirmDecision={handleConfirmDecision}
                    onSkipAnimation={handleSkipAnimation}
                    onNextRound={handleNextRound}
                    onSellHeldAtReveal={handleSellHeldAtReveal}
                    onRetradeCurrentAsset={handleRetradeCurrentAsset}
                    entryPrice={entryCandle.close}
                    currentPrice={latestCandle.close}
                    entryCandleIndex={scenarioEntryCount}
                    revealedSteps={revealedSteps}
                    completedResult={
                      phase === 'revealed'
                        ? results[results.length - 1]
                        : undefined
                    }
                    isLastRound={roundIndex + 1 >= orderedScenarios.length}
                    onAskAiTutor={(prompt) =>
                      openCentralTutorFromTop('blind', 'simulator', prompt)
                    }
                  />
                </div>
              </div>
            ) : null}
          </>
        )}

        {activeTab === 'log' && (
          <TradeLogView
            results={results}
            virtualCash={virtualCash}
            holdings={holdings}
            onGoToSimulator={() => setActiveTab('simulator')}
            onTradeHolding={handleTradeHoldingFromLog}
          />
        )}

        {activeTab === 'lessons' && (
          <LessonsView
            scenarios={orderedScenarios}
            results={results}
            onGoToSimulator={() => setActiveTab('simulator')}
          />
        )}

        {activeTab === 'guide' && (
          <GuideView onGoToSimulator={() => setActiveTab('simulator')} />
        )}
              </>
            )}
          </>
        )}
      </main>

      {/* Quiet Educational Footer */}
      <footer className="border-t border-slate-800/80 py-4 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            TIAKI_LEARN · Educational stock market learning simulation
          </span>
          <span>
            Virtual currency only · Historical sample scenarios · Not investment
            advice
          </span>
        </div>
      </footer>
    </div>
  );
}
