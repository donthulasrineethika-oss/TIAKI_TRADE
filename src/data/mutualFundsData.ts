import {
  MfConceptEntry,
  MfDirectoryCategory,
  MfLearningActivity,
  MfNavPoint,
  MutualFundScheme,
} from '../types/mutualFunds';

export const MF_DIRECTORY_CATEGORIES: MfDirectoryCategory[] = [
  'Equity Mutual Funds',
  'Debt Mutual Funds',
  'Hybrid Mutual Funds',
  'Index Funds',
  'ELSS Funds',
  'Liquid Funds',
  'Large Cap Funds',
  'Mid Cap Funds',
  'Small Cap Funds',
  'Flexi Cap Funds',
];

function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Generates deterministic simulated historical NAV points up to 2026-12-17:
 * - Weekly points across 3 years (~156 weeks)
 * - Daily points for the final 30 days for granular 1M views
 */
function buildNavHistory(
  startNav: number,
  endNav: number,
  volatility: number,
  seed: number,
  yearsAvailable = 3
): MfNavPoint[] {
  const anchorEnd = new Date(Date.UTC(2026, 11, 17)); // 2026-12-17
  const totalDays = Math.round(yearsAvailable * 365);
  const startDate = new Date(anchorEnd.getTime() - totalDays * 86400_000);
  const points: MfNavPoint[] = [];

  const pushPoint = (date: Date) => {
    const progress =
      (date.getTime() - startDate.getTime()) /
      Math.max(1, anchorEnd.getTime() - startDate.getTime());
    const wave =
      Math.sin(progress * 18 + seed) * volatility * 0.55 +
      Math.cos(progress * 37 + seed * 1.7) * volatility * 0.35;
    const base = startNav + (endNav - startNav) * progress;
    const raw =
      progress >= 0.999
        ? endNav
        : Math.max(startNav * 0.5, base * (1 + wave));
    points.push({
      date: formatIsoDate(date),
      nav: Number(raw.toFixed(2)),
    });
  };

  // Weekly steps until 30 days before anchorEnd
  const dailyCutoff = new Date(anchorEnd.getTime() - 30 * 86400_000);
  let cursor = new Date(startDate.getTime());
  while (cursor < dailyCutoff) {
    pushPoint(cursor);
    cursor = new Date(cursor.getTime() + 7 * 86400_000);
  }

  // Daily steps for final 30 days
  for (let d = 30; d >= 0; d--) {
    pushPoint(new Date(anchorEnd.getTime() - d * 86400_000));
  }

  return points;
}

function computeReturnOverDays(
  history: MfNavPoint[],
  days: number
): number | null {
  if (history.length < 2) return null;
  const latest = history[history.length - 1];
  const latestMs = Date.parse(`${latest.date}T00:00:00Z`);
  const targetMs = latestMs - days * 86400_000;
  const firstMs = Date.parse(`${history[0].date}T00:00:00Z`);
  if (firstMs > targetMs + 10 * 86400_000) {
    return null;
  }

  let closest = history[0];
  let bestDiff = Math.abs(Date.parse(`${closest.date}T00:00:00Z`) - targetMs);
  for (const pt of history) {
    const diff = Math.abs(Date.parse(`${pt.date}T00:00:00Z`) - targetMs);
    if (diff < bestDiff) {
      bestDiff = diff;
      closest = pt;
    }
  }
  if (closest.nav <= 0) return null;
  const totalRatio = latest.nav / closest.nav;
  if (days >= 1000) {
    // Annualized CAGR for 3Y
    const years = days / 365;
    return Number(((Math.pow(totalRatio, 1 / years) - 1) * 100).toFixed(1));
  }
  return Number(((totalRatio - 1) * 100).toFixed(1));
}

function makeFund(
  spec: Omit<MutualFundScheme, 'returnsPct' | 'dataSourceLabel' | 'navDate'>
): MutualFundScheme {
  const latest = spec.navHistory[spec.navHistory.length - 1];
  return {
    ...spec,
    nav: latest.nav,
    navDate: latest.date,
    dataSourceLabel: 'Simulated Educational Data',
    returnsPct: {
      m1: computeReturnOverDays(spec.navHistory, 30),
      m3: computeReturnOverDays(spec.navHistory, 90),
      m6: computeReturnOverDays(spec.navHistory, 180),
      y1: computeReturnOverDays(spec.navHistory, 365),
      y3: computeReturnOverDays(spec.navHistory, 1095),
    },
  };
}

