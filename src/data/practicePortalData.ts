import type { Candle } from '../types/game.ts';
import type {
  PracticeCompany,
  PracticeIndex,
  PracticeNewsItem,
  PracticeSector,
  PracticeTimeframe,
} from '../types/practice.ts';

function buildValidCandleSeries(
  startPrice: number,
  endPrice: number,
  count: number,
  volatility: number,
  seed: number,
  labelPrefix: string,
  baseVolume: number
): Candle[] {
  const candles: Candle[] = [];
  let prevClose = startPrice;
  const totalDrift = endPrice - startPrice;

  for (let i = 0; i < count; i++) {
    const progress = count > 1 ? i / (count - 1) : 1;
    const wave =
      Math.sin((i + 1) * 0.72 + seed) * volatility * 0.55 +
      Math.cos((i + 2) * 1.18 + seed * 1.4) * volatility * 0.45;
    const targetClose =
      i === count - 1
        ? endPrice
        : Math.max(10, startPrice + totalDrift * progress + wave);

    const open = Number(prevClose.toFixed(2));
    const close = Number(targetClose.toFixed(2));
    const bodySpan = Math.abs(close - open);
    const upperWick = Math.max(
      0.35,
      (Math.abs(Math.sin(i * 1.7 + seed)) + 0.25) * volatility * 0.35
    );
    const lowerWick = Math.max(
      0.35,
      (Math.abs(Math.cos(i * 1.3 + seed)) + 0.25) * volatility * 0.35
    );

    const high = Number((Math.max(open, close) + upperWick).toFixed(2));
    const low = Number(
      Math.max(5, Math.min(open, close) - lowerWick).toFixed(2)
    );
    const volFactor =
      0.7 +
      Math.abs(Math.sin(i * 0.95 + seed)) * 0.85 +
      (bodySpan / Math.max(1, volatility)) * 0.35;
    const volume = Math.max(1000, Math.round(baseVolume * volFactor));

    candles.push({
      index: i + 1,
      label: `${labelPrefix} ${i + 1}`,
      open,
      high,
      low,
      close,
      volume,
    });

    prevClose = close;
  }

  return candles;
}

function buildCharts(
  ltp: number,
  prevClose: number,
  seed: number,
  baseVol: number
): Record<PracticeTimeframe, Candle[]> {
  return {
    '1D': buildValidCandleSeries(
      prevClose,
      ltp,
      24,
      ltp * 0.011,
      seed + 0.1,
      '15m',
      Math.round(baseVol / 24)
    ),
    '1W': buildValidCandleSeries(
      Number((prevClose * 0.975).toFixed(2)),
      ltp,
      25,
      ltp * 0.016,
      seed + 1.2,
      'Hr',
      Math.round(baseVol / 5)
    ),
    '1M': buildValidCandleSeries(
      Number((ltp * 0.92).toFixed(2)),
      ltp,
      28,
      ltp * 0.022,
      seed + 2.3,
      'Day',
      baseVol
    ),
    '3M': buildValidCandleSeries(
      Number((ltp * 0.88).toFixed(2)),
      ltp,
      36,
      ltp * 0.028,
      seed + 3.4,
      'Day',
      baseVol
    ),
    '6M': buildValidCandleSeries(
      Number((ltp * 0.84).toFixed(2)),
      ltp,
      40,
      ltp * 0.032,
      seed + 4.5,
      'Session',
      baseVol * 2
    ),
    '1Y': buildValidCandleSeries(
      Number((ltp * 0.78).toFixed(2)),
      ltp,
      52,
      ltp * 0.04,
      seed + 5.6,
      'Wk',
      baseVol * 5
    ),
    '5Y': buildValidCandleSeries(
      Number((ltp * 0.46).toFixed(2)),
      ltp,
      60,
      ltp * 0.055,
      seed + 6.7,
      'Mo',
      baseVol * 20
    ),
  };
}

