import {
  LearningActivityItem,
  LearningCourse,
  LearningLesson,
  LearningQuizQuestion,
} from '../types/learningCentre';

export const LEARNING_COURSES: LearningCourse[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    code: 'A',
    slug: 'financial-literacy-fundamentals',
    title: 'Financial Literacy Fundamentals',
    description:
      'Build a rock-solid foundation in inflation, purchasing power, simple vs. compound growth, and separating saving from investing in India.',
    level: 'Beginner',
    estimatedDuration: '35 mins',
    objectives: [
      'Understand how CPI inflation erodes idle cash over time.',
      'Calculate the power of compounding and the Rule of 72.',
      'Distinguish emergency savings from long-term wealth building.',
    ],
    thumbnailTheme: 'literacy',
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    code: 'B',
    slug: 'indian-stock-market-basics',
    title: 'Indian Stock Market Basics',
    description:
      'Learn how primary IPOs and secondary trading work on NSE and BSE, including Demat accounts, SEBI oversight, and T+1 settlement.',
    level: 'Beginner',
    estimatedDuration: '40 mins',
    objectives: [
      'Explain primary (IPO) versus secondary market share trading.',
      'Understand how Demat (NSDL/CDSL), Trading, and Bank accounts connect.',
      'Read basic market vs. limit order mechanics and T+1 settlement.',
    ],
    thumbnailTheme: 'markets',
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    code: 'C',
    slug: 'understanding-nifty-50-and-sensex',
    title: 'Understanding NIFTY 50 and SENSEX',
    description:
      'Explore how India’s headline equity benchmarks are constructed using free-float market capitalization and why index weights shift.',
    level: 'Beginner',
    estimatedDuration: '30 mins',
    objectives: [
      'Compare NIFTY 50 (NSE) and S&P BSE SENSEX composition.',
      'Calculate free-float market cap vs. full market cap.',
      'Explain why benchmarks serve as performance yardsticks.',
    ],
    thumbnailTheme: 'indices',
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    code: 'D',
    slug: 'fundamental-analysis',
    title: 'Fundamental Analysis',
    description:
      'Evaluate business quality and valuation using P/E, P/B, ROE, ROCE, Debt-to-Equity, and competitive moats before forming any thesis.',
    level: 'Intermediate',
    estimatedDuration: '50 mins',
    objectives: [
      'Interpret valuation multiples (P/E, P/B) in sector context.',
      'Compare capital efficiency ratios ROE and ROCE.',
      'Identify balance-sheet leverage risks via Debt-to-Equity.',
    ],
    thumbnailTheme: 'fundamental',
  },
  {
    id: '10000000-0000-4000-8000-000000000005',
    code: 'E',
    slug: 'technical-analysis',
    title: 'Technical Analysis',
    description:
      'Read Japanese candlesticks, support/resistance zones, SMA/EMA trend overlays, and RSI momentum without falling for curve-fitting traps.',
    level: 'Intermediate',
    estimatedDuration: '45 mins',
    objectives: [
      'Interpret OHLC candlestick bodies, wicks, and trading volume.',
      'Compare SMA and EMA moving-average crossovers.',
      'Use RSI 14 zones while respecting trend context and false signals.',
    ],
    thumbnailTheme: 'technical',
  },
  {
    id: '10000000-0000-4000-8000-000000000006',
    code: 'F',
    slug: 'mutual-funds-fundamentals',
    title: 'Mutual Funds Fundamentals',
    description:
      'Understand pooled schemes, NAV unit pricing, Direct vs. Regular expense ratios, SEBI Riskometer tiers, and Equity vs. Debt funds.',
    level: 'Beginner',
    estimatedDuration: '40 mins',
    objectives: [
      'Calculate mutual fund unit allotment using NAV and investment size.',
      'Compare Direct vs. Regular plans and long-term expense drag.',
      'Match investment horizon to Equity, Debt, Hybrid, or Liquid categories.',
    ],
    thumbnailTheme: 'mutual-funds',
  },
  {
    id: '10000000-0000-4000-8000-000000000007',
    code: 'G',
    slug: 'risk-and-diversification',
    title: 'Risk and Diversification',
    description:
      'Learn how systematic vs. company-specific risk behave, why concentration amplifies drawdowns, and how asset allocation balances risk.',
    level: 'Intermediate',
    estimatedDuration: '35 mins',
    objectives: [
      'Separate market-wide systematic risk from company-specific risk.',
      'Measure volatility, maximum drawdown, and correlation conceptually.',
      'Build balanced asset allocation rules aligned to time horizon.',
    ],
    thumbnailTheme: 'diversification',
  },
  {
    id: '10000000-0000-4000-8000-000000000008',
    code: 'H',
    slug: 'personal-finance-and-budgeting',
    title: 'Personal Finance and Budgeting',
    description:
      'Establish cash-flow discipline, build a 6-month emergency fund, manage high-interest debt, and understand term & health insurance basics.',
    level: 'Beginner',
    estimatedDuration: '35 mins',
    objectives: [
      'Apply needs-wants-savings cash-flow frameworks to monthly income.',
      'Size an emergency fund before taking equity market risk.',
      'Separate pure protection insurance from market-linked products.',
    ],
    thumbnailTheme: 'budgeting',
  },
  {
    id: '10000000-0000-4000-8000-000000000009',
    code: 'I',
    slug: 'financial-statements-for-beginners',
    title: 'Financial Statements for Beginners',
    description:
      'Read the Income Statement (P&L), Balance Sheet, and Cash Flow Statement together to verify whether accounting profits become real cash.',
    level: 'Intermediate',
    estimatedDuration: '50 mins',
    objectives: [
      'Trace revenue, operating profit, and net profit on an Income Statement.',
      'Verify Assets = Liabilities + Equity on a Balance Sheet.',
      'Compare Operating Cash Flow with Net Profit to check earnings quality.',
    ],
    thumbnailTheme: 'statements',
  },
  {
    id: '10000000-0000-4000-8000-000000000010',
    code: 'J',
    slug: 'responsible-investing-and-investor-awareness',
    title: 'Responsible Investing and Investor Awareness',
    description:
      'Protect yourself from guaranteed-return scams, Finfluencer hype, F&O overtrading pitfalls, and check SEBI-registered disclosures responsibly.',
    level: 'Advanced',
    estimatedDuration: '40 mins',
    objectives: [
      'Spot red flags of unregistered advisory tips and Ponzi promises.',
      'Understand behavioral biases like FOMO, herd behavior, and loss aversion.',
      'Verify regulatory disclosures and avoid emotional over-leveraging.',
    ],
    thumbnailTheme: 'awareness',
  },
];

