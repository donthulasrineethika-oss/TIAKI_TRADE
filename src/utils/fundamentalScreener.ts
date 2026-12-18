import { PracticeCompany, PracticeSectorName } from '../types/practice';

export type MarketCapTier = 'large' | 'mid' | 'small';

export type ScreenerSortKey =
  | 'name'
  | 'ticker'
  | 'sector'
  | 'price'
  | 'marketCapCr'
  | 'peRatio'
  | 'pbRatio'
  | 'roePct'
  | 'rocePct'
  | 'debtToEquity'
  | 'dividendYieldPct'
  | 'eps'
  | 'revenueGrowthPct'
  | 'profitGrowthPct';

export type ScreenerPresetId =
  | 'high-roe'
  | 'low-debt'
  | 'dividend-paying'
  | 'growing'
  | 'large-cap'
  | 'value-based'
  | 'high-roce';

export interface ScreenerMetricsRow {
  company: PracticeCompany;
  marketCapCr: number;
  marketCapTier: MarketCapTier;
  eps: number;
  peRatio: number;
  pbRatio: number;
  debtToEquity: number;
  roePct: number;
  rocePct: number;
  dividendYieldPct: number;
  revenueGrowthPct: number;
  profitGrowthPct: number;
}

export interface ScreenerFilterCriteria {
  sectors: PracticeSectorName[];
  exchanges: ('NSE' | 'BSE')[];
  marketCapTiers: MarketCapTier[];
  marketCapMin: string;
  marketCapMax: string;
  priceMin: string;
  priceMax: string;
  peMin: string;
  peMax: string;
  pbMin: string;
  pbMax: string;
  roeMin: string;
  roeMax: string;
  roceMin: string;
  roceMax: string;
  deMin: string;
  deMax: string;
  divMin: string;
  divMax: string;
  epsMin: string;
  epsMax: string;
  revGrowthMin: string;
  revGrowthMax: string;
  profitGrowthMin: string;
  profitGrowthMax: string;
}

export interface ScreenerPresetDefinition {
  id: ScreenerPresetId;
  label: string;
  ruleSummary: string;
  educationalNote: string;
  filters: Partial<ScreenerFilterCriteria>;
}

export function createEmptyScreenerFilters(): ScreenerFilterCriteria {
  return {
    sectors: [],
    exchanges: [],
    marketCapTiers: [],
    marketCapMin: '',
    marketCapMax: '',
    priceMin: '',
    priceMax: '',
    peMin: '',
    peMax: '',
    pbMin: '',
    pbMax: '',
    roeMin: '',
    roeMax: '',
    roceMin: '',
    roceMax: '',
    deMin: '',
    deMax: '',
    divMin: '',
    divMax: '',
    epsMin: '',
    epsMax: '',
    revGrowthMin: '',
    revGrowthMax: '',
    profitGrowthMin: '',
    profitGrowthMax: '',
  };
}