export const SIMULATED_MUTUAL_FUNDS: MutualFundScheme[] = [
  makeFund({
    id: 'mf-sahyadri-largecap',
    name: 'Sahyadri Bluechip Large Cap Fund',
    amcName: 'Sahyadri Asset Management',
    broadCategory: 'Equity',
    subCategory: 'Large Cap',
    categories: ['Equity Mutual Funds', 'Large Cap Funds'],
    fundType: 'Open-Ended',
    planType: 'Direct',
    nav: 84.62,
    aumCr: 18420,
    expenseRatioPct: 0.68,
    riskLevel: 'Very High',
    unitPrecision: 3,
    minimumInvestment: 500,
    exitLoad: '1% if redeemed within 12 months (Simulated Educational Rule)',
    benchmark: 'Sample NIFTY 100 TRI',
    fundManager: 'Ananya Deshmukh (Fictional)',
    inceptionDate: '2018-04-12',
    objective:
      'Aims to build long-term sample wealth by investing predominantly in established large-cap Indian businesses with durable balance sheets.',
    navHistory: buildNavHistory(55.4, 84.62, 0.045, 1.1, 3),
    topHoldings: [
      { name: 'Sahyadri National Bank (Sample)', sectorOrType: 'Banking', weightPct: 9.4 },
      { name: 'ABC Technologies (Sample)', sectorOrType: 'IT', weightPct: 8.1 },
      { name: 'Kaveri Consumer Foods (Sample)', sectorOrType: 'FMCG', weightPct: 7.3 },
      { name: 'NavBharat Mobility (Sample)', sectorOrType: 'Automobile', weightPct: 6.2 },
      { name: 'Konkan Petro & Power (Sample)', sectorOrType: 'Energy', weightPct: 5.8 },
    ],
    sectorAllocation: [
      { label: 'Banking & Finance', pct: 31 },
      { label: 'IT & Cloud', pct: 19 },
      { label: 'FMCG & Staples', pct: 16 },
      { label: 'Energy & Auto', pct: 22 },
      { label: 'Cash & Others', pct: 12 },
    ],
    assetAllocation: [
      { label: 'Domestic Equity', pct: 95.5 },
      { label: 'Cash & Money Market', pct: 4.5 },
    ],
  }),
  makeFund({
    id: 'mf-indus-nifty50-index',
    name: 'Indus NIFTY 50 Index Direct Fund',
    amcName: 'Indus Index House',
    broadCategory: 'Index',
    subCategory: 'Index Fund',
    categories: ['Index Funds'],
    fundType: 'Open-Ended',
    planType: 'Direct',
    nav: 42.18,
    aumCr: 12650,
    expenseRatioPct: 0.18,
    riskLevel: 'Very High',
    unitPrecision: 3,
    minimumInvestment: 500,
    exitLoad: 'Nil (Simulated Educational Rule)',
    benchmark: 'Sample NIFTY 50 TRI',
    fundManager: 'Rohan Kulkarni (Fictional)',
    inceptionDate: '2020-01-15',
    objective:
      'Passively mirrors the sample NIFTY 50 constituent basket in identical market-cap weights with minimal portfolio turnover and low expense ratio.',
    navHistory: buildNavHistory(28.9, 42.18, 0.042, 2.4, 3),
    topHoldings: [
      { name: 'Sahyadri National Bank (Sample)', sectorOrType: 'Banking', weightPct: 11.2 },
      { name: 'Vistara FinServe (Sample)', sectorOrType: 'Financial Services', weightPct: 8.6 },
      { name: 'ABC Technologies (Sample)', sectorOrType: 'IT', weightPct: 7.9 },
      { name: 'Konkan Petro & Power (Sample)', sectorOrType: 'Energy', weightPct: 7.4 },
      { name: 'Deccan Heritage Motors (Sample)', sectorOrType: 'Automobile', weightPct: 5.5 },
    ],
    sectorAllocation: [
      { label: 'Financial Services', pct: 35 },
      { label: 'IT Services', pct: 18 },
      { label: 'Energy', pct: 14 },
      { label: 'Consumer & Auto', pct: 21 },
      { label: 'Healthcare & Others', pct: 12 },
    ],
    assetAllocation: [
      { label: 'Index Constituents', pct: 99.2 },
      { label: 'Cash Equivalent', pct: 0.8 },
    ],
  }),
  makeFund({
    id: 'mf-indus-sensex-regular',
    name: 'Indus SENSEX 30 Index Regular Fund',
    amcName: 'Indus Index House',
    broadCategory: 'Index',
    subCategory: 'Index Fund',
    categories: ['Index Funds'],
    fundType: 'Open-Ended',
    planType: 'Regular',
    nav: 39.45,
    aumCr: 5840,
    expenseRatioPct: 0.62,
    riskLevel: 'Very High',
    unitPrecision: 3,
    minimumInvestment: 1000,
    exitLoad: '0.25% if redeemed within 30 days (Simulated)',
    benchmark: 'Sample BSE SENSEX TRI',
    fundManager: 'Rohan Kulkarni (Fictional)',
    inceptionDate: '2020-02-10',
    objective:
      'Replicates the 30-stock sample SENSEX benchmark under a Regular distribution plan so learners can compare Direct vs. Regular expense ratios.',
    navHistory: buildNavHistory(27.5, 39.45, 0.041, 3.2, 3),
    topHoldings: [
      { name: 'Sahyadri National Bank (Sample)', sectorOrType: 'Banking', weightPct: 12.1 },
      { name: 'Vistara FinServe (Sample)', sectorOrType: 'Financial Services', weightPct: 9.2 },
      { name: 'Kaveri Consumer Foods (Sample)', sectorOrType: 'FMCG', weightPct: 8.4 },
      { name: 'NavBharat Mobility (Sample)', sectorOrType: 'Automobile', weightPct: 6.7 },
      { name: 'Meghna Pharma Labs (Sample)', sectorOrType: 'Pharmaceuticals', weightPct: 5.9 },
    ],
    sectorAllocation: [
      { label: 'Banking & Finance', pct: 37 },
      { label: 'IT & Telecom', pct: 17 },
      { label: 'FMCG & Auto', pct: 24 },
      { label: 'Pharma & Energy', pct: 20 },
      { label: 'Cash', pct: 2 },
    ],
    assetAllocation: [
      { label: 'Index Equity', pct: 98.9 },
      { label: 'Cash Equivalent', pct: 1.1 },
    ],
  }),
  makeFund({
    id: 'mf-kaveri-flexicap',
    name: 'Kaveri Dynamic Flexi Cap Fund',
    amcName: 'Kaveri Mutual Fund',
    broadCategory: 'Equity',
    subCategory: 'Flexi Cap',
    categories: ['Equity Mutual Funds', 'Flexi Cap Funds'],
    fundType: 'Open-Ended',
    planType: 'Direct',
    nav: 67.9,
    aumCr: 22180,
    expenseRatioPct: 0.79,
    riskLevel: 'Very High',
    unitPrecision: 3,
    minimumInvestment: 500,
    exitLoad: '1% within 365 days on units above 10% limit (Simulated)',
    benchmark: 'Sample NIFTY 500 TRI',
    fundManager: 'Vikramaditya Nair (Fictional)',
    inceptionDate: '2019-06-24',
    objective:
      'Flexibly allocates across large, mid, and small-cap sample companies based on valuation comfort and business quality.',
    navHistory: buildNavHistory(41.8, 67.9, 0.055, 4.7, 3),
    topHoldings: [
      { name: 'ABC Technologies (Sample)', sectorOrType: 'IT', weightPct: 7.8 },
      { name: 'Meghna Pharma Labs (Sample)', sectorOrType: 'Pharmaceuticals', weightPct: 7.2 },
      { name: 'Deccan Heritage Motors (Sample)', sectorOrType: 'Automobile', weightPct: 6.9 },
      { name: 'Sahyadri National Bank (Sample)', sectorOrType: 'Banking', weightPct: 6.5 },
      { name: 'Indus Cloud Systems (Sample)', sectorOrType: 'IT', weightPct: 5.4 },
    ],
    sectorAllocation: [
      { label: 'IT & Cloud', pct: 24 },
      { label: 'Banking & Finance', pct: 23 },
      { label: 'Healthcare', pct: 18 },
      { label: 'Automobile', pct: 19 },
      { label: 'Consumer & Cash', pct: 16 },
    ],
    assetAllocation: [
      { label: 'Large Cap Equity', pct: 58 },
      { label: 'Mid & Small Cap Equity', pct: 37 },
      { label: 'Cash & Equivalents', pct: 5 },
    ],
  }),
  makeFund({
    id: 'mf-vistara-midcap',
    name: 'Vistara Emerging Mid Cap Growth Fund',
    amcName: 'Vistara Capital AMC',
    broadCategory: 'Equity',
    subCategory: 'Mid Cap',
    categories: ['Equity Mutual Funds', 'Mid Cap Funds'],
    fundType: 'Open-Ended',
    planType: 'Direct',
    nav: 96.34,
    aumCr: 14790,
    expenseRatioPct: 0.86,
    riskLevel: 'Very High',
    unitPrecision: 3,
    minimumInvestment: 1000,
    exitLoad: '1% if redeemed within 12 months (Simulated)',
    benchmark: 'Sample NIFTY Midcap 150 TRI',
    fundManager: 'Meera Krishnan (Fictional)',
    inceptionDate: '2017-11-08',
    objective:
      'Focuses on medium-sized sample companies exhibiting strong capital efficiency (ROCE) and expanding domestic market share, accepting higher short-term swings.',
    navHistory: buildNavHistory(54.2, 96.34, 0.085, 5.9, 3),
    topHoldings: [
      { name: 'Indus Cloud Systems (Sample)', sectorOrType: 'IT', weightPct: 6.8 },
      { name: 'NavBharat Mobility (Sample)', sectorOrType: 'Automobile', weightPct: 6.4 },
      { name: 'Meghna Pharma Labs (Sample)', sectorOrType: 'Pharmaceuticals', weightPct: 5.9 },
      { name: 'Surya Grid Energy (Sample)', sectorOrType: 'Energy', weightPct: 4.8 },
      { name: 'Kaveri Consumer Foods (Sample)', sectorOrType: 'FMCG', weightPct: 4.6 },
    ],
    sectorAllocation: [
      { label: 'Industrial & Auto', pct: 28 },
      { label: 'IT & Digital', pct: 22 },
      { label: 'Pharma', pct: 18 },
      { label: 'Energy & Consumer', pct: 24 },
      { label: 'Cash', pct: 8 },
    ],
    assetAllocation: [
      { label: 'Mid Cap Equity', pct: 74 },
      { label: 'Large & Small Cap', pct: 21 },
      { label: 'Cash', pct: 5 },
    ],
  }),
  makeFund({
    id: 'mf-deccan-smallcap',
    name: 'Deccan Discovery Small Cap Fund',
    amcName: 'Deccan Wealth AMC',
    broadCategory: 'Equity',
    subCategory: 'Small Cap',
    categories: ['Equity Mutual Funds', 'Small Cap Funds'],
    fundType: 'Open-Ended',
    planType: 'Direct',
    nav: 52.75,
    aumCr: 6420,
    expenseRatioPct: 0.94,
    riskLevel: 'Very High',
    unitPrecision: 3,
    minimumInvestment: 1000,
    exitLoad: '1% if redeemed within 12 months (Simulated)',
    benchmark: 'Sample NIFTY Smallcap 250 TRI',
    fundManager: 'Arjun Sengupta (Fictional)',
    inceptionDate: '2021-03-19',
    objective:
      'Explores smaller emerging sample enterprises with higher potential volatility and wider drawdowns to illustrate small-cap risk-return dynamics.',
    navHistory: buildNavHistory(29.1, 52.75, 0.115, 7.3, 3),
    topHoldings: [
      { name: 'Indus Cloud Systems (Sample)', sectorOrType: 'IT', weightPct: 5.2 },
      { name: 'Surya Grid Energy (Sample)', sectorOrType: 'Energy', weightPct: 4.7 },
      { name: 'ABC Technologies (Sample)', sectorOrType: 'IT', weightPct: 4.4 },
      { name: 'Regional Component Co. (Sample)', sectorOrType: 'Automobile', weightPct: 3.9 },
      { name: 'Coastal Diagnostics (Sample)', sectorOrType: 'Pharmaceuticals', weightPct: 3.6 },
    ],
    sectorAllocation: [
      { label: 'Engineering & Auto', pct: 27 },
      { label: 'Software & Cloud', pct: 21 },
      { label: 'Energy & Chemicals', pct: 22 },
      { label: 'Pharma & Consumer', pct: 21 },
      { label: 'Cash', pct: 9 },
    ],
    assetAllocation: [
      { label: 'Small Cap Equity', pct: 76 },
      { label: 'Mid Cap & Cash', pct: 24 },
    ],
  }),
  makeFund({
    id: 'mf-sahyadri-elss',
    name: 'Sahyadri Tax Saver ELSS Fund',
    amcName: 'Sahyadri Asset Management',
    broadCategory: 'Equity',
    subCategory: 'ELSS (Tax Saver)',
    categories: ['Equity Mutual Funds', 'ELSS Funds', 'Flexi Cap Funds'],
    fundType: 'Open-Ended (3Y Lock-in)',
    planType: 'Direct',
    nav: 74.15,
    aumCr: 11250,
    expenseRatioPct: 0.72,
    riskLevel: 'Very High',
    unitPrecision: 3,
    minimumInvestment: 500,
    exitLoad: 'Nil (Educational Note: Real ELSS carries a statutory 3-year lock-in)',
    benchmark: 'Sample NIFTY 500 TRI',
    fundManager: 'Ananya Deshmukh (Fictional)',
    inceptionDate: '2018-09-03',
    objective:
      'Illustrates Equity Linked Savings Schemes (ELSS), combining diversified equity exposure with a 3-year lock-in structure.',
    navHistory: buildNavHistory(47.2, 74.15, 0.052, 8.6, 3),
    topHoldings: [
      { name: 'Sahyadri National Bank (Sample)', sectorOrType: 'Banking', weightPct: 8.5 },
      { name: 'Vistara FinServe (Sample)', sectorOrType: 'Financial Services', weightPct: 7.4 },
      { name: 'Deccan Heritage Motors (Sample)', sectorOrType: 'Automobile', weightPct: 6.8 },
      { name: 'ABC Technologies (Sample)', sectorOrType: 'IT', weightPct: 6.2 },
      { name: 'Meghna Pharma Labs (Sample)', sectorOrType: 'Pharmaceuticals', weightPct: 5.7 },
    ],
    sectorAllocation: [
      { label: 'Financials', pct: 29 },
      { label: 'IT', pct: 20 },
      { label: 'Auto & Consumer', pct: 26 },
      { label: 'Pharma & Energy', pct: 20 },
      { label: 'Cash', pct: 5 },
    ],
    assetAllocation: [
      { label: 'Equity', pct: 96.4 },
      { label: 'Cash', pct: 3.6 },
    ],
  }),
  makeFund({
    id: 'mf-kaveri-liquid',
    name: 'Kaveri Overnight & Liquid Cash Fund',
    amcName: 'Kaveri Mutual Fund',
    broadCategory: 'Debt',
    subCategory: 'Liquid Fund',
    categories: ['Debt Mutual Funds', 'Liquid Funds'],
    fundType: 'Open-Ended',
    planType: 'Direct',
    nav: 1384.5,
    aumCr: 31400,
    expenseRatioPct: 0.14,
    riskLevel: 'Low to Moderate',
    unitPrecision: 3,
    minimumInvestment: 500,
    exitLoad: 'Graded 0.0070% on Day 1 down to Nil from Day 7 (Simulated)',
    benchmark: 'Sample Liquid Index',
    fundManager: 'Siddharth Joshi (Fictional)',
    inceptionDate: '2016-05-14',
    objective:
      'Holds very short-maturity simulated treasury bills and commercial paper (up to 91 days) to demonstrate capital preservation and low NAV volatility.',
    navHistory: buildNavHistory(1148.2, 1384.5, 0.0015, 10.2, 3),
    topHoldings: [
      { name: '91-Day Sovereign Treasury Bill (Sample)', sectorOrType: 'Government Security', weightPct: 38.0 },
      { name: 'AAA Bank Certificate of Deposit (Sample)', sectorOrType: 'Money Market', weightPct: 24.5 },
      { name: 'Tri-Party Repo (TREPS Sample)', sectorOrType: 'Overnight Cash', weightPct: 21.0 },
      { name: 'Short Commercial Paper (Sample)', sectorOrType: 'Corporate Paper', weightPct: 16.5 },
    ],
    sectorAllocation: [
      { label: 'Sovereign T-Bills', pct: 38 },
      { label: 'Bank CDs & TREPS', pct: 45 },
      { label: 'AAA Short Paper', pct: 17 },
    ],
    assetAllocation: [
      { label: 'Short-Term Debt & Money Market', pct: 79 },
      { label: 'Overnight Cash / TREPS', pct: 21 },
    ],
  }),
  makeFund({
    id: 'mf-vistara-corporate-bond',
    name: 'Vistara AAA Corporate Bond Debt Fund',
    amcName: 'Vistara Capital AMC',
    broadCategory: 'Debt',
    subCategory: 'Corporate Bond',
    categories: ['Debt Mutual Funds'],
    fundType: 'Open-Ended',
    planType: 'Direct',
    nav: 28.92,
    aumCr: 9380,
    expenseRatioPct: 0.34,
    riskLevel: 'Moderate',
    unitPrecision: 3,
    minimumInvestment: 1000,
    exitLoad: 'Nil (Simulated Educational Rule)',
    benchmark: 'Sample Corporate Bond Index',
    fundManager: 'Siddharth Joshi (Fictional)',
    inceptionDate: '2019-08-22',
    objective:
      'Focuses on high-rated sample corporate bonds and government securities to earn steady accrual interest with moderate interest-rate sensitivity.',
    navHistory: buildNavHistory(23.15, 28.92, 0.008, 11.8, 3),
    topHoldings: [
      { name: '7.18% Sovereign Bond 2033 (Sample)', sectorOrType: 'G-Sec', weightPct: 22.0 },
      { name: 'AAA Infrastructure Bond (Sample)', sectorOrType: 'PSU Debt', weightPct: 19.5 },
      { name: 'AAA Power Finance Debenture (Sample)', sectorOrType: 'Energy Debt', weightPct: 17.0 },
      { name: 'AAA Banking Tier-1 Bond (Sample)', sectorOrType: 'Banking Debt', weightPct: 14.5 },
    ],
    sectorAllocation: [
      { label: 'Sovereign / G-Sec', pct: 26 },
      { label: 'PSU & Infrastructure Bonds', pct: 38 },
      { label: 'Financial Services Bonds', pct: 27 },
      { label: 'Cash & TREPS', pct: 9 },
    ],
    assetAllocation: [
      { label: 'Debt Instruments', pct: 91 },
      { label: 'Cash & Equivalents', pct: 9 },
    ],
  }),
  makeFund({
    id: 'mf-deccan-aggressive-hybrid',
    name: 'Deccan Equity & Debt Hybrid Fund',
    amcName: 'Deccan Wealth AMC',
    broadCategory: 'Hybrid',
    subCategory: 'Aggressive Hybrid',
    categories: ['Hybrid Mutual Funds'],
    fundType: 'Open-Ended',
    planType: 'Direct',
    nav: 58.4,
    aumCr: 15100,
    expenseRatioPct: 0.74,
    riskLevel: 'High',
    unitPrecision: 3,
    minimumInvestment: 500,
    exitLoad: '1% if redeemed within 12 months (Simulated)',
    benchmark: 'Sample 65% Equity / 35% Debt Composite',
    fundManager: 'Priya Subramanian (Fictional)',
    inceptionDate: '2018-02-14',
    objective:
      'Maintains roughly 70% equity and 30% debt exposure in one portfolio to illustrate how bond cushions can moderate stock-market dips.',
    navHistory: buildNavHistory(40.1, 58.4, 0.032, 14.1, 3),
    topHoldings: [
      { name: 'Sahyadri National Bank (Sample)', sectorOrType: 'Equity · Banking', weightPct: 7.4 },
      { name: '7.18% Sovereign Bond (Sample)', sectorOrType: 'Debt · G-Sec', weightPct: 11.5 },
      { name: 'Kaveri Consumer Foods (Sample)', sectorOrType: 'Equity · FMCG', weightPct: 6.1 },
      { name: 'AAA PSU Debenture (Sample)', sectorOrType: 'Debt · Bond', weightPct: 9.8 },
      { name: 'ABC Technologies (Sample)', sectorOrType: 'Equity · IT', weightPct: 5.9 },
    ],
    sectorAllocation: [
      { label: 'Equity · Financials & IT', pct: 38 },
      { label: 'Equity · Consumer & Auto', pct: 31 },
      { label: 'Sovereign & AAA Debt', pct: 26 },
      { label: 'Cash', pct: 5 },
    ],
    assetAllocation: [
      { label: 'Equity', pct: 69 },
      { label: 'Debt', pct: 26 },
      { label: 'Cash & Equivalents', pct: 5 },
    ],
  }),
  makeFund({
    id: 'mf-kaveri-balanced-advantage',
    name: 'Kaveri Balanced Advantage Hybrid Fund',
    amcName: 'Kaveri Mutual Fund',
    broadCategory: 'Hybrid',
    subCategory: 'Balanced Advantage',
    categories: ['Hybrid Mutual Funds'],
    fundType: 'Open-Ended',
    planType: 'Regular',
    nav: 46.12,
    aumCr: 19650,
    expenseRatioPct: 1.48,
    riskLevel: 'Moderately High',
    unitPrecision: 3,
    minimumInvestment: 500,
    exitLoad: '1% if redeemed within 12 months (Simulated)',
    benchmark: 'Sample Hybrid 50-50 Index',
    fundManager: 'Priya Subramanian (Fictional)',
    inceptionDate: '2019-11-05',
    objective:
      'Dynamically shifts between sample equity and debt based on market valuations; offered as a Regular plan example showing higher distribution costs.',
    navHistory: buildNavHistory(33.4, 46.12, 0.025, 16.5, 3),
    topHoldings: [
      { name: 'Sovereign Treasury Notes (Sample)', sectorOrType: 'Debt', weightPct: 16.0 },
      { name: 'Sahyadri National Bank (Sample)', sectorOrType: 'Equity · Banking', weightPct: 6.2 },
      { name: 'Deccan Heritage Motors (Sample)', sectorOrType: 'Equity · Auto', weightPct: 5.5 },
      { name: 'AAA Corporate Bonds (Sample)', sectorOrType: 'Debt', weightPct: 14.2 },
      { name: 'Meghna Pharma Labs (Sample)', sectorOrType: 'Equity · Pharma', weightPct: 4.9 },
    ],
    sectorAllocation: [
      { label: 'Equity Holdings', pct: 54 },
      { label: 'Debt & Arbitrage', pct: 39 },
      { label: 'Cash', pct: 7 },
    ],
    assetAllocation: [
      { label: 'Net Equity', pct: 54 },
      { label: 'Debt & Fixed Income', pct: 39 },
      { label: 'Cash', pct: 7 },
    ],
  }),
  makeFund({
    id: 'mf-deccan-conservative-debt',
    name: 'Deccan Short Duration Stability Fund',
    amcName: 'Deccan Wealth AMC',
    broadCategory: 'Debt',
    subCategory: 'Short Duration Debt',
    categories: ['Debt Mutual Funds'],
    fundType: 'Open-Ended',
    planType: 'Direct',
    nav: 31.68,
    aumCr: 4210,
    expenseRatioPct: 0.29,
    riskLevel: 'Low',
    unitPrecision: 3,
    minimumInvestment: 500,
    exitLoad: 'Nil (Simulated Educational Rule)',
    benchmark: 'Sample Short Duration Debt Index',
    fundManager: 'Siddharth Joshi (Fictional)',
    inceptionDate: '2024-06-01',
    objective:
      'A newer 2-year sample short-duration debt fund (3Y return unavailable because inception was under 3 years ago—demonstrating truthful missing-period handling).',
    navHistory: buildNavHistory(27.4, 31.68, 0.004, 19.2, 2.5),
    topHoldings: [
      { name: '1-Year Sovereign Bond (Sample)', sectorOrType: 'G-Sec', weightPct: 30.0 },
      { name: 'AAA PSU 2-Year Note (Sample)', sectorOrType: 'PSU Debt', weightPct: 28.0 },
      { name: 'AAA Housing Finance Paper (Sample)', sectorOrType: 'NBFC Debt', weightPct: 24.0 },
      { name: 'TREPS Overnight Cash (Sample)', sectorOrType: 'Cash', weightPct: 18.0 },
    ],
    sectorAllocation: [
      { label: 'Sovereign Bonds', pct: 30 },
      { label: 'AAA PSU & Corporate', pct: 52 },
      { label: 'Cash & Money Market', pct: 18 },
    ],
    assetAllocation: [
      { label: 'Short-Duration Debt', pct: 82 },
      { label: 'Cash & Money Market', pct: 18 },
    ],
  }),
];

