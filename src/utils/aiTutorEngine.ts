import { STARTING_BALANCE } from '../data/scenarios';
import { TUTOR_LESSONS } from '../data/tutorCurriculum';
import {
  LEARNING_COURSES,
  LEARNING_LESSONS,
  LEARNING_QUIZ_QUESTIONS,
} from '../data/learningCentreData';
import {
  AiTutorContextHint,
  AiTutorQuizQuestion,
  CentralTutorSnapshot,
  DataVerificationIssue,
  LearnerLevel,
  LearningAnalyticsSummary,
  Mode1AnalyticsSummary,
  Mode2MfAnalyticsSummary,
  Mode2StockAnalyticsSummary,
} from '../types/aiTutor';
import { BlindHolding, RoundResult, StockScenario } from '../types/game';
import { LearningCentreState, LearningCourse, LearningLesson } from '../types/learningCentre';
import { MfPortfolioState, MutualFundScheme } from '../types/mutualFunds';
import { PracticeCompany, PracticePortfolioState } from '../types/practice';
import {
  computeHoldingsMarketValue,
  computeTotalUnrealisedPnl,
  roundCurrency,
} from './blindTimeMachineEngine';
import { computeLearningDashboardMetrics, getCourseCompletionStats } from './learningCentreEngine';
import { computeMfPortfolioValuation, INITIAL_MF_VIRTUAL_CASH } from './mutualFundEngine';
import {
  getAvailableCash,
  getReservedCash,
  PRACTICE_STARTING_CASH,
} from './practiceOrderEngine';

export interface IntroProgressInput {
  completed: boolean;
  completedConceptIds?: string[];
  questionsAttempted: number;
  correctAnswers: number;
  incorrectAnswers: number;
  topicsNeedingRevision: string[];
}

export interface UnifiedTutorInput {
  mode1: {
    virtualCash: number;
    holdings: BlindHolding[];
    results: RoundResult[];
    scenarios: StockScenario[];
    roundIndex: number;
  };
  introProgress: IntroProgressInput;
  mode2Stocks: {
    portfolio: PracticePortfolioState;
    companies: PracticeCompany[];
    watchlistIds: string[];
  };
  mode2MutualFunds: {
    portfolio: MfPortfolioState;
    funds: MutualFundScheme[];
  };
  learningCentre: {
    state: LearningCentreState;
    courses?: LearningCourse[];
    lessons?: LearningLesson[];
  };
  contextHint: AiTutorContextHint;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function sanitizeBlindLabel(
  text: string,
  activeScenario: StockScenario | undefined,
  blindLockActive: boolean
): string {
  if (!blindLockActive || !activeScenario) return text;
  let out = text;
  if (activeScenario.companyName) {
    out = out.split(activeScenario.companyName).join(activeScenario.anonymousCode);
  }
  if (activeScenario.ticker) {
    out = out.split(activeScenario.ticker).join('LOCKED_ASSET');
  }
  return out;
}

function computeMode1Summary(
  input: UnifiedTutorInput['mode1'],
  contextHint: AiTutorContextHint
): Mode1AnalyticsSummary {
  const { virtualCash, holdings, results, scenarios } = input;
  const blindLockActive =
    contextHint.originMode === 'blind' &&
    (contextHint.activeBlindPhase === 'analyzing' ||
      contextHint.activeBlindPhase === 'revealing');

  const activeScenario = contextHint.activeBlindScenarioId
    ? scenarios.find((s) => s.id === contextHint.activeBlindScenarioId)
    : undefined;

  const totalDecisions = results.length;
  const buyCount = results.filter((r) => r.decision === 'BUY').length;
  const sellCount = results.filter((r) => r.decision === 'SELL').length;
  const skipCount = results.filter((r) => r.decision === 'SKIP').length;
  const goodCallCount = results.filter((r) => r.wasGoodCall).length;
  const accuracyPct =
    totalDecisions > 0 ? Math.round((goodCallCount / totalDecisions) * 100) : 0;

  const holdingsValue = computeHoldingsMarketValue(holdings);
  const netWorth = roundCurrency(virtualCash + holdingsValue);
  const realisedPnl = roundCurrency(
    results.reduce((sum, r) => sum + (r.realisedPnl ?? 0), 0)
  );
  const unrealisedPnl = computeTotalUnrealisedPnl(holdings);
  const totalReturnPct = round2(
    ((netWorth - STARTING_BALANCE) / STARTING_BALANCE) * 100
  );

  // Best & worst completed trades (ignore SKIP unless only skips exist)
  const executedTrades = results.filter((r) => r.decision !== 'SKIP');
  let bestDecisionLabel: string | null = null;
  let worstDecisionLabel: string | null = null;

  if (executedTrades.length > 0) {
    const sorted = [...executedTrades].sort((a, b) => b.pnlAmount - a.pnlAmount);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];
    bestDecisionLabel = sanitizeBlindLabel(
      `${best.decision} ${best.ticker} (${best.pnlAmount >= 0 ? '+' : '-'}₹${Math.abs(Math.round(best.pnlAmount)).toLocaleString('en-IN')})`,
      activeScenario,
      blindLockActive
    );
    worstDecisionLabel = sanitizeBlindLabel(
      `${worst.decision} ${worst.ticker} (${worst.pnlAmount >= 0 ? '+' : '-'}₹${Math.abs(Math.round(worst.pnlAmount)).toLocaleString('en-IN')})`,
      activeScenario,
      blindLockActive
    );
  }

  // Repeated mistake pattern detection from historical records
  const repeatedMistakes: string[] = [];
  const weakBuys = results.filter(
    (r) => r.decision === 'BUY' && r.marketReturnPercent <= -5
  );
  if (weakBuys.length >= 2) {
    repeatedMistakes.push(
      `Repeatedly bought ahead of drawdowns (${weakBuys.length} BUY trades fell 5%+ after entry).`
    );
  }

  const earlySells = results.filter(
    (r) => r.decision === 'SELL' && r.marketReturnPercent >= 5
  );
  if (earlySells.length >= 2) {
    repeatedMistakes.push(
      `Exited too early before continuation rallies (${earlySells.length} SELL decisions preceded 5%+ gains).`
    );
  }

  const missedBreakouts = results.filter(
    (r) =>
      r.decision === 'SKIP' &&
      r.marketReturnPercent >= 10 &&
      (r.skipHypothetical?.hypotheticalBuyPnl ?? 0) > 0
  );
  if (missedBreakouts.length >= 2) {
    repeatedMistakes.push(
      `Skipped multiple strong upward trends (${missedBreakouts.length} skipped charts rallied 10%+).`
    );
  }

  for (const h of holdings) {
    const posVal = h.shares * h.lastKnownPrice;
    if (netWorth > 0 && posVal / netWorth > 0.6) {
      const label =
        blindLockActive && activeScenario?.id === h.scenarioId
          ? activeScenario.anonymousCode
          : h.ticker;
      repeatedMistakes.push(
        `Concentration risk in Mode 1: ${label} represents ${Math.round((posVal / netWorth) * 100)}% of Mode 1 virtual net worth.`
      );
    }
  }

