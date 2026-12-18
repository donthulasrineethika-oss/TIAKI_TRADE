export type MfBroadCategory = 'Equity' | 'Debt' | 'Hybrid' | 'Index';

export type MfDirectoryCategory =
  | 'Equity Mutual Funds'
  | 'Debt Mutual Funds'
  | 'Hybrid Mutual Funds'
  | 'Index Funds'
  | 'ELSS Funds'
  | 'Liquid Funds'
  | 'Large Cap Funds'
  | 'Mid Cap Funds'
  | 'Small Cap Funds'
  | 'Flexi Cap Funds';

export type MfRiskLevel =
  | 'Low'
  | 'Low to Moderate'
  | 'Moderate'
  | 'Moderately High'
  | 'High'
  | 'Very High';

export type MfPlanType = 'Direct' | 'Regular';

export type MfNavRange = '1M' | '3M' | '6M' | '1Y' | '3Y' | 'MAX';

export interface MfNavPoint {
  date: string;
  nav: number;
}

export interface MfHoldingItem {
  name: string;
  sectorOrType: string;
  weightPct: number;
}

export interface MfAllocationSlice {
  label: string;
  pct: number;
}

export interface MutualFundScheme {
  id: string;
  name: string;
  amcName: string;
  broadCategory: MfBroadCategory;
  subCategory: string;
  categories: MfDirectoryCategory[];
  fundType: 'Open-Ended' | 'Open-Ended (3Y Lock-in)';
  planType: MfPlanType;
  nav: number;
  navDate: string;
  aumCr: number;
  expenseRatioPct: number;
  riskLevel: MfRiskLevel;
  unitPrecision: number;
  minimumInvestment: number;
  exitLoad: string;
  benchmark: string;
  fundManager: string;
  inceptionDate: string;
  objective: string;
  dataSourceLabel: 'Simulated Educational Data';
  returnsPct: {
    m1: number | null;
    m3: number | null;
    m6: number | null;
    y1: number | null;
    y3: number | null;
  };
  navHistory: MfNavPoint[];
  topHoldings: MfHoldingItem[];
  sectorAllocation: MfAllocationSlice[];
  assetAllocation: MfAllocationSlice[];
}

export interface VirtualMfHolding {
  fundId: string;
  fundName: string;
  amcName: string;
  broadCategory: MfBroadCategory;
  planType: MfPlanType;
  units: number;
  avgBuyNav: number;
}

export interface VirtualMfTransaction {
  id: string;
  fundId: string;
  fundName: string;
  planType: MfPlanType;
  side: 'PURCHASE' | 'REDEMPTION';
  amount: number;
  nav: number;
  units: number;
  realisedPnl: number | null;
  cashAfter: number;
  timestamp: string;
  dataNote: string;
}

export interface MfQuizScoreRecord {
  score: number;
  total: number;
  completedAt: string;
}

export interface MfQuizProgress {
  completedActivityIds: string[];
  quizScores: Record<string, MfQuizScoreRecord>;
}

export interface MfPortfolioState {
  cashBalance: number;
  realisedPnl: number;
  holdings: VirtualMfHolding[];
  transactions: VirtualMfTransaction[];
  savedFundIds: string[];
  recentlyViewedIds: string[];
  quizProgress: MfQuizProgress;
}

export interface MfConceptEntry {
  id: string;
  title: string;
  summary: string;
  example: string;
  caution: string;
}

export interface MfQuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MfLearningActivity {
  id: string;
  title: string;
  durationLabel: string;
  summary: string;
  keyTakeaways: string[];
  questions: MfQuizQuestion[];
}