export const MF_CONCEPT_LIBRARY: MfConceptEntry[] = [
  {
    id: 'what-is-mf',
    title: 'What Mutual Funds Are',
    summary:
      'A mutual fund pools money from many investors and invests it across dozens of stocks, bonds, or money-market instruments managed by an Asset Management Company (AMC).',
    example:
      'With just ₹500 in a sample Large Cap or Index fund, a beginner gets exposure to 30–50 businesses instead of buying one stock.',
    caution:
      'Mutual funds still carry market risk—diversification reduces single-company risk, not overall market declines.',
  },
  {
    id: 'nav',
    title: 'Net Asset Value (NAV)',
    summary:
      'NAV is the per-unit market value of a mutual fund after subtracting daily fund expenses: (Total Assets − Liabilities) ÷ Total Units.',
    example:
      'Investing ₹1,000 at an NAV of ₹50 buys 20.000 units; investing ₹1,000 at an NAV of ₹100 buys 10.000 units.',
    caution:
      'A "lower" NAV (like ₹15 vs ₹150) does NOT make a fund cheaper or better—returns depend on percentage growth in the underlying portfolio.',
  },
  {
    id: 'aum',
    title: 'Assets Under Management (AUM)',
    summary:
      'AUM is the total market value of all money managed inside a mutual fund scheme across all investors.',
    example:
      'An AUM of ₹18,420 Cr means investors collectively hold ₹18,420 crore worth of units in that scheme.',
    caution:
      'Very large AUM can sometimes make nimble trading harder in small-cap funds, whereas very tiny AUM may increase expense ratios.',
  },
  {
    id: 'expense-ratio',
    title: 'Expense Ratio (Direct vs Regular)',
    summary:
      'The annual percentage fee deducted automatically from a fund’s NAV to pay for fund management, administration, and (in Regular plans) distributor commissions.',
    example:
      'An Index Direct plan might charge 0.18%/year while a Regular active fund might charge 1.48%/year—a 1.30% yearly cost difference that compounds over decades.',
    caution:
      'Lower expense ratio keeps more of the portfolio’s return in your pocket, especially in index and debt categories.',
  },
  {
    id: 'exit-load',
    title: 'Exit Load',
    summary:
      'A small percentage fee charged if you redeem mutual fund units before a specified holding period (often 7 days to 1 year, depending on category).',
    example:
      'A 1% exit load within 12 months means redeeming ₹10,000 after 6 months deducts ₹100 as an exit charge.',
    caution:
      'Always check exit load and ELSS lock-in rules before treating a fund as short-term emergency cash.',
  },
  {
    id: 'riskometer',
    title: 'SEBI Riskometer',
    summary:
      'A standardized 6-level scale (Low, Low to Moderate, Moderate, Moderately High, High, Very High) indicating how volatile a fund’s principal can be.',
    example:
      'Liquid funds usually sit at Low/Low-to-Moderate, Hybrid funds around Moderate–High, and Equity funds at Very High.',
    caution:
      'Riskometer measures potential capital volatility—not guaranteed returns.',
  },
  {
    id: 'sip-vs-lumpsum',
    title: 'SIP vs. Lump Sum',
    summary:
      'A Systematic Investment Plan (SIP) invests a fixed amount regularly (e.g., monthly), while a Lump Sum invests one larger amount at once.',
    example:
      'Investing ₹2,000 monthly automatically buys more units when NAV dips and fewer units when NAV rises (rupee-cost averaging).',
    caution:
      'SIP smooths timing risk, but neither SIP nor Lump Sum guarantees positive returns if the market drops for a prolonged period.',
  },
  {
    id: 'equity-vs-debt',
    title: 'Equity vs. Debt Funds',
    summary:
      'Equity funds invest primarily in company shares (higher long-term growth potential with higher short-term swings); Debt funds invest in bonds and T-bills (steadier income, lower volatility).',
    example:
      'Emergency parking often uses Liquid/Short-Duration Debt funds, whereas 7+ year goals often study Equity or Hybrid funds.',
    caution:
      'Debt funds are NOT zero-risk—they still face interest-rate movements and borrower credit risk.',
  },
  {
    id: 'index-funds',
    title: 'Index Funds (Passive Investing)',
    summary:
      'Index funds replicate a market benchmark like NIFTY 50 or SENSEX automatically instead of paying a manager to pick stocks.',
    example:
      'Because there is minimal research overhead, sample index direct plans often carry ultra-low expense ratios like 0.18%.',
    caution:
      'Index funds fall directly alongside the index during market corrections—they never move into cash to avoid a downturn.',
  },
  {
    id: 'diversification',
    title: 'Diversification Across Funds & Assets',
    summary:
      'Spreading capital across distinct asset classes (equity, debt) and sectors helps prevent a single company or industry shock from derailing a portfolio.',
    example:
      'Owning 3 different Large Cap funds holding the same top 5 banks gives less diversification than mixing Equity + Debt.',
    caution:
      'Over-diversifying across 10 overlapping funds adds clutter without lowering market risk.',
  },
  {
    id: 'historical-returns',
    title: 'Historical Returns & Their Limitations',
    summary:
      'Trailing 1Y or 3Y returns show how a fund performed in a past market cycle—they measure history, never future promises.',
    example:
      'A Small Cap fund showing strong 3-year sample returns may still fall 25–40% in the next downturn.',
    caution:
      'Past performance may or may not be sustained in the future; evaluate risk, expense ratio, and time horizon first.',
  },
];