  // Active Blind Chart context strictly honoring the blind lock rule
  let activeBlindPromptContext: string | null = null;
  if (activeScenario) {
    const entryCount = activeScenario.decisionCandleCount ?? 50;
    const visibleCandles = activeScenario.candles.slice(0, entryCount);
    const firstC = visibleCandles[0];
    const lastC = visibleCandles[visibleCandles.length - 1];
    const highVisible = visibleCandles.length
      ? Math.max(...visibleCandles.map((c) => c.high))
      : 0;
    const lowVisible = visibleCandles.length
      ? Math.min(...visibleCandles.map((c) => c.low))
      : 0;
    const heldInActive = holdings.find((h) => h.scenarioId === activeScenario.id);

    if (blindLockActive && firstC && lastC) {
      activeBlindPromptContext = [
        `BLIND LOCK ACTIVE (DO NOT REVEAL COMPANY IDENTITY, TICKER, OR HISTORICAL DATE — NONE ARE PROVIDED):`,
        `Chart Identifier: ${activeScenario.anonymousCode} (${activeScenario.timeframeLabel})`,
        `Visible Historical Window: ${visibleCandles.length} candles up to decision entry`,
        `Visible Entry Price: ${activeScenario.currencySymbol}${lastC.close.toFixed(2)} | Visible Range High: ${activeScenario.currencySymbol}${highVisible.toFixed(2)} | Low: ${activeScenario.currencySymbol}${lowVisible.toFixed(2)}`,
        `Visible Volume on Entry Candle: ${lastC.volume.toLocaleString('en-IN')} shares`,
        heldInActive
          ? `User Open Virtual Position in this blind asset: ${heldInActive.shares} shares @ avg ${activeScenario.currencySymbol}${heldInActive.avgBuyPrice.toFixed(2)}`
          : 'User Open Virtual Position in this blind asset: 0 shares',
      ].join('\n');
    } else if (!blindLockActive && firstC && lastC) {
      const latestResultForScenario = [...results]
        .reverse()
        .find((r) => r.scenarioId === activeScenario.id);
      activeBlindPromptContext = [
        `Revealed Mode 1 Scenario: ${activeScenario.companyName} (${activeScenario.ticker}, ${activeScenario.exchange}) · Period: ${activeScenario.historicalPeriod}`,
        `Chart Clue: ${activeScenario.chartClue}`,
        `20-Session Outcome: ${activeScenario.whatHappened}`,
        `Core Lesson: ${activeScenario.lessonTitle} — ${activeScenario.lessonLearned}`,
        latestResultForScenario
          ? `User Latest Round Result: ${latestResultForScenario.decision} ${latestResultForScenario.quantity ?? 0} sh | Entry ${activeScenario.currencySymbol}${latestResultForScenario.entryPrice.toFixed(2)} → Exit ${activeScenario.currencySymbol}${latestResultForScenario.exitPrice.toFixed(2)} | P&L ${latestResultForScenario.pnlAmount >= 0 ? '+' : '-'}₹${Math.abs(Math.round(latestResultForScenario.pnlAmount)).toLocaleString('en-IN')} (${latestResultForScenario.marketReturnPercent >= 0 ? '+' : ''}${latestResultForScenario.marketReturnPercent.toFixed(2)}%)`
          : 'User has not yet finalized a decision on this revealed chart.',
      ].join('\n');
    }
  }

  return {
    totalDecisions,
    buyCount,
    sellCount,
    skipCount,
    goodCallCount,
    accuracyPct,
    virtualCash,
    holdingsCount: holdings.length,
    holdingsValue,
    netWorth,
    realisedPnl,
    unrealisedPnl,
    totalReturnPct,
    bestDecisionLabel,
    worstDecisionLabel,
    repeatedMistakes,
    blindLockActive,
    activeBlindPromptContext,
  };
}

function computeMode2StockSummary(
  input: UnifiedTutorInput['mode2Stocks']
): Mode2StockAnalyticsSummary {
  const { portfolio, companies, watchlistIds } = input;
  const companyMap = new Map(companies.map((c) => [c.id, c]));
  const reservedCash = getReservedCash(portfolio.orders);
  const availableCash = getAvailableCash(portfolio);

  let investedCost = 0;
  let holdingsMarketValue = 0;
  const sectorMap = new Map<string, number>();

  const topHoldings = portfolio.holdings
    .map((h) => {
      const comp = companyMap.get(h.companyId);
      const currentPrice = comp?.ltp ?? h.avgBuyPrice;
      const cost = h.quantity * h.avgBuyPrice;
      const mkt = h.quantity * currentPrice;
      investedCost += cost;
      holdingsMarketValue += mkt;
      sectorMap.set(h.sector, (sectorMap.get(h.sector) ?? 0) + mkt);
      return {
        companyId: h.companyId,
        ticker: h.ticker,
        name: h.companyName,
        quantity: h.quantity,
        avgBuyPrice: round2(h.avgBuyPrice),
        currentPrice: round2(currentPrice),
        unrealisedPnl: round2(mkt - cost),
        marketValue: mkt,
      };
    })
    .sort((a, b) => b.marketValue - a.marketValue)
    .slice(0, 6)
    .map(({ marketValue: _mv, ...rest }) => rest);

  investedCost = round2(investedCost);
  holdingsMarketValue = round2(holdingsMarketValue);
  const unrealisedPnl = round2(holdingsMarketValue - investedCost);
  const netWorth = round2(portfolio.cashBalance + holdingsMarketValue);
  const totalReturnPct = round2(
    ((netWorth - PRACTICE_STARTING_CASH) / PRACTICE_STARTING_CASH) * 100
  );

  const sectorBreakdown = Array.from(sectorMap.entries())
    .map(([sector, value]) => ({
      sector,
      value: round2(value),
      pct:
        holdingsMarketValue > 0
          ? round2((value / holdingsMarketValue) * 100)
          : 0,
    }))
    .sort((a, b) => b.value - a.value);

  const sellTxs = portfolio.transactions.filter((t) => t.side === 'SELL');
  const profitableSells = sellTxs.filter((t) => (t.realisedPnl ?? 0) > 0).length;
  const unprofitableSells = sellTxs.filter((t) => (t.realisedPnl ?? 0) < 0).length;

  return {
    startingCash: PRACTICE_STARTING_CASH,
    cashBalance: round2(portfolio.cashBalance),
    reservedCash: round2(reservedCash),
    availableCash: round2(availableCash),
    investedCost,
    holdingsMarketValue,
    realisedPnl: round2(portfolio.realisedPnl),
    unrealisedPnl,
    netWorth,
    totalReturnPct,
    totalOrders: portfolio.orders.length,
    executedOrders: portfolio.orders.filter((o) => o.status === 'EXECUTED').length,
    pendingOrders: portfolio.orders.filter((o) => o.status === 'PENDING').length,
    buyTrades: portfolio.transactions.filter((t) => t.side === 'BUY').length,
    sellTrades: sellTxs.length,
    profitableSells,
    unprofitableSells,
    holdingsCount: portfolio.holdings.length,
    sectorBreakdown,
    topHoldings,
    watchlistCount: watchlistIds.length,
  };
}

