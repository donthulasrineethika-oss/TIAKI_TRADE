import { Candle } from '../types/game';

export type ConceptDiagramType =
  | 'stock_market'
  | 'company'
  | 'share'
  | 'ownership'
  | 'issue_shares'
  | 'nse_bse'
  | 'exchange'
  | 'broker'
  | 'demat'
  | 'trading_account'
  | 'indices'
  | 'price_change';

export interface IntroConcept {
  id: string;
  number: number;
  title: string;
  simpleExplanation: string;
  everydayExample: string;
  diagramType: ConceptDiagramType;
  diagramCaption: string;
  question: string;
  options: string[];
  correctIndex: number;
  answerExplanation: string;
}

export type PortalTimeframe = '1D' | '1W' | '1M' | '1Y';

export interface DemoStock {
  id: string;
  name: string;
  ticker: string;
  sector: string;
  ltp: number;
  prevClose: number;
  dayHigh: number;
  dayLow: number;
  week52High: number;
  week52Low: number;
  volume: number;
  marketCapCr: number;
  description: string;
  fundamentals: {
    revenueCr: number;
    netProfitCr: number;
    profitGrowthPct: number;
    debtCr: number;
    cashFlowCr: number;
    eps: number;
    peRatio: number;
    businessModel: string;
    competitors: string[];
    risks: string[];
    studyNotes: string[];
  };
  charts: Record<PortalTimeframe, Candle[]>;
}

export interface DemoNewsItem {
  id: string;
  category: string;
  headline: string;
  summary: string;
  whyReadersWatch: string;
}