export const MF_LEARNING_ACTIVITIES: MfLearningActivity[] = [
  {
    id: 'act-basics',
    title: 'Mutual Fund Basics',
    durationLabel: '3 min · Beginner',
    summary:
      'Understand how pooled funds work, what an AMC does, and how Equity, Debt, Hybrid, and Index funds differ.',
    keyTakeaways: [
      'Mutual funds pool investor money into a professionally managed basket of securities.',
      'Equity funds carry higher volatility; Debt funds focus on bonds and treasury bills.',
      'Index funds mirror a benchmark passively at very low expense ratios.',
    ],
    questions: [
      {
        prompt: 'What does owning 1 mutual fund unit represent?',
        options: [
          'Ownership of a single bank fixed deposit with guaranteed interest',
          'A proportional share in the fund’s entire diversified basket of assets',
          'A direct voting seat on the AMC’s board of directors',
        ],
        correctIndex: 1,
        explanation:
          'Each unit represents a proportional slice of all stocks, bonds, and cash held inside that mutual fund.',
      },
      {
        prompt: 'Which mutual fund category primarily tracks a benchmark like NIFTY 50 passively?',
        options: ['Small Cap Fund', 'Index Fund', 'Liquid Debt Fund'],
        correctIndex: 1,
        explanation:
          'Index funds mirror benchmark constituents automatically rather than trying to outguess the market.',
      },
    ],
  },
  {
    id: 'act-nav',
    title: 'NAV Learning & Unit Math',
    durationLabel: '4 min · Hands-on',
    summary:
      'Master how investment rupees convert to mutual fund units using Net Asset Value (NAV) and why low NAV is a myth.',
    keyTakeaways: [
      'Units Purchased = Investment Amount ÷ Applicable NAV.',
      'Portfolio Value = Units Held × Current NAV.',
      'Two funds growing 12% deliver the exact same % return regardless of whether NAV started at ₹10 or ₹100.',
    ],
    questions: [
      {
        prompt:
          'If you invest ₹5,000 in a sample fund whose NAV is ₹40.00, how many units are allotted?',
        options: ['100.000 units', '125.000 units', '200.000 units'],
        correctIndex: 1,
        explanation: '₹5,000 ÷ ₹40.00 = 125.000 units.',
      },
      {
        prompt:
          'Fund A has NAV ₹12 and Fund B has NAV ₹120. Both invest in identical stocks and gain 10%. Which makes more money on ₹10,000?',
        options: [
          'Fund A because you get more units',
          'Both earn the exact same ₹1,000 (10%) gain',
          'Fund B because its NAV is larger',
        ],
        correctIndex: 1,
        explanation:
          'A 10% gain on ₹10,000 is ₹1,000 in both funds—unit count alone does not increase percentage returns.',
      },
    ],
  },
  {
    id: 'act-risk-return',
    title: 'Risk and Return Dynamics',
    durationLabel: '4 min · Riskometer',
    summary:
      'Compare SEBI Riskometer levels across Liquid, Corporate Bond, Hybrid, Large Cap, and Small Cap categories.',
    keyTakeaways: [
      'Higher potential long-term returns require tolerating sharper interim drops.',
      'Short-duration and Liquid debt funds prioritize capital stability over aggressive growth.',
      'Past 1Y/3Y returns never guarantee future performance.',
    ],
    questions: [
      {
        prompt:
          'Which simulated fund category typically shows the lowest day-to-day NAV volatility?',
        options: ['Small Cap Equity Fund', 'Liquid Mutual Fund', 'Mid Cap Growth Fund'],
        correctIndex: 1,
        explanation:
          'Liquid funds hold ultra-short treasury bills and money-market instruments, keeping NAV swings minimal.',
      },
      {
        prompt:
          'If a fund returned +22% over the last 1 year, what does that guarantee for next year?',
        options: [
          'At least +22% again next year',
          'Nothing—future returns are uncertain and can be negative',
          'Fixed interest backed by the bank',
        ],
        correctIndex: 1,
        explanation:
          'Historical returns only describe past performance and never guarantee future gains.',
      },
    ],
  },
  {
    id: 'act-expense-ratio',
    title: 'Expense Ratio Challenge',
    durationLabel: '4 min · Cost Math',
    summary:
      'See why a 0.18% Direct Index plan vs. a 1.48% Regular plan creates meaningful compounding differences.',
    keyTakeaways: [
      'Expense ratio is deducted daily from the fund’s NAV—you never receive a separate bill.',
      'Regular plans include distributor commissions; Direct plans exclude them.',
      'Keeping costs low is one of the few variables investors can verify upfront.',
    ],
    questions: [
      {
        prompt:
          'Why does a Direct plan usually have a slightly higher NAV and trailing return than the Regular plan of the same fund?',
        options: [
          'Because Direct plans do not pay ongoing distributor commissions',
          'Because Direct plans buy completely different stocks',
          'Because Regular plans never pay dividends',
        ],
        correctIndex: 0,
        explanation:
          'Direct and Regular plans share the exact same underlying portfolio; Direct simply has a lower expense ratio.',
      },
      {
        prompt:
          'On a ₹1,00,000 balance, roughly how much extra annual cost does a 1.50% expense ratio charge compared to 0.20%?',
        options: ['₹130 per year', '₹1,300 per year', '₹13,000 per year'],
        correctIndex: 1,
        explanation: '1.50% − 0.20% = 1.30%, and 1.30% of ₹1,00,000 is ₹1,300/year.',
      },
    ],
  },
  {
    id: 'act-comparison',
    title: 'Fund Comparison Activity',
    durationLabel: '4 min · Analysis',
    summary:
      'Learn how to compare funds fairly by matching benchmarks, categories, riskometer ratings, and costs—without chasing past winners.',
    keyTakeaways: [
      'Never compare a Liquid fund’s return directly against a Small Cap fund without comparing risk.',
      'Compare a fund against its own stated Benchmark (e.g., NIFTY 50 vs NIFTY Midcap 150).',
      'Check Exit Load and lock-in period alongside Expense Ratio.',
    ],
    questions: [
      {
        prompt:
          'When comparing two Equity funds, what is the fairest starting check?',
        options: [
          'Pick whichever had the highest 1-month return only',
          'Compare same category, benchmark, expense ratio, and riskometer together',
          'Pick whichever has the lowest NAV number',
        ],
        correctIndex: 1,
        explanation:
          'Fair fund comparison evaluates category peers, benchmark alignment, costs, and risk level together.',
      },
      {
        prompt: 'What does an ELSS fund carry in India that a regular Flexi Cap fund does not?',
        options: [
          'A statutory 3-year lock-in period per investment',
          'Guaranteed fixed returns',
          'Zero equity market exposure',
        ],
        correctIndex: 0,
        explanation:
          'ELSS (Equity Linked Savings Scheme) funds have a mandatory 3-year lock-in under Indian tax rules.',
      },
    ],
  },
];