function computeMode2MfSummary(
  input: UnifiedTutorInput['mode2MutualFunds']
): Mode2MfAnalyticsSummary {
  const { portfolio, funds } = input;
  const val = computeMfPortfolioValuation(portfolio, funds);
  const netWorth = round2(val.totalNetWorth);
  const totalReturnPct = round2(
    ((netWorth - INITIAL_MF_VIRTUAL_CASH) / INITIAL_MF_VIRTUAL_CASH) * 100
  );

  let weightedExpenseSum = 0;
  let directVal = 0;
  let regularVal = 0;
  let knownExpenseWeight = 0;

  for (const row of val.holdingRows) {
    if (row.holding.planType === 'Direct') {
      directVal += row.currentValue;
    } else {
      regularVal += row.currentValue;
    }
    if (row.fund && Number.isFinite(row.fund.expenseRatioPct)) {
      weightedExpenseSum += row.currentValue * row.fund.expenseRatioPct;
      knownExpenseWeight += row.currentValue;
    }
  }

  return {
    startingCash: INITIAL_MF_VIRTUAL_CASH,
    cashBalance: round2(val.cashBalance),
    investedCost: round2(val.investedValue),
    marketValue: round2(val.currentValue),
    realisedPnl: round2(val.totalRealisedPnl),
    unrealisedPnl: round2(val.totalUnrealisedPnl),
    netWorth,
    totalReturnPct,
    holdingsCount: val.holdingRows.length,
    totalTransactions: portfolio.transactions.length,
    purchaseCount: portfolio.transactions.filter((t) => t.side === 'PURCHASE').length,
    redemptionCount: portfolio.transactions.filter((t) => t.side === 'REDEMPTION')
      .length,
    weightedExpenseRatioPct:
      knownExpenseWeight > 0
        ? round2(weightedExpenseSum / knownExpenseWeight)
        : null,
    categoryBreakdown: val.categoryAllocation.map((c) => ({
      category: c.category,
      value: round2(c.currentValue),
      pct: round2(c.pct),
    })),
    planMix: {
      directPct:
        val.currentValue > 0 ? round2((directVal / val.currentValue) * 100) : 0,
      regularPct:
        val.currentValue > 0 ? round2((regularVal / val.currentValue) * 100) : 0,
    },
  };
}

function computeLearningSummary(
  input: UnifiedTutorInput['learningCentre'],
  introProgress: IntroProgressInput,
  mode1: Mode1AnalyticsSummary,
  mode2Stocks: Mode2StockAnalyticsSummary,
  mode2Mf: Mode2MfAnalyticsSummary
): LearningAnalyticsSummary {
  const courses = input.courses ?? LEARNING_COURSES;
  const lessons = input.lessons ?? LEARNING_LESSONS;
  const { state } = input;
  const metrics = computeLearningDashboardMetrics(state, courses, lessons);

  const weakCourseTitles: string[] = [];
  const recommendedLessons: LearningAnalyticsSummary['recommendedLessons'] = [];
  const seenLessonIds = new Set<string>();

  const pushLesson = (course: LearningCourse, lesson: LearningLesson, reason: string) => {
    if (seenLessonIds.has(lesson.id) || recommendedLessons.length >= 4) return;
    seenLessonIds.add(lesson.id);
    recommendedLessons.push({
      lessonId: lesson.id,
      courseId: course.id,
      courseCode: course.code,
      title: lesson.title,
      reason,
    });
  };

  for (const course of courses) {
    const stats = getCourseCompletionStats(state, course.id, lessons);
    if (stats.attemptCount > 0 && stats.bestQuizPct < 70) {
      weakCourseTitles.push(course.title);
      const incomplete = lessons
        .filter((l) => l.courseId === course.id && !state.lessonProgress[l.id]?.completed)
        .sort((a, b) => a.orderIndex - b.orderIndex)[0];
      const fallbackLesson =
        incomplete ??
        lessons.filter((l) => l.courseId === course.id)[0];
      if (fallbackLesson) {
        pushLesson(
          course,
          fallbackLesson,
          `Your best quiz score in ${course.title} is ${stats.bestQuizPct}% (below 70% pass target).`
        );
      }
    }
  }

  // Recommend Technical Analysis or Risk & Diversification if Mode 1 has mistakes
  if (mode1.repeatedMistakes.length > 0) {
    const techCourse = courses.find((c) => c.slug === 'technical-analysis');
    if (techCourse) {
      const nextTech = lessons
        .filter((l) => l.courseId === techCourse.id && !state.lessonProgress[l.id]?.completed)
        .sort((a, b) => a.orderIndex - b.orderIndex)[0];
      if (nextTech) {
        pushLesson(
          techCourse,
          nextTech,
          'Helps address recurring chart-timing mistakes spotted in Mode 1.'
        );
      }
    }
  }

  // Recommend Risk & Diversification if stock concentration > 50%
  if (mode2Stocks.sectorBreakdown[0]?.pct > 50) {
    const riskCourse = courses.find((c) => c.slug === 'risk-and-diversification');
    if (riskCourse) {
      const nextRisk = lessons
        .filter((l) => l.courseId === riskCourse.id && !state.lessonProgress[l.id]?.completed)
        .sort((a, b) => a.orderIndex - b.orderIndex)[0];
      if (nextRisk) {
        pushLesson(
          riskCourse,
          nextRisk,
          `${mode2Stocks.sectorBreakdown[0].sector} is ${mode2Stocks.sectorBreakdown[0].pct}% of your stock portfolio.`
        );
      }
    }
  }

  // Recommend Mutual Funds course if active in MF without completing course F
  if (mode2Mf.holdingsCount > 0) {
    const mfCourse = courses.find((c) => c.slug === 'mutual-funds-fundamentals');
    if (mfCourse) {
      const mfNext = lessons
        .filter((l) => l.courseId === mfCourse.id && !state.lessonProgress[l.id]?.completed)
        .sort((a, b) => a.orderIndex - b.orderIndex)[0];
      if (mfNext) {
        pushLesson(
          mfCourse,
          mfNext,
          'Supports your active Mutual Funds simulation holdings.'
        );
      }
    }
  }

  // Fallback foundational recommendations
  for (const course of courses) {
    if (recommendedLessons.length >= 4) break;
    const nextL = lessons
      .filter((l) => l.courseId === course.id && !state.lessonProgress[l.id]?.completed)
      .sort((a, b) => a.orderIndex - b.orderIndex)[0];
    if (nextL) {
      pushLesson(course, nextL, `Continue structured learning in ${course.title}.`);
    }
  }

  const introTitleMap = new Map(TUTOR_LESSONS.map((l) => [l.id, l.title]));
  const introRevisionTopics = introProgress.topicsNeedingRevision.map(
    (id) => introTitleMap.get(id) ?? id
  );

  return {
    introCompleted: introProgress.completed,
    introCorrect: introProgress.correctAnswers,
    introAttempted: introProgress.questionsAttempted,
    introRevisionTopics,
    enrolledCourses: metrics.totalEnrolled,
    completedCourses: metrics.coursesCompleted,
    completedLessons: metrics.lessonsCompleted,
    totalLessons: metrics.totalLessons,
    overallProgressPct: metrics.overallProgressPct,
    quizAttemptsCount: state.quizAttempts.length,
    averageQuizScorePct: metrics.quizAveragePct,
    certificatesCount: state.certificates.length,
    weakCourseTitles,
    recommendedLessons,
  };
}