export const INTRO_CONCEPTS: IntroConcept[] = [
  {
    id: 'what-is-stock-market',
    number: 1,
    title: 'What is a stock market?',
    simpleExplanation:
      'A stock market is an organized marketplace where people buy and sell small ownership pieces of public companies. Instead of meeting buyers in person, everyone places orders through a regulated electronic network.',
    everydayExample:
      'Think of a regulated farmers market, except instead of buying vegetables from stalls, buyers and sellers agree on prices for company shares through verified rules.',
    diagramType: 'stock_market',
    diagramCaption: 'Buyers and sellers meet on one regulated marketplace to agree on share prices.',
    question: 'What is the main purpose of a stock market?',
    options: [
      'A place where regulated buyers and sellers trade company shares',
      'A bank vault that guarantees fixed monthly interest',
      'A government office that sets product prices for shops',
    ],
    correctIndex: 0,
    answerExplanation:
      'Correct. A stock market connects buyers and sellers of company shares under clear exchange rules—prices move based on supply and demand, never guaranteed returns.',
  },
  {
    id: 'what-is-a-company',
    number: 2,
    title: 'What is a company?',
    simpleExplanation:
      'A company is a legal business organization created to produce goods or offer services—like building software, running stores, or manufacturing vehicles. As it grows, it owns assets, earns revenue, pays expenses, and tries to stay financially healthy.',
    everydayExample:
      'Imagine starting a neighborhood bakery with friends. You buy ovens, pay bakers, sell bread, and keep whatever profit remains after covering rent and ingredients.',
    diagramType: 'company',
    diagramCaption: 'A company turns capital, people, and operations into products and potential profits.',
    question: 'Which statement best describes a company?',
    options: [
      'A business entity that creates products or services and has its own finances',
      'A computer program that predicts share prices',
      'A type of savings passbook',
    ],
    correctIndex: 0,
    answerExplanation:
      'Correct. A company is an independent business organization with its own revenue, expenses, assets, and risks.',
  },
  {
    id: 'what-is-a-share',
    number: 3,
    title: 'What is a share?',
    simpleExplanation:
      'A share is one equal unit of ownership in a company. If a company is divided into 1,00,000 equal parts, each single part is called one share (also called a stock or equity share).',
    everydayExample:
      'Think of a pizza cut into 8 equal slices. The whole pizza is the company, and each individual slice is one share.',
    diagramType: 'share',
    diagramCaption: 'Dividing one company into equal ownership pieces—each piece is one share.',
    question: 'If a company is divided into 10,000 equal parts, what is one part called?',
    options: ['A share', 'A loan coupon', 'An exchange fee'],
    correctIndex: 0,
    answerExplanation:
      'Correct. Each equal unit of a company’s ownership capital is called a share.',
  },
  {
    id: 'owning-one-share',
    number: 4,
    title: 'What does owning one share mean?',
    simpleExplanation:
      'Owning even one share makes you a partial owner (shareholder) of that company. You benefit if the company grows and the share price rises or it pays dividends, and you also bear risk if the share price falls.',
    everydayExample:
      'If you hold 1 share out of 1,000 shares in a local coffee chain, you own 0.1% of the business—you do not run daily coffee making, but your share value rises or falls with the business.',
    diagramType: 'ownership',
    diagramCaption: 'Ownership brings potential upside when a business succeeds, and downside risk if it struggles.',
    question: 'Does owning a share guarantee that its price will go up?',
    options: [
      'No—share prices can rise or fall depending on performance and market demand',
      'Yes—companies must pay back more than you paid',
      'Yes—if you hold it for 20 days',
    ],
    correctIndex: 0,
    answerExplanation:
      'Correct. Share ownership carries market risk: prices can rise or fall, and losses are always possible.',
  },
  {
    id: 'why-companies-issue-shares',
    number: 5,
    title: 'Why do companies issue shares?',
    simpleExplanation:
      'Companies issue shares to raise money for long-term growth—such as building new factories, funding research, hiring teams, or paying off expensive debt—without taking on bank loans that require fixed interest payments.',
    everydayExample:
      'If a growing dairy business wants to build two new bottling plants costing ₹50 crore, it can invite public investors to become part-owners by issuing shares instead of borrowing everything from a bank.',
    diagramType: 'issue_shares',
    diagramCaption: 'Companies offer shares to public investors in exchange for capital to expand operations.',
    question: 'Why might a company prefer issuing shares over taking a large bank loan?',
    options: [
      'To raise expansion funds without fixed monthly loan interest payments',
      'Because shares never have to be tracked in accounts',
      'To avoid having customers',
    ],
    correctIndex: 0,
    answerExplanation:
      'Correct. Issuing shares brings in equity capital to fund expansion, while investors share in both future growth and business risks.',
  },
  {
    id: 'what-is-nse-bse',
    number: 6,
    title: 'What is NSE and BSE?',
    simpleExplanation:
      'NSE (National Stock Exchange) and BSE (Bombay Stock Exchange) are India’s two major regulated stock exchanges. Thousands of Indian companies list their shares on NSE, BSE, or both so investors across the country can trade transparently.',
    everydayExample:
      'Just like two major airport terminals serve flights under strict aviation safety rules, NSE and BSE are two regulated marketplaces where the same listed company’s shares can trade.',
    diagramType: 'nse_bse',
    diagramCaption: 'NSE and BSE are India’s two primary regulated stock exchanges overseen by SEBI.',
    question: 'What are NSE and BSE?',
    options: [
      'India’s two main regulated stock exchanges',
      'Two private software companies that sell laptops',
      'Two types of bank fixed deposits',
    ],
    correctIndex: 0,
    answerExplanation:
      'Correct. NSE (National Stock Exchange) and BSE (Bombay Stock Exchange) are India’s primary regulated exchanges for buying and selling listed shares.',
  },
  {
    id: 'what-is-stock-exchange',
    number: 7,
    title: 'What is a stock exchange?',
    simpleExplanation:
      'A stock exchange is the central electronic platform and rulebook that matches buy orders with sell orders fairly, publishes real-time prices, and makes sure trades settle properly.',
    everydayExample:
      'Think of an automated referee and scoreboard combined: it verifies both players, matches a buyer willing to pay ₹200 with a seller asking ₹200, and records the official price.',
    diagramType: 'exchange',
    diagramCaption: 'The exchange matches compatible buy and sell orders transparently in milliseconds.',
    question: 'What does a stock exchange do during a trade?',
    options: [
      'Matches buy and sell orders fairly and records official prices',
      'Calls companies to force them to raise their share prices',
      'Decides which stocks you are allowed to like',
    ],
    correctIndex: 0,
    answerExplanation:
      'Correct. A stock exchange provides the transparent order-matching engine and rulebook, without choosing winners or guaranteeing prices.',
  },
  {
    id: 'what-is-stockbroker',
    number: 8,
    title: 'What is a stockbroker?',
    simpleExplanation:
      'Individuals cannot connect directly to an exchange’s core matching system on their own. A stockbroker is a licensed intermediary (and app/portal provider) that forwards your buy or sell orders to the stock exchange on your behalf.',
    everydayExample:
      'If the stock exchange is an international airport runway, the stockbroker is the licensed airline portal where you book your ticket and check your boarding details.',
    diagramType: 'broker',
    diagramCaption: 'You place orders through a licensed stockbroker, which routes them to the exchange.',
    question: 'Why do regular investors use a stockbroker?',
    options: [
      'To access the stock exchange and route buy or sell orders through a licensed intermediary',
      'Because brokers print physical paper money',
      'Because brokers control company profits',
    ],
    correctIndex: 0,
    answerExplanation:
      'Correct. Registered stockbrokers connect investors to exchanges like NSE and BSE and show market quotes, charts, and order screens.',
  },
  {
    id: 'what-is-demat-account',
    number: 9,
    title: 'What is a Demat account?',
    simpleExplanation:
      'A Demat (Dematerialized) account holds your purchased shares safely in electronic form—much like a digital locker for securities—replacing old physical paper share certificates.',
    everydayExample:
      'Just as your bank savings account holds your money digitally instead of stacks of cash at home, a Demat account holds your company shares digitally.',
    diagramType: 'demat',
    diagramCaption: 'Money sits in your bank account; shares sit safely in your electronic Demat account.',
    question: 'What is stored inside a Demat account?',
    options: [
      'Your owned shares and securities in electronic form',
      'Only your email inbox messages',
      'Daily weather forecasts',
    ],
    correctIndex: 0,
    answerExplanation:
      'Correct. A Demat account stores your shares electronically so they cannot be lost, torn, or forged like paper certificates.',
  },
  {
    id: 'what-is-trading-account',
    number: 10,
    title: 'What is a trading account?',
    simpleExplanation:
      'A trading account is the order interface linked to both your bank account (for money) and your Demat account (for shares). You use it to place Buy or Sell orders on the exchange.',
    everydayExample:
      'Think of a shopping cart checkout bridge: when you buy shares, money moves from your bank through the trading account, and shares arrive in your Demat account.',
    diagramType: 'trading_account',
    diagramCaption: 'The trading account connects your Bank (cash) and Demat (shares) during orders.',
    question: 'How do a Trading account and a Demat account differ?',
    options: [
      'The trading account places Buy/Sell orders; the Demat account stores the shares you own',
      'They are both offline paper notebooks',
      'A Demat account is only for companies, not people',
    ],
    correctIndex: 0,
    answerExplanation:
      'Correct. Your trading account executes transactions, while your Demat account securely holds the shares.',
  },
  {
    id: 'what-is-market-index',
    number: 11,
    title: 'What is a market index like NIFTY 50 and SENSEX?',
    simpleExplanation:
      'A market index tracks the combined price movement of a representative group of large companies in one number. NIFTY 50 tracks 50 major companies on NSE, while SENSEX tracks 30 major companies on BSE.',
    everydayExample:
      'Instead of checking the temperature in 50 separate rooms, an index acts like a single building thermometer showing whether the overall large-company market is generally rising or falling today.',
    diagramType: 'indices',
    diagramCaption: 'An index summarizes a basket of major stocks into one broad market benchmark.',
    question: 'If NIFTY 50 rises by 1%, what does that mean?',
    options: [
      'The weighted basket of 50 major NSE companies moved up overall, though individual stocks can still fall',
      'Every single stock in India went up by exactly 1%',
      'Trading is closed for the month',
    ],
    correctIndex: 0,
    answerExplanation:
      'Correct. An index shows the broad direction of its constituent companies, not a guarantee that every individual stock moved the same way.',
  },
  {
    id: 'why-prices-change',
    number: 12,
    title: 'Why do stock prices change?',
    simpleExplanation:
      'Stock prices change second by second because of supply and demand. When more buyers want a share at the current price than sellers willing to sell, the price tends to move up; when more sellers want to exit than buyers want to enter, the price tends to fall.',
    everydayExample:
      'At an auction for concert tickets, if 50 people want 10 available tickets, prices bid higher. If rain starts and many ticket holders want to sell quickly, prices drop.',
    diagramType: 'price_change',
    diagramCaption: 'New information shifts buyer demand and seller supply, moving the market price.',
    question: 'What directly causes a stock’s price to fall during a trading session?',
    options: [
      'More selling pressure than buying demand at current prices',
      'The company changing its office wall paint',
      'An automatic timer that lowers prices every Friday',
    ],
    correctIndex: 0,
    answerExplanation:
      'Correct. Earnings news, economic updates, and investor sentiment shift supply and demand—which is why prices can rise or fall unpredictably.',
  },
];

