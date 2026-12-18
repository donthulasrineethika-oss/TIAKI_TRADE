export type AiTutorOriginMode = 'main' | 'blind' | 'practice';

export type AiTutorScope =
  | 'all'
  | 'blind'
  | 'stocks'
  | 'mutual-funds'
  | 'learning'
  | 'verification';

export type LearnerLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface AiTutorContextHint {
  originMode: AiTutorOriginMode;
  originSection: string;
  selectedCompanyId?: string | null;
  selectedFundId?: string | null;
  activeBlindScenarioId?: string | null;
  activeBlindPhase?: 'analyzing' | 'revealing' | 'revealed' | 'summary' | null;
  initialPrompt?: string | null;
}

export interface DataVerificationIssue {
  id: string;
  module:
    | 'Mode 1: Blind Time Machine'
    | 'Mode 2: Virtual Stocks & Orders'
    | 'Mode 2: Mutual Funds'
    | 'Mode 2: Learning Centre';
  title: string;
  status: 'verified' | 'warning' | 'mismatch';
  expectedValue: string;
  actualValue: string;
  explanation: string;
  suggestedCorrection: string | null;
}

export interface Mode1AnalyticsSummary {
  totalDecisions: number;
  buyCount: number;
  sellCount: number;
  skipCount: number;
  goodCallCount: number;
  accuracyPct: number;
  virtualCash: number;
  holdingsCount: number;
  holdingsValue: number;
  netWorth: number;
  realisedPnl: number;
  unrealisedPnl: number;
  totalReturnPct: number;
  bestDecisionLabel: string | null;
  worstDecisionLabel: string | null;
  repeatedMistakes: string[];
  blindLockActive: boolean;
  activeBlindPromptContext: string | null;
}

export interface Mode2StockAnalyticsSummary {
  startingCash: number;
  cashBalance: number;
  reservedCash: number;
  availableCash: number;
  investedCost: number;
  holdingsMarketValue: number;
  realisedPnl: number;
  unrealisedPnl: number;
  netWorth: number;
  totalReturnPct: number;
  totalOrders: number;
  executedOrders: number;
  pendingOrders: number;
  buyTrades: number;
  sellTrades: number;
  profitableSells: number;
  unprofitableSells: number;
  holdingsCount: number;
  sectorBreakdown: { sector: string; value: number; pct: number }[];
  topHoldings: {
    companyId: string;
    ticker: string;
    name: string;
    quantity: number;
    avgBuyPrice: number;
    currentPrice: number;
    unrealisedPnl: number;
  }[];
  watchlistCount: number;
}

export interface Mode2MfAnalyticsSummary {
  startingCash: number;
  cashBalance: number;
  investedCost: number;
  marketValue: number;
  realisedPnl: number;
  unrealisedPnl: number;
  netWorth: number;
  totalReturnPct: number;
  holdingsCount: number;
  totalTransactions: number;
  purchaseCount: number;
  redemptionCount: number;
  weightedExpenseRatioPct: number | null;
  categoryBreakdown: { category: string; value: number; pct: number }[];
  planMix: { directPct: number; regularPct: number };
}

export interface LearningAnalyticsSummary {
  introCompleted: boolean;
  introCorrect: number;
  introAttempted: number;
  introRevisionTopics: string[];
  enrolledCourses: number;
  completedCourses: number;
  completedLessons: number;
  totalLessons: number;
  overallProgressPct: number;
  quizAttemptsCount: number;
  averageQuizScorePct: number | null;
  certificatesCount: number;
  weakCourseTitles: string[];
  recommendedLessons: {
    lessonId: string;
    courseId: string;
    courseCode: string;
    title: string;
    reason: string;
  }[];
}

export interface CentralTutorSnapshot {
  learnerLevel: LearnerLevel;
  strengths: string[];
  weaknesses: string[];
  mode1: Mode1AnalyticsSummary;
  mode2Stocks: Mode2StockAnalyticsSummary;
  mode2MutualFunds: Mode2MfAnalyticsSummary;
  learning: LearningAnalyticsSummary;
  verificationIssues: DataVerificationIssue[];
  verifiedCount: number;
  anomalyCount: number;
  warningCount: number;
  activeStockContext: string | null;
  activeFundContext: string | null;
  missingDataNotes: string[];
}

export interface AiTutorMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  originMode: AiTutorOriginMode;
  originSection: string;
  scope: AiTutorScope;
  createdAt: string;
  disclaimer?: string;
}

export interface AiTutorConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: AiTutorMessage[];
}

export interface AiTutorQuizQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}
