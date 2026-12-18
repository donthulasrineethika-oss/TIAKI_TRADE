import type { Candle } from '../types/game.ts';

export type PracticeSectionId =
  | 'dashboard'
  | 'markets'
  | 'stocks'
  | 'watchlist'
  | 'details'
  | 'charts'
  | 'fundamentals'
  | 'mutual-funds'
  | 'orders'
  | 'holdings'
  | 'portfolio'
  | 'transactions'
  | 'learning-centre'
  | 'ai-tutor'
  | 'market-data-admin';

export type PracticeSectorName =
  | 'Banking'
  | 'IT'
  | 'Automobile'
  | 'Pharmaceuticals'
  | 'Energy'
  | 'FMCG'
  | 'Financial Services';

export type PracticeTimeframe = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | '5Y';

export interface PracticeIndex {
  id: string;
  name: string;
  exchange: 'NSE' | 'BSE';
  value: number;
  prevClose: number;
  constituentCount: number;
  description: string;
  whyFollowed: string;
}

export interface PracticeSector {
  name: PracticeSectorName;
  sampleTurnoverCr: number;
  summary: string;
  keyDrivers: string[];
}

export type PracticeNewsCategory =
  | 'Earnings'
  | 'Corporate'
  | 'Economic'
  | 'Regulatory';

export interface PracticeNewsItem {
  id: string;
  category: PracticeNewsCategory;
  title: string;
  summary: string;
  sector: PracticeSectorName | 'Broad Market';
  impactNote: string;
  timestampLabel: string;
}

export interface PracticeCompany {
  id: string;
  name: string;
  ticker: string;
  exchange: 'NSE' | 'BSE';
  sector: PracticeSectorName;
  ltp: number;
  prevClose: number;
  dayHigh: number;
  dayLow: number;
  week52High: number;
  week52Low: number;
  volume: number;
  sharesOutstandingCr: number;
  description: string;
  productsAndServices: string[];
  businessModel: string;
  revenueSources: string[];
  competitors: string[];
  majorRisks: string[];
  fundamentals: {
    revenueCr: number;
    revenueGrowthPct: number;
    operatingProfitCr: number;
    netProfitCr: number;
    roePct: number;
    rocePct: number;
    totalDebtCr: number;
    cashAndEquivalentsCr: number;
    currentAssetsCr: number;
    currentLiabilitiesCr: number;
    operatingCashFlowCr: number;
    bookValuePerShare: number;
    dividendYieldPct: number;
  };
  charts: Record<PracticeTimeframe, Candle[]>;
}

export type OrderSide = 'BUY' | 'SELL';

export type OrderType = 'MARKET' | 'LIMIT';

export type OrderStatus = 'PENDING' | 'EXECUTED' | 'CANCELLED';

export interface VirtualOrder {
  id: string;
  companyId: string;
  ticker: string;
  companyName: string;
  side: OrderSide;
  orderType: OrderType;
  quantity: number;
  limitPrice: number | null;
  executionPrice: number | null;
  totalValue: number;
  simulatedFee: number;
  status: OrderStatus;
  realisedPnl: number | null;
  statusNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface VirtualHolding {
  companyId: string;
  ticker: string;
  companyName: string;
  sector: PracticeSectorName;
  quantity: number;
  avgBuyPrice: number;
}

export interface VirtualTransaction {
  id: string;
  orderId: string;
  companyId: string;
  ticker: string;
  companyName: string;
  side: OrderSide;
  orderType: OrderType;
  quantity: number;
  price: number;
  totalValue: number;
  simulatedFee: number;
  realisedPnl: number | null;
  cashAfter: number;
  timestamp: string;
}

export interface PracticePortfolioState {
  cashBalance: number;
  realisedPnl: number;
  holdings: VirtualHolding[];
  orders: VirtualOrder[];
  transactions: VirtualTransaction[];
}