const cId = (n: number) =>
  `10000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const lId = (n: number) =>
  `20000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const qId = (n: number) =>
  `30000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;

export const LEARNING_LESSONS: LearningLesson[] = [
  // Course A (1-3)
  {
    id: lId(1),
    courseId: cId(1),
    orderIndex: 1,
    title: 'Inflation and Real Purchasing Power',
    description:
      'Why ₹1,00,000 kept in idle cash buys less every year and how real returns work.',
    estimatedMinutes: 10,
    isMandatory: true,
    diagramType: 'compounding-curve',
    sections: [
      {
        heading: 'Nominal Money vs. Real Purchasing Power',
        paragraphs: [
          'Money has value only because of the goods and services it can buy. When general prices rise over time—a process called inflation—each rupee stretches slightly less than it did a year ago.',
          'In India, retail inflation is tracked monthly through the Consumer Price Index (CPI). If your savings earn 3.5% in a basic account while inflation averages 6%, your real purchasing power actually shrinks by roughly 2.5% per year.',
        ],
        exampleTitle: 'Illustrative Grocery Basket Example',
        exampleBody:
          'Suppose a family’s monthly groceries cost ₹10,000 today. At 6% annual inflation, that exact same basket costs about ₹17,908 in 10 years. Keeping ₹10,000 under a mattress covers only 56% of the basket later.',
      },
      {
        heading: 'Nominal Return Minus Inflation',
        paragraphs: [
          'Investors evaluate outcomes in real terms: Real Return ≈ Nominal Return − Inflation. Before picking any financial asset, beginners must ask whether its expected return keeps pace with rising living costs and taxes.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Inflation',
        definition:
          'The sustained rise in the general price level of goods and services, reducing purchasing power per rupee.',
      },
      {
        term: 'Real Return',
        definition:
          'Investment return adjusted after subtracting inflation (and taxes), reflecting true purchasing-power gain.',
      },
    ],
    table: {
      caption: 'Illustrative ₹1,00,000 Purchasing Power Over 10 Years at 6% Inflation',
      headers: ['Year', 'Nominal Cash Value', 'Equivalent Goods Needed (6% CPI)', 'Real Purchasing Power'],
      rows: [
        ['Year 0', '₹1,00,000', '₹1,00,000', '100%'],
        ['Year 5', '₹1,00,000', '₹1,33,823', '74.7%'],
        ['Year 10', '₹1,00,000', '₹1,79,085', '55.8%'],
      ],
    },
    relatedLessonIds: [lId(2), lId(22)],
  },
  {
    id: lId(2),
    courseId: cId(1),
    orderIndex: 2,
    title: 'Simple Interest vs. Compounding & Rule of 72',
    description:
      'How returns earning returns create exponential growth over multi-decade horizons.',
    estimatedMinutes: 12,
    isMandatory: true,
    diagramType: 'compounding-curve',
    sections: [
      {
        heading: 'Why Time Accelerates Compounding',
        paragraphs: [
          'With simple interest, returns are calculated only on your original principal every year. With compounding, each year’s return is reinvested and starts generating its own return in subsequent years.',
          'Because compounding works exponentially, starting 7–10 years earlier often matters far more than trying to chase risky extra percentage points later in life.',
        ],
        exampleTitle: 'Rule of 72 Mental Check',
        exampleBody:
          'Divide 72 by an illustrative annual compound rate to estimate how many years money takes to double. At an illustrative 8% return, doubling takes roughly 72 ÷ 8 = 9 years; at 12%, roughly 72 ÷ 12 = 6 years.',
      },
    ],
    keyTerms: [
      {
        term: 'Compounding',
        definition:
          'Earning returns on both your original capital and previously accumulated gains.',
      },
      {
        term: 'Rule of 72',
        definition:
          'A quick approximation formula (72 ÷ annual growth rate %) estimating doubling duration.',
      },
    ],
    relatedLessonIds: [lId(1), lId(3)],
  },
  {
    id: lId(3),
    courseId: cId(1),
    orderIndex: 3,
    title: 'Saving vs. Investing: Matching Horizon to Goal',
    description:
      'Choosing when safety and liquidity matter more than return potential.',
    estimatedMinutes: 13,
    isMandatory: true,
    sections: [
      {
        heading: 'The Job of Saving vs. The Job of Investing',
        paragraphs: [
          'Saving means setting money aside in low-volatility, easily accessible instruments (bank deposits, liquid funds) for near-term goals under 1–3 years. Capital preservation matters most here.',
          'Investing means committing capital for 5+ years into productive assets such as equities or balanced funds to outpace inflation, accepting short-term price fluctuations along the way.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Liquidity',
        definition:
          'How quickly an asset can be converted into usable cash without significant loss of value.',
      },
      {
        term: 'Time Horizon',
        definition:
          'The length of time you plan to stay invested before needing the money.',
      },
    ],
    relatedLessonIds: [lId(2), lId(22)],
  },

  // Course B (4-6)
  {
    id: lId(4),
    courseId: cId(2),
    orderIndex: 1,
    title: 'Primary Market (IPOs) vs. Secondary Market (NSE & BSE)',
    description:
      'Where companies raise fresh capital and how investors trade existing shares.',
    estimatedMinutes: 14,
    isMandatory: true,
    diagramType: 'market-structure',
    sections: [
      {
        heading: 'How Shares First Enter the Market',
        paragraphs: [
          'When a private Indian company wants to raise long-term capital from the public, it launches an Initial Public Offering (IPO) in the primary market. Investors apply directly using UPI-ASBA mechanisms, and the raised capital goes to the company.',
          'Once listed, shares trade among investors in the secondary market on exchanges such as the National Stock Exchange (NSE) and Bombay Stock Exchange (BSE). In secondary trading, buyers pay sellers—not the company.',
        ],
        exampleTitle: 'Illustrative IPO Listing Flow',
        exampleBody:
          'If Fictional Tech Ltd issues 1 crore new shares at ₹200 per share in an IPO, it raises ₹200 crore. Two weeks later, when Investor A buys 50 shares from Investor B on NSE at ₹215, the money transfers between those two investors.',
      },
    ],
    keyTerms: [
      {
        term: 'Primary Market (IPO)',
        definition:
          'The venue where companies issue new securities directly to the public for the first time.',
      },
      {
        term: 'Secondary Market',
        definition:
          'Regulated stock exchanges (NSE, BSE) where investors buy and sell already-listed shares with one another.',
      },
    ],
    relatedLessonIds: [lId(5), lId(6)],
  },
  {
    id: lId(5),
    courseId: cId(2),
    orderIndex: 2,
    title: 'Demat, Trading Accounts, Depositories, and SEBI',
    description:
      'Understanding the 3-in-1 plumbing behind Indian equity ownership.',
    estimatedMinutes: 13,
    isMandatory: true,
    diagramType: 'market-structure',
    sections: [
      {
        heading: 'Three Accounts Working Together',
        paragraphs: [
          'Indian investors need three linked accounts to participate legally in equities: a Bank Account (holds rupees), a Trading Account with a SEBI-registered broker (places buy/sell orders on exchanges), and a Demat Account (stores shares electronically).',
          'Shares in your Demat account are held safely with central depositories—NSDL or CDSL—rather than with the broker itself, overseen by India’s capital market regulator SEBI.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Demat Account',
        definition:
          'Short for Dematerialised Account; holds electronic shares and securities at NSDL or CDSL.',
      },
      {
        term: 'SEBI',
        definition:
          'Securities and Exchange Board of India, the statutory regulator protecting investor interests and market integrity.',
      },
    ],
    relatedLessonIds: [lId(4), lId(6)],
  },
  {
    id: lId(6),
    courseId: cId(2),
    orderIndex: 3,
    title: 'Market Orders, Limit Orders, and T+1 Settlement',
    description:
      'How orders match in the order book and settle the very next business day.',
    estimatedMinutes: 13,
    isMandatory: true,
    sections: [
      {
        heading: 'Price Priority vs. Execution Certainty',
        paragraphs: [
          'A Market Order executes immediately at the best available price in the order book, prioritizing speed over price certainty. A Limit Order specifies the maximum buy price (or minimum sell price) you accept, giving price control but no fill guarantee.',
          'India operates on a T+1 settlement cycle: if you execute a trade on Monday (T), cash and shares are exchanged via the clearing corporation on Tuesday (T+1).',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Limit Order',
        definition:
          'An order that executes only at your specified price or better.',
      },
      {
        term: 'T+1 Settlement',
        definition:
          'Trade date plus one working day—the Indian standard timeline for final transfer of shares and funds.',
      },
    ],
    relatedLessonIds: [lId(5), lId(7)],
  },

  // Course C (7-9)
  {
    id: lId(7),
    courseId: cId(3),
    orderIndex: 1,
    title: 'What Market Indices Measure: NIFTY 50 vs. SENSEX',
    description:
      'Inside India’s two flagship equity benchmarks and how they summarize market mood.',
    estimatedMinutes: 10,
    isMandatory: true,
    diagramType: 'index-weighting',
    sections: [
      {
        heading: 'Baskets Representing Large Indian Businesses',
        paragraphs: [
          'Tracking thousands of listed stocks individually is impractical. Market indices group representative companies into a single number so investors can read broad market direction at a glance.',
          'NIFTY 50 tracks 50 large, liquid companies listed on the NSE across major sectors, while S&P BSE SENSEX tracks 30 well-established companies on the BSE.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'NIFTY 50',
        definition:
          'NSE’s flagship benchmark index comprising 50 large, liquid Indian companies.',
      },
      {
        term: 'SENSEX',
        definition:
          'BSE’s benchmark index composed of 30 financially sound, actively traded Indian companies.',
      },
    ],
    table: {
      caption: 'NIFTY 50 vs. SENSEX Quick Comparison',
      headers: ['Feature', 'NIFTY 50', 'S&P BSE SENSEX'],
      rows: [
        ['Exchange', 'NSE (National Stock Exchange)', 'BSE (Bombay Stock Exchange)'],
        ['Constituents', '50 Large-Cap Companies', '30 Large-Cap Companies'],
        ['Weighting Method', 'Free-Float Market Cap', 'Free-Float Market Cap'],
        ['Base Year', '1995 (Base = 1,000)', '1978–79 (Base = 100)'],
      ],
    },
    relatedLessonIds: [lId(8), lId(9)],
  },
  {
    id: lId(8),
    courseId: cId(3),
    orderIndex: 2,
    title: 'Free-Float Market Capitalization Explained',
    description:
      'Why locked promoter shares are excluded when calculating index weights.',
    estimatedMinutes: 10,
    isMandatory: true,
    diagramType: 'index-weighting',
    sections: [
      {
        heading: 'Total Shares vs. Publicly Tradable Shares',
        paragraphs: [
          'Full Market Capitalization equals Share Price × Total Shares. However, founders or government promoters often hold 50%–75% of shares that rarely trade on the open market.',
          'Both NIFTY 50 and SENSEX therefore use Free-Float Market Cap—counting only shares readily available for public trading. A company with high public float carries greater index weight than an equally sized company with tightly locked promoter stock.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Free-Float Market Cap',
        definition:
          'Market value of only the publicly tradable shares (excluding locked-in promoter or government holdings).',
      },
    ],
    relatedLessonIds: [lId(7), lId(9)],
  },
  {
    id: lId(9),
    courseId: cId(3),
    orderIndex: 3,
    title: 'Using Indices as Benchmarks (TRI vs. Price Index)',
    description:
      'Why Total Return Indices include dividends and give fairer fund comparisons.',
    estimatedMinutes: 10,
    isMandatory: true,
    sections: [
      {
        heading: 'Comparing Portfolio Performance Fairly',
        paragraphs: [
          'If a mutual fund gains 11% in a year while its benchmark index gains 14%, the fund lagged the market even though the return was positive. Benchmarks provide context.',
          'SEBI requires Indian mutual funds to compare performance against Total Return Index (TRI) versions of NIFTY/SENSEX, because TRI includes both share-price changes and reinvested dividends.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Total Return Index (TRI)',
        definition:
          'An index calculation that assumes all dividends paid by index companies are reinvested back into the index.',
      },
    ],
    relatedLessonIds: [lId(7), lId(17)],
  },

  // Course D (10-12)
  {
    id: lId(10),
    courseId: cId(4),
    orderIndex: 1,
    title: 'Valuation Multiples: P/E and P/B Ratios',
    description:
      'Learning what you pay per rupee of company earnings or book equity.',
    estimatedMinutes: 17,
    isMandatory: true,
    diagramType: 'valuation-ratios',
    sections: [
      {
        heading: 'Price Is Not Valuation',
        paragraphs: [
          'A stock priced at ₹250 can be far more expensive than a stock at ₹2,500 if the first company earns tiny profits per share. Valuation compares market price against underlying business fundamentals.',
          'The Price-to-Earnings (P/E) ratio divides Share Price by Earnings Per Share (EPS). Price-to-Book (P/B) divides Share Price by Book Value Per Share—especially useful for banks and financial lenders.',
        ],
        exampleTitle: 'Illustrative P/E Comparison',
        exampleBody:
          'Company X trades at ₹400 with EPS ₹20 (P/E = 20x). Peer Y in the same sector trades at ₹600 with EPS ₹50 (P/E = 12x). Always compare P/E alongside earnings growth, debt, and sector norms—a low P/E alone can signal business trouble.',
      },
    ],
    keyTerms: [
      {
        term: 'P/E Ratio',
        definition:
          'Market price per share divided by annual earnings per share (EPS).',
      },
      {
        term: 'P/B Ratio',
        definition:
          'Market price per share divided by net book value per share.',
      },
    ],
    relatedLessonIds: [lId(11), lId(12)],
  },
  {
    id: lId(11),
    courseId: cId(4),
    orderIndex: 2,
    title: 'Capital Efficiency: ROE and ROCE',
    description:
      'Measuring how profitably management deploys shareholder and lender capital.',
    estimatedMinutes: 17,
    isMandatory: true,
    diagramType: 'valuation-ratios',
    sections: [
      {
        heading: 'Quality of Profit Matters as Much as Growth',
        paragraphs: [
          'Return on Equity (ROE) = Net Profit ÷ Shareholders’ Equity. It shows how much profit a company generates per rupee of owners’ equity.',
          'Because heavy borrowing can artificially inflate ROE, analysts also inspect Return on Capital Employed (ROCE = EBIT ÷ Total Capital Employed), which includes both equity and debt.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'ROE (Return on Equity)',
        definition:
          'Net profit expressed as a percentage of shareholders’ net worth.',
      },
      {
        term: 'ROCE (Return on Capital Employed)',
        definition:
          'Operating profit (EBIT) divided by total debt plus equity capital employed.',
      },
    ],
    relatedLessonIds: [lId(10), lId(12)],
  },
  {
    id: lId(12),
    courseId: cId(4),
    orderIndex: 3,
    title: 'Leverage Check: Debt-to-Equity and Economic Moats',
    description:
      'Evaluating balance-sheet resilience during slowdowns and durable advantages.',
    estimatedMinutes: 16,
    isMandatory: true,
    sections: [
      {
        heading: 'Surviving Tough Economic Cycles',
        paragraphs: [
          'Debt-to-Equity compares Total Borrowings to Shareholders’ Equity. Moderate debt can fund expansion, but high Debt-to-Equity leaves little cushion when interest rates rise or demand dips.',
          'Durable businesses also often hold competitive advantages ("moats")—trusted brands, switching costs, distribution scale, or cost leadership.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Debt-to-Equity Ratio',
        definition:
          'Total debt divided by shareholders’ equity, indicating financial leverage risk.',
      },
    ],
    relatedLessonIds: [lId(11), lId(26)],
  },

  // Course E (13-15)
  {
    id: lId(13),
    courseId: cId(5),
    orderIndex: 1,
    title: 'OHLC Candlesticks, Volume, and Support/Resistance',
    description:
      'Decoding buyer-seller psychology inside daily price bars and volume spikes.',
    estimatedMinutes: 15,
    isMandatory: true,
    diagramType: 'candlestick-anatomy',
    sections: [
      {
        heading: 'What One Candlestick Summarizes',
        paragraphs: [
          'Every candlestick encodes four simulated prices for a session: Open, High, Low, and Close (OHLC). When Close exceeds Open, the body is bullish (green); when Close falls below Open, the body is bearish (red).',
          'Thin vertical lines (wicks/shadows) show rejected intraday extremes. Pair candlesticks with volume bars: price moves backed by higher volume show broader participation than low-volume drift.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'OHLC',
        definition:
          'Open, High, Low, and Close prices recorded over a chosen chart timeframe.',
      },
      {
        term: 'Support & Resistance',
        definition:
          'Historical price zones where buying interest repeatedly slows declines (support) or selling slows rallies (resistance).',
      },
    ],
    relatedLessonIds: [lId(14), lId(15)],
  },
  {
    id: lId(14),
    courseId: cId(5),
    orderIndex: 2,
    title: 'Trend Overlays: SMA 20/50 and EMA 20/50',
    description:
      'Smoothing noisy price bars to observe short- and medium-term trend direction.',
    estimatedMinutes: 15,
    isMandatory: true,
    diagramType: 'candlestick-anatomy',
    sections: [
      {
        heading: 'Simple vs. Exponential Moving Averages',
        paragraphs: [
          'A Simple Moving Average (SMA 20) averages the last 20 closing prices equally. An Exponential Moving Average (EMA 20) gives more weight to recent candles so it turns earlier when momentum shifts.',
          'Remember: moving averages are lagging indicators computed from past prices—they describe existing trend, never predict the future with certainty.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'SMA vs. EMA',
        definition:
          'SMA weights recent closes equally; EMA applies higher weight to newer price observations.',
      },
    ],
    relatedLessonIds: [lId(13), lId(15)],
  },
  {
    id: lId(15),
    courseId: cId(5),
    orderIndex: 3,
    title: 'Momentum Oscillator: RSI 14 and Chart Traps',
    description:
      'Why RSI > 70 does not automatically mean "sell" in strong trends.',
    estimatedMinutes: 15,
    isMandatory: true,
    sections: [
      {
        heading: 'Reading RSI 14 Without Over-Simplifying',
        paragraphs: [
          'The 14-period Relative Strength Index (RSI 14) oscillates from 0 to 100 by comparing average recent gains against average recent losses. Readings above 70 are commonly called overbought and below 30 oversold.',
          'Beginner trap: in strong uptrends, RSI can stay above 70 for weeks while prices keep climbing. Always combine indicator study with risk limits and fundamentals.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'RSI 14',
        definition:
          'A 14-period momentum oscillator bounded between 0 and 100 measuring speed and magnitude of recent price changes.',
      },
    ],
    relatedLessonIds: [lId(14), lId(28)],
  },

  // Course F (16-18)
  {
    id: lId(16),
    courseId: cId(6),
    orderIndex: 1,
    title: 'How Mutual Funds Pool Capital and Price Units (NAV)',
    description:
      'Breaking the myth that a ₹10 NAV fund is cheaper than a ₹100 NAV fund.',
    estimatedMinutes: 14,
    isMandatory: true,
    diagramType: 'mutual-fund-flow',
    sections: [
      {
        heading: 'Units Allotted = Amount ÷ NAV',
        paragraphs: [
          'A mutual fund pools money from thousands of investors into a common basket of stocks, bonds, or money-market instruments managed by an Asset Management Company (AMC).',
          'Net Asset Value (NAV) is the per-unit market value of all securities held minus scheme liabilities and daily expenses, divided by total outstanding units. A ₹10 NAV and a ₹100 NAV holding the identical portfolio grow by the exact same percentage—absolute NAV price tells you nothing about cheapness.',
        ],
        exampleTitle: 'Illustrative NAV Comparison',
        exampleBody:
          'Invest ₹10,000 in Fund X (NAV ₹20) → 500 units. Invest ₹10,000 in Fund Y (NAV ₹100) → 100 units. If both portfolios gain 10%, NAV rises to ₹22 and ₹110, making BOTH holdings worth ₹11,000.',
      },
    ],
    keyTerms: [
      {
        term: 'NAV (Net Asset Value)',
        definition:
          'The per-unit market value of a mutual fund scheme after deducting scheme expenses.',
      },
      {
        term: 'AMC',
        definition:
          'Asset Management Company that launches and manages mutual fund schemes under SEBI regulations.',
      },
    ],
    relatedLessonIds: [lId(17), lId(18)],
  },
  {
    id: lId(17),
    courseId: cId(6),
    orderIndex: 2,
    title: 'Expense Ratio, Direct vs. Regular Plans, and Exit Load',
    description:
      'How small annual fee differences compound substantially over 10–20 years.',
    estimatedMinutes: 13,
    isMandatory: true,
    diagramType: 'mutual-fund-flow',
    sections: [
      {
        heading: 'Comparing Direct and Regular Schemes',
        paragraphs: [
          'Every mutual fund deducts an annual Total Expense Ratio (TER) proportionally from daily NAV to cover management, compliance, and administration.',
          'Regular plans pay ongoing distributor commissions embedded inside a higher expense ratio, whereas Direct plans omit distributor commission—investing into the exact same underlying portfolio at a lower annual cost.',
          'Also check Exit Load (a fee such as 1% charged if redeeming equity units before 12 months) before investing short-term money.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Expense Ratio',
        definition:
          'Annual percentage fee charged by an AMC to manage and operate a mutual fund scheme.',
      },
      {
        term: 'Exit Load',
        definition:
          'A fee levied by a scheme if an investor redeems units before a stated minimum holding period.',
      },
    ],
    relatedLessonIds: [lId(16), lId(18)],
  },
  {
    id: lId(18),
    courseId: cId(6),
    orderIndex: 3,
    title: 'Equity, Debt, Hybrid, Index Funds & SEBI Riskometer',
    description:
      'Choosing scheme categories and reading the 6-level Riskometer thoughtfully.',
    estimatedMinutes: 13,
    isMandatory: true,
    sections: [
      {
        heading: 'Matching Riskometer & Horizon',
        paragraphs: [
          'Equity funds target long-term growth (5+ years) and sit in High/Very High Riskometer zones. Debt and Liquid funds prioritize lower volatility over shorter periods (Low to Moderate). Hybrid funds mix both.',
          'Index funds track a benchmark like NIFTY 50 passively with very low expense ratios instead of attempting to outguess the market.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'SEBI Riskometer',
        definition:
          'A standardized 6-tier visual gauge from Low to Very High indicating potential principal risk.',
      },
    ],
    relatedLessonIds: [lId(9), lId(19)],
  },

  // Course G (19-21)
  {
    id: lId(19),
    courseId: cId(7),
    orderIndex: 1,
    title: 'Systematic Risk vs. Unsystematic (Company) Risk',
    description:
      'Understanding what diversification eliminates—and what it cannot eliminate.',
    estimatedMinutes: 12,
    isMandatory: true,
    diagramType: 'diversification-grid',
    sections: [
      {
        heading: 'Two Fundamental Flavors of Risk',
        paragraphs: [
          'Unsystematic risk is specific to one company or sector—a factory fire, governance scandal, or product failure. Holding 15–25 diversified companies across unrelated sectors largely dilutes single-stock surprises.',
          'Systematic risk affects the broad economy and whole market together—interest-rate shocks, recessions, or global crises. Diversification across stocks cannot erase market-wide drops; asset allocation across debt/cash cushions them.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Unsystematic Risk',
        definition:
          'Company- or industry-specific risk that can be reduced through portfolio diversification.',
      },
      {
        term: 'Systematic Risk',
        definition:
          'Broad macroeconomic or market-wide risk affecting nearly all equities simultaneously.',
      },
    ],
    relatedLessonIds: [lId(20), lId(21)],
  },
  {
    id: lId(20),
    courseId: cId(7),
    orderIndex: 2,
    title: 'Concentration, Drawdown Math, and Position Sizing',
    description:
      'Why a 50% portfolio loss requires a 100% gain just to break even.',
    estimatedMinutes: 12,
    isMandatory: true,
    diagramType: 'diversification-grid',
    sections: [
      {
        heading: 'Asymmetric Loss Recovery Math',
        paragraphs: [
          'Losses hurt mathematically harder than equal percentage gains help. If ₹1,00,000 drops 50% to ₹50,000, rising 50% afterward only reaches ₹75,000—you need a full +100% recovery to return to ₹1,00,000.',
          'Capping single-stock weights avoids turning one bad call into an irreversible setback.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Maximum Drawdown',
        definition:
          'The largest peak-to-trough percentage drop experienced by a portfolio before recovering.',
      },
    ],
    table: {
      caption: 'Asymmetry of Losses vs. Gain Required to Break Even',
      headers: ['Portfolio Drop', 'Remaining Capital (from ₹1,00,000)', 'Gain Required to Break Even'],
      rows: [
        ['-10%', '₹90,000', '+11.1%'],
        ['-25%', '₹75,000', '+33.3%'],
        ['-50%', '₹50,000', '+100.0%'],
        ['-75%', '₹25,000', '+300.0%'],
      ],
    },
    relatedLessonIds: [lId(19), lId(21)],
  },
  {
    id: lId(21),
    courseId: cId(7),
    orderIndex: 3,
    title: 'Asset Allocation & Rebalancing Discipline',
    description:
      'Combining uncorrelated assets and resetting drift calmly once a year.',
    estimatedMinutes: 11,
    isMandatory: true,
    sections: [
      {
        heading: 'Buying Low and Trimming High Automatically',
        paragraphs: [
          'Suppose a balanced learner targets 60% Equity and 40% Debt. After a strong equity rally shifts the mix to 72% Equity / 28% Debt, annual rebalancing trims some equity gains into debt—systematically locking discipline without guessing headlines.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Rebalancing',
        definition:
          'Periodically adjusting asset weights back toward your target allocation mix.',
      },
    ],
    relatedLessonIds: [lId(20), lId(22)],
  },

  // Course H (22-24)
  {
    id: lId(22),
    courseId: cId(8),
    orderIndex: 1,
    title: '50-30-20 Cash Flow Budgeting & Pay-Yourself-First',
    description:
      'Structuring monthly salary or pocket allowance before lifestyle creep absorbs it.',
    estimatedMinutes: 12,
    isMandatory: true,
    diagramType: 'budget-50-30-20',
    sections: [
      {
        heading: 'Automating Savings Before Discretionary Spending',
        paragraphs: [
          'Many earners spend first and try to save whatever remains. Reversing the equation—Income − Target Savings = Spendable Budget—turns wealth building into a reliable habit.',
          'The classic 50-30-20 guideline allocates roughly 50% of post-tax income to essential Needs (rent, groceries, utilities), 30% to Wants, and at least 20% to Savings/Investments.',
        ],
      },
    ],
    keyTerms: [
      {
        term: '50-30-20 Rule',
        definition:
          'A baseline budgeting framework dividing net income into 50% needs, 30% wants, and 20% savings.',
      },
    ],
    relatedLessonIds: [lId(23), lId(24)],
  },
  {
    id: lId(23),
    courseId: cId(8),
    orderIndex: 2,
    title: 'Building a 6-Month Emergency Fund & Clearing Bad Debt',
    description:
      'Creating a financial shock absorber so you never panic-sell long-term investments.',
    estimatedMinutes: 12,
    isMandatory: true,
    diagramType: 'budget-50-30-20',
    sections: [
      {
        heading: 'Why Emergency Cash Enables Better Investing',
        paragraphs: [
          'Unexpected job transitions or family medical bills often strike during market downturns. Holding 6 months of essential living expenses in sweep-in bank deposits or liquid funds prevents forced selling of equities at depressed prices.',
          'Equally vital: clear high-cost unsecured debt (such as 30%–40% annualized credit-card balances) before chasing market returns.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Emergency Fund',
        definition:
          'Liquid cash reserve equal to 3–6+ months of essential household expenses kept outside volatile markets.',
      },
    ],
    relatedLessonIds: [lId(22), lId(24)],
  },
  {
    id: lId(24),
    courseId: cId(8),
    orderIndex: 3,
    title: 'Protection First: Health Insurance & Pure Term Life Cover',
    description:
      'Keeping risk protection cleanly separated from investment goals.',
    estimatedMinutes: 11,
    isMandatory: true,
    sections: [
      {
        heading: 'Guardrails Against Catastrophic Financial Shocks',
        paragraphs: [
          'A single hospitalization without adequate health insurance can wipe out years of disciplined savings. Health cover shields your corpus.',
          'If family members depend on your income, pure Term Life Insurance gives large protection for an affordable premium—avoiding expensive bundled plans that offer neither sufficient cover nor strong returns.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Pure Term Insurance',
        definition:
          'Life coverage paying a lump sum to dependents upon death during the policy term, with no savings component.',
      },
    ],
    relatedLessonIds: [lId(23), lId(28)],
  },

  // Course I (25-27)
  {
    id: lId(25),
    courseId: cId(9),
    orderIndex: 1,
    title: 'Reading the Income Statement (Profit & Loss)',
    description:
      'Tracing Revenue, Operating Profit (EBITDA/EBIT), Interest, Tax, and Net Profit.',
    estimatedMinutes: 17,
    isMandatory: true,
    diagramType: 'statement-triad',
    sections: [
      {
        heading: 'Top Line vs. Bottom Line',
        paragraphs: [
          'An Income Statement measures business performance over a quarter or fiscal year (April–March in India). Revenue ("top line") reflects customer sales before costs.',
          'Subtracting raw materials, employee expenses, and operating overheads yields Operating Profit (EBIT). Subtracting interest and taxes produces Net Profit ("bottom line"). Look closely at Operating Margin trends—consistent margins reflect pricing strength.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Operating Profit Margin',
        definition:
          'Operating profit divided by revenue, showing core operational profitability before financing and tax.',
      },
    ],
    relatedLessonIds: [lId(26), lId(27)],
  },
  {
    id: lId(26),
    courseId: cId(9),
    orderIndex: 2,
    title: 'The Balance Sheet: Assets = Liabilities + Equity',
    description:
      'Inspecting what a company owns, what it owes, and net worth at a snapshot date.',
    estimatedMinutes: 17,
    isMandatory: true,
    diagramType: 'statement-triad',
    sections: [
      {
        heading: 'Financial Health Snapshot',
        paragraphs: [
          'Unlike the P&L which spans a period, the Balance Sheet is a snapshot on March 31 (or quarter-end). Everything the business owns (Assets: cash, receivables, inventory, factories) is funded either by debt/payables (Liabilities) or owners’ capital and retained earnings (Equity).',
          'Compare Current Assets to Current Liabilities to check whether the company can comfortably pay suppliers and near-term bills.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Current Ratio',
        definition:
          'Current Assets divided by Current Liabilities, measuring short-term liquidity health.',
      },
    ],
    relatedLessonIds: [lId(25), lId(27)],
  },
  {
    id: lId(27),
    courseId: cId(9),
    orderIndex: 3,
    title: 'Cash Flow Statement: Why Cash Beats Paper Profit',
    description:
      'Checking Operating Cash Flow (OCF) to spot uncollected credit sales early.',
    estimatedMinutes: 16,
    isMandatory: true,
    sections: [
      {
        heading: 'Three Buckets of Cash Movement',
        paragraphs: [
          'Accounting profit includes credit sales even before customers pay cash. The Cash Flow Statement divides cash into Operating (CFO), Investing (CFI — factories/capex), and Financing (CFF — debt/dividends).',
          'Healthy companies routinely convert most of their Net Profit into positive Operating Cash Flow over multi-year spans.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Operating Cash Flow (OCF)',
        definition:
          'Actual cash generated by core business operations after working-capital changes.',
      },
    ],
    relatedLessonIds: [lId(25), lId(26)],
  },

  // Course J (28-30)
  {
    id: lId(28),
    courseId: cId(10),
    orderIndex: 1,
    title: 'Spotting Guaranteed-Return Scams & Unregistered Tips',
    description:
      'Protecting your savings from Telegram/social-media tipsters and Ponzi traps.',
    estimatedMinutes: 14,
    isMandatory: true,
    diagramType: 'sebi-red-flags',
    sections: [
      {
        heading: 'The Golden Rule of Financial Claims',
        paragraphs: [
          'Equity markets carry real uncertainty—no legitimate SEBI-registered Research Analyst (RA) or Investment Adviser (IA) can promise "fixed 30% monthly profit" or "100% guaranteed jackpot calls".',
          'Before trusting any paid tip group or portfolio handler, verify registration status directly on SEBI’s official intermediary directory and never share Demat credentials or OTPs.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Pump-and-Dump',
        definition:
          'A manipulative scheme where promoters hype thinly traded micro-cap stocks via social channels before selling into retail demand.',
      },
    ],
    relatedLessonIds: [lId(29), lId(30)],
  },
  {
    id: lId(29),
    courseId: cId(10),
    orderIndex: 2,
    title: 'Behavioral Traps: FOMO, Herd Mentality & F&O Risks',
    description:
      'Understanding SEBI studies on individual derivative losses and emotional trading.',
    estimatedMinutes: 13,
    isMandatory: true,
    diagramType: 'sebi-red-flags',
    sections: [
      {
        heading: 'Why Temperament Matters More Than Speed',
        paragraphs: [
          'Fear Of Missing Out (FOMO) pushes beginners to buy euphoric rallies right after huge moves, while panic pushes them to sell quality holdings at market bottoms.',
          'Similarly, SEBI disclosures have repeatedly highlighted that the vast majority of individual Futures & Options (F&O) traders suffer net losses after transaction costs. Learners should master long-term basics before touching leveraged products.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'Loss Aversion',
        definition:
          'The psychological tendency to feel the pain of a loss roughly twice as strongly as an equivalent gain.',
      },
    ],
    relatedLessonIds: [lId(28), lId(30)],
  },
  {
    id: lId(30),
    courseId: cId(10),
    orderIndex: 3,
    title: 'Verifying Facts, Process Checklists & SCORES Grievance Redressal',
    description:
      'Adopting a written decision checklist and knowing investor protection channels.',
    estimatedMinutes: 13,
    isMandatory: true,
    sections: [
      {
        heading: 'Building Repeatable Due Diligence',
        paragraphs: [
          'Responsible investors read official annual reports, check exchange filings (NSE/BSE), and write down both why an idea could succeed and what evidence would prove it wrong.',
          'If a regulated intermediary fails to resolve a genuine service complaint, Indian investors can escalate formally through SEBI’s SCORES portal.',
        ],
      },
    ],
    keyTerms: [
      {
        term: 'SEBI SCORES',
        definition:
          'SEBI Complaints Redress System, an online platform for Indian investors to lodge and track complaints against regulated entities.',
      },
    ],
    relatedLessonIds: [lId(28), lId(29)],
  },
];

export const LEARNING_QUIZ_QUESTIONS: LearningQuizQuestion[] = [
  // Course A
  {
    id: qId(1),
    courseId: cId(1),
    orderIndex: 1,
    prompt: 'If a bank deposit earns 4% annually while CPI inflation is 6%, your real purchasing power is:',
    options: [
      'Growing by 10% annually',
      'Shrinking by roughly 2% annually',
      'Completely unaffected by prices',
      'Doubling every 12 years',
    ],
    correctOptionIndex: 1,
    explanation: 'Real Return ≈ Nominal Return (4%) − Inflation (6%) = −2%, meaning purchasing power declines over time.',
  },
  {
    id: qId(2),
    courseId: cId(1),
    orderIndex: 2,
    prompt: 'Using the Rule of 72, approximately how many years does money take to double at an illustrative 9% compound rate?',
    options: ['6 years', '8 years', '12 years', '18 years'],
    correctOptionIndex: 1,
    explanation: 'Rule of 72: 72 ÷ 9 = 8 years (approximately).',
  },
  {
    id: qId(3),
    courseId: cId(1),
    orderIndex: 3,
    prompt: 'What makes compounding fundamentally more powerful than simple interest over 20 years?',
    options: [
      'Returns are reinvested and earn returns themselves',
      'Simple interest carries higher brokerage taxes',
      'Compounding removes all inflation automatically',
      'Simple interest only works in equity funds',
    ],
    correctOptionIndex: 0,
    explanation: 'Compounding calculates growth on both original principal and previously reinvested gains.',
  },
  {
    id: qId(4),
    courseId: cId(1),
    orderIndex: 4,
    prompt: 'Which goal is best matched to low-volatility savings rather than equity investing?',
    options: [
      'Retirement 25 years away',
      'Child higher education 14 years away',
      'Tuition fee due in 6 months',
      'Wealth building over 15 years',
    ],
    correctOptionIndex: 2,
    explanation: 'Money needed within 6 months requires high liquidity and capital stability, not short-term equity swings.',
  },

  // Course B
  {
    id: qId(5),
    courseId: cId(2),
    orderIndex: 1,
    prompt: 'When an investor buys 25 existing shares of a listed company on NSE from another investor, who receives the payment?',
    options: [
      'The company’s board of directors',
      'The selling investor in the secondary market',
      'SEBI’s general reserve fund',
      'The depository NSDL directly',
    ],
    correctOptionIndex: 1,
    explanation: 'Secondary market trades transfer funds and shares between buyers and sellers; only primary IPO proceeds go to the company.',
  },
  {
    id: qId(6),
    courseId: cId(2),
    orderIndex: 2,
    prompt: 'Which entities hold Indian investors’ electronic shares safely in Demat form?',
    options: ['NSE and BSE', 'RBI and IRDAI', 'NSDL and CDSL', 'AMFI and NPCI'],
    correctOptionIndex: 2,
    explanation: 'NSDL and CDSL are India’s two SEBI-regulated central securities depositories.',
  },
  {
    id: qId(7),
    courseId: cId(2),
    orderIndex: 3,
    prompt: 'If you want to buy a stock ONLY at ₹480 or lower, which order type should you choose?',
    options: ['Market Order', 'Limit Buy Order at ₹480', 'Open-ended SIP', 'IPO ASBA application'],
    correctOptionIndex: 1,
    explanation: 'A Limit Order lets you cap the maximum buy price (or minimum sell price).',
  },
  {
    id: qId(8),
    courseId: cId(2),
    orderIndex: 4,
    prompt: 'Under India’s T+1 settlement cycle, when do shares bought on a normal Tuesday settle into your Demat account?',
    options: ['Same Tuesday afternoon', 'Wednesday (next business day)', 'Next Tuesday (T+7)', 'End of the month'],
    correctOptionIndex: 1,
    explanation: 'T+1 means settlement occurs one working day after the trade date.',
  },

  // Course C
  {
    id: qId(9),
    courseId: cId(3),
    orderIndex: 1,
    prompt: 'How many constituent companies make up NIFTY 50 and S&P BSE SENSEX respectively?',
    options: ['30 and 50', '50 and 30', '100 and 50', '500 and 100'],
    correctOptionIndex: 1,
    explanation: 'NIFTY 50 tracks 50 large NSE companies, while SENSEX tracks 30 large BSE companies.',
  },
  {
    id: qId(10),
    courseId: cId(3),
    orderIndex: 2,
    prompt: 'Which shares are counted in Free-Float Market Capitalization?',
    options: [
      'Only locked promoter shares',
      'Only shares readily available for public trading',
      'Only preference shares without voting rights',
      'Only employee stock options unvested',
    ],
    correctOptionIndex: 1,
    explanation: 'Free-float market cap excludes locked-in promoter/government stakes and counts only publicly tradable shares.',
  },
  {
    id: qId(11),
    courseId: cId(3),
    orderIndex: 3,
    prompt: 'Why does SEBI require equity mutual funds to benchmark against TRI (Total Return Index) instead of a Price-only index?',
    options: [
      'TRI removes all brokerage fees',
      'TRI reflects both price gains and reinvested dividends',
      'TRI predicts next year’s NIFTY closing value',
      'TRI excludes banking stocks automatically',
    ],
    correctOptionIndex: 1,
    explanation: 'Mutual funds receive dividends from holdings, so TRI gives an apples-to-apples performance comparison.',
  },
  {
    id: qId(12),
    courseId: cId(3),
    orderIndex: 4,
    prompt: 'If a company’s share price is ₹1,000, total shares are 10 crore, and promoters hold 60% locked stake, what is its Free-Float Market Cap?',
    options: ['₹10,000 crore', '₹6,000 crore', '₹4,000 crore', '₹1,000 crore'],
    correctOptionIndex: 2,
    explanation: 'Full Market Cap = ₹10,000 cr; 40% public free float = ₹4,000 cr.',
  },

  // Course D
  {
    id: qId(13),
    courseId: cId(4),
    orderIndex: 1,
    prompt: 'A company trades at ₹360 per share and reports annual EPS of ₹24. What is its P/E ratio?',
    options: ['12x', '15x', '18x', '24x'],
    correctOptionIndex: 1,
    explanation: 'P/E = Share Price ÷ EPS = 360 ÷ 24 = 15x.',
  },
  {
    id: qId(14),
    courseId: cId(4),
    orderIndex: 2,
    prompt: 'Why do analysts inspect ROCE alongside ROE?',
    options: [
      'Heavy debt can artificially boost ROE while ROCE considers total capital (equity + debt)',
      'ROE ignores net profit completely',
      'ROCE measures daily candlestick volume',
      'ROE is only used for liquid mutual funds',
    ],
    correctOptionIndex: 0,
    explanation: 'Debt shrinks the equity denominator, inflating ROE; ROCE measures operating efficiency on total capital employed.',
  },
  {
    id: qId(15),
    courseId: cId(4),
    orderIndex: 3,
    prompt: 'Why is an unusually low P/E ratio not automatically a bargain?',
    options: [
      'It may reflect declining earnings, high debt, or temporary one-off profits',
      'SEBI bans stocks below P/E 10',
      'Low P/E always means higher dividends',
      'P/E only applies to IPO stocks',
    ],
    correctOptionIndex: 0,
    explanation: 'Low P/E can be a "value trap" when future earnings are shrinking or balance-sheet debt is excessive.',
  },
  {
    id: qId(16),
    courseId: cId(4),
    orderIndex: 4,
    prompt: 'Which metric helps screen for balance-sheet borrowing risk during interest-rate hikes?',
    options: ['Dividend Yield', 'Debt-to-Equity Ratio', 'Free-Float Factor', 'NAV Precision'],
    correctOptionIndex: 1,
    explanation: 'Debt-to-Equity measures how heavily a company relies on borrowed funds relative to owners’ equity.',
  },

  // Course E
  {
    id: qId(17),
    courseId: cId(5),
    orderIndex: 1,
    prompt: 'In an OHLC candlestick, what does a green/bullish candle body indicate?',
    options: [
      'Close price finished higher than Open price for that period',
      'Volume dropped to zero',
      'Company declared a dividend',
      'RSI crossed above 90',
    ],
    correctOptionIndex: 0,
    explanation: 'A bullish candle occurs when the session Close is higher than the session Open.',
  },
  {
    id: qId(18),
    courseId: cId(5),
    orderIndex: 2,
    prompt: 'How does EMA 20 differ from SMA 20?',
    options: [
      'EMA ignores closing prices completely',
      'EMA places greater weight on recent prices so it reacts faster',
      'SMA uses 200 days instead of 20',
      'EMA guarantees profitable trades',
    ],
    correctOptionIndex: 1,
    explanation: 'Exponential Moving Averages weight recent candles more heavily than older candles.',
  },
  {
    id: qId(19),
    courseId: cId(5),
    orderIndex: 3,
    prompt: 'What is a classic beginner pitfall when using RSI 14?',
    options: [
      'Assuming RSI above 70 guarantees an immediate crash during a strong uptrend',
      'Comparing RSI with support and resistance',
      'Checking trading volume alongside breakouts',
      'Using stop-loss risk limits',
    ],
    correctOptionIndex: 0,
    explanation: 'In strong trends, RSI can remain above 70 for extended runs; no indicator guarantees reversals.',
  },
  {
    id: qId(20),
    courseId: cId(5),
    orderIndex: 4,
    prompt: 'Why are moving averages classified as "lagging indicators"?',
    options: [
      'They only update once per year',
      'They are computed mathematically from historical closed prices',
      'They track insider buying only',
      'They remove market risk completely',
    ],
    correctOptionIndex: 1,
    explanation: 'Because moving averages summarize past closes, they confirm trends after price has already started moving.',
  },

  // Course F
  {
    id: qId(21),
    courseId: cId(6),
    orderIndex: 1,
    prompt: 'Suppose you invest ₹15,000 into a mutual fund at a simulated NAV of ₹75 (no load). How many units are allotted?',
    options: ['150 units', '200 units', '250 units', '750 units'],
    correctOptionIndex: 1,
    explanation: 'Units = Investment ÷ NAV = ₹15,000 ÷ ₹75 = 200 units.',
  },
  {
    id: qId(22),
    courseId: cId(6),
    orderIndex: 2,
    prompt: 'Why is a ₹10 NFO/mutual fund NAV NOT inherently cheaper than a ₹100 NAV fund holding the same portfolio?',
    options: [
      'Returns depend on percentage portfolio growth, not absolute rupee NAV per unit',
      '₹10 NAV funds charge zero taxes',
      '₹100 NAV funds cannot drop in value',
      'Units cannot be fractional below ₹50',
    ],
    correctOptionIndex: 0,
    explanation: 'Whether you own 1,000 units at ₹10 or 100 units at ₹100, a 12% portfolio gain increases both ₹10,000 holdings to ₹11,200.',
  },
  {
    id: qId(23),
    courseId: cId(6),
    orderIndex: 3,
    prompt: 'What is the primary difference between a Direct Plan and a Regular Plan of the exact same mutual fund?',
    options: [
      'Different stocks in the portfolio',
      'Direct Plans omit distributor commissions and have a lower expense ratio',
      'Regular Plans guarantee positive returns',
      'Direct Plans have a mandatory 5-year lock-in',
    ],
    correctOptionIndex: 1,
    explanation: 'Both share the exact same underlying portfolio and manager; Direct avoids distributor trail commissions.',
  },
  {
    id: qId(24),
    courseId: cId(6),
    orderIndex: 4,
    prompt: 'Which mutual fund category is designed primarily for parking surplus cash over a few days to a few months?',
    options: ['Small Cap Equity Fund', 'Sectoral Infrastructure Fund', 'Liquid Fund', 'ELSS Tax-Saver (3Y Lock-in)'],
    correctOptionIndex: 2,
    explanation: 'Liquid funds invest in very short-maturity money market instruments suited to short horizons.',
  },

  // Course G
  {
    id: qId(25),
    courseId: cId(7),
    orderIndex: 1,
    prompt: 'Which type of risk can be reduced significantly by holding 15–25 stocks across varied industries?',
    options: [
      'Unsystematic (company-specific) risk',
      'Market-wide interest-rate shocks',
      'Global recession crashes',
      'CPI inflation',
    ],
    correctOptionIndex: 0,
    explanation: 'Diversification across unrelated companies reduces individual-company surprises, though systematic market risk remains.',
  },
  {
    id: qId(26),
    courseId: cId(7),
    orderIndex: 2,
    prompt: 'If a portfolio falls by 50% from ₹1,00,000 to ₹50,000, what percentage gain is needed just to return to ₹1,00,000?',
    options: ['50%', '75%', '100%', '150%'],
    correctOptionIndex: 2,
    explanation: 'To double ₹50,000 back to ₹1,00,000 requires +₹50,000 on a ₹50,000 base = +100%.',
  },
  {
    id: qId(27),
    courseId: cId(7),
    orderIndex: 3,
    prompt: 'What does periodic portfolio rebalancing accomplish?',
    options: [
      'Restores your chosen asset weights (e.g., 60% equity / 40% debt) systematically',
      'Forces concentration into the single hottest sector',
      'Eliminates capital-gains rules',
      'Guarantees outperforming NIFTY every month',
    ],
    correctOptionIndex: 0,
    explanation: 'Rebalancing trims assets that grew above target weight and tops up underweight ones.',
  },
  {
    id: qId(28),
    courseId: cId(7),
    orderIndex: 4,
    prompt: 'Why does holding 5 different Large-Cap IT stocks give weaker diversification than mixing Banking, Healthcare, FMCG, and Debt?',
    options: [
      'IT stocks share high sector correlation and react to the same industry cycles',
      'SEBI prohibits owning more than two IT stocks',
      'Large-Cap stocks never diversify',
      'FMCG stocks do not trade on NSE',
    ],
    correctOptionIndex: 0,
    explanation: 'True diversification pairs assets/sectors whose earnings drivers have lower correlation.',
  },

  // Course H
  {
    id: qId(29),
    courseId: cId(8),
    orderIndex: 1,
    prompt: 'In the 50-30-20 budgeting guideline, what do the three buckets represent?',
    options: [
      '50% Stocks, 30% Crypto, 20% Gold',
      '50% Needs, 30% Wants, 20% Savings & Investments',
      '50% Taxes, 30% Rent, 20% Travel',
      '50% Debt, 30% Insurance, 20% Cash',
    ],
    correctOptionIndex: 1,
    explanation: '50% essential needs, 30% discretionary wants, and 20%+ savings/investments.',
  },
  {
    id: qId(30),
    courseId: cId(8),
    orderIndex: 2,
    prompt: 'Where should a household’s 6-month emergency fund normally be held?',
    options: [
      'Volatile small-cap stocks',
      'Safe, liquid accounts like bank sweep FDs or liquid funds',
      '3-year locked ELSS schemes',
      'Margin F&O accounts',
    ],
    correctOptionIndex: 1,
    explanation: 'Emergency reserves must remain immediately accessible and stable in value during emergencies.',
  },
  {
    id: qId(31),
    courseId: cId(8),
    orderIndex: 3,
    prompt: 'If you carry credit-card revolving debt charging 36% annual interest, what should usually come before equity investing?',
    options: [
      'Pay off the high-interest credit-card debt first',
      'Borrow more to average stocks',
      'Cancel health insurance',
      'Buy lottery tickets',
    ],
    correctOptionIndex: 0,
    explanation: 'Paying off 36% debt provides a risk-free 36% effective saving that investments cannot reliably beat.',
  },
  {
    id: qId(32),
    courseId: cId(8),
    orderIndex: 4,
    prompt: 'Why is Pure Term Life Insurance preferred over mixed investment-insurance policies for dependents?',
    options: [
      'It delivers substantial life cover at low cost, keeping wealth building separate',
      'Term plans double money in 3 years',
      'It covers hospital bills automatically without health insurance',
      'It invests 100% into small caps',
    ],
    correctOptionIndex: 0,
    explanation: 'Separating pure insurance protection from investing improves transparency, coverage adequacy, and cost efficiency.',
  },

  // Course I
  {
    id: qId(33),
    courseId: cId(9),
    orderIndex: 1,
    prompt: 'Which financial statement shows a company’s Revenues, Operating Expenses, and Net Profit over a fiscal year?',
    options: ['Balance Sheet', 'Income Statement (Profit & Loss)', 'Shareholding Pattern', 'Auditor Resignation Note'],
    correctOptionIndex: 1,
    explanation: 'The Income Statement (P&L) records revenues, expenses, and profits over a time period.',
  },
  {
    id: qId(34),
    courseId: cId(9),
    orderIndex: 2,
    prompt: 'Which accounting identity must ALWAYS balance on a Balance Sheet?',
    options: [
      'Revenue = Net Profit + Taxes',
      'Assets = Liabilities + Shareholders’ Equity',
      'Cash Flow = Stock Price × Volume',
      'Debt = Dividends + Interest',
    ],
    correctOptionIndex: 1,
    explanation: 'Everything a company owns (Assets) is funded either by creditors (Liabilities) or owners (Equity).',
  },
  {
    id: qId(35),
    courseId: cId(9),
    orderIndex: 3,
    prompt: 'If a business reports ₹500 crore Net Profit for 3 straight years but negative Operating Cash Flow every year, what should you investigate?',
    options: [
      'Whether credit sales are piling up uncollected in Trade Receivables',
      'Whether the company has too much cash in the bank',
      'Whether NSE miscalculated its ticker symbol',
      'Whether its share count is an even number',
    ],
    correctOptionIndex: 0,
    explanation: 'Rising paper profit without operating cash flow often points to uncollected receivables or aggressive accounting.',
  },
  {
    id: qId(36),
    courseId: cId(9),
    orderIndex: 4,
    prompt: 'Buying a new manufacturing plant appears under which section of the Cash Flow Statement?',
    options: ['Operating Cash Flow', 'Investing Cash Flow', 'Financing Cash Flow', 'Income Tax Footnote'],
    correctOptionIndex: 1,
    explanation: 'Capital expenditure (CapEx) on long-term plants and equipment is recorded under Investing Cash Flow.',
  },

  // Course J
  {
    id: qId(37),
    courseId: cId(10),
    orderIndex: 1,
    prompt: 'A social-media channel promises "guaranteed 25% monthly stock-market profit—send ₹5,000 fee today". What is the safest response?',
    options: [
      'Treat it as a major scam red flag—legitimate markets never offer guaranteed equity returns',
      'Transfer a small test amount immediately',
      'Share your Demat login PIN so they trade for you',
      'Take a personal loan to join faster',
    ],
    correctOptionIndex: 0,
    explanation: 'Equity returns are inherently uncertain; guaranteed equity profit claims violate SEBI norms and signal fraud.',
  },
  {
    id: qId(38),
    courseId: cId(10),
    orderIndex: 2,
    prompt: 'What does SEBI’s official study on individual F&O (Futures & Options) traders warn beginners about?',
    options: [
      'Roughly 9 out of 10 individual F&O traders suffer net losses after costs',
      'Options remove all downside risk',
      'F&O is mandatory before buying index funds',
      'Intraday leverage lowers brokerage taxes',
    ],
    correctOptionIndex: 0,
    explanation: 'SEBI empirical studies showed the vast majority of retail F&O traders lose money after transaction fees.',
  },
  {
    id: qId(39),
    courseId: cId(10),
    orderIndex: 3,
    prompt: 'Which behavioral bias causes someone to chase an overhyped stock purely because friends posted screenshot profits?',
    options: ['Systematic risk', 'FOMO & Herd Behavior', 'Free-float weighting', 'Compound interest'],
    correctOptionIndex: 1,
    explanation: 'Fear Of Missing Out (FOMO) and herding drive emotional entries near peaks without research.',
  },
  {
    id: qId(40),
    courseId: cId(10),
    orderIndex: 4,
    prompt: 'Which official SEBI system lets Indian investors file complaints against registered brokers or listed companies?',
    options: ['SCORES portal', 'ASBA-NIFTY', 'Rule of 72', 'Rule of TER'],
    correctOptionIndex: 0,
    explanation: 'SEBI SCORES (SEBI Complaints Redress System) handles formal investor grievance redressal.',
  },
];

export const LEARNING_ACTIVITIES: LearningActivityItem[] = [
  {
    id: 'lc-act-market-terms',
    type: 'market-terms',
    title: 'Identify Basic Stock-Market Terms',
    subtitle: 'Match real Indian market definitions (Demat, IPO, T+1, Limit Order, SEBI)',
    estimatedMinutes: 4,
    instructions:
      'Match each description to the correct Indian capital-market term. Educational terminology check only.',
  },
  {
    id: 'lc-act-nav-math',
    type: 'nav-math',
    title: 'Understand NAV Calculations',
    subtitle: 'Simulate ₹ amount ÷ NAV unit allotment and compare ₹15 vs ₹150 NAV growth',
    estimatedMinutes: 4,
    instructions:
      'Test different investment amounts and simulated NAV values to verify that percentage portfolio growth—not rupee NAV—drives wealth.',
  },
  {
    id: 'lc-act-mf-compare',
    type: 'mf-compare',
    title: 'Compare Hypothetical Mutual Funds',
    subtitle: 'Inspect Direct vs. Regular plans, expense drag, and Riskometer fit',
    estimatedMinutes: 5,
    instructions:
      'Analyze two fictional Indian schemes holding identical large-cap stocks and identify how expense ratio and horizon affect outcomes.',
  },
  {
    id: 'lc-act-diversification',
    type: 'diversification-mix',
    title: 'Understand Diversification & Concentration Risk',
    subtitle: 'Balance sector weights and observe shock impact in an interactive mix',
    estimatedMinutes: 5,
    instructions:
      'Adjust sector weights across Banking, IT, Healthcare, and Short-Term Debt to see how a single-sector -30% drop hits a concentrated vs. diversified portfolio.',
  },
  {
    id: 'lc-act-statements',
    type: 'statement-reader',
    title: 'Read Simple Financial Statements',
    subtitle: 'Diagnose a fictional company’s P&L, Balance Sheet, and Operating Cash Flow',
    estimatedMinutes: 5,
    instructions:
      'Inspect a simplified 3-year snapshot for fictional company "Vindhya Logistics Ltd" and answer 3 financial statement checks.',
  },
  {
    id: 'lc-act-chart-patterns',
    type: 'chart-pattern',
    title: 'Interpret Basic Chart Patterns',
    subtitle: 'Identify Bullish Candle, Support Bounce, SMA Uptrend, and RSI Overbought',
    estimatedMinutes: 4,
    instructions:
      'Examine clean fictional candlestick/trend diagrams and identify what each visual structure communicates responsibly.',
  },
];