export function runDataVerificationChecks(
  input: UnifiedTutorInput
): DataVerificationIssue[] {
  const issues: DataVerificationIssue[] = [];

  // 1. Mode 2 Stocks: Replay chronological executed transactions
  const { portfolio, companies } = input.mode2Stocks;
  const companyMap = new Map(companies.map((c) => [c.id, c]));
  const chronoTx = [...portfolio.transactions]
    .reverse()
    .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

  let expectedCash = PRACTICE_STARTING_CASH;
  let expectedRealised = 0;
  const expectedHoldings = new Map<string, { ticker: string; qty: number; avgBuy: number }>();

  for (const tx of chronoTx) {
    const cur = expectedHoldings.get(tx.companyId) ?? {
      ticker: tx.ticker,
      qty: 0,
      avgBuy: 0,
    };
    if (tx.side === 'BUY') {
      expectedCash = round2(expectedCash - tx.totalValue - tx.simulatedFee);
      const nextQty = cur.qty + tx.quantity;
      const nextAvg =
        nextQty > 0
          ? round2((cur.qty * cur.avgBuy + tx.totalValue) / nextQty)
          : 0;
      expectedHoldings.set(tx.companyId, {
        ticker: tx.ticker,
        qty: nextQty,
        avgBuy: nextAvg,
      });
    } else {
      expectedCash = round2(expectedCash + tx.totalValue - tx.simulatedFee);
      const computedRealised = round2((tx.price - cur.avgBuy) * tx.quantity);
      expectedRealised = round2(expectedRealised + computedRealised);
      const remQty = cur.qty - tx.quantity;
      if (remQty > 0) {
        expectedHoldings.set(tx.companyId, {
          ticker: tx.ticker,
          qty: remQty,
          avgBuy: cur.avgBuy,
        });
      } else {
        expectedHoldings.delete(tx.companyId);
      }
    }
  }

  const looksLikeResetState =
    chronoTx.length > 0 &&
    portfolio.cashBalance === PRACTICE_STARTING_CASH &&
    portfolio.holdings.length === 0 &&
    portfolio.realisedPnl === 0;

  if (looksLikeResetState) {
    issues.push({
      id: 'm2-cash-reset-note',
      module: 'Mode 2: Virtual Stocks & Orders',
      title: 'Mode 2 Cash & Portfolio Reset Alignment',
      status: 'warning',
      expectedValue: `₹${PRACTICE_STARTING_CASH.toLocaleString('en-IN')} post-reset`,
      actualValue: `₹${portfolio.cashBalance.toLocaleString('en-IN')} (${chronoTx.length} historical tx preserved)`,
      explanation:
        'Historical transactions from before a virtual portfolio reset remain in the immutable ledger while active balance is reset to ₹1,00,000.',
      suggestedCorrection: null,
    });
  } else {
    const cashDiff = Math.abs(portfolio.cashBalance - expectedCash);
    const reserved = getReservedCash(portfolio.orders);
    const available = getAvailableCash(portfolio);
    const availableOk = Math.abs(available - Math.max(0, round2(portfolio.cashBalance - reserved))) <= 0.05;

    issues.push({
      id: 'm2-cash-check',
      module: 'Mode 2: Virtual Stocks & Orders',
      title: 'Mode 2 Virtual Cash Balance Consistency',
      status: cashDiff <= 1.0 && availableOk ? 'verified' : 'mismatch',
      expectedValue: `₹${expectedCash.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      actualValue: `₹${portfolio.cashBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      explanation:
        cashDiff <= 1.0 && availableOk
          ? `Cash balance and pending limit reserve (₹${reserved.toLocaleString('en-IN')}) match all ${chronoTx.length} executed stock transactions.`
          : `Replaying ${chronoTx.length} chronological stock transactions produces ₹${expectedCash.toLocaleString('en-IN')}, which differs from stored cashBalance ₹${portfolio.cashBalance.toLocaleString('en-IN')}.`,
      suggestedCorrection:
        cashDiff <= 1.0 && availableOk
          ? null
          : 'Review recent BUY/SELL transactions or recalculate cash balance from verified transaction history.',
    });

    // 2. Holdings quantity check
    const qtyMismatches: string[] = [];
    const actualHoldingMap = new Map(portfolio.holdings.map((h) => [h.companyId, h]));
    const allCompIds = new Set([...expectedHoldings.keys(), ...actualHoldingMap.keys()]);

    for (const cid of allCompIds) {
      const expQ = expectedHoldings.get(cid)?.qty ?? 0;
      const actH = actualHoldingMap.get(cid);
      const actQ = actH?.quantity ?? 0;
      const ticker = actH?.ticker ?? expectedHoldings.get(cid)?.ticker ?? cid;
      if (expQ !== actQ) {
        qtyMismatches.push(`${ticker}: expected ${expQ} sh, stored ${actQ} sh`);
      }
    }

    issues.push({
      id: 'm2-holdings-qty',
      module: 'Mode 2: Virtual Stocks & Orders',
      title: 'Mode 2 Holdings Share Quantities',
      status: qtyMismatches.length === 0 ? 'verified' : 'mismatch',
      expectedValue: `${expectedHoldings.size} open stock positions matching net fills`,
      actualValue:
        qtyMismatches.length === 0
          ? `${portfolio.holdings.length} open stock positions verified`
          : qtyMismatches.join('; '),
      explanation:
        qtyMismatches.length === 0
          ? 'All open stock share counts equal total executed BUY shares minus SELL shares.'
          : `Quantity mismatch detected against executed trade ledger: ${qtyMismatches.join('; ')}.`,
      suggestedCorrection:
        qtyMismatches.length === 0
          ? null
          : 'Reconcile holdings quantity against net executed BUY minus SELL transactions.',
    });

    // 3. Weighted average buy price check
    const avgMismatches: string[] = [];
    for (const h of portfolio.holdings) {
      const exp = expectedHoldings.get(h.companyId);
      if (exp && Math.abs(h.avgBuyPrice - exp.avgBuy) > 0.5) {
        avgMismatches.push(
          `${h.ticker}: expected ₹${exp.avgBuy.toFixed(2)}, stored ₹${h.avgBuyPrice.toFixed(2)}`
        );
      }
    }

    issues.push({
      id: 'm2-avg-buy',
      module: 'Mode 2: Virtual Stocks & Orders',
      title: 'Weighted-Average Stock Buy Price',
      status: avgMismatches.length === 0 ? 'verified' : 'mismatch',
      expectedValue: 'Matches weighted cost basis across BUY fills',
      actualValue:
        avgMismatches.length === 0
          ? `Verified across ${portfolio.holdings.length} holdings`
          : avgMismatches.join('; '),
      explanation:
        avgMismatches.length === 0
          ? 'Every open holding average buy price aligns with weighted-average BUY fill prices.'
          : `Weighted-average price discrepancy: ${avgMismatches.join('; ')}.`,
      suggestedCorrection:
        avgMismatches.length === 0
          ? null
          : 'Recompute weighted average cost basis chronologically across BUY executions.',
    });

    // 4. Mode 2 Realised & Unrealised P&L + Net Worth
    const realisedDiff = Math.abs(portfolio.realisedPnl - expectedRealised);
    let calcUnrealised = 0;
    let calcMktVal = 0;
    for (const h of portfolio.holdings) {
      const ltp = companyMap.get(h.companyId)?.ltp ?? h.avgBuyPrice;
      calcMktVal += h.quantity * ltp;
      calcUnrealised += h.quantity * (ltp - h.avgBuyPrice);
    }
    const calcNetWorth = round2(portfolio.cashBalance + calcMktVal);

    issues.push({
      id: 'm2-pnl-networth',
      module: 'Mode 2: Virtual Stocks & Orders',
      title: 'Mode 2 P&L & Net Worth Formula',
      status:
        realisedDiff <= 1.5 && Number.isFinite(calcNetWorth) && calcNetWorth >= 0
          ? 'verified'
          : 'mismatch',
      expectedValue: `Realised ${expectedRealised >= 0 ? '+' : '-'}₹${Math.abs(expectedRealised).toFixed(2)} | Net Worth ₹${calcNetWorth.toLocaleString('en-IN')}`,
      actualValue: `Realised ${portfolio.realisedPnl >= 0 ? '+' : '-'}₹${Math.abs(portfolio.realisedPnl).toFixed(2)} | Unrealised ${calcUnrealised >= 0 ? '+' : '-'}₹${Math.abs(calcUnrealised).toFixed(2)}`,
      explanation:
        realisedDiff <= 1.5
          ? 'Stored realised P&L matches completed SELL trades and Net Worth equals Cash + Holdings Market Value.'
          : `Stored realised P&L (₹${portfolio.realisedPnl.toFixed(2)}) differs from SELL transaction replay (₹${expectedRealised.toFixed(2)}).`,
      suggestedCorrection:
        realisedDiff <= 1.5
          ? null
          : 'Recalculate cumulative realised P&L from executed SELL orders.',
    });
  }

  // 5. Mode 2 Orders vs Transactions Cross-Check
  const executedOrders = portfolio.orders.filter((o) => o.status === 'EXECUTED');
  const txOrderIds = new Set(portfolio.transactions.map((t) => t.orderId));
  const missingTxForOrder = executedOrders.filter((o) => !txOrderIds.has(o.id));
  issues.push({
    id: 'm2-order-tx-sync',
    module: 'Mode 2: Virtual Stocks & Orders',
    title: 'Order Book & Transaction Ledger Parity',
    status: missingTxForOrder.length === 0 ? 'verified' : 'mismatch',
    expectedValue: `${executedOrders.length} executed orders matched to ledger rows`,
    actualValue:
      missingTxForOrder.length === 0
        ? `${executedOrders.length}/${executedOrders.length} executed orders matched`
        : `${missingTxForOrder.length} executed order(s) missing transaction rows`,
    explanation:
      missingTxForOrder.length === 0
        ? 'Every executed virtual stock order corresponds to an immutable transaction record.'
        : `Executed order IDs missing in transaction history: ${missingTxForOrder.map((o) => o.id).join(', ')}.`,
    suggestedCorrection:
      missingTxForOrder.length === 0
        ? null
        : 'Sync missing transaction records or audit cloud order persistence.',
  });

  // 6. Mode 2 Mutual Funds Verification
  const mf = input.mode2MutualFunds.portfolio;
  const mfChrono = [...mf.transactions]
    .reverse()
    .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  let expMfCash = INITIAL_MF_VIRTUAL_CASH;
  let expMfRealised = 0;
  const expMfHoldings = new Map<string, { name: string; units: number; avgNav: number }>();

  for (const tx of mfChrono) {
    const cur = expMfHoldings.get(tx.fundId) ?? {
      name: tx.fundName,
      units: 0,
      avgNav: 0,
    };
    if (tx.side === 'PURCHASE') {
      expMfCash = round2(Math.max(0, expMfCash - tx.amount));
      const newUnits = cur.units + tx.units;
      const newAvg =
        newUnits > 0
          ? (cur.units * cur.avgNav + tx.units * tx.nav) / newUnits
          : 0;
      expMfHoldings.set(tx.fundId, {
        name: tx.fundName,
        units: newUnits,
        avgNav: newAvg,
      });
    } else {
      expMfCash = round2(expMfCash + tx.amount);
      const gain = round2(tx.amount - tx.units * cur.avgNav);
      expMfRealised = round2(expMfRealised + gain);
      const remUnits = cur.units - tx.units;
      if (remUnits > 0.0005) {
        expMfHoldings.set(tx.fundId, {
          name: tx.fundName,
          units: remUnits,
          avgNav: cur.avgNav,
        });
      } else {
        expMfHoldings.delete(tx.fundId);
      }
    }
  }

  const mfCashDiff = Math.abs(mf.cashBalance - expMfCash);
  const mfRealisedDiff = Math.abs(mf.realisedPnl - expMfRealised);
  const mfUnitIssues: string[] = [];
  const actualMfMap = new Map(mf.holdings.map((h) => [h.fundId, h]));
  for (const fid of new Set([...expMfHoldings.keys(), ...actualMfMap.keys()])) {
    const exp = expMfHoldings.get(fid);
    const act = actualMfMap.get(fid);
    const expU = exp?.units ?? 0;
    const actU = act?.units ?? 0;
    if (Math.abs(expU - actU) > 0.02) {
      mfUnitIssues.push(
        `${act?.fundName ?? exp?.name ?? fid}: expected ${expU.toFixed(3)} units, stored ${actU.toFixed(3)}`
      );
    } else if (exp && act && Math.abs(exp.avgNav - act.avgBuyNav) > 0.05) {
      mfUnitIssues.push(
        `${act.fundName}: avg NAV expected ₹${exp.avgNav.toFixed(2)}, stored ₹${act.avgBuyNav.toFixed(2)}`
      );
    }
  }

  const mfOk = mfCashDiff <= 1.5 && mfRealisedDiff <= 1.5 && mfUnitIssues.length === 0;
  issues.push({
    id: 'mf-consistency',
    module: 'Mode 2: Mutual Funds',
    title: 'Mutual Fund Cash, Units & Average NAV',
    status: mfOk ? 'verified' : 'mismatch',
    expectedValue: `Cash ₹${expMfCash.toLocaleString('en-IN')} · ${expMfHoldings.size} fund(s)`,
    actualValue: mfOk
      ? `Cash ₹${mf.cashBalance.toLocaleString('en-IN')} · ${mf.holdings.length} fund(s) verified`
      : [
          mfCashDiff > 1.5
            ? `Cash mismatch (expected ₹${expMfCash.toFixed(2)}, actual ₹${mf.cashBalance.toFixed(2)})`
            : '',
          mfRealisedDiff > 1.5
            ? `Realised P&L mismatch (expected ₹${expMfRealised.toFixed(2)}, actual ₹${mf.realisedPnl.toFixed(2)})`
            : '',
          ...mfUnitIssues,
        ]
          .filter(Boolean)
          .join('; '),
    explanation: mfOk
      ? `Mutual fund cash, unit counts, weighted-average buy NAVs, and realised P&L match ${mfChrono.length} MF transactions.`
      : 'Discrepancy detected between stored Mutual Fund holdings/cash and transaction replay.',
    suggestedCorrection: mfOk
      ? null
      : 'Inspect Mutual Fund purchase/redemption ledger against held units and virtual cash.',
  });

  // 7. Mode 1 Blind Time Machine Accounting
  const m1 = input.mode1;
  const chronoM1 = [...m1.results].sort((a, b) => a.roundNumber - b.roundNumber);
  let expM1Cash = STARTING_BALANCE;
  const expM1Holdings = new Map<string, { shares: number; avgBuy: number }>();

  for (const r of chronoM1) {
    const cur = expM1Holdings.get(r.scenarioId) ?? { shares: 0, avgBuy: 0 };
    const qty = r.quantity ?? 0;
    if (r.decision === 'BUY' && qty > 0) {
      const cost = roundCurrency(qty * r.entryPrice);
      expM1Cash = roundCurrency(Math.max(0, expM1Cash - cost));
      const newShares = cur.shares + qty;
      const newAvg = roundCurrency(
        (cur.shares * cur.avgBuy + cost) / Math.max(1, newShares)
      );
      expM1Holdings.set(r.scenarioId, { shares: newShares, avgBuy: newAvg });
    } else if (r.decision === 'SELL' && qty > 0) {
      const proceeds = roundCurrency(qty * r.entryPrice);
      expM1Cash = roundCurrency(expM1Cash + proceeds);
      const remShares = Math.max(0, cur.shares - qty);
      if (remShares > 0) {
        expM1Holdings.set(r.scenarioId, { shares: remShares, avgBuy: cur.avgBuy });
      } else {
        expM1Holdings.delete(r.scenarioId);
      }
    }
  }

  const m1CleanResetWithHistory =
    m1.virtualCash === STARTING_BALANCE &&
    m1.holdings.length === 0 &&
    m1.results.length === 0;

  if (m1CleanResetWithHistory) {
    issues.push({
      id: 'm1-fresh-check',
      module: 'Mode 1: Blind Time Machine',
      title: 'Mode 1 Virtual Cash & Holdings',
      status: 'verified',
      expectedValue: '₹1,00,000.00 (fresh session)',
      actualValue: '₹1,00,000.00 · 0 trades',
      explanation:
        'Mode 1 session starts cleanly at ₹1,00,000 virtual cash with no unverified holdings.',
      suggestedCorrection: null,
    });
  } else {
    const m1CashDiff = Math.abs(m1.virtualCash - expM1Cash);
    const m1HoldMismatches: string[] = [];
    const actM1Map = new Map(m1.holdings.map((h) => [h.scenarioId, h]));
    for (const sid of new Set([...expM1Holdings.keys(), ...actM1Map.keys()])) {
      const expS = expM1Holdings.get(sid)?.shares ?? 0;
      const actH = actM1Map.get(sid);
      const actS = actH?.shares ?? 0;
      if (expS !== actS) {
        m1HoldMismatches.push(`${sid}: expected ${expS} sh, stored ${actS} sh`);
      }
    }
    const m1Ok = m1CashDiff <= 2 && m1HoldMismatches.length === 0;
    issues.push({
      id: 'm1-accounting',
      module: 'Mode 1: Blind Time Machine',
      title: 'Mode 1 Virtual Cash, Holdings & Net Worth',
      status: m1Ok ? 'verified' : 'mismatch',
      expectedValue: `Cash ₹${expM1Cash.toLocaleString('en-IN')} · ${expM1Holdings.size} open holding(s)`,
      actualValue: m1Ok
        ? `Cash ₹${m1.virtualCash.toLocaleString('en-IN')} · ${m1.holdings.length} open holding(s) verified`
        : [
            m1CashDiff > 2
              ? `Cash mismatch (expected ₹${expM1Cash.toLocaleString('en-IN')}, stored ₹${m1.virtualCash.toLocaleString('en-IN')})`
              : '',
            ...m1HoldMismatches,
          ]
            .filter(Boolean)
            .join('; '),
      explanation: m1Ok
        ? `Mode 1 virtual cash and open holdings align with ${chronoM1.length} historical decisions.`
        : 'Mode 1 stored cash/holdings differ from the executed round history replay (which can happen if "Play Again" kept portfolio without clearing rounds or after manual storage edits).',
      suggestedCorrection: m1Ok
        ? null
        : 'Verify Mode 1 trade log quantities and reset session if stale local cache persists.',
    });
  }

  // 8. Learning Centre Certificate & Progress Consistency
  const lcState = input.learningCentre.state;
  const courses = input.learningCentre.courses ?? LEARNING_COURSES;
  const lessons = input.learningCentre.lessons ?? LEARNING_LESSONS;
  const invalidCerts: string[] = [];
  for (const cert of lcState.certificates) {
    const stats = getCourseCompletionStats(lcState, cert.courseId, lessons);
    if (!stats.certificateEligible) {
      invalidCerts.push(cert.courseTitle);
    }
  }
  const missingLessonsForEnrollments = courses.length === 0 || lessons.length === 0;

  issues.push({
    id: 'lc-integrity',
    module: 'Mode 2: Learning Centre',
    title: 'Learning Progress & Certificate Eligibility',
    status: invalidCerts.length === 0 && !missingLessonsForEnrollments ? 'verified' : 'warning',
    expectedValue: 'All issued certificates backed by mandatory lessons + ≥70% quiz score',
    actualValue:
      invalidCerts.length === 0
        ? `${lcState.certificates.length} certificate(s) & ${Object.values(lcState.lessonProgress).filter((p) => p.completed).length} completed lessons verified`
        : `Certificate(s) missing local completion prerequisites: ${invalidCerts.join(', ')}`,
    explanation:
      invalidCerts.length === 0
        ? 'Enrollments, completed lessons, quiz attempts, and issued certificates pass consistency checks.'
        : 'Some certificates lack matching local lesson/quiz records (for instance across browser storage resets).',
    suggestedCorrection:
      invalidCerts.length === 0
        ? null
        : 'Sign in with Supabase sync enabled to keep lessons and quiz scores aligned with issued certificates.',
  });

  return issues;
}

export function buildCentralTutorSnapshot(
  input: UnifiedTutorInput
): CentralTutorSnapshot {
  const mode1 = computeMode1Summary(input.mode1, input.contextHint);
  const mode2Stocks = computeMode2StockSummary(input.mode2Stocks);
  const mode2MutualFunds = computeMode2MfSummary(input.mode2MutualFunds);
  const learning = computeLearningSummary(
    input.learningCentre,
    input.introProgress,
    mode1,
    mode2Stocks,
    mode2MutualFunds
  );
  const verificationIssues = runDataVerificationChecks(input);
  const verifiedCount = verificationIssues.filter((i) => i.status === 'verified').length;
  const anomalyCount = verificationIssues.filter((i) => i.status === 'mismatch').length;
  const warningCount = verificationIssues.filter((i) => i.status === 'warning').length;

  // Determine Learner Level from verified metrics
  let scorePts = 0;
  if (learning.introCompleted) scorePts += 1;
  if (learning.completedLessons >= 6) scorePts += 1;
  if (learning.completedCourses >= 2 || (learning.averageQuizScorePct ?? 0) >= 80) scorePts += 1;
  if (mode1.totalDecisions >= 4 && mode1.accuracyPct >= 60) scorePts += 1;
  if (mode2Stocks.executedOrders >= 3 || mode2MutualFunds.totalTransactions >= 2) scorePts += 1;

  const learnerLevel: LearnerLevel =
    scorePts >= 4 ? 'Advanced' : scorePts >= 2 ? 'Intermediate' : 'Beginner';

  const strengths: string[] = [];
  const weaknesses: string[] = [];

  if (learning.introCompleted && learning.introAttempted > 0) {
    const introPct = Math.round((learning.introCorrect / learning.introAttempted) * 100);
    if (introPct >= 75) {
      strengths.push(`Strong foundational grasp (${introPct}% accuracy across Introduction check-ins).`);
    }
  }
  if (mode1.totalDecisions >= 2 && mode1.accuracyPct >= 60) {
    strengths.push(
      `Disciplined Mode 1 chart judgement (${mode1.goodCallCount}/${mode1.totalDecisions} appropriate calls, ${mode1.accuracyPct}% accuracy).`
    );
  }
  if (mode2Stocks.holdingsCount >= 3 && (mode2Stocks.sectorBreakdown[0]?.pct ?? 0) <= 45) {
    strengths.push('Healthy stock diversification across multiple sectors in Mode 2.');
  }
  if (learning.certificatesCount > 0) {
    strengths.push(`Completed ${learning.certificatesCount} full Learning Centre course certificate(s).`);
  }
  if ((learning.averageQuizScorePct ?? 0) >= 75) {
    strengths.push(`High course quiz retention (${learning.averageQuizScorePct}% average quiz score).`);
  }

  if (mode1.repeatedMistakes.length > 0) {
    weaknesses.push(...mode1.repeatedMistakes);
  }
  if (mode2Stocks.holdingsCount > 0 && (mode2Stocks.sectorBreakdown[0]?.pct ?? 0) > 55) {
    weaknesses.push(
      `Sector concentration in Mode 2 Stocks: ${mode2Stocks.sectorBreakdown[0].sector} accounts for ${mode2Stocks.sectorBreakdown[0].pct}% of invested stock value.`
    );
  }
  if (
    mode2Stocks.executedOrders > 0 &&
    mode2Stocks.availableCash < PRACTICE_STARTING_CASH * 0.05
  ) {
    weaknesses.push(
      `Low cash buffer in Mode 2 Stocks (₹${mode2Stocks.availableCash.toLocaleString('en-IN')} available).`
    );
  }
  if (learning.weakCourseTitles.length > 0) {
    weaknesses.push(
      `Quiz scores below 70% in: ${learning.weakCourseTitles.join(', ')}.`
    );
  }
  if (learning.introRevisionTopics.length > 0) {
    weaknesses.push(
      `Intro topics flagged for revision: ${learning.introRevisionTopics.join(', ')}.`
    );
  }

  // Active Stock Context (for Stock Details / Charts / Orders)
  let activeStockContext: string | null = null;
  if (input.contextHint.selectedCompanyId) {
    const c = input.mode2Stocks.companies.find(
      (comp) => comp.id === input.contextHint.selectedCompanyId
    );
    if (c) {
      const mktCapCr = c.ltp * c.sharesOutstandingCr;
      const eps = c.sharesOutstandingCr > 0 ? c.fundamentals.netProfitCr / c.sharesOutstandingCr : 0;
      const pe = eps > 0 ? c.ltp / eps : 0;
      const pb =
        c.fundamentals.bookValuePerShare > 0
          ? c.ltp / c.fundamentals.bookValuePerShare
          : 0;
      const totalEquityCr = c.sharesOutstandingCr * c.fundamentals.bookValuePerShare;
      const debtToEquity = totalEquityCr > 0 ? c.fundamentals.totalDebtCr / totalEquityCr : 0;
      const dayPct = c.prevClose > 0 ? ((c.ltp - c.prevClose) / c.prevClose) * 100 : 0;
      const candles1m = c.charts['1M'] ?? [];
      const monthMovePct =
        candles1m.length >= 2 && candles1m[0].open > 0
          ? ((candles1m[candles1m.length - 1].close - candles1m[0].open) / candles1m[0].open) * 100
          : null;

      activeStockContext = [
        `Active Stock in Mode 2 (Simulated Educational Data): ${c.name} (${c.ticker}, ${c.exchange}) — Sector: ${c.sector}`,
        `LTP: ₹${c.ltp.toFixed(2)} (${dayPct >= 0 ? '+' : ''}${dayPct.toFixed(2)}% vs prev close ₹${c.prevClose.toFixed(2)}) | Day Range: ₹${c.dayLow.toFixed(2)}–₹${c.dayHigh.toFixed(2)} | 52W: ₹${c.week52Low.toFixed(2)}–₹${c.week52High.toFixed(2)}`,
        `Valuation & Ratios: Market Cap ₹${Math.round(mktCapCr).toLocaleString('en-IN')} Cr | P/E ${pe.toFixed(1)}x | P/B ${pb.toFixed(2)}x | ROE ${c.fundamentals.roePct.toFixed(1)}% | ROCE ${c.fundamentals.rocePct.toFixed(1)}% | Debt/Equity ${debtToEquity.toFixed(2)} | Dividend Yield ${c.fundamentals.dividendYieldPct.toFixed(2)}%`,
        `Growth & Cash Flow: Revenue ₹${c.fundamentals.revenueCr.toLocaleString('en-IN')} Cr (${c.fundamentals.revenueGrowthPct >= 0 ? '+' : ''}${c.fundamentals.revenueGrowthPct}% YoY) | Operating Cash Flow ₹${c.fundamentals.operatingCashFlowCr.toLocaleString('en-IN')} Cr`,
        monthMovePct !== null
          ? `1M Chart Trend (${candles1m.length} sessions): ${monthMovePct >= 0 ? '+' : ''}${monthMovePct.toFixed(2)}%`
          : '1M Chart history unavailable.',
      ].join('\n');
    }
  }

  // Active Mutual Fund Context
  let activeFundContext: string | null = null;
  if (input.contextHint.selectedFundId) {
    const f = input.mode2MutualFunds.funds.find(
      (fund) => fund.id === input.contextHint.selectedFundId
    );
    if (f) {
      activeFundContext = [
        `Active Mutual Fund in Mode 2 (Simulated Educational Data): ${f.name} (${f.planType} Plan)`,
        `AMC: ${f.amcName} | Category: ${f.broadCategory} / ${f.subCategory}`,
        `Simulated NAV: ₹${f.nav.toFixed(2)} (as of ${f.navDate}) | AUM: ₹${f.aumCr.toLocaleString('en-IN')} Cr | Expense Ratio: ${f.expenseRatioPct.toFixed(2)}% | Riskometer: ${f.riskLevel}`,
        `Benchmark: ${f.benchmark} | Exit Load: ${f.exitLoad} | Min Investment: ₹${f.minimumInvestment.toLocaleString('en-IN')}`,
        `Simulated Trailing Returns: 1M ${f.returnsPct.m1 ?? 'N/A'}%, 3M ${f.returnsPct.m3 ?? 'N/A'}%, 1Y ${f.returnsPct.y1 ?? 'N/A'}%, 3Y ${f.returnsPct.y3 ?? 'N/A'}%`,
      ].join('\n');
    }
  }

  // Honest missing-data notes so AI never invents stats
  const missingDataNotes: string[] = [];
  if (mode1.totalDecisions === 0) {
    missingDataNotes.push('No completed Mode 1 Blind Time Machine decisions recorded yet.');
  }
  if (mode2Stocks.totalOrders === 0) {
    missingDataNotes.push('No virtual stock orders placed in Mode 2 yet.');
  }
  if (mode2MutualFunds.totalTransactions === 0) {
    missingDataNotes.push('No virtual mutual fund purchases or redemptions recorded yet.');
  }
  if (learning.quizAttemptsCount === 0) {
    missingDataNotes.push('No Learning Centre course quizzes attempted yet.');
  }
  if (!input.contextHint.selectedCompanyId) {
    missingDataNotes.push('No specific Mode 2 stock selected for active chart/ratio deep-dive.');
  }
  if (!input.contextHint.selectedFundId) {
    missingDataNotes.push('No specific Mutual Fund scheme currently highlighted.');
  }

  return {
    learnerLevel,
    strengths,
    weaknesses,
    mode1,
    mode2Stocks,
    mode2MutualFunds,
    learning,
    verificationIssues,
    verifiedCount,
    anomalyCount,
    warningCount,
    activeStockContext,
    activeFundContext,
    missingDataNotes,
  };
}

export function buildSuggestedQuestions(
  contextHint: AiTutorContextHint,
  snapshot: CentralTutorSnapshot
): string[] {
  const suggestions: string[] = [];

  if (contextHint.originMode === 'blind') {
    if (snapshot.mode1.blindLockActive) {
      suggestions.push(
        'How do I read risk, volume, and trend clues on this blind chart before deciding?'
      );
    } else {
      suggestions.push('Review my Blind Time Machine decisions');
    }
  }

  if (snapshot.activeStockContext) {
    suggestions.push('Explain this stock chart');
    suggestions.push('Break down this company’s P/E, ROE, and debt ratios simply');
  }

  if (snapshot.activeFundContext) {
    suggestions.push('Explain this mutual fund’s NAV, expense ratio, and riskometer');
  }

  suggestions.push(
    'Analyse my virtual portfolio',
    'Explain my recent trading performance',
    'Find calculation inconsistencies',
    'Analyse my mutual fund holdings',
    'What topics should I learn next?'
  );

  return Array.from(new Set(suggestions)).slice(0, 6);
}

export function generateWeakTopicQuiz(
  snapshot: CentralTutorSnapshot,
  lcState: LearningCentreState
): AiTutorQuizQuestion[] {
  const pool: AiTutorQuizQuestion[] = [];
  const usedIds = new Set<string>();

  const targetSlugs = new Set<string>();
  for (const title of snapshot.learning.weakCourseTitles) {
    const course = LEARNING_COURSES.find((c) => c.title === title);
    if (course) targetSlugs.add(course.slug);
  }
  if (snapshot.mode1.repeatedMistakes.length > 0) {
    targetSlugs.add('technical-analysis');
    targetSlugs.add('risk-and-diversification');
  }
  if ((snapshot.mode2Stocks.sectorBreakdown[0]?.pct ?? 0) > 50) {
    targetSlugs.add('risk-and-diversification');
  }
  if (snapshot.mode2MutualFunds.holdingsCount > 0) {
    targetSlugs.add('mutual-funds-fundamentals');
  }
  if (targetSlugs.size === 0) {
    targetSlugs.add('fundamental-analysis');
    targetSlugs.add('risk-and-diversification');
    targetSlugs.add('financial-literacy-fundamentals');
  }

  const targetCourses = LEARNING_COURSES.filter((c) => targetSlugs.has(c.slug));

  for (const course of targetCourses) {
    const qs = LEARNING_QUIZ_QUESTIONS.filter((q) => q.courseId === course.id);
    for (const q of qs) {
      if (pool.length >= 4) break;
      if (!usedIds.has(q.id)) {
        usedIds.add(q.id);
        pool.push({
          id: q.id,
          topic: course.title,
          prompt: q.prompt,
          options: q.options,
          correctIndex: q.correctOptionIndex,
          explanation: q.explanation,
        });
      }
    }
  }

  // Top up up to 4 questions from any unattempted course questions
  if (pool.length < 4) {
    const attemptedCourses = new Set(lcState.quizAttempts.map((a) => a.courseId));
    for (const q of LEARNING_QUIZ_QUESTIONS) {
      if (pool.length >= 4) break;
      if (usedIds.has(q.id)) continue;
      const course = LEARNING_COURSES.find((c) => c.id === q.courseId);
      if (!attemptedCourses.has(q.courseId) || pool.length < 4) {
        usedIds.add(q.id);
        pool.push({
          id: q.id,
          topic: course?.title ?? 'Market Fundamentals',
          prompt: q.prompt,
          options: q.options,
          correctIndex: q.correctOptionIndex,
          explanation: q.explanation,
        });
      }
    }
  }

  return pool.slice(0, 4);
}