export const PRACTICE_INDICES: PracticeIndex[] = [
  {
    id: 'nifty-50',
    name: 'NIFTY 50 (Sample)',
    exchange: 'NSE',
    value: 24180.4,
    prevClose: 24031.5,
    constituentCount: 50,
    description:
      'Tracks a weighted basket of 50 major, actively traded companies listed on the National Stock Exchange (NSE).',
    whyFollowed:
      'Used as a broad barometer for large Indian public companies rather than checking 50 tickers one by one.',
  },
  {
    id: 'sensex',
    name: 'SENSEX (Sample)',
    exchange: 'BSE',
    value: 79645.15,
    prevClose: 79185.95,
    constituentCount: 30,
    description:
      'Tracks 30 established, financially sound companies listed on the Bombay Stock Exchange (BSE).',
    whyFollowed:
      'India’s oldest benchmark index, widely watched to gauge broad large-cap market direction over decades.',
  },
];

export const INDEX_EDUCATION_ITEMS = [
  {
    question: 'What is a stock market index?',
    answer:
      'An index summarizes the combined price movement of a curated basket of listed companies into a single number so investors can read overall market direction at a glance.',
  },
  {
    question: 'What do NIFTY 50 and SENSEX represent?',
    answer:
      'NIFTY 50 reflects 50 major NSE-listed businesses across sectors, while SENSEX tracks 30 major BSE-listed companies. Both use market-value weighting, so larger firms carry more weight.',
  },
  {
    question: 'Why do people follow indices?',
    answer:
      'Indices help beginners compare whether an individual stock moved due to company-specific news or simply drifted alongside the broader market mood.',
  },
  {
    question: 'Why can an index rise even when some stocks fall?',
    answer:
      'Because an index is a weighted average: if heavily weighted banking or IT companies gain more points than smaller or declining constituents lose, the overall index still finishes green.',
  },
];

export const PRACTICE_SECTORS: PracticeSector[] = [
  {
    name: 'Banking',
    sampleTurnoverCr: 18450,
    summary:
      'Commercial lenders accepting customer deposits and issuing retail, home, and corporate loans.',
    keyDrivers: [
      'RBI interest-rate policy and net interest margins',
      'Loan growth vs. non-performing assets (NPAs)',
      'Retail deposit growth and digital payments adoption',
    ],
  },
  {
    name: 'IT',
    sampleTurnoverCr: 14210,
    summary:
      'Software services, cloud infrastructure, and enterprise SaaS exporters serving domestic and global clients.',
    keyDrivers: [
      'Global enterprise tech budgets and deal wins',
      'Rupee-dollar currency movements',
      'Engineering hiring and wage inflation',
    ],
  },
  {
    name: 'Automobile',
    sampleTurnoverCr: 9840,
    summary:
      'Two-wheeler, passenger vehicle, commercial truck, and precision EV/auto-component manufacturers.',
    keyDrivers: [
      'Monthly vehicle dispatch volumes and EV transition',
      'Steel, aluminum, and battery raw-material costs',
      'Consumer auto-loan interest rates',
    ],
  },
  {
    name: 'Pharmaceuticals',
    sampleTurnoverCr: 7620,
    summary:
      'Generic medicine producers, specialty drug makers, and hospital diagnostic suppliers.',
    keyDrivers: [
      'Plant quality inspections and regulatory clearances',
      'Research pipeline approvals and patent expiries',
      'Domestic chronic-therapy vs. export pricing',
    ],
  },
  {
    name: 'Energy',
    sampleTurnoverCr: 11390,
    summary:
      'Solar generation parks, power transmission utilities, grid storage, and refining operators.',
    keyDrivers: [
      'Long-term power purchase contracts and plant utilization',
      'Borrowing costs on capital-intensive infrastructure debt',
      'Commodity fuel prices and grid tariff rules',
    ],
  },
  {
    name: 'FMCG',
    sampleTurnoverCr: 6910,
    summary:
      'Fast-Moving Consumer Goods companies selling packaged foods, beverages, and daily household staples.',
    keyDrivers: [
      'Rural and urban household demand volume',
      'Agricultural input inflation (wheat, sugar, edible oil)',
      'Retail shelf reach and brand pricing power',
    ],
  },
  {
    name: 'Financial Services',
    sampleTurnoverCr: 10000,
    summary:
      'Non-banking lenders (NBFCs), wealth platforms, insurers, and payment networks outside traditional banks.',
    keyDrivers: [
      'Credit demand from small businesses and households',
      'Borrowing cost spreads and asset quality',
      'Regulatory capital adequacy guidelines',
    ],
  },
];