export const SCREENER_PRESETS: ScreenerPresetDefinition[] = [
  {
    id: 'high-roe',
    label: 'High ROE Companies',
    ruleSummary: 'ROE ≥ 18%',
    educationalNote:
      'Demonstrates businesses generating higher sample net profit per rupee of shareholder equity.',
    filters: { roeMin: '18' },
  },
  {
    id: 'low-debt',
    label: 'Low Debt Companies',
    ruleSummary: 'Debt-to-Equity ≤ 0.25x',
    educationalNote:
      'Demonstrates companies carrying modest borrowings relative to equity capital.',
    filters: { deMax: '0.25' },
  },
  {
    id: 'dividend-paying',
    label: 'Dividend Paying Companies',
    ruleSummary: 'Dividend Yield ≥ 1.2%',
    educationalNote:
      'Demonstrates businesses sharing a higher portion of annual cash profits as sample dividends.',
    filters: { divMin: '1.2' },
  },
  {
    id: 'growing',
    label: 'Growing Companies',
    ruleSummary: 'Revenue Growth ≥ 15% & Profit Growth ≥ 18%',
    educationalNote:
      'Demonstrates faster top-line and bottom-line sample expansion rates.',
    filters: { revGrowthMin: '15', profitGrowthMin: '18' },
  },
  {
    id: 'large-cap',
    label: 'Large Cap Companies',
    ruleSummary: 'Market Cap ≥ ₹25,000 Cr',
    educationalNote:
      'Demonstrates larger simulated market-capitalisation businesses within the sample directory.',
    filters: { marketCapMin: '25000', marketCapTiers: ['large'] },
  },
  {
    id: 'value-based',
    label: 'Value-Based Screening',
    ruleSummary: 'P/E ≤ 18x & P/B ≤ 3.5x',
    educationalNote:
      'Demonstrates how value learners screen for lower valuation multiples relative to earnings and book value.',
    filters: { peMax: '18', pbMax: '3.5' },
  },
  {
    id: 'high-roce',
    label: 'High ROCE Companies',
    ruleSummary: 'ROCE ≥ 20%',
    educationalNote:
      'Demonstrates businesses earning stronger operating returns across total capital employed (equity plus debt).',
    filters: { roceMin: '20' },
  },
];

/**
 * Computes fundamental screener metrics matching StockDetailsView formulas exactly
 * so numbers remain consistent when navigating into Stock Details.
 */
export function computeCompanyScreenerRow(
  company: PracticeCompany
): ScreenerMetricsRow {
  const f = company.fundamentals;
  const marketCapCr = Math.round(company.ltp * company.sharesOutstandingCr);
  const marketCapTier: MarketCapTier =
    marketCapCr >= 25000 ? 'large' : marketCapCr >= 15000 ? 'mid' : 'small';
  const eps = f.netProfitCr / Math.max(0.01, company.sharesOutstandingCr);
  const peRatio = company.ltp / Math.max(0.01, eps);
  const pbRatio = company.ltp / Math.max(0.01, f.bookValuePerShare);
  const equityCr = f.bookValuePerShare * company.sharesOutstandingCr;
  const debtToEquity = f.totalDebtCr / Math.max(1, equityCr);

  // Consistent 1-year profit growth formula matching StockDetailsView statements
  const g = Math.max(0.03, Math.min(0.28, f.revenueGrowthPct / 100));
  const fy24Factor = 1 / (1 + g);
  const pat25 = f.netProfitCr;
  const pat24 = Math.max(1, Math.round(pat25 * fy24Factor * 0.97));
  const profitGrowthPct = ((pat25 - pat24) / pat24) * 100;

  return {
    company,
    marketCapCr,
    marketCapTier,
    eps,
    peRatio,
    pbRatio,
    debtToEquity,
    roePct: f.roePct,
    rocePct: f.rocePct,
    dividendYieldPct: f.dividendYieldPct,
    revenueGrowthPct: f.revenueGrowthPct,
    profitGrowthPct,
  };
}

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

function inRange(value: number, minRaw: string, maxRaw: string): boolean {
  const minVal = parseOptionalNumber(minRaw);
  const maxVal = parseOptionalNumber(maxRaw);
  if (minVal !== null && value < minVal) return false;
  if (maxVal !== null && value > maxVal) return false;
  return true;
}

