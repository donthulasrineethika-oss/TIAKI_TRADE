export interface Candle {
  index: number;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockScenario {
  id: string;
  anonymousCode: string;
  timeframeLabel: string;
  companyName: string;
  ticker: string;
  exchange: string;
  sector: string;
  historicalPeriod: string;
  decisionDateLabel: string;
  currencySymbol: string;
  decisionCandleCount?: number;
  candles: Candle[];
  chartClue: string;
  whatHappened: string;
  possibleReasons: string[];
  lessonLearned: string;
  lessonTitle: string;
}

export type TradeDecision = 'BUY' | 'SELL' | 'SKIP';

export type AllocationPercent = 25 | 50 | 100;

export type GamePhase = 'analyzing' | 'revealing' | 'revealed' | 'summary';

export type ActiveTab = 'simulator' | 'log' | 'lessons' | 'guide';

export interface BlindHolding {
  scenarioId: string;
  companyName: string;
  ticker: string;
  currencySymbol: string;
  shares: number;
  avgBuyPrice: number;
  lastKnownPrice: number;
  updatedAt: string;
}

export interface SkipHypotheticalOutcome {
  hypotheticalBuyShares: number;
  hypotheticalBuyCost: number;
  hypotheticalBuyPnl: number;
  hypotheticalBuyReturnPct: number;
  hypotheticalSellShares: number;
  hypotheticalSellImpact: number;
  hypotheticalSellReturnPct: number;
  hadExistingHolding: boolean;
  summaryText: string;
}

export interface RoundResult {
  id?: string;
  orderId?: string;
  timestamp?: string;
  roundNumber: number;
  scenarioId: string;
  companyName: string;
  ticker: string;
  currencySymbol?: string;
  historicalPeriod: string;
  decision: TradeDecision;
  allocationPercent: AllocationPercent;
  quantity?: number;
  entryPrice: number;
  exitPrice: number;
  marketReturnPercent: number;
  investedAmount: number;
  pnlAmount: number;
  realisedPnl?: number;
  unrealisedPnlAtExit?: number;
  avgBuyPriceAfter?: number;
  holdingSharesBefore?: number;
  holdingSharesAfter?: number;
  virtualCashAfter?: number;
  holdingsValueAfter?: number;
  netWorthAfter?: number;
  portfolioAfter: number;
  wasGoodCall: boolean;
  evaluationSummary?: string;
  skipHypothetical?: SkipHypotheticalOutcome;
}

export interface SavedGameState {
  roundIndex: number;
  portfolioBalance: number;
  virtualCash?: number;
  holdings?: BlindHolding[];
  results: RoundResult[];
  scenarioOrder: string[];
}