export const PRACTICE_NEWS: PracticeNewsItem[] = [
  {
    id: 'pnews-1',
    category: 'Earnings',
    title:
      'ABC Technologies reports 14.2% sample annual profit growth on steady cloud renewals',
    summary:
      'Fictional quarterly filings show recurring enterprise subscriptions climbing while engineering salary costs edged higher.',
    sector: 'IT',
    impactNote:
      'Earnings updates let learners compare expectations vs. actual cash profits rather than reacting only to headline revenue.',
    timestampLabel: 'Fictional Sample · Today 09:45 IST',
  },
  {
    id: 'pnews-2',
    category: 'Corporate',
    title:
      'Surya Grid Energy plans ₹950 Cr battery-storage expansion funded partly by new project loans',
    summary:
      'Management in this sample scenario expects commissioning over three years, increasing short-term debt obligations.',
    sector: 'Energy',
    impactNote:
      'Corporate capex announcements can grow future capacity, yet added debt increases risk if cash collections lag.',
    timestampLabel: 'Fictional Sample · Today 11:10 IST',
  },
  {
    id: 'pnews-3',
    category: 'Economic',
    title:
      'Sample consumer survey points to steady rural staple demand while edible oil costs firm up',
    summary:
      'Simulated distribution checks suggest steady unit volumes alongside moderate raw-material margin pressure.',
    sector: 'FMCG',
    impactNote:
      'Macro and inflation trends affect multiple companies inside the same sector simultaneously.',
    timestampLabel: 'Fictional Sample · Yesterday 16:00 IST',
  },
  {
    id: 'pnews-4',
    category: 'Regulatory',
    title:
      'Sample regulator circular reminds digital lenders to tighten customer fee disclosures',
    summary:
      'Fictional compliance rules emphasize transparent interest-rate summaries across consumer loan apps.',
    sector: 'Financial Services',
    impactNote:
      'Regulatory announcements can alter compliance costs or business practices across Banking and Financial Services.',
    timestampLabel: 'Fictional Sample · 2 Days Ago',
  },
];