export function matchesScreenerFilters(
  row: ScreenerMetricsRow,
  filters: ScreenerFilterCriteria
): boolean {
  if (
    filters.sectors.length > 0 &&
    !filters.sectors.includes(row.company.sector)
  ) {
    return false;
  }
  if (
    filters.exchanges.length > 0 &&
    !filters.exchanges.includes(row.company.exchange)
  ) {
    return false;
  }
  if (
    filters.marketCapTiers.length > 0 &&
    !filters.marketCapTiers.includes(row.marketCapTier)
  ) {
    return false;
  }

  if (!inRange(row.marketCapCr, filters.marketCapMin, filters.marketCapMax)) {
    return false;
  }
  if (!inRange(row.company.ltp, filters.priceMin, filters.priceMax)) {
    return false;
  }
  if (!inRange(row.peRatio, filters.peMin, filters.peMax)) {
    return false;
  }
  if (!inRange(row.pbRatio, filters.pbMin, filters.pbMax)) {
    return false;
  }
  if (!inRange(row.roePct, filters.roeMin, filters.roeMax)) {
    return false;
  }
  if (!inRange(row.rocePct, filters.roceMin, filters.roceMax)) {
    return false;
  }
  if (!inRange(row.debtToEquity, filters.deMin, filters.deMax)) {
    return false;
  }
  if (!inRange(row.dividendYieldPct, filters.divMin, filters.divMax)) {
    return false;
  }
  if (!inRange(row.eps, filters.epsMin, filters.epsMax)) {
    return false;
  }
  if (
    !inRange(
      row.revenueGrowthPct,
      filters.revGrowthMin,
      filters.revGrowthMax
    )
  ) {
    return false;
  }
  if (
    !inRange(
      row.profitGrowthPct,
      filters.profitGrowthMin,
      filters.profitGrowthMax
    )
  ) {
    return false;
  }

  return true;
}

export function countActiveScreenerFilters(
  filters: ScreenerFilterCriteria,
  searchQuery: string
): number {
  let count = 0;
  if (searchQuery.trim().length > 0) count += 1;
  if (filters.sectors.length > 0) count += 1;
  if (filters.exchanges.length > 0) count += 1;
  if (filters.marketCapTiers.length > 0) count += 1;

  const rangePairs: [string, string][] = [
    [filters.marketCapMin, filters.marketCapMax],
    [filters.priceMin, filters.priceMax],
    [filters.peMin, filters.peMax],
    [filters.pbMin, filters.pbMax],
    [filters.roeMin, filters.roeMax],
    [filters.roceMin, filters.roceMax],
    [filters.deMin, filters.deMax],
    [filters.divMin, filters.divMax],
    [filters.epsMin, filters.epsMax],
    [filters.revGrowthMin, filters.revGrowthMax],
    [filters.profitGrowthMin, filters.profitGrowthMax],
  ];

  for (const [minVal, maxVal] of rangePairs) {
    if (parseOptionalNumber(minVal) !== null || parseOptionalNumber(maxVal) !== null) {
      count += 1;
    }
  }

  return count;
}

export function sortScreenerRows(
  rows: ScreenerMetricsRow[],
  sortKey: ScreenerSortKey,
  sortAsc: boolean
): ScreenerMetricsRow[] {
  const copy = [...rows];
  copy.sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case 'name':
        cmp = a.company.name.localeCompare(b.company.name);
        break;
      case 'ticker':
        cmp = a.company.ticker.localeCompare(b.company.ticker);
        break;
      case 'sector':
        cmp = a.company.sector.localeCompare(b.company.sector);
        break;
      case 'price':
        cmp = a.company.ltp - b.company.ltp;
        break;
      case 'marketCapCr':
        cmp = a.marketCapCr - b.marketCapCr;
        break;
      case 'peRatio':
        cmp = a.peRatio - b.peRatio;
        break;
      case 'pbRatio':
        cmp = a.pbRatio - b.pbRatio;
        break;
      case 'roePct':
        cmp = a.roePct - b.roePct;
        break;
      case 'rocePct':
        cmp = a.rocePct - b.rocePct;
        break;
      case 'debtToEquity':
        cmp = a.debtToEquity - b.debtToEquity;
        break;
      case 'dividendYieldPct':
        cmp = a.dividendYieldPct - b.dividendYieldPct;
        break;
      case 'eps':
        cmp = a.eps - b.eps;
        break;
      case 'revenueGrowthPct':
        cmp = a.revenueGrowthPct - b.revenueGrowthPct;
        break;
      case 'profitGrowthPct':
        cmp = a.profitGrowthPct - b.profitGrowthPct;
        break;
    }
    return sortAsc ? cmp : -cmp;
  });
  return copy;
}