function buildRealisticSeries(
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
      Math.sin((i + 1) * 0.65 + seed) * volatility * 0.55 +
      Math.cos((i + 2) * 1.15 + seed * 1.7) * volatility * 0.45;
    const targetClose =
      i === count - 1
        ? endPrice
        : Math.max(10, startPrice + totalDrift * progress + wave);

    const open = Number(prevClose.toFixed(2));
    const close = Number(targetClose.toFixed(2));
    const bodySpan = Math.abs(close - open);
    const upperWick = Math.max(0.4, (Math.abs(Math.sin(i * 1.9 + seed)) + 0.25) * volatility * 0.38);
    const lowerWick = Math.max(0.4, (Math.abs(Math.cos(i * 1.4 + seed)) + 0.25) * volatility * 0.38);

    const high = Number((Math.max(open, close) + upperWick).toFixed(2));
    const low = Number(Math.max(5, Math.min(open, close) - lowerWick).toFixed(2));
    const volFactor = 0.75 + Math.abs(Math.sin(i * 0.9 + seed)) * 0.9 + (bodySpan / Math.max(1, volatility)) * 0.4;
    const volume = Math.round(baseVolume * volFactor);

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

export const DEMO_INDICES = [
  {
    name: 'NIFTY 50 (Sample)',
    exchange: 'NSE · Sample Index',
    value: 24180.4,
    change: 148.9,
    changePct: 0.62,
    note: 'Tracks 50 large, actively traded companies listed on the National Stock Exchange.',
  },
  {
    name: 'SENSEX (Sample)',
    exchange: 'BSE · Sample Index',
    value: 79645.15,
    change: 459.2,
    changePct: 0.58,
    note: 'Tracks 30 established companies listed on the Bombay Stock Exchange.',
  },
];

export const DEMO_NEWS: DemoNewsItem[] = [
  {
    id: 'news-1',
    category: 'Fictional Earnings Update',
    headline: 'ABC Technologies reports steady quarterly cloud-services revenue in sample results',
    summary:
      'Sample financial filings show higher recurring enterprise subscriptions alongside rising hiring costs.',
    whyReadersWatch:
      'Learners compare revenue growth against expenses and cash flow rather than reacting to a headline alone.',
  },
  {
    id: 'news-2',
    category: 'Fictional Sector Brief',
    headline: 'Surya Grid Energy announces pilot battery-storage expansion; debt rises slightly',
    summary:
      'Sample capital expenditure plans aim to expand capacity over 3 years using a mix of internal cash and loans.',
    whyReadersWatch:
      'Expansion projects can support future revenue, but higher debt increases financial risk if demand slows.',
  },
  {
    id: 'news-3',
    category: 'Fictional Market Note',
    headline: 'Domestic consumer demand steadies while raw-material costs remain mixed',
    summary:
      'Sample FMCG distributors note stable rural volumes alongside modest margin pressure in packaged goods.',
    whyReadersWatch:
      'Sector trends help investors understand why multiple companies in the same industry often move together.',
  },
];

export const DEMO_STOCKS: DemoStock[] = [
  {
    id: 'abc-tech',
    name: 'ABC Technologies',
    ticker: 'ABCTECH',
    sector: 'Enterprise Software (Fictional)',
    ltp: 200.0,
    prevClose: 194.5,
    dayHigh: 203.2,
    dayLow: 193.8,
    week52High: 228.0,
    week52Low: 152.0,
    volume: 1842500,
    marketCapCr: 18400,
    description:
      'A fictional mid-sized software company providing billing, payroll, and cloud workflow tools to small and medium businesses across India.',
    fundamentals: {
      revenueCr: 3420,
      netProfitCr: 485,
      profitGrowthPct: 14.2,
      debtCr: 210,
      cashFlowCr: 510,
      eps: 12.5,
      peRatio: 16.0,
      businessModel:
        'Earns recurring annual software subscriptions from business customers plus setup fees for new clients.',
      competitors: ['Indus Cloud Systems (Fictional)', 'Regional ERP Vendors'],
      risks: [
        'Large clients can delay software renewals during economic slowdowns.',
        'Competition from larger IT firms could pressure subscription pricing.',
        'Rising engineering salaries can reduce net profit margins.',
      ],
      studyNotes: [
        'Operating cash flow (₹510 Cr) exceeds net profit (₹485 Cr), showing profits are backed by real cash collections.',
        'Debt (₹210 Cr) is modest compared to annual cash flow, keeping interest burden manageable.',
        'A P/E of 16.0 appears moderate relative to 14.2% sample profit growth, but future quarters are never guaranteed.',
      ],
    },
    charts: {
      '1D': buildRealisticSeries(194.5, 200.0, 24, 2.2, 1.1, 'Hr', 76000),
      '1W': buildRealisticSeries(188.0, 200.0, 25, 3.6, 2.2, 'Session', 1550000),
      '1M': buildRealisticSeries(176.0, 200.0, 28, 5.2, 3.3, 'Day', 1720000),
      '1Y': buildRealisticSeries(156.0, 200.0, 32, 9.0, 4.4, 'Week', 8200000),
    },
  },
  {
    id: 'navbharat-mobility',
    name: 'NavBharat Mobility',
    ticker: 'NAVMOB',
    sector: 'Auto & EV Components (Fictional)',
    ltp: 842.5,
    prevClose: 821.0,
    dayHigh: 849.0,
    dayLow: 818.4,
    week52High: 890.0,
    week52Low: 615.0,
    volume: 1264000,
    marketCapCr: 42150,
    description:
      'A fictional manufacturer of precision braking systems, electric motor housings, and chassis parts for two-wheelers and commercial vehicles.',
    fundamentals: {
      revenueCr: 11850,
      netProfitCr: 1120,
      profitGrowthPct: 18.6,
      debtCr: 1450,
      cashFlowCr: 1280,
      eps: 33.7,
      peRatio: 25.0,
      businessModel:
        'Supplies multi-year component contracts directly to vehicle factories and aftermarket service networks.',
      competitors: ['Deccan Auto Forge (Fictional)', 'Western Axle Works (Fictional)'],
      risks: [
        'Auto demand depends heavily on consumer financing rates and fuel/EV adoption.',
        'Swings in steel and aluminum prices can squeeze factory margins.',
        'Reliance on top 3 vehicle makers creates customer-concentration risk.',
      ],
      studyNotes: [
        'Strong 18.6% sample profit growth helps explain why investors value it at a 25.0 P/E.',
        'Debt of ₹1,450 Cr needs regular monitoring alongside factory utilization.',
        'Checking raw-material costs alongside revenue growth avoids relying on sales numbers alone.',
      ],
    },
    charts: {
      '1D': buildRealisticSeries(821.0, 842.5, 24, 6.5, 5.1, 'Hr', 52000),
      '1W': buildRealisticSeries(805.0, 842.5, 25, 11.0, 6.2, 'Session', 1180000),
      '1M': buildRealisticSeries(768.0, 842.5, 28, 16.0, 7.3, 'Day', 1240000),
      '1Y': buildRealisticSeries(645.0, 842.5, 32, 28.0, 8.4, 'Week', 6100000),
    },
  },
  {
    id: 'surya-grid',
    name: 'Surya Grid Energy',
    ticker: 'SURYAGRD',
    sector: 'Power & Renewables (Fictional)',
    ltp: 318.4,
    prevClose: 329.8,
    dayHigh: 331.5,
    dayLow: 315.9,
    week52High: 392.0,
    week52Low: 254.0,
    volume: 2490000,
    marketCapCr: 28900,
    description:
      'A fictional solar power producer and grid-transmission developer operating utility-scale parks across western and southern India.',
    fundamentals: {
      revenueCr: 6940,
      netProfitCr: 610,
      profitGrowthPct: 6.4,
      debtCr: 4820,
      cashFlowCr: 740,
      eps: 14.5,
      peRatio: 22.0,
      businessModel:
        'Builds large power generation projects funded partly by long-term debt and sells electricity under 15–25 year contracts.',
      competitors: ['Vayu Renewables (Fictional)', 'Konkan Power Grid (Fictional)'],
      risks: [
        'High project debt makes earnings sensitive to interest-rate increases.',
        'Delayed payments from regional power utilities can hurt cash flow.',
        'Equipment import delays can push back project commissioning dates.',
      ],
      studyNotes: [
        'Debt (₹4,820 Cr) is much larger than annual net profit (₹610 Cr), which is common in utilities—but requires careful cash-flow tracking.',
        'Today’s price drop reminds learners that even infrastructure companies experience sharp daily swings.',
      ],
    },
    charts: {
      '1D': buildRealisticSeries(329.8, 318.4, 24, 3.4, 9.1, 'Hr', 95000),
      '1W': buildRealisticSeries(342.0, 318.4, 25, 5.8, 10.2, 'Session', 2210000),
      '1M': buildRealisticSeries(356.0, 318.4, 28, 8.4, 11.3, 'Day', 2350000),
      '1Y': buildRealisticSeries(278.0, 318.4, 32, 14.0, 12.4, 'Week', 11000000),
    },
  },
  {
    id: 'kaveri-foods',
    name: 'Kaveri Consumer Foods',
    ticker: 'KAVFOOD',
    sector: 'Consumer Staples (Fictional)',
    ltp: 564.2,
    prevClose: 558.4,
    dayHigh: 568.0,
    dayLow: 555.1,
    week52High: 610.0,
    week52Low: 482.0,
    volume: 645000,
    marketCapCr: 33700,
    description:
      'A fictional packaged foods and beverage brand selling biscuits, cooking oils, and dairy drinks through neighborhood kirana stores and supermarkets.',
    fundamentals: {
      revenueCr: 8210,
      netProfitCr: 890,
      profitGrowthPct: 9.8,
      debtCr: 120,
      cashFlowCr: 940,
      eps: 17.6,
      peRatio: 32.1,
      businessModel:
        'Sells everyday branded household staples with rapid inventory turnover and wide retail distribution.',
      competitors: ['Narmada Staples (Fictional)', 'Metro Dairy Co. (Fictional)'],
      risks: [
        'A high P/E ratio (32.1) leaves less room for disappointment if sales slow.',
        'Agricultural inflation (sugar, wheat, milk) can compress margins.',
        'Intense competition from regional discount brands.',
      ],
      studyNotes: [
        'Very low debt and steady cash flow explain why staple businesses often trade at higher P/E multiples.',
        'Even stable companies can underperform if an investor overpays when valuation is stretched.',
      ],
    },
    charts: {
      '1D': buildRealisticSeries(558.4, 564.2, 24, 3.1, 13.1, 'Hr', 26000),
      '1W': buildRealisticSeries(552.0, 564.2, 25, 5.4, 14.2, 'Session', 610000),
      '1M': buildRealisticSeries(544.0, 564.2, 28, 7.8, 15.3, 'Day', 630000),
      '1Y': buildRealisticSeries(495.0, 564.2, 32, 13.5, 16.4, 'Week', 3100000),
    },
  },
  {
    id: 'meghna-pharma',
    name: 'Meghna Pharma Labs',
    ticker: 'MEGHLAB',
    sector: 'Pharmaceuticals (Fictional)',
    ltp: 1125.0,
    prevClose: 1148.6,
    dayHigh: 1152.0,
    dayLow: 1118.5,
    week52High: 1295.0,
    week52Low: 940.0,
    volume: 512000,
    marketCapCr: 51400,
    description:
      'A fictional specialty medicine producer supplying generic formulations and diagnostic kits across domestic hospitals and export markets.',
    fundamentals: {
      revenueCr: 9480,
      netProfitCr: 1340,
      profitGrowthPct: 11.4,
      debtCr: 590,
      cashFlowCr: 1210,
      eps: 51.1,
      peRatio: 22.0,
      businessModel:
        'Invests in regulatory approvals and specialized manufacturing lines to sell prescription therapies.',
      competitors: ['Arogya LifeSciences (Fictional)', 'Sahyadri Labs (Fictional)'],
      risks: [
        'Factory quality inspections and regulatory delays can halt shipments.',
        'Price erosion in generic medicines can reduce export profitability.',
        'R&D spending does not always yield approved products.',
      ],
      studyNotes: [
        'Regulatory compliance risk matters just as much as revenue or P/E in healthcare businesses.',
        'Comparing operating cash flow with profit helps verify working-capital discipline.',
      ],
    },
    charts: {
      '1D': buildRealisticSeries(1148.6, 1125.0, 24, 8.2, 17.1, 'Hr', 21000),
      '1W': buildRealisticSeries(1174.0, 1125.0, 25, 14.5, 18.2, 'Session', 495000),
      '1M': buildRealisticSeries(1198.0, 1125.0, 28, 22.0, 19.3, 'Day', 510000),
      '1Y': buildRealisticSeries(985.0, 1125.0, 32, 34.0, 20.4, 'Week', 2600000),
    },
  },
  {
    id: 'indus-cloud',
    name: 'Indus Cloud Systems',
    ticker: 'INDCLD',
    sector: 'Digital Infrastructure (Fictional)',
    ltp: 476.8,
    prevClose: 463.1,
    dayHigh: 481.0,
    dayLow: 461.5,
    week52High: 525.0,
    week52Low: 340.0,
    volume: 1620000,
    marketCapCr: 24600,
    description:
      'A fictional data-center and cloud cybersecurity operator serving banks, logistics networks, and e-commerce portals.',
    fundamentals: {
      revenueCr: 4180,
      netProfitCr: 395,
      profitGrowthPct: 22.5,
      debtCr: 980,
      cashFlowCr: 620,
      eps: 13.6,
      peRatio: 35.1,
      businessModel:
        'Builds regional server halls and sells managed cloud hosting and security monitoring contracts.',
      competitors: ['ABC Technologies (Fictional)', 'Global Hyperscalers'],
      risks: [
        'Valuation (P/E 35.1) prices in high future growth—slowdowns can trigger sharp drops.',
        'Large upfront server hardware costs depreciate quickly.',
        'Outages or security incidents can damage client trust.',
      ],
      studyNotes: [
        'Fast 22.5% profit growth attracts momentum, while a 35.1 P/E shows expectations are already high.',
        'Learners should weigh debt for data-center expansion alongside high growth rates.',
      ],
    },
    charts: {
      '1D': buildRealisticSeries(463.1, 476.8, 24, 4.1, 21.1, 'Hr', 64000),
      '1W': buildRealisticSeries(448.0, 476.8, 25, 7.6, 22.2, 'Session', 1510000),
      '1M': buildRealisticSeries(425.0, 476.8, 28, 11.4, 23.3, 'Day', 1580000),
      '1Y': buildRealisticSeries(355.0, 476.8, 32, 19.0, 24.4, 'Week', 7400000),
    },
  },
];