export const PRACTICE_COMPANIES: PracticeCompany[] = [
  {
    id: 'abc-tech',
    name: 'ABC Technologies',
    ticker: 'ABCTECH',
    exchange: 'NSE',
    sector: 'IT',
    ltp: 200.0,
    prevClose: 194.5,
    dayHigh: 203.2,
    dayLow: 193.8,
    week52High: 228.0,
    week52Low: 152.0,
    volume: 1842500,
    sharesOutstandingCr: 38.8,
    description:
      'Fictional mid-sized software firm providing cloud billing, payroll, and GST workflow tools to Indian SMEs.',
    productsAndServices: [
      'Cloud Accounting Suite',
      'SME Payroll Automation',
      'API Invoice Gateways',
    ],
    businessModel:
      'Charges recurring annual SaaS subscriptions plus onboarding fees for enterprise integrations.',
    revenueSources: [
      'Annual SaaS Subscriptions (74%)',
      'Implementation & Support (18%)',
      'API Usage Fees (8%)',
    ],
    competitors: ['Indus Cloud Systems (Fictional)', 'Regional ERP Vendors'],
    majorRisks: [
      'Small business clients may pause renewals during economic slowdowns.',
      'Competition from larger IT suites could pressure subscription pricing.',
      'Rising software engineering wages can compress operating margins.',
    ],
    fundamentals: {
      revenueCr: 3420,
      revenueGrowthPct: 16.4,
      operatingProfitCr: 640,
      netProfitCr: 485,
      roePct: 21.4,
      rocePct: 24.8,
      totalDebtCr: 210,
      cashAndEquivalentsCr: 690,
      currentAssetsCr: 1240,
      currentLiabilitiesCr: 580,
      operatingCashFlowCr: 510,
      bookValuePerShare: 58.4,
      dividendYieldPct: 1.1,
    },
    charts: buildCharts(200.0, 194.5, 1.1, 1720000),
  },
  {
    id: 'sahyadri-bank',
    name: 'Sahyadri National Bank',
    ticker: 'SAHYBANK',
    exchange: 'NSE',
    sector: 'Banking',
    ltp: 618.4,
    prevClose: 604.0,
    dayHigh: 622.5,
    dayLow: 602.1,
    week52High: 645.0,
    week52Low: 492.0,
    volume: 3120000,
    sharesOutstandingCr: 112.0,
    description:
      'Fictional retail and SME private bank operating 1,400 branches and a mobile savings platform across India.',
    productsAndServices: [
      'Retail Savings & Fixed Deposits',
      'Home & SME Working-Capital Loans',
      'UPI Merchant Banking',
    ],
    businessModel:
      'Earns net interest spread between low-cost customer deposits and diversified retail/business loans plus card fees.',
    revenueSources: [
      'Net Interest Income (78%)',
      'Card & Payment Fees (14%)',
      'Treasury Operations (8%)',
    ],
    competitors: ['Vistara FinServe (Fictional)', 'Public Sector Banks'],
    majorRisks: [
      'Rising borrower defaults can increase credit-loss provisions.',
      'Intense competition for low-cost deposits raises funding costs.',
      'Rapid interest-rate shifts can temporarily squeeze lending margins.',
    ],
    fundamentals: {
      revenueCr: 28400,
      revenueGrowthPct: 13.8,
      operatingProfitCr: 7420,
      netProfitCr: 4960,
      roePct: 16.5,
      rocePct: 14.9,
      totalDebtCr: 18500,
      cashAndEquivalentsCr: 24200,
      currentAssetsCr: 94000,
      currentLiabilitiesCr: 79000,
      operatingCashFlowCr: 5340,
      bookValuePerShare: 268.0,
      dividendYieldPct: 1.4,
    },
    charts: buildCharts(618.4, 604.0, 2.7, 2950000),
  },
  {
    id: 'navbharat-mobility',
    name: 'NavBharat Mobility',
    ticker: 'NAVMOB',
    exchange: 'NSE',
    sector: 'Automobile',
    ltp: 842.5,
    prevClose: 821.0,
    dayHigh: 849.0,
    dayLow: 818.4,
    week52High: 890.0,
    week52Low: 615.0,
    volume: 1264000,
    sharesOutstandingCr: 33.2,
    description:
      'Fictional manufacturer of precision braking systems, electric motor housings, and chassis parts for vehicles.',
    productsAndServices: [
      'EV Motor Housings',
      'Hydraulic Braking Modules',
      'Commercial Chassis Assemblies',
    ],
    businessModel:
      'Supplies multi-year component contracts to vehicle factories alongside aftermarket replacement spares.',
    revenueSources: [
      'OEM Factory Contracts (72%)',
      'Aftermarket Spares (19%)',
      'Exports (9%)',
    ],
    competitors: ['Deccan Heritage Motors (Fictional)', 'Western Axle Works'],
    majorRisks: [
      'Vehicle sales depend heavily on auto-loan interest rates and consumer sentiment.',
      'Swings in steel and aluminum prices can reduce factory profit margins.',
      'High reliance on top 3 automaker customers creates concentration risk.',
    ],
    fundamentals: {
      revenueCr: 11850,
      revenueGrowthPct: 17.2,
      operatingProfitCr: 1690,
      netProfitCr: 1120,
      roePct: 19.2,
      rocePct: 17.8,
      totalDebtCr: 1450,
      cashAndEquivalentsCr: 920,
      currentAssetsCr: 4320,
      currentLiabilitiesCr: 2490,
      operatingCashFlowCr: 1280,
      bookValuePerShare: 175.6,
      dividendYieldPct: 0.9,
    },
    charts: buildCharts(842.5, 821.0, 5.1, 1240000),
  },
  {
    id: 'meghna-pharma',
    name: 'Meghna Pharma Labs',
    ticker: 'MEGHLAB',
    exchange: 'BSE',
    sector: 'Pharmaceuticals',
    ltp: 1125.0,
    prevClose: 1148.6,
    dayHigh: 1152.0,
    dayLow: 1118.5,
    week52High: 1295.0,
    week52Low: 940.0,
    volume: 512000,
    sharesOutstandingCr: 26.2,
    description:
      'Fictional specialty medicine producer supplying generic formulations and hospital diagnostic kits.',
    productsAndServices: [
      'Chronic Cardiac Formulations',
      'Hospital Diagnostic Kits',
      'Active Pharma Ingredients',
    ],
    businessModel:
      'Invests in regulatory approvals and sterile production plants to supply domestic pharmacies and export distributors.',
    revenueSources: [
      'Domestic Branded Therapies (52%)',
      'Export Generics (34%)',
      'Diagnostic Kits (14%)',
    ],
    competitors: ['Arogya LifeSciences (Fictional)', 'Sahyadri Labs'],
    majorRisks: [
      'Plant quality audits or regulatory warnings can temporarily halt exports.',
      'Price competition in generic medicines can squeeze profit margins.',
      'R&D spending carries uncertainty when trials do not win approval.',
    ],
    fundamentals: {
      revenueCr: 9480,
      revenueGrowthPct: 11.4,
      operatingProfitCr: 1890,
      netProfitCr: 1340,
      roePct: 18.8,
      rocePct: 20.1,
      totalDebtCr: 590,
      cashAndEquivalentsCr: 1120,
      currentAssetsCr: 4860,
      currentLiabilitiesCr: 1920,
      operatingCashFlowCr: 1210,
      bookValuePerShare: 272.0,
      dividendYieldPct: 1.2,
    },
    charts: buildCharts(1125.0, 1148.6, 17.1, 510000),
  },
  {
    id: 'surya-grid',
    name: 'Surya Grid Energy',
    ticker: 'SURYAGRD',
    exchange: 'NSE',
    sector: 'Energy',
    ltp: 318.4,
    prevClose: 329.8,
    dayHigh: 331.5,
    dayLow: 315.9,
    week52High: 392.0,
    week52Low: 254.0,
    volume: 2490000,
    sharesOutstandingCr: 42.1,
    description:
      'Fictional utility-scale solar producer and power-transmission developer operating parks across western India.',
    productsAndServices: [
      'Utility Solar Power Generation',
      'Grid Battery Storage',
      'High-Voltage Transmission Lines',
    ],
    businessModel:
      'Builds capital-heavy renewable parks funded by long-term debt and sells electricity under 15–25 year contracts.',
    revenueSources: [
      'Long-Term Solar Tariffs (81%)',
      'Grid Transmission Fees (19%)',
    ],
    competitors: ['Konkan Petro & Power (Fictional)', 'Vayu Renewables'],
    majorRisks: [
      'High long-term project debt raises interest expenses when rates climb.',
      'Delayed payments from regional utilities can strain operating cash flow.',
      'Equipment import delays can push back new plant commissioning.',
    ],
    fundamentals: {
      revenueCr: 6940,
      revenueGrowthPct: 6.4,
      operatingProfitCr: 1420,
      netProfitCr: 610,
      roePct: 11.2,
      rocePct: 10.4,
      totalDebtCr: 4820,
      cashAndEquivalentsCr: 430,
      currentAssetsCr: 2210,
      currentLiabilitiesCr: 1890,
      operatingCashFlowCr: 740,
      bookValuePerShare: 129.5,
      dividendYieldPct: 0.6,
    },
    charts: buildCharts(318.4, 329.8, 9.1, 2350000),
  },
  {
    id: 'kaveri-foods',
    name: 'Kaveri Consumer Foods',
    ticker: 'KAVFOOD',
    exchange: 'NSE',
    sector: 'FMCG',
    ltp: 564.2,
    prevClose: 558.4,
    dayHigh: 568.0,
    dayLow: 555.1,
    week52High: 610.0,
    week52Low: 482.0,
    volume: 645000,
    sharesOutstandingCr: 50.6,
    description:
      'Fictional packaged staples brand selling biscuits, cooking oils, and dairy drinks across kirana stores and supermarkets.',
    productsAndServices: [
      'Packaged Biscuits & Snacks',
      'Refined Cooking Oils',
      'Fortified Dairy Beverages',
    ],
    businessModel:
      'High-volume consumer staples distribution earning steady repeat sales with low debt.',
    revenueSources: [
      'Packaged Snacks (48%)',
      'Cooking Oils & Staples (33%)',
      'Dairy Beverages (19%)',
    ],
    competitors: ['Narmada Staples (Fictional)', 'Metro Dairy Co.'],
    majorRisks: [
      'A higher valuation leaves less margin of safety if unit growth slows.',
      'Agricultural inflation (wheat, sugar, milk) can squeeze gross margins.',
      'Regional discount brands compete aggressively on price.',
    ],
    fundamentals: {
      revenueCr: 8210,
      revenueGrowthPct: 9.8,
      operatingProfitCr: 1240,
      netProfitCr: 890,
      roePct: 24.6,
      rocePct: 28.4,
      totalDebtCr: 120,
      cashAndEquivalentsCr: 860,
      currentAssetsCr: 2890,
      currentLiabilitiesCr: 1320,
      operatingCashFlowCr: 940,
      bookValuePerShare: 71.5,
      dividendYieldPct: 1.8,
    },
    charts: buildCharts(564.2, 558.4, 13.1, 630000),
  },
  {
    id: 'vistara-finserve',
    name: 'Vistara FinServe',
    ticker: 'VISTAFIN',
    exchange: 'BSE',
    sector: 'Financial Services',
    ltp: 1420.0,
    prevClose: 1420.0,
    dayHigh: 1435.0,
    dayLow: 1408.0,
    week52High: 1580.0,
    week52Low: 1110.0,
    volume: 418000,
    sharesOutstandingCr: 21.8,
    description:
      'Fictional consumer financing and insurance distribution group offering appliance loans and digital wealth products.',
    productsAndServices: [
      'Consumer Durable EMI Loans',
      'SME Equipment Leasing',
      'Term & Health Insurance Distribution',
    ],
    businessModel:
      'Borrows institutional capital at wholesale rates and earns spread on short-duration consumer loans plus fee income.',
    revenueSources: [
      'Consumer Lending Spread (69%)',
      'Insurance Commissions (21%)',
      'Wealth Platform Fees (10%)',
    ],
    competitors: ['Sahyadri National Bank (Fictional)', 'Metro Credit NBFC'],
    majorRisks: [
      'Credit-quality deterioration in unsecured consumer loans.',
      'Tighter regulatory rules on digital lending fees and capital reserves.',
      'Higher wholesale bond yields increasing borrowing costs.',
    ],
    fundamentals: {
      revenueCr: 14600,
      revenueGrowthPct: 20.4,
      operatingProfitCr: 3120,
      netProfitCr: 2040,
      roePct: 20.1,
      rocePct: 15.8,
      totalDebtCr: 28400,
      cashAndEquivalentsCr: 4120,
      currentAssetsCr: 36500,
      currentLiabilitiesCr: 24100,
      operatingCashFlowCr: 1850,
      bookValuePerShare: 465.0,
      dividendYieldPct: 0.7,
    },
    charts: buildCharts(1420.0, 1420.0, 29.4, 415000),
  },
  {
    id: 'indus-cloud',
    name: 'Indus Cloud Systems',
    ticker: 'INDCLD',
    exchange: 'NSE',
    sector: 'IT',
    ltp: 476.8,
    prevClose: 463.1,
    dayHigh: 481.0,
    dayLow: 461.5,
    week52High: 525.0,
    week52Low: 340.0,
    volume: 1620000,
    sharesOutstandingCr: 29.0,
    description:
      'Fictional data-center and cloud cybersecurity operator serving banks, logistics networks, and e-commerce apps.',
    productsAndServices: [
      'Managed Tier-3 Data Centers',
      'Cloud Security Monitoring',
      'Disaster Recovery Hosting',
    ],
    businessModel:
      'Builds regional server halls and sells multi-year hosting and cybersecurity monitoring contracts.',
    revenueSources: [
      'Colocation & Cloud Hosting (64%)',
      'Managed Security Ops (36%)',
    ],
    competitors: ['ABC Technologies (Fictional)', 'Global Cloud Providers'],
    majorRisks: [
      'Elevated valuation prices in rapid growth; any slowdown can cause sharp volatility.',
      'Server hardware depreciates rapidly and requires continuous reinvestment.',
      'Service outages or cyber breaches could damage enterprise client retention.',
    ],
    fundamentals: {
      revenueCr: 4180,
      revenueGrowthPct: 24.5,
      operatingProfitCr: 790,
      netProfitCr: 395,
      roePct: 16.9,
      rocePct: 15.2,
      totalDebtCr: 980,
      cashAndEquivalentsCr: 520,
      currentAssetsCr: 1480,
      currentLiabilitiesCr: 840,
      operatingCashFlowCr: 620,
      bookValuePerShare: 80.5,
      dividendYieldPct: 0.3,
    },
    charts: buildCharts(476.8, 463.1, 21.1, 1580000),
  },
  {
    id: 'konkan-power',
    name: 'Konkan Petro & Power',
    ticker: 'KONKPWR',
    exchange: 'BSE',
    sector: 'Energy',
    ltp: 274.5,
    prevClose: 281.0,
    dayHigh: 283.4,
    dayLow: 271.2,
    week52High: 312.0,
    week52Low: 215.0,
    volume: 1940000,
    sharesOutstandingCr: 64.0,
    description:
      'Fictional coastal energy refiner and industrial gas distributor serving manufacturing corridors.',
    productsAndServices: [
      'Industrial City Gas Pipelines',
      'Specialty Petrochemicals',
      'Port Fuel Logistics',
    ],
    businessModel:
      'Processes and pipes industrial fuels under regulated margin contracts plus spot chemical sales.',
    revenueSources: [
      'City Gas Distribution (55%)',
      'Specialty Chemicals (30%)',
      'Fuel Logistics (15%)',
    ],
    competitors: ['Surya Grid Energy (Fictional)', 'Western Gas Co.'],
    majorRisks: [
      'Global crude and natural gas price swings affect quarterly input costs.',
      'Environmental and safety compliance costs can rise unpredictably.',
      'Pipeline expansion delays postpone projected cash flows.',
    ],
    fundamentals: {
      revenueCr: 15200,
      revenueGrowthPct: 5.2,
      operatingProfitCr: 1840,
      netProfitCr: 1090,
      roePct: 14.1,
      rocePct: 13.6,
      totalDebtCr: 2340,
      cashAndEquivalentsCr: 980,
      currentAssetsCr: 4950,
      currentLiabilitiesCr: 3120,
      operatingCashFlowCr: 1390,
      bookValuePerShare: 120.8,
      dividendYieldPct: 2.1,
    },
    charts: buildCharts(274.5, 281.0, 31.2, 1920000),
  },
  {
    id: 'deccan-motors',
    name: 'Deccan Heritage Motors',
    ticker: 'DECCMOT',
    exchange: 'NSE',
    sector: 'Automobile',
    ltp: 492.0,
    prevClose: 485.0,
    dayHigh: 496.5,
    dayLow: 481.2,
    week52High: 538.0,
    week52Low: 382.0,
    volume: 895000,
    sharesOutstandingCr: 45.0,
    description:
      'Fictional commuter motorcycle and electric scooter manufacturer with nationwide dealership networks.',
    productsAndServices: [
      'Commuter Motorcycles',
      'Urban Electric Scooters',
      'Dealer Spare Parts',
    ],
    businessModel:
      'Designs and assembles two-wheelers at scale, selling through franchised regional dealers across towns.',
    revenueSources: [
      'Commuter Motorcycles (62%)',
      'Electric Scooters (26%)',
      'Spare Parts & Service (12%)',
    ],
    competitors: ['NavBharat Mobility (Fictional)', 'National Scooters'],
    majorRisks: [
      'Electric scooter subsidies or battery costs can shift unit profitability.',
      'Rural monsoon variability influences entry-level motorcycle demand.',
      'High dealer inventory during slow festive seasons.',
    ],
    fundamentals: {
      revenueCr: 16400,
      revenueGrowthPct: 12.1,
      operatingProfitCr: 2150,
      netProfitCr: 1520,
      roePct: 22.3,
      rocePct: 25.0,
      totalDebtCr: 340,
      cashAndEquivalentsCr: 1840,
      currentAssetsCr: 5120,
      currentLiabilitiesCr: 2640,
      operatingCashFlowCr: 1680,
      bookValuePerShare: 151.4,
      dividendYieldPct: 1.6,
    },
    charts: buildCharts(492.0, 485.0, 41.8, 880000),
  },
];

export const DEFAULT_WATCHLIST_IDS = [
  'abc-tech',
  'sahyadri-bank',
  'navbharat-mobility',
  'surya-grid',
  'kaveri-foods',
];
