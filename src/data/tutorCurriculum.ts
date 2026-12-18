import { ConceptDiagramType } from './introAcademyData';

export type TutorDifficulty = 'Easy' | 'Building' | 'Applied';

export type TutorVisualKind =
  | { kind: 'diagram'; diagram: ConceptDiagramType; caption: string }
  | {
      kind: 'portal_sample';
      caption: string;
      company: string;
      ticker: string;
      price: string;
      change: string;
      secondaryLabel: string;
      secondaryValue: string;
    }
  | {
      kind: 'candle_sample';
      caption: string;
      open: number;
      high: number;
      low: number;
      close: number;
    };

export interface TutorQuestion {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  whyCorrect: string;
  gentleCorrection: string;
  memoryTip: string;
}

export interface MicroConcept {
  id: string;
  lessonId: string;
  title: string;
  difficulty: TutorDifficulty;
  points: string[];
  everydayExample: string;
  termNote: string;
  visual: TutorVisualKind;
  question: TutorQuestion;
  retryQuestion: TutorQuestion;
}

export interface TutorLesson {
  id: string;
  number: number;
  title: string;
  summary: string;
  concepts: MicroConcept[];
}

export const TUTOR_LESSONS: TutorLesson[] = [
  {
    "id": "what-is-stock-market",
    "number": 1,
    "title": "What is a stock market?",
    "summary": "How regulated buyers and sellers trade ownership shares.",
    "concepts": [
      {
        "id": "l1-c1",
        "lessonId": "what-is-stock-market",
        "title": "How buyers and sellers meet in one marketplace",
        "difficulty": "Easy",
        "points": [
          "A **stock market** is an organized marketplace where people buy and sell small ownership pieces of public companies.",
          "Buyers and sellers never need to meet in person—orders match through an **electronic network**.",
          "Every transaction follows strict **public rules** so pricing is visible to everyone at the same time.",
          "Sample prices shown in learning apps are **fictional educational examples**, whereas real markets reflect live trades."
        ],
        "everydayExample": "Imagine a regulated neighborhood farmers market: instead of stalls selling produce, verified buyers and sellers agree on prices for company shares.",
        "termNote": "Liquidity means how easily a share can be bought or sold without waiting days to find someone on the other side.",
        "visual": {
          "kind": "diagram",
          "diagram": "stock_market",
          "caption": "Fictional educational flow: buyers and sellers connect on one regulated marketplace."
        },
        "question": {
          "prompt": "What is the primary role of a stock market?",
          "options": [
            "Let regulators set daily retail prices inside local grocery stores",
            "Connect buyers and sellers of shares under clear market rules",
            "Print physical currency notes for commercial retail banks",
            "Guarantee fixed monthly interest payments like a bank deposit"
          ],
          "correctIndex": 1,
          "whyCorrect": "A stock market brings buyers and sellers together transparently so share ownership can change hands fairly.",
          "gentleCorrection": "A stock market does not pay fixed bank interest or print money—it is a marketplace for trading company shares.",
          "memoryTip": "Memory trick: \"Stock Market = Supermarket for company shares, with transparent price tags.\""
        },
        "retryQuestion": {
          "prompt": "When you trade on a stock market, who sets the agreed price of a share?",
          "options": [
            "Buyers and sellers matching orders on the market",
            "A fixed interest rate table updated by banks",
            "A daily lucky lottery draw run before market opening",
            "A monthly price list chosen by company founders"
          ],
          "correctIndex": 0,
          "whyCorrect": "Market prices emerge continuously when a buyer’s bid matches a seller’s asking price.",
          "gentleCorrection": "Prices are not fixed by charts or lotteries—they come from real buyers and sellers agreeing on a price.",
          "memoryTip": "Memory trick: It takes two sides—one buyer and one seller—to create a market trade."
        }
      },
      {
        "id": "l1-c2",
        "lessonId": "what-is-stock-market",
        "title": "Why shared rules protect everyone",
        "difficulty": "Easy",
        "points": [
          "Without **market regulation**, sellers could invent fake share counts or hide real prices.",
          "Regulators verify that listed companies publish **financial reports** on schedule.",
          "Both small beginners and large funds see the **same published trade price** on screen."
        ],
        "everydayExample": "Just like traffic lights and speed limits keep busy roads fair for bicycles and trucks alike, market rules keep small and large investors on one rulebook.",
        "termNote": "Transparency means trade prices and company disclosures are available publicly rather than kept secret.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional portal quote: every participant sees the same public sample price.",
          "company": "ABC Technologies (Fictional)",
          "ticker": "ABCTECH",
          "price": "₹200.00",
          "change": "▲ +2.83% (Sample)",
          "secondaryLabel": "Market Status",
          "secondaryValue": "Regulated Rules Active"
        },
        "question": {
          "prompt": "Why do stock markets require companies to follow public reporting rules?",
          "options": [
            "So every public company earns the exact same annual profit yearly",
            "So stock prices remain protected from ever moving downward",
            "So all participants see verified data and transparent prices",
            "So beginners never need to review financial statements"
          ],
          "correctIndex": 2,
          "whyCorrect": "Public rules ensure honest disclosures and fair pricing, even though business performance and prices can still rise or fall.",
          "gentleCorrection": "Rules cannot stop prices from falling or force equal profits—they ensure transparency and fair dealing.",
          "memoryTip": "Memory trick: Fair rules protect the process, not a guaranteed profit."
        },
        "retryQuestion": {
          "prompt": "Who sees the published trade price of a listed stock?",
          "options": [
            "Only company founders after Friday market close",
            "No one, because trade prices stay private",
            "Only large funds buying over 1,000 shares",
            "Every market participant on the public feed"
          ],
          "correctIndex": 3,
          "whyCorrect": "One of the biggest strengths of a regulated market is that trade prices are public to everyone.",
          "gentleCorrection": "Public markets publish live trade prices openly rather than hiding them for insiders.",
          "memoryTip": "Memory trick: \"Public stock = public price.\""
        }
      },
      {
        "id": "l1-c3",
        "lessonId": "what-is-stock-market",
        "title": "Stock market vs. a savings account",
        "difficulty": "Building",
        "points": [
          "A **bank savings deposit** promises fixed interest with very low day-to-day fluctuation.",
          "In the **stock market**, returns are never guaranteed—share values can rise or fall every session.",
          "People study **time horizon** and **risk** before putting money into shares."
        ],
        "everydayExample": "Keeping ₹10,000 in a fixed deposit grows slowly at an agreed rate; holding ₹10,000 in fictional ABC Technologies shares could grow to ₹11,000 or drop to ₹9,000.",
        "termNote": "Volatility refers to how sharply a stock price swings up and down over a period.",
        "visual": {
          "kind": "diagram",
          "diagram": "ownership",
          "caption": "Fictional educational comparison: ownership carries both upside and downside."
        },
        "question": {
          "prompt": "How does buying shares differ from putting cash in a fixed bank deposit?",
          "options": [
            "Listed company shares guarantee double returns after twelve months",
            "Share prices fluctuate without guarantees, so losses can happen",
            "Stock market rules lock your invested funds until retirement",
            "Bank fixed deposits fluctuate in value every single second"
          ],
          "correctIndex": 1,
          "whyCorrect": "Shares reflect business ownership, meaning values move up and down and losses are possible.",
          "gentleCorrection": "Unlike fixed deposits, stock markets never promise fixed returns or protect against price drops.",
          "memoryTip": "Memory trick: Deposit = fixed promise; Shares = shared business risk."
        },
        "retryQuestion": {
          "prompt": "If a friend says a stock \"guarantees 20% profit,\" what should you remember?",
          "options": [
            "Famous household companies guarantee positive yearly returns",
            "Prices are guaranteed for at least thirty trading days",
            "No stock guarantees profit; market prices can rise or fall",
            "Only green candlestick patterns promise future profits"
          ],
          "correctIndex": 2,
          "whyCorrect": "No listed share carries guaranteed profits—recognizing that protects beginners from risky claims.",
          "gentleCorrection": "Even famous companies or green chart days can reverse; never trust guaranteed stock return claims.",
          "memoryTip": "Memory trick: \"Guaranteed stock profit\" is always a red flag."
        }
      }
    ]
  },
  {
    "id": "what-is-a-company",
    "number": 2,
    "title": "What is a company?",
    "summary": "How real businesses earn revenue, manage costs, and report profit.",
    "concepts": [
      {
        "id": "l2-c1",
        "lessonId": "what-is-a-company",
        "title": "A business entity with its own identity",
        "difficulty": "Easy",
        "points": [
          "A **company** is a legal organization formed to create goods or deliver services—like food, medicine, or software.",
          "It owns **assets** (machines, offices, software) and hires employees separately from its owners.",
          "Because it is a legal entity, a company can sign contracts and hold bank accounts in its own name."
        ],
        "everydayExample": "Think of a neighborhood bakery registered as a business: the bakery owns the ovens, pays bakers, and serves customers under its company name.",
        "termNote": "Assets are resources owned by a company that help it earn future revenue.",
        "visual": {
          "kind": "diagram",
          "diagram": "company",
          "caption": "A company combines inputs, teams, and assets to create products or services."
        },
        "question": {
          "prompt": "Which statement accurately describes a company?",
          "options": [
            "A trading smartphone application used solely for viewing charts",
            "A government tax registration form filed by salaried earners",
            "A daily market index number tracking fifty large stock tickers",
            "A separate legal business producing goods or services with assets"
          ],
          "correctIndex": 3,
          "whyCorrect": "A company is a real operating business with its own assets, customers, and legal existence.",
          "gentleCorrection": "A chart app or index just tracks companies—the company itself is the operating business.",
          "memoryTip": "Memory trick: Behind every stock ticker is a real business serving real customers."
        },
        "retryQuestion": {
          "prompt": "When you inspect a stock in TIAKI_LEARN, what sits behind the ticker symbol?",
          "options": [
            "A personal bank passbook tracking household savings",
            "A single morning headline published on financial TV",
            "A real business with products, employees, and finances",
            "Random price numbers generated continuously by a computer"
          ],
          "correctIndex": 2,
          "whyCorrect": "Every stock ticker represents a real underlying company whose operations drive long-term value.",
          "gentleCorrection": "Tickers are only short codes—the real thing you are studying is the underlying business.",
          "memoryTip": "Memory trick: \"Ticker = nickname; Company = the real business.\""
        }
      },
      {
        "id": "l2-c2",
        "lessonId": "what-is-a-company",
        "title": "Revenue, expenses, and net profit",
        "difficulty": "Easy",
        "points": [
          "**Revenue** (sales) is all the money a company collects from customers before paying bills.",
          "**Expenses** include salaries, raw materials, rent, interest on loans, and taxes.",
          "**Net profit** is what remains after subtracting all expenses from revenue—if expenses exceed revenue, the company has a **loss**."
        ],
        "everydayExample": "If a fictional juice shop sells ₹1,00,000 of drinks in a month and spends ₹82,000 on fruit, rent, and staff, its net profit is ₹18,000.",
        "termNote": "Margin is the percentage of sales kept as profit after paying costs.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional sample financials for Kaveri Consumer Foods.",
          "company": "Kaveri Consumer Foods (Fictional)",
          "ticker": "KAVFOOD",
          "price": "₹8,210 Cr",
          "change": "Annual Sample Revenue",
          "secondaryLabel": "Net Profit",
          "secondaryValue": "₹890 Cr"
        },
        "question": {
          "prompt": "If a company earns high revenue, does that automatically mean it is profitable?",
          "options": [
            "No—if expenses exceed revenue, the company still records a loss",
            "Only if the company lists under a six-letter stock ticker",
            "Yes—public companies are exempt from taxes and staff pay",
            "Yes—rising annual sales always guarantee positive net profit"
          ],
          "correctIndex": 0,
          "whyCorrect": "Revenue is only top-line sales; profit depends on keeping expenses below revenue.",
          "gentleCorrection": "A business with huge sales can still lose money if its costs and debt payments are even larger.",
          "memoryTip": "Memory trick: Revenue is what comes in; Profit is what stays after bills."
        },
        "retryQuestion": {
          "prompt": "What happens when a company’s total expenses exceed its total revenue?",
          "options": [
            "Total revenue converts directly into free cash",
            "The company reports a net financial loss",
            "The company automatically doubles its share price",
            "The stock exchange covers the remaining deficit"
          ],
          "correctIndex": 1,
          "whyCorrect": "Net profit = Revenue minus Expenses, so higher expenses than revenue produce a net loss.",
          "gentleCorrection": "No exchange covers business losses—if costs exceed sales, the result is a net loss.",
          "memoryTip": "Memory trick: \"Sales minus Costs = Bottom Line.\""
        }
      },
      {
        "id": "l2-c3",
        "lessonId": "what-is-a-company",
        "title": "Private vs. public companies",
        "difficulty": "Building",
        "points": [
          "A **private company** is owned by founders or select private investors; its shares do not trade on NSE or BSE.",
          "A **public listed company** has offered shares on a stock exchange so everyday citizens can buy or sell them.",
          "Listed companies must publish **quarterly financial updates** openly."
        ],
        "everydayExample": "A family-run restaurant chain is private—you cannot buy its shares on an app. Once a chain lists on an exchange, anyone with an account can buy or sell its shares.",
        "termNote": "Listed means a company’s shares have been approved to trade publicly on a stock exchange.",
        "visual": {
          "kind": "diagram",
          "diagram": "issue_shares",
          "caption": "Fictional view: going public opens share ownership to outside investors."
        },
        "question": {
          "prompt": "What makes a \"public listed company\" different from a private company?",
          "options": [
            "Its everyday customers receive all goods without paying fees",
            "Its shares trade on an exchange with public financial filings",
            "Its legal ownership stays permanently inside one founding family",
            "Its business operations never face rival industry peers"
          ],
          "correctIndex": 1,
          "whyCorrect": "Listing on a stock exchange lets public investors buy and sell shares under public reporting rules.",
          "gentleCorrection": "Private companies restrict ownership; public listed companies trade on exchanges and publish financial statements.",
          "memoryTip": "Memory trick: \"Public company = Publicly traded shares + Public reports.\""
        },
        "retryQuestion": {
          "prompt": "Can you buy shares of an unlisted local private shop on NSE or BSE?",
          "options": [
            "Yes—every local retail shop in India trades on NIFTY 50",
            "Yes—private firms trade publicly only after closing bell",
            "Only if you purchase their shares using a credit card",
            "No—only exchange-listed public companies trade publicly"
          ],
          "correctIndex": 3,
          "whyCorrect": "Only companies that complete exchange listing requirements trade on NSE or BSE.",
          "gentleCorrection": "Unlisted private businesses cannot be bought or sold through stock exchange apps.",
          "memoryTip": "Memory trick: No exchange listing = not tradable on the stock market."
        }
      }
    ]
  },
  {
    "id": "what-is-a-share",
    "number": 3,
    "title": "What is a share?",
    "summary": "Understanding equal ownership units and how company size works.",
    "concepts": [
      {
        "id": "l3-c1",
        "lessonId": "what-is-a-share",
        "title": "Equal pieces of ownership",
        "difficulty": "Easy",
        "points": [
          "A **share** (also called **stock** or **equity**) is one equal unit of ownership in a company.",
          "If a company’s ownership is split into 10,00,000 equal pieces, each piece is **1 share**.",
          "Every ordinary share in that class carries the **same ownership weight**."
        ],
        "everydayExample": "Imagine cutting a cake into 100 identical slices. Each slice represents 1 share (1% of the cake).",
        "termNote": "Equity simply means ownership value in a business.",
        "visual": {
          "kind": "diagram",
          "diagram": "share",
          "caption": "A whole company divided into equal parts—each piece is one share."
        },
        "question": {
          "prompt": "If a fictional company is split into 50,000 equal ownership units, what is one unit called?",
          "options": [
            "A loan interest bill",
            "A candlestick shadow",
            "One share of equity",
            "A brokerage fee slip"
          ],
          "correctIndex": 2,
          "whyCorrect": "Each equal unit of a company’s ownership capital is called a share.",
          "gentleCorrection": "Fees and wicks are market mechanics or chart parts—one unit of company ownership is called a share.",
          "memoryTip": "Memory trick: \"You SHARE ownership of the company—that is why it is called a SHARE.\""
        },
        "retryQuestion": {
          "prompt": "Which term means the same thing as owning company shares?",
          "options": [
            "Paying monthly rent fees",
            "Holding company equity",
            "Holding a business loan",
            "Closing a trading portal"
          ],
          "correctIndex": 1,
          "whyCorrect": "In finance, \"shares\", \"stocks\", and \"equity\" all refer to ownership units in a business.",
          "gentleCorrection": "Bank loans are debt (borrowing), whereas equity/shares represent ownership.",
          "memoryTip": "Memory trick: Shares = Stocks = Equity ownership."
        }
      },
      {
        "id": "l3-c2",
        "lessonId": "what-is-a-share",
        "title": "Share price alone does not show company size",
        "difficulty": "Building",
        "points": [
          "A share trading at **₹200** is not automatically \"smaller\" or \"cheaper\" than a share at **₹2,000**.",
          "Companies have **different total numbers of shares**.",
          "To know a company’s total market value, you multiply **Share Price × Total Shares**."
        ],
        "everydayExample": "Company A has 1,000 shares at ₹200 each (total value ₹2,00,000). Company B has 50 shares at ₹1,000 each (total value ₹50,000). Company A is larger even though one share costs less.",
        "termNote": "Outstanding shares means the total count of a company’s shares currently held by all investors.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional comparison: ABC Technologies price vs. total Market Capitalisation.",
          "company": "ABC Technologies (Fictional)",
          "ticker": "ABCTECH",
          "price": "₹200.00 / share",
          "change": "92 Cr total shares (Sample)",
          "secondaryLabel": "Market Cap",
          "secondaryValue": "₹18,400 Cr"
        },
        "question": {
          "prompt": "Company X trades at ₹100 per share (10 Cr shares). Company Y trades at ₹500 per share (1 Cr shares). Which has a higher total market value?",
          "options": [
            "Company X (₹1,000 Cr vs ₹500 Cr value)",
            "Company Y because ₹500 beats ₹100 per share",
            "Total company value cannot be estimated here",
            "Both are equal since both trade on the NSE"
          ],
          "correctIndex": 0,
          "whyCorrect": "Company X = ₹100 × 10 Cr = ₹1,000 Cr, which is double Company Y’s ₹500 × 1 Cr = ₹500 Cr.",
          "gentleCorrection": "Looking at per-share price alone is a classic beginner trap—always multiply Share Price × Total Shares.",
          "memoryTip": "Memory trick: \"Small pizza slice price ≠ small pizza.\" Check total value!"
        },
        "retryQuestion": {
          "prompt": "Why is a ₹150 stock NOT automatically \"cheaper\" in business value than a ₹1,500 stock?",
          "options": [
            "Higher-priced ₹1,500 stocks are protected from price drops",
            "The ₹150 firm may simply be split into far more total shares",
            "Stocks priced near ₹150 are always newly founded businesses",
            "Share prices exclude total outstanding share counts completely"
          ],
          "correctIndex": 1,
          "whyCorrect": "Dividing a pie into more slices lowers each slice’s price without shrinking the pie.",
          "gentleCorrection": "Total company value depends on both share price and total share count.",
          "memoryTip": "Memory trick: More slices = smaller price per slice, same cake."
        }
      },
      {
        "id": "l3-c3",
        "lessonId": "what-is-a-share",
        "title": "Market Capitalisation (Company Value)",
        "difficulty": "Applied",
        "points": [
          "**Market Capitalisation (Market Cap)** = Current Share Price × Total Number of Shares.",
          "Investors group companies into **Large-cap**, **Mid-cap**, and **Small-cap** based on Market Cap.",
          "Larger companies often fluctuate more steadily than tiny ones, though **every size still carries risk**."
        ],
        "everydayExample": "If fictional ABC Technologies has 92 crore shares at ₹200 each, its Market Cap is 92 × 200 = ₹18,400 crore.",
        "termNote": "Market Cap measures what the entire company would cost at the current market share price.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional Market Cap comparison inside a stock portal.",
          "company": "Meghna Pharma Labs (Fictional)",
          "ticker": "MEGHLAB",
          "price": "₹1,125.00",
          "change": "Sample Mid/Large Scale",
          "secondaryLabel": "Market Cap",
          "secondaryValue": "₹51,400 Cr"
        },
        "question": {
          "prompt": "How is Market Capitalisation calculated?",
          "options": [
            "Opening Price ÷ Twenty Candles",
            "Total Company Debt + Staff Count",
            "Current Share Price × Total Shares",
            "Session High Price − Session Low Price"
          ],
          "correctIndex": 2,
          "whyCorrect": "Multiplying share price by total shares gives the market’s total valuation of the company.",
          "gentleCorrection": "High minus low shows daily range, not company size—Market Cap multiplies Share Price by Total Shares.",
          "memoryTip": "Memory trick: \"Market Cap = Price × All Shares.\""
        },
        "retryQuestion": {
          "prompt": "If a fictional company’s share price rises 10% while its total share count stays the same, what happens to Market Cap?",
          "options": [
            "Market Cap also rises by 10%",
            "Market Cap stays permanently fixed",
            "Market Cap converts into bank debt",
            "Market Cap falls by 10% instead"
          ],
          "correctIndex": 0,
          "whyCorrect": "Since Market Cap = Price × Shares, a 10% rise in share price increases Market Cap by 10%.",
          "gentleCorrection": "Remember the formula Market Cap = Share Price × Total Shares: when price moves, Market Cap moves proportionally.",
          "memoryTip": "Memory trick: Price moves up → Market Cap scales right along with it."
        }
      }
    ]
  },
  {
    "id": "owning-one-share",
    "number": 4,
    "title": "What does owning one share mean?",
    "summary": "Rights, potential rewards, and real risks of being a shareholder.",
    "concepts": [
      {
        "id": "l4-c1",
        "lessonId": "owning-one-share",
        "title": "Becoming a partial owner (shareholder)",
        "difficulty": "Easy",
        "points": [
          "Owning even **1 share** makes you a legal **shareholder** (part-owner) of that company.",
          "You do not manage daily office work, but you receive **annual reports** and voting rights on key resolutions.",
          "Your ownership percentage depends on how many shares you own out of the total."
        ],
        "everydayExample": "If you own 10 shares out of 1,000 in a fictional local café chain, you own 1% of it—professional managers run daily coffee making while you share in financial results.",
        "termNote": "Shareholder simply means any person or institution that owns at least one share.",
        "visual": {
          "kind": "diagram",
          "diagram": "ownership",
          "caption": "Shareholders own a slice of outcomes—both potential gains and potential losses."
        },
        "question": {
          "prompt": "What does owning 1 share of a company make you?",
          "options": [
            "A partial owner holding a proportional stake in the business",
            "A commercial lender guaranteed fixed monthly interest pay",
            "A salaried employee working on the company’s monthly payroll",
            "The company’s daily operations manager inside the main office"
          ],
          "correctIndex": 0,
          "whyCorrect": "Even a single share represents real legal partial ownership in the company.",
          "gentleCorrection": "Shareholders are owners, not employees or guaranteed bank lenders—though management handles day-to-day work.",
          "memoryTip": "Memory trick: \"Share-holder = Owner of a share.\""
        },
        "retryQuestion": {
          "prompt": "If you own shares in a listed tech company, do you have to write its software yourself?",
          "options": [
            "Only during sessions when NIFTY 50 moves sharply",
            "Yes—every equity shareholder works forty hours each week",
            "Yes—unless you submit a conditional limit order",
            "No—professional managers and staff run daily work"
          ],
          "correctIndex": 3,
          "whyCorrect": "Shareholders provide capital and share financial outcomes, while the company’s team runs operations.",
          "gentleCorrection": "Investors do not perform daily company jobs—management runs the business on shareholders’ behalf.",
          "memoryTip": "Memory trick: Owners own; employees operate."
        }
      },
      {
        "id": "l4-c2",
        "lessonId": "owning-one-share",
        "title": "Two ways shareholders can earn returns",
        "difficulty": "Building",
        "points": [
          "First, **capital appreciation**: if the share price rises above your purchase price and you sell, you realize a gain.",
          "Second, **dividends**: some profitable companies share a portion of profits directly with shareholders as cash.",
          "Neither price gains nor dividends are guaranteed—companies can cut dividends or prices can drop."
        ],
        "everydayExample": "Suppose you bought fictional ABC Technologies at ₹200. If it pays a ₹4 dividend per share and rises to ₹215, your return comes from both cash paid and price increase.",
        "termNote": "Dividend is a portion of company profit distributed optionally to shareholders.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional example showing price change plus possible dividend return.",
          "company": "ABC Technologies (Fictional)",
          "ticker": "ABCTECH",
          "price": "₹200.00",
          "change": "Sample Entry Price",
          "secondaryLabel": "Return Sources",
          "secondaryValue": "Price Move + Dividends"
        },
        "question": {
          "prompt": "What are the two main ways a shareholder can potentially make money from owning shares?",
          "options": [
            "Fixed monthly exchange stipends and tax rebates",
            "Guaranteed weekly bonus payouts from regulators",
            "Share price appreciation and company dividends",
            "Rising volume bars and smooth moving averages"
          ],
          "correctIndex": 2,
          "whyCorrect": "Shareholders gain when shares increase in value or when the company distributes profits via dividends.",
          "gentleCorrection": "Exchanges and chart tools do not pay investors—returns come from share price gains or dividends.",
          "memoryTip": "Memory trick: \"Two P’s of share returns: Price growth & Profit payouts (dividends).\""
        },
        "retryQuestion": {
          "prompt": "Must every profitable company pay a cash dividend every year?",
          "options": [
            "No—many firms reinvest earnings instead of paying cash",
            "Only listed firms showing red candles distribute dividends",
            "Yes—at least half of the stock price every quarter",
            "Yes—every public stock pays monthly cash dividends"
          ],
          "correctIndex": 0,
          "whyCorrect": "Growing companies often keep profits to build factories or software rather than paying dividends.",
          "gentleCorrection": "Dividends are optional decisions made by a company’s board, not automatic legal guarantees.",
          "memoryTip": "Memory trick: Reinvest to grow OR pay out as dividend—it is the company’s choice."
        }
      },
      {
        "id": "l4-c3",
        "lessonId": "owning-one-share",
        "title": "Understanding downside risk honestly",
        "difficulty": "Building",
        "points": [
          "If a company’s profits shrink or investors turn cautious, its **share price can fall below what you paid**.",
          "Losses are a normal possibility in stock markets—never risk money needed for urgent living bills.",
          "**Position sizing** (not putting all virtual or real capital into one stock) helps control how much one drop hurts."
        ],
        "everydayExample": "In TIAKI_LEARN, risking ₹2,000 out of ₹1,00,000 on 10 fictional shares means a 10% drop costs ₹200 (0.2% of portfolio), not your entire balance.",
        "termNote": "Drawdown is the drop in value from a portfolio’s peak to a lower point.",
        "visual": {
          "kind": "diagram",
          "diagram": "price_change",
          "caption": "Fictional risk lesson: prices can move downward when sellers outnumber buyers."
        },
        "question": {
          "prompt": "Why is position sizing important when buying shares?",
          "options": [
            "So investors can skip studying company financials",
            "So a drop in one stock does not wipe out your portfolio",
            "Because smaller trade sizes guarantee profitable exits",
            "Because stock exchanges ban holding more than ten shares"
          ],
          "correctIndex": 1,
          "whyCorrect": "Limiting how much capital goes into any single company keeps unexpected losses manageable.",
          "gentleCorrection": "Sizing cannot prevent a trade from losing, but it stops one bad outcome from ruining the whole account.",
          "memoryTip": "Memory trick: \"Never put every rupee in one basket.\""
        },
        "retryQuestion": {
          "prompt": "You buy 10 fictional shares at ₹200 (₹2,000) and the price drops to ₹180. What happened?",
          "options": [
            "Trading pauses automatically until ₹200 returns",
            "Your registered stockbroker automatically refunds the ₹200 dip",
            "Your shares show a ₹200 unrealized loss as prices move",
            "Your total share count drops down from ten to nine"
          ],
          "correctIndex": 2,
          "whyCorrect": "You still own all 10 shares, each now valued at ₹180 (₹1,800 total), reflecting a ₹200 unrealized drop.",
          "gentleCorrection": "Share count stays at 10, and nobody refunds price drops—the market value fluctuates with price.",
          "memoryTip": "Memory trick: Same 10 shares, lower price tag = unrealized loss."
        }
      }
    ]
  },
  {
    "id": "why-companies-issue-shares",
    "number": 5,
    "title": "Why do companies issue shares?",
    "summary": "How companies raise growth funds without relying solely on bank loans.",
    "concepts": [
      {
        "id": "l5-c1",
        "lessonId": "why-companies-issue-shares",
        "title": "Raising money for long-term growth",
        "difficulty": "Easy",
        "points": [
          "Growing businesses need large amounts of money to build **factories**, hire **engineers**, or develop **new technology**.",
          "By issuing new shares to investors, a company raises **equity capital** in exchange for partial ownership.",
          "Strong companies use that capital to expand future earning power."
        ],
        "everydayExample": "A fictional solar-energy startup wants ₹500 crore to build solar parks. Issuing shares invites public investors to fund the build in exchange for ownership stakes.",
        "termNote": "Capital means money invested to build or grow a business.",
        "visual": {
          "kind": "diagram",
          "diagram": "issue_shares",
          "caption": "Companies issue shares to investors to fund long-term expansion."
        },
        "question": {
          "prompt": "What is the main reason companies issue new shares to the public?",
          "options": [
            "To avoid publishing quarterly financial performance reports",
            "To lock the company’s share price at ₹100 forever",
            "To hand over existing office buildings at no charge",
            "To raise long-term capital for growth and expansion"
          ],
          "correctIndex": 3,
          "whyCorrect": "Issuing shares gives a company expansion money without taking on monthly loan repayments.",
          "gentleCorrection": "Going public actually increases reporting rules—the goal is raising capital to grow the business.",
          "memoryTip": "Memory trick: \"Issue shares = Raise growth money.\""
        },
        "retryQuestion": {
          "prompt": "What does a company give investors in exchange for capital when issuing shares?",
          "options": [
            "A complimentary lifetime product discount",
            "Direct access to exchange server rooms",
            "Partial ownership shares in the business",
            "A guaranteed 15% annual interest bond"
          ],
          "correctIndex": 2,
          "whyCorrect": "Investors contribute funds and receive ownership shares in return.",
          "gentleCorrection": "Shares represent ownership, not guaranteed interest coupons or product giveaways.",
          "memoryTip": "Memory trick: Cash in to company ↔ Shares out to investors."
        }
      },
      {
        "id": "l5-c2",
        "lessonId": "why-companies-issue-shares",
        "title": "Issuing shares (equity) vs. bank loans (debt)",
        "difficulty": "Building",
        "points": [
          "A **bank loan (debt)** must be repaid on strict dates with fixed **interest**, even during a slow year.",
          "**Equity capital (shares)** does not require mandatory monthly loan repayments.",
          "However, issuing shares means founders share ownership and future profits with new shareholders."
        ],
        "everydayExample": "If fictional Surya Grid Energy borrows heavily from banks, high interest bills arrive every month. Raising equity gives breathing room, though founders own a smaller percentage.",
        "termNote": "Debt is borrowed money that must be repaid with interest; Equity is ownership capital.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional fundamental check: comparing Debt against Cash Flow.",
          "company": "Surya Grid Energy (Fictional)",
          "ticker": "SURYAGRD",
          "price": "₹4,820 Cr",
          "change": "Sample Total Debt",
          "secondaryLabel": "Cash Flow",
          "secondaryValue": "₹740 Cr / yr"
        },
        "question": {
          "prompt": "Why might a growing company prefer issuing shares instead of taking a huge bank loan?",
          "options": [
            "Equity avoids fixed monthly loan interest in slow years",
            "Selling public shares hides revenue from competitors",
            "Issued equity shares never appear in financial records",
            "Listed public companies are barred from taking bank loans"
          ],
          "correctIndex": 0,
          "whyCorrect": "Avoiding heavy fixed loan interest reduces bankruptcy risk when sales slow down.",
          "gentleCorrection": "Companies use both loans and equity, but equity removes mandatory fixed interest bills.",
          "memoryTip": "Memory trick: Debt demands fixed payments; Equity shares the ride."
        },
        "retryQuestion": {
          "prompt": "What is the trade-off for a founder when a company issues new shares to raise money?",
          "options": [
            "The company must close all corporate bank accounts",
            "Founders share ownership percentage and future earnings",
            "The company must pay double income tax rates yearly",
            "Founders lose legal rights to sell company goods and services"
          ],
          "correctIndex": 1,
          "whyCorrect": "Issuing more slices means each existing owner holds a smaller percentage of the total company.",
          "gentleCorrection": "The trade-off of raising equity is diluting (sharing) ownership percentage with new investors.",
          "memoryTip": "Memory trick: No loan interest, but you share the ownership pie."
        }
      },
      {
        "id": "l5-c3",
        "lessonId": "why-companies-issue-shares",
        "title": "Primary market (IPO) vs. Secondary market",
        "difficulty": "Applied",
        "points": [
          "In an **IPO (Initial Public Offering)**—the **primary market**—a company sells new shares directly to investors for the first time.",
          "Once listed, daily buying and selling between investors happens in the **secondary market** (NSE/BSE).",
          "In secondary trades, money passes from buyer to seller, not directly to the company’s bank."
        ],
        "everydayExample": "Buying a new car from the factory showroom is like the primary market (IPO). Trading a car later with another driver is like the secondary stock market.",
        "termNote": "IPO stands for Initial Public Offering—the first time a private company sells shares to the public.",
        "visual": {
          "kind": "diagram",
          "diagram": "stock_market",
          "caption": "Once listed after an IPO, investors trade existing shares with each other on the market."
        },
        "question": {
          "prompt": "When you buy 10 shares of an already-listed company on an exchange, who receives your money?",
          "options": [
            "The investor selling those shares in the secondary market",
            "The market regulator collecting a trading surcharge",
            "Always the company’s founding chief executive officer personally",
            "Nobody—the purchase amount simply exits circulation"
          ],
          "correctIndex": 0,
          "whyCorrect": "After an IPO, daily exchange trades happen between buyers and sellers in the secondary market.",
          "gentleCorrection": "The company receives cash during its IPO (primary issue); afterward, buyers pay the sellers on the exchange.",
          "memoryTip": "Memory trick: \"IPO = Company sells to public; Daily Exchange = Investor trades with Investor.\""
        },
        "retryQuestion": {
          "prompt": "What does IPO stand for?",
          "options": [
            "Index Portfolio Output—a morning news summary",
            "Initial Public Offering—first public sale of shares",
            "Instant Profit Order—a guaranteed daily trading shortcut",
            "Internal Price Option—a discounted broker quote"
          ],
          "correctIndex": 1,
          "whyCorrect": "An IPO is a company’s initial public share sale to list on a stock exchange.",
          "gentleCorrection": "IPO stands for Initial Public Offering—it has nothing to do with instant profits.",
          "memoryTip": "Memory trick: Initial (first) + Public (everyone) + Offering (shares offered)."
        }
      }
    ]
  },
  {
    "id": "what-is-nse-bse",
    "number": 6,
    "title": "What is NSE and BSE?",
    "summary": "India’s two main regulated exchanges and how oversight works.",
    "concepts": [
      {
        "id": "l6-c1",
        "lessonId": "what-is-nse-bse",
        "title": "India’s two major stock exchanges",
        "difficulty": "Easy",
        "points": [
          "**NSE (National Stock Exchange)** and **BSE (Bombay Stock Exchange)** are India’s two principal stock exchanges.",
          "Founded in 1875, **BSE** is Asia’s oldest stock exchange; **NSE** launched in the 1990s with nationwide electronic trading.",
          "Both operate electronically across India so traders in any city get equal access."
        ],
        "everydayExample": "Think of two major regulated airport terminals in the same country—both follow strict safety rules and help travelers reach destinations transparently.",
        "termNote": "Listed Exchange is the marketplace name (such as NSE or BSE) shown next to a stock’s ticker.",
        "visual": {
          "kind": "diagram",
          "diagram": "nse_bse",
          "caption": "NSE and BSE are India’s two major stock exchanges regulated by SEBI."
        },
        "question": {
          "prompt": "What are NSE and BSE in India?",
          "options": [
            "Two software firms manufacturing mobile phones",
            "Two types of online mutual fund passwords",
            "India’s two main regulated stock exchanges",
            "Two commercial retail savings bank chains"
          ],
          "correctIndex": 2,
          "whyCorrect": "NSE (National Stock Exchange) and BSE (Bombay Stock Exchange) are India’s main stock exchanges.",
          "gentleCorrection": "NSE and BSE are stock exchanges (marketplaces for shares), not commercial banks or gadget companies.",
          "memoryTip": "Memory trick: \"NSE = National, BSE = Bombay—India’s twin stock exchanges.\""
        },
        "retryQuestion": {
          "prompt": "Which exchange is Asia’s oldest stock exchange, founded in 1875?",
          "options": [
            "BSE (Bombay Stock Exchange)",
            "NASDAQ US Tech Exchange",
            "A private broker mobile app",
            "London Metal Commodity Exchange"
          ],
          "correctIndex": 0,
          "whyCorrect": "BSE has operated since 1875 and today runs high-speed electronic trading alongside NSE.",
          "gentleCorrection": "BSE (Bombay Stock Exchange) is Asia’s oldest exchange, operating since 1875.",
          "memoryTip": "Memory trick: \"B\" in BSE = Bombay, oldest in Asia (1875)."
        }
      },
      {
        "id": "l6-c2",
        "lessonId": "what-is-nse-bse",
        "title": "Dual listing: trading the same company on both",
        "difficulty": "Building",
        "points": [
          "Thousands of Indian companies are listed on **both NSE and BSE** at the same time.",
          "Prices on NSE and BSE stay nearly identical because traders quickly spot any tiny price difference.",
          "Your **Demat account** holds your shares cleanly regardless of whether you bought on NSE or BSE."
        ],
        "everydayExample": "If the exact same book sells on two big online storefronts at the same moment, competitive sellers keep both prices almost identical.",
        "termNote": "Dual listing means one company’s shares trade simultaneously on two exchanges.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional quote showing exchange selector between NSE and BSE.",
          "company": "NavBharat Mobility (Fictional)",
          "ticker": "NAVMOB",
          "price": "₹842.50",
          "change": "NSE & BSE Listed (Sample)",
          "secondaryLabel": "Primary Feed",
          "secondaryValue": "NSE · Electronic"
        },
        "question": {
          "prompt": "If a company is listed on both NSE and BSE, do you own two different companies when buying on NSE vs. BSE?",
          "options": [
            "No—it is the same company share stored in your Demat",
            "Yes—shares bought on BSE never qualify for dividends",
            "No—but shares bought on NSE cannot be sold later",
            "Yes—NSE shares belong to an unrelated financial software firm"
          ],
          "correctIndex": 0,
          "whyCorrect": "Both exchanges trade shares of the exact same company, and they sit together in your Demat account.",
          "gentleCorrection": "NSE and BSE are just two marketplaces for the same company—your ownership rights are identical.",
          "memoryTip": "Memory trick: Same company, two store windows."
        },
        "retryQuestion": {
          "prompt": "Why do prices of a dual-listed stock stay very close on both NSE and BSE?",
          "options": [
            "Because exchange servers simply repeat prior closes",
            "Active traders quickly balance tiny price gaps across both",
            "Because one major Indian exchange closes on most weekdays",
            "Because regulators set one fixed rupee price daily"
          ],
          "correctIndex": 1,
          "whyCorrect": "If one exchange were briefly cheaper, buyers would buy there and sell on the higher one, keeping prices aligned.",
          "gentleCorrection": "Market competition keeps prices tightly aligned across both exchanges during trading hours.",
          "memoryTip": "Memory trick: Competition keeps twin market prices in sync."
        }
      },
      {
        "id": "l6-c3",
        "lessonId": "what-is-nse-bse",
        "title": "SEBI’s role in market protection",
        "difficulty": "Applied",
        "points": [
          "**SEBI (Securities and Exchange Board of India)** is India’s official stock market regulator.",
          "SEBI enforces fair rules on exchanges, stockbrokers, and listed companies to discourage **fraud** and **insider manipulation**.",
          "SEBI protects market fairness, but **cannot insure investors against normal market losses**."
        ],
        "everydayExample": "Think of a sports federation: referees penalize cheating and enforce fair play rules, though a team can still lose a fair match.",
        "termNote": "Regulator is an independent government-backed authority that enforces financial market rules.",
        "visual": {
          "kind": "diagram",
          "diagram": "nse_bse",
          "caption": "SEBI oversees both NSE and BSE to maintain fair, transparent market rules."
        },
        "question": {
          "prompt": "What does SEBI do—and what can it NOT do?",
          "options": [
            "SEBI enforces fair rules, not protection from price drops",
            "SEBI directly selects which stocks rise each trading morning",
            "SEBI sends direct dividend checks to all Demat users",
            "SEBI guarantees positive returns for new investors"
          ],
          "correctIndex": 0,
          "whyCorrect": "SEBI keeps the marketplace fair and regulated, while investment gains or losses remain market-driven.",
          "gentleCorrection": "No regulator guarantees profits—SEBI ensures transparent rules and cracks down on cheating.",
          "memoryTip": "Memory trick: \"SEBI is the referee, not the scorekeeper promising wins.\""
        },
        "retryQuestion": {
          "prompt": "Which organization regulates stock exchanges and stockbrokers in India?",
          "options": [
            "Retail grocery chains",
            "SEBI (market regulator)",
            "Local municipal offices",
            "National weather bureaus"
          ],
          "correctIndex": 1,
          "whyCorrect": "SEBI (Securities and Exchange Board of India) regulates Indian securities markets, exchanges, and brokers.",
          "gentleCorrection": "In India, SEBI is the dedicated securities regulator overseeing NSE, BSE, and registered brokers.",
          "memoryTip": "Memory trick: S-E-B-I = Securities & Exchange Board of India."
        }
      }
    ]
  },
  {
    "id": "what-is-stock-exchange",
    "number": 7,
    "title": "What is a stock exchange?",
    "summary": "How order matching, bid/ask quotes, and trade settlement work.",
    "concepts": [
      {
        "id": "l7-c1",
        "lessonId": "what-is-stock-exchange",
        "title": "The electronic order-matching engine",
        "difficulty": "Easy",
        "points": [
          "A **stock exchange** is the central electronic platform that matches **buy orders** with **sell orders**.",
          "Matching follows **Price-Time Priority**: better prices match first, and ties go to whoever placed the order earlier.",
          "Modern exchanges process thousands of order matches per second fairly."
        ],
        "everydayExample": "Imagine an automated scoreboard: Buyer A offers ₹200 and Seller B asks ₹200—the exchange pairs them instantly and logs a completed trade at ₹200.",
        "termNote": "Order Matching means pairing a willing buyer with a willing seller at an agreed price.",
        "visual": {
          "kind": "diagram",
          "diagram": "exchange",
          "caption": "Fictional order match: Buyer at ₹200 + Seller at ₹200 = Trade executed."
        },
        "question": {
          "prompt": "What happens inside a stock exchange when a buyer and seller agree on the same price?",
          "options": [
            "The exchange asks both traders to mail signed checks",
            "The exchange waits thirty full days to pick a random trade",
            "The exchange’s matching engine pairs both orders at ₹300",
            "The company prints brand-new shares for every order"
          ],
          "correctIndex": 2,
          "whyCorrect": "The exchange automatically matches compatible buy and sell orders electronically in real time.",
          "gentleCorrection": "Existing shares simply transfer between buyer and seller electronically through the matching engine.",
          "memoryTip": "Memory trick: \"Exchange = Electronic Matchmaker.\""
        },
        "retryQuestion": {
          "prompt": "If two buyers both offer ₹200 for the same stock, who usually gets matched first?",
          "options": [
            "The trader using the newest high-speed smartphone hardware model",
            "Both matching buy orders get canceled automatically",
            "The trader who enters the chief executive’s full name",
            "The buyer whose order arrived earlier (Price-Time Priority)"
          ],
          "correctIndex": 3,
          "whyCorrect": "Price-Time Priority rewards the best price first and breaks ties by earliest arrival time.",
          "gentleCorrection": "When prices tie, exchanges use a fair first-come, first-served queue.",
          "memoryTip": "Memory trick: \"Best price wins; earliest time breaks ties.\""
        }
      },
      {
        "id": "l7-c2",
        "lessonId": "what-is-stock-exchange",
        "title": "Bid, Ask, and Last Traded Price (LTP)",
        "difficulty": "Building",
        "points": [
          "The **Bid price** is the highest price a buyer is currently offering to pay.",
          "The **Ask (Offer) price** is the lowest price a seller is currently willing to accept.",
          "The **Last Traded Price (LTP)** is the price of the most recent completed trade."
        ],
        "everydayExample": "At a fictional auction for ABC Technologies, buyers offer ₹199.80 (Bid) while sellers ask ₹200.00 (Ask). If a buyer accepts ₹200.00, LTP becomes ₹200.00.",
        "termNote": "Spread is the small gap between the highest Bid price and the lowest Ask price.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional sample quote showing Bid, Ask, and Last Traded Price.",
          "company": "ABC Technologies (Fictional)",
          "ticker": "ABCTECH",
          "price": "LTP ₹200.00",
          "change": "Bid ₹199.80 · Ask ₹200.00",
          "secondaryLabel": "Spread",
          "secondaryValue": "₹0.20 (Sample)"
        },
        "question": {
          "prompt": "In a stock quote, what is the \"Bid\" price?",
          "options": [
            "Total annual net profit reported by the firm today",
            "Highest price a buyer currently offers to pay",
            "Account setup fee charged by a stockbroker",
            "Lowest share price recorded over 52 weeks"
          ],
          "correctIndex": 1,
          "whyCorrect": "Buyers place Bids (what they offer to pay), while sellers place Asks (what they want to receive).",
          "gentleCorrection": "Remember: Buyers Bid; Sellers Ask.",
          "memoryTip": "Memory trick: \"Buyers Bid (both start with B); Sellers Ask.\""
        },
        "retryQuestion": {
          "prompt": "What does LTP stand for on a stock market portal?",
          "options": [
            "Limited Tax Percentage—fee deducted on orders",
            "Lowest Target Profit—minimum daily gain set by brokers",
            "Last Traded Price—price of the latest completed trade",
            "Long-Term Prediction—forecast for next quarter"
          ],
          "correctIndex": 2,
          "whyCorrect": "LTP always reports the most recent matched trade price—never a prediction.",
          "gentleCorrection": "LTP stands for Last Traded Price, showing what the last trade actually executed at.",
          "memoryTip": "Memory trick: L-T-P = Last Trade Price."
        }
      },
      {
        "id": "l7-c3",
        "lessonId": "what-is-stock-exchange",
        "title": "Clearing & settlement after a trade",
        "difficulty": "Applied",
        "points": [
          "Matching an order is step one; **settlement** is the official delivery of shares to the buyer and cash to the seller.",
          "India uses **T+1 settlement** for most equities—meaning shares and funds settle by the next business day after trade day (**T**).",
          "A **clearing corporation** guarantees both sides honor the trade so nobody walks away unpaid."
        ],
        "everydayExample": "If you buy 10 fictional shares on Monday (Day T), your order executes right away and official clearing completes cleanly by Tuesday (T+1).",
        "termNote": "T+1 Settlement means Trade Day plus one business day for final delivery of shares and money.",
        "visual": {
          "kind": "diagram",
          "diagram": "exchange",
          "caption": "Trade execution happens in milliseconds; clearing ensures safe settlement."
        },
        "question": {
          "prompt": "What does \"T+1 settlement\" mean in the Indian stock market?",
          "options": [
            "Every purchased stock must be held strictly for one full year",
            "Only one buyer may purchase each stock per session",
            "Stock prices automatically rise by ₹1 the next day",
            "Cash and share settlement finishes one business day later"
          ],
          "correctIndex": 3,
          "whyCorrect": "\"T\" stands for Trade day, and \"+1\" means final clearing of shares/cash finishes the next business day.",
          "gentleCorrection": "T+1 is about settlement timing (Trade day + 1 business day), not holding restrictions or price changes.",
          "memoryTip": "Memory trick: \"T = Today’s trade; +1 = settles next business day.\""
        },
        "retryQuestion": {
          "prompt": "Why do exchanges use a clearing corporation behind the scenes?",
          "options": [
            "To replace personal online banking login passwords",
            "To ensure buyers get shares and sellers receive cash safely",
            "To publish fictional news headlines after closing",
            "To push declining equity share prices back toward recent highs"
          ],
          "correctIndex": 1,
          "whyCorrect": "The clearing corporation eliminates counterparty worry so traders do not have to trust strangers personally.",
          "gentleCorrection": "Clearing ensures reliable delivery of cash and shares between verified accounts.",
          "memoryTip": "Memory trick: \"Clearing clears away settlement risk.\""
        }
      }
    ]
  },
  {
    "id": "what-is-stockbroker",
    "number": 8,
    "title": "What is a stockbroker?",
    "summary": "How licensed intermediaries connect everyday investors to exchanges.",
    "concepts": [
      {
        "id": "l8-c1",
        "lessonId": "what-is-stockbroker",
        "title": "Why individuals use a licensed broker",
        "difficulty": "Easy",
        "points": [
          "Ordinary investors cannot plug directly into NSE or BSE servers on their own.",
          "A **stockbroker** is a SEBI-registered intermediary that routes your **Buy** and **Sell** orders to the exchange.",
          "Brokers may charge a small **brokerage fee** plus statutory taxes when real trades execute."
        ],
        "everydayExample": "Just as passengers book flights through a licensed airline portal rather than walking onto an airport control tower, investors place orders through a licensed stockbroker.",
        "termNote": "Brokerage is the service fee a broker charges for executing real buy or sell orders.",
        "visual": {
          "kind": "diagram",
          "diagram": "broker",
          "caption": "Investor → Licensed Stockbroker → NSE / BSE Exchange."
        },
        "question": {
          "prompt": "Why do individual investors need a stockbroker to trade on NSE or BSE?",
          "options": [
            "Because brokers print new share certificates inside offices",
            "Only registered brokers hold exchange access to route orders",
            "Because registered stockbrokers personally own every listed company",
            "Because brokers guarantee zero losses on stock trades"
          ],
          "correctIndex": 1,
          "whyCorrect": "Registered stockbrokers hold exchange memberships and verify identities before forwarding orders.",
          "gentleCorrection": "Brokers do not own the companies or guarantee gains—they provide regulated access to the exchange.",
          "memoryTip": "Memory trick: \"Broker = Your licensed bridge to the exchange.\""
        },
        "retryQuestion": {
          "prompt": "Does TIAKI_LEARN connect to a real stockbroker?",
          "options": [
            "Yes—every trade button sends real cash to the NSE",
            "Only whenever the market status indicator shows Closed",
            "Yes—real orders activate only inside Step 3 practice",
            "No—TIAKI_LEARN is strictly a virtual-money simulator"
          ],
          "correctIndex": 3,
          "whyCorrect": "TIAKI_LEARN never connects to a real broker or uses real money; it is 100% educational simulation.",
          "gentleCorrection": "All demos and practice modes inside TIAKI_LEARN use virtual currency only.",
          "memoryTip": "Memory trick: TIAKI_LEARN = Safe sandbox, never a real broker."
        }
      },
      {
        "id": "l8-c2",
        "lessonId": "what-is-stockbroker",
        "title": "What a real brokerage portal displays",
        "difficulty": "Building",
        "points": [
          "A brokerage portal displays **watchlists**, **live quotes**, **candlestick charts**, and **order windows**.",
          "It also shows your **Holdings**, **Available Cash**, and **Profit & Loss (P&L)**.",
          "Notice how Part 2 of TIAKI_LEARN mirrors these sections using **fictional educational data**."
        ],
        "everydayExample": "Opening a stock portal feels like checking a flight dashboard: you see departures (watchlist), route charts (candlesticks), and your booked tickets (holdings).",
        "termNote": "Watchlist is a custom list of stocks you want to monitor closely.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional portal preview: watchlists, charts, and order screens sit in one dashboard.",
          "company": "Indus Cloud Systems (Fictional)",
          "ticker": "INDCLD",
          "price": "₹476.80",
          "change": "▲ +2.96% (Sample)",
          "secondaryLabel": "Portal Sections",
          "secondaryValue": "Watchlist · Chart · Orders"
        },
        "question": {
          "prompt": "Which set of tools is typically built into a stockbroker portal?",
          "options": [
            "Guaranteed price-prediction alerts for tomorrow morning",
            "Arcade mini-games and restaurant delivery menus",
            "Instant home mortgage and personal loan approvals",
            "Watchlists, charts, order tickets, and holdings views"
          ],
          "correctIndex": 3,
          "whyCorrect": "Brokerage portals group market data, charts, order entry, and holdings tracking in one workspace.",
          "gentleCorrection": "Real portals give tools for tracking and ordering—never guaranteed price predictions.",
          "memoryTip": "Memory trick: \"Watch → Analyze → Order → Track Holdings.\""
        },
        "retryQuestion": {
          "prompt": "What is the purpose of a Watchlist inside a stock portal?",
          "options": [
            "To track companies you are studying before buying",
            "To hide negative quarterly earnings from charts",
            "To trigger automatic purchases every morning open",
            "To push a company’s share price higher by watching"
          ],
          "correctIndex": 0,
          "whyCorrect": "A watchlist helps learners and investors observe price action and company updates before deciding anything.",
          "gentleCorrection": "Adding a stock to a watchlist never buys it—it simply keeps it easy to study.",
          "memoryTip": "Memory trick: \"Watchlist = Study list, not a shopping commitment.\""
        }
      },
      {
        "id": "l8-c3",
        "lessonId": "what-is-stockbroker",
        "title": "Checking SEBI registration & avoiding fake tips",
        "difficulty": "Applied",
        "points": [
          "Before trusting any real-world brokerage platform, investors verify its **SEBI registration number**.",
          "Be cautious of strangers on social apps promising **\"sure-shot stock tips\"** or asking you to send cash to personal accounts.",
          "Good investing comes from **learning how to analyze**, not blindly following tips."
        ],
        "everydayExample": "Just as you verify an official bank branch before depositing savings, real investors verify SEBI registration before opening a real brokerage account.",
        "termNote": "Unregistered Tipster means someone offering unauthorized stock advice or fake profit schemes.",
        "visual": {
          "kind": "diagram",
          "diagram": "broker",
          "caption": "Only licensed, SEBI-registered brokers are authorized to route real orders."
        },
        "question": {
          "prompt": "What is the safest response if an unknown group promises \"guaranteed daily stock profits\"?",
          "options": [
            "Transfer half of your personal bank savings immediately",
            "Skip reading company balance sheets and disclosures",
            "Borrow money so you can place larger equity trades",
            "Avoid it—markets have risk and never guarantee profits"
          ],
          "correctIndex": 3,
          "whyCorrect": "Because stock prices are uncertain, guaranteed-profit schemes are a major warning sign of scams.",
          "gentleCorrection": "Never send money based on \"guaranteed profit\" claims—always prioritize verified education and safety.",
          "memoryTip": "Memory trick: \"Verify registration, reject guarantees.\""
        },
        "retryQuestion": {
          "prompt": "How should a beginner learn to make stock decisions responsibly?",
          "options": [
            "Copy anonymous chatroom stock tips without researching",
            "Purchase whichever ticker gained the most yesterday",
            "Study fundamentals, charts, and risks instead of hot tips",
            "Ignore financial terms and focus only on green logos"
          ],
          "correctIndex": 2,
          "whyCorrect": "Independent analysis of businesses, charts, and risks builds lasting decision skill.",
          "gentleCorrection": "Blindly copying tips or yesterday’s winners skips the risks—analysis is the foundation.",
          "memoryTip": "Memory trick: \"Analyze reasons, don’t chase tips.\""
        }
      }
    ]
  },
  {
    "id": "what-is-demat-account",
    "number": 9,
    "title": "What is a Demat account?",
    "summary": "How electronic share safekeeping replaced paper certificates.",
    "concepts": [
      {
        "id": "l9-c1",
        "lessonId": "what-is-demat-account",
        "title": "A digital locker for your shares",
        "difficulty": "Easy",
        "points": [
          "**Demat** is short for **Dematerialized**—holding shares in digital form instead of physical paper.",
          "A **Demat account** safely stores the shares you own, just like a bank account stores your money.",
          "When you buy shares, they are credited into your Demat account; when you sell, they are debited."
        ],
        "everydayExample": "You do not keep stacks of ₹500 notes under a mattress when you have a bank account—similarly, investors keep shares digitally in a Demat account.",
        "termNote": "Dematerialization means converting physical paper securities into secure electronic records.",
        "visual": {
          "kind": "diagram",
          "diagram": "demat",
          "caption": "Bank Account holds cash (₹); Demat Account holds shares electronically."
        },
        "question": {
          "prompt": "What is the primary job of a Demat account?",
          "options": [
            "Guarantee your shares never drop below cost",
            "Store your owned shares safely in digital form",
            "Display live candlestick price charts all day",
            "Pay monthly household electricity and gas bills"
          ],
          "correctIndex": 1,
          "whyCorrect": "A Demat account is your secure digital vault holding electronic ownership records of your shares.",
          "gentleCorrection": "Demat accounts do not protect against price drops or show charts—they hold your shares digitally.",
          "memoryTip": "Memory trick: \"Demat = Digital Mat / Vault for Shares.\""
        },
        "retryQuestion": {
          "prompt": "When you buy 10 shares of fictional ABC Technologies and the trade settles, where do those 10 shares sit?",
          "options": [
            "Inside your electronic Demat account",
            "Inside the exchange paper vault room",
            "Inside your phone’s local photo album",
            "Inside your email spam archive folder"
          ],
          "correctIndex": 0,
          "whyCorrect": "Settled shares are stored electronically in your Demat account under your ownership.",
          "gentleCorrection": "Purchased shares are credited electronically to your Demat account.",
          "memoryTip": "Memory trick: \"Cash lives in Bank; Shares live in Demat.\""
        }
      },
      {
        "id": "l9-c2",
        "lessonId": "what-is-demat-account",
        "title": "Why electronic shares beat paper certificates",
        "difficulty": "Easy",
        "points": [
          "Decades ago, shares were issued as **physical paper certificates** that could be lost, damaged, stolen, or forged.",
          "Paper transfers took weeks of mailing and signature checks.",
          "**Electronic Demat records** make transfers fast, accurate, and verifiable in T+1 settlement."
        ],
        "everydayExample": "Moving from mailed paper train tickets to instant verified QR tickets removed lost-paper worries and sped up travel.",
        "termNote": "ISIN is a unique 12-character electronic identification code assigned to each security in a Demat system.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional holding record inside a Demat summary.",
          "company": "ABC Technologies (Fictional)",
          "ticker": "ABCTECH",
          "price": "10 Shares Held",
          "change": "Electronic Demat Record",
          "secondaryLabel": "Risk Note",
          "secondaryValue": "Safe custody ≠ fixed price"
        },
        "question": {
          "prompt": "Which problem did electronic Demat accounts solve compared with old paper share certificates?",
          "options": [
            "Everyday risk of market share prices moving downward",
            "Business competition across rival software makers",
            "Paying annual capital gains tax on profitable investments",
            "Slow mail transfers, physical damage, theft, and forgery"
          ],
          "correctIndex": 3,
          "whyCorrect": "Demat eliminated paper loss, tearing, forgery, and weeks-long manual transfers.",
          "gentleCorrection": "Demat makes share custody safe and fast, though market prices can still rise or fall.",
          "memoryTip": "Memory trick: \"Digital custody stops paper loss, not market swings.\""
        },
        "retryQuestion": {
          "prompt": "Does holding shares in a Demat account prevent the share price from dropping?",
          "options": [
            "Only when buying company shares priced below ₹500",
            "Yes—electronic shares remain locked above your entry price",
            "No—Demat secures ownership records, while prices still move",
            "Yes—depositories double share balances every twelve months"
          ],
          "correctIndex": 2,
          "whyCorrect": "Demat protects your *count* of shares safely, not their *market price*.",
          "gentleCorrection": "Your 10 shares stay safe in Demat, yet each share’s rupee price still moves with market demand.",
          "memoryTip": "Memory trick: \"Safe locker for share count; market decides share price.\""
        }
      },
      {
        "id": "l9-c3",
        "lessonId": "what-is-demat-account",
        "title": "Depositories (NSDL & CDSL) behind the scenes",
        "difficulty": "Building",
        "points": [
          "In India, two central **depositories**—**NSDL** and **CDSL**—maintain all electronic Demat share records.",
          "Brokers and banks act as **Depository Participants (DPs)** connecting you to NSDL or CDSL.",
          "Even if a broker shuts down, your shares remain safely recorded under your name at the depository."
        ],
        "everydayExample": "Think of NSDL/CDSL as the central national registry keeping your ownership safe—even if your local branch changes, your official record remains intact.",
        "termNote": "Depository is a regulated central institution that holds electronic share records safely.",
        "visual": {
          "kind": "diagram",
          "diagram": "demat",
          "caption": "Your shares stay recorded at the central depository (NSDL/CDSL) linked to your Demat."
        },
        "question": {
          "prompt": "Who are NSDL and CDSL in the Indian stock market?",
          "options": [
            "Two bullish candlestick formations on weekly price charts",
            "Two fictional companies featured inside TIAKI_LEARN",
            "Two financial television channels broadcasting market updates",
            "India’s two central depositories safeguarding Demat records"
          ],
          "correctIndex": 3,
          "whyCorrect": "NSDL and CDSL are India’s regulated central depositories where Demat share balances are stored.",
          "gentleCorrection": "NSDL and CDSL are real Indian depositories that protect electronic share ownership.",
          "memoryTip": "Memory trick: \"NSDL & CDSL = Digital Lockers behind Demat.\""
        },
        "retryQuestion": {
          "prompt": "If a SEBI-registered broker stops operating, what happens to shares safely held in your Demat at NSDL/CDSL?",
          "options": [
            "Ownership records stay safe at the depository and transfer",
            "Your bank balance converts automatically into shares",
            "The listed company reclaims your shares without payout",
            "Your electronic shares vanish permanently from central records"
          ],
          "correctIndex": 0,
          "whyCorrect": "Because the depository holds your shares independently of the broker, ownership records remain protected.",
          "gentleCorrection": "Holding shares at central depositories protects investors even if an intermediary closes.",
          "memoryTip": "Memory trick: \"Broker routes orders; Depository safeguards ownership.\""
        }
      }
    ]
  },
  {
    "id": "what-is-trading-account",
    "number": 10,
    "title": "What is a trading account?",
    "summary": "How your Trading account connects Bank cash and Demat shares.",
    "concepts": [
      {
        "id": "l10-c1",
        "lessonId": "what-is-trading-account",
        "title": "The 3-in-1 bridge: Bank, Trading, and Demat",
        "difficulty": "Easy",
        "points": [
          "Your **Bank account** holds your money; your **Demat account** holds your shares.",
          "Your **Trading account** is the active order interface sitting in between them.",
          "It lets you place **Buy** and **Sell** orders that link cash movement and share delivery."
        ],
        "everydayExample": "Think of an online checkout counter: your wallet holds money, your bookshelf holds books, and the checkout screen handles buying or selling.",
        "termNote": "Trading Account is the order-execution account provided by a broker to place trades.",
        "visual": {
          "kind": "diagram",
          "diagram": "trading_account",
          "caption": "Trading Account bridges your Bank Account (cash) and Demat Account (shares)."
        },
        "question": {
          "prompt": "What is the main difference between a Trading account and a Demat account?",
          "options": [
            "Trading accounts place orders; Demat accounts hold shares",
            "Only corporate firms may open a Trading account online",
            "Demat accounts place orders while Trading accounts hold cash",
            "Both accounts are identical copies of a bank passbook"
          ],
          "correctIndex": 0,
          "whyCorrect": "Your Trading account executes orders on the exchange, while your Demat account holds the shares.",
          "gentleCorrection": "Remember the division of labor: Trading = Action (Buy/Sell); Demat = Storage.",
          "memoryTip": "Memory trick: \"Trading = Transaction; Demat = Deposit box.\""
        },
        "retryQuestion": {
          "prompt": "Which three accounts work together when an investor buys and holds shares?",
          "options": [
            "Two separate Demat accounts at one depository",
            "Only a standalone Demat account without bank linkage",
            "Email account + Social account + Music account",
            "Bank account + Trading account + Demat account"
          ],
          "correctIndex": 3,
          "whyCorrect": "Cash comes from your Bank account, the Trading account places the order, and shares land in your Demat account.",
          "gentleCorrection": "All three roles—cash (Bank), order execution (Trading), and share custody (Demat)—work together.",
          "memoryTip": "Memory trick: \"Bank (₹) → Trading (Order) → Demat (Shares).\""
        }
      },
      {
        "id": "l10-c2",
        "lessonId": "what-is-trading-account",
        "title": "Tracing a Buy flow step by step",
        "difficulty": "Building",
        "points": [
          "Step 1: You transfer or allocate funds from your **Bank account** into your **Trading account**.",
          "Step 2: You submit a **Buy order** (for example, 10 fictional ABC Technologies shares at ₹200 = ₹2,000).",
          "Step 3: Cash is deducted, and the 10 shares are credited to your **Demat account** upon settlement."
        ],
        "everydayExample": "When you practice buying 10 virtual shares of ABC Technologies at ₹200 in Part 3, virtual cash drops from ₹1,00,000 to ₹98,000 and 10 shares appear in Holdings.",
        "termNote": "Order Value equals Share Price multiplied by Quantity purchased.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional Buy order trace: ₹2,000 leaves virtual cash; 10 shares enter holdings.",
          "company": "ABC Technologies (Fictional)",
          "ticker": "ABCTECH",
          "price": "BUY 10 @ ₹200",
          "change": "Order Value: ₹2,000",
          "secondaryLabel": "Cash Left",
          "secondaryValue": "₹98,000 (Virtual)"
        },
        "question": {
          "prompt": "Suppose you have ₹1,00,000 virtual balance and buy 10 fictional shares at ₹200 each. What happens immediately to cash and shares?",
          "options": [
            "You receive 200 company shares at ₹10 each automatically",
            "All ₹1,00,000 virtual cash is locked permanently in fees",
            "₹2,000 is credited straight to your cash balance for free",
            "₹2,000 leaves balance (₹98,000 left); 10 shares enter holdings"
          ],
          "correctIndex": 3,
          "whyCorrect": "10 shares × ₹200 = ₹2,000 spent, leaving ₹98,000 in virtual cash alongside your 10 shares.",
          "gentleCorrection": "Always multiply Quantity × Price (10 × ₹200 = ₹2,000) and subtract from available balance.",
          "memoryTip": "Memory trick: \"Buy = Cash goes out, Shares come in.\""
        },
        "retryQuestion": {
          "prompt": "How much virtual cash is needed to buy 25 shares of a fictional stock priced at ₹200?",
          "options": [
            "₹2,000 total",
            "₹225 total",
            "₹5,000 total",
            "₹50,000 total"
          ],
          "correctIndex": 2,
          "whyCorrect": "25 shares × ₹200 per share = ₹5,000.",
          "gentleCorrection": "Multiply quantity (25) by share price (₹200) = ₹5,000.",
          "memoryTip": "Memory trick: \"Order Value = Quantity × Price.\""
        }
      },
      {
        "id": "l10-c3",
        "lessonId": "what-is-trading-account",
        "title": "Tracing a Sell flow and realized P&L",
        "difficulty": "Building",
        "points": [
          "While you hold shares, gains or losses are **unrealized** (they move up or down with the price).",
          "When you place a **Sell order**, your shares leave your **Demat account** and sale proceeds return to cash.",
          "Only after selling does your profit or loss become **realized**."
        ],
        "everydayExample": "If you bought 10 fictional shares at ₹200 (₹2,000) and later sell them at ₹220 (₹2,200), you receive ₹2,200 cash and lock in a +₹200 realized profit.",
        "termNote": "Realized P&L is profit or loss locked in after closing a trade by selling.",
        "visual": {
          "kind": "diagram",
          "diagram": "trading_account",
          "caption": "Selling reverses the flow: Shares leave Demat → Cash returns via Trading to Bank."
        },
        "question": {
          "prompt": "When does a gain or loss on shares become \"realized\"?",
          "options": [
            "Immediately when you activate a new Demat account",
            "Right before you submit a new Buy order on the portal",
            "When you sell shares and convert them back into cash",
            "Every single time you inspect a stock chart candle"
          ],
          "correctIndex": 2,
          "whyCorrect": "Until you sell, price swings are unrealized; selling locks in the final realized P&L.",
          "gentleCorrection": "Watching prices change only shows unrealized P&L—selling finalizes realized gain or loss.",
          "memoryTip": "Memory trick: \"Holding = Unrealized; Selling = Realized.\""
        },
        "retryQuestion": {
          "prompt": "You hold 10 fictional shares bought at ₹200. Today the price is ₹190 and you have NOT sold. What is this ₹100 drop?",
          "options": [
            "An unrealized loss of ₹100",
            "A realized cash bank deposit",
            "A mandatory broker dividend fee",
            "A permanent fine charged by NSE"
          ],
          "correctIndex": 0,
          "whyCorrect": "Because you still hold the 10 shares, the ₹100 difference is an unrealized loss that continues moving with price.",
          "gentleCorrection": "Until shares are sold, any difference from buy price is unrealized.",
          "memoryTip": "Memory trick: \"Un-sold = Un-realized.\""
        }
      }
    ]
  },
  {
    "id": "what-is-market-index",
    "number": 11,
    "title": "What is a market index like NIFTY 50 and SENSEX?",
    "summary": "How market benchmarks summarize broad movements cleanly.",
    "concepts": [
      {
        "id": "l11-c1",
        "lessonId": "what-is-market-index",
        "title": "Tracking a basket of top companies",
        "difficulty": "Easy",
        "points": [
          "A **market index** measures the combined price movement of a selected group of companies in **one number**.",
          "Instead of checking 50 charts one by one, an index gives a quick snapshot of **broad market direction**.",
          "Index numbers are weighted so larger companies carry more influence than smaller ones."
        ],
        "everydayExample": "Think of a cricket team’s run rate or a school class average—one summary number tells you how the overall group is doing without reading 50 separate scorecards.",
        "termNote": "Benchmark Index is a standard market basket used to compare overall market or portfolio performance.",
        "visual": {
          "kind": "diagram",
          "diagram": "indices",
          "caption": "An index combines major listed stocks into a single market mood gauge."
        },
        "question": {
          "prompt": "What does a stock market index summarize?",
          "options": [
            "Overall movement of a chosen basket of listed firms",
            "Quarterly net profit of one single retail outlet",
            "List of stocks guaranteed to climb sharply tomorrow morning",
            "Exact monthly salary paid to every bank manager"
          ],
          "correctIndex": 0,
          "whyCorrect": "An index aggregates multiple representative companies into one easy-to-read benchmark.",
          "gentleCorrection": "An index tracks a basket of past/current prices—never a prediction list for tomorrow.",
          "memoryTip": "Memory trick: \"Index = Market Thermometer.\""
        },
        "retryQuestion": {
          "prompt": "Why do stock portals show NIFTY 50 and SENSEX right at the top of Market Overview?",
          "options": [
            "Because indices display tomorrow’s fixed prices",
            "To replace checking company financial statements",
            "Because beginners must buy all 50 index stocks",
            "To quickly gauge broad overall market direction"
          ],
          "correctIndex": 3,
          "whyCorrect": "Headline indices quickly tell visitors whether large Indian stocks are generally rising or falling that day.",
          "gentleCorrection": "Indices give quick big-picture context before you inspect individual companies.",
          "memoryTip": "Memory trick: \"Check the weather (Index) before picking an umbrella (Stock).\""
        }
      },
      {
        "id": "l11-c2",
        "lessonId": "what-is-market-index",
        "title": "NIFTY 50 vs. SENSEX",
        "difficulty": "Easy",
        "points": [
          "**NIFTY 50** tracks **50** large, liquid companies listed on the **NSE**.",
          "**SENSEX** tracks **30** large, established companies listed on the **BSE**.",
          "Both cover major sectors like banking, IT, energy, and consumer goods, so they usually move in a similar direction."
        ],
        "everydayExample": "In TIAKI_LEARN’s Demo Portal, NIFTY 50 (Sample: 24,180) and SENSEX (Sample: 79,645) appear side by side as fictional learning benchmarks.",
        "termNote": "Constituents are the individual companies included inside an index basket.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional index display matching Part 2 Market Overview.",
          "company": "NIFTY 50 (Sample Index)",
          "ticker": "NSE · 50 Stocks",
          "price": "24,180.40",
          "change": "▲ +0.62% (Sample)",
          "secondaryLabel": "SENSEX (30)",
          "secondaryValue": "79,645.15 (Sample)"
        },
        "question": {
          "prompt": "How many companies are tracked in NIFTY 50 and SENSEX respectively?",
          "options": [
            "500 mid-sized companies inside both major benchmarks",
            "Only 1 technology firm inside each national benchmark",
            "30 major NSE stocks (NIFTY 50) and 50 BSE stocks (SENSEX)",
            "50 major NSE stocks (NIFTY 50) and 30 BSE stocks (SENSEX)"
          ],
          "correctIndex": 3,
          "whyCorrect": "NIFTY 50 tracks 50 NSE leaders, while BSE SENSEX tracks 30 major BSE companies.",
          "gentleCorrection": "Notice the number is right inside the name \"NIFTY 50\" (50 companies), while SENSEX tracks 30.",
          "memoryTip": "Memory trick: \"NIFTY 50 = 50 on NSE; SENSEX = 30 on BSE.\""
        },
        "retryQuestion": {
          "prompt": "Which exchange is NIFTY 50 associated with?",
          "options": [
            "Private bank custody vault",
            "BSE (Bombay Stock Exchange)",
            "NSE (National Stock Exchange)",
            "London Global Commodity Exchange"
          ],
          "correctIndex": 2,
          "whyCorrect": "NIFTY 50 is the flagship benchmark index of India’s National Stock Exchange (NSE).",
          "gentleCorrection": "Remember: N in NIFTY matches N in NSE; SENSEX belongs to BSE.",
          "memoryTip": "Memory trick: \"N = NIFTY = NSE.\""
        }
      },
      {
        "id": "l11-c3",
        "lessonId": "what-is-market-index",
        "title": "Why an index rising does not mean every stock rose",
        "difficulty": "Applied",
        "points": [
          "Because an index is an **average of many stocks**, some companies inside it can rise while others fall on the exact same day.",
          "You cannot buy a single stock blindly just because NIFTY 50 is green.",
          "In TIAKI_LEARN’s Demo Portal, you can see **Top Declining** sample stocks even on a green index day."
        ],
        "everydayExample": "Even if a class’s average test score improves from 70% to 75%, a few students in that class might still have scored lower than last time.",
        "termNote": "Market Breadth compares how many stocks rose versus how many fell on a given day.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional day: Index is +0.62%, yet Surya Grid Energy dropped.",
          "company": "Surya Grid Energy (Fictional)",
          "ticker": "SURYAGRD",
          "price": "₹318.40",
          "change": "▼ -3.46% (Sample)",
          "secondaryLabel": "NIFTY 50 Sample",
          "secondaryValue": "▲ +0.62% (Broad)"
        },
        "question": {
          "prompt": "Suppose NIFTY 50 is up +0.8% today. Does that mean every stock in the market went up?",
          "options": [
            "Yes—declining stocks halt whenever the index turns green",
            "No—an index is an average, so single stocks can still fall",
            "Only stocks priced above ₹1,000 can move lower today",
            "Yes—every stock inside the index rises by +0.8% too"
          ],
          "correctIndex": 1,
          "whyCorrect": "Individual companies still move on their own news, earnings, and risks even when the broad index rises.",
          "gentleCorrection": "Never assume a rising index lifts every stock—individual company risks always matter.",
          "memoryTip": "Memory trick: \"A rising class average doesn’t mean every paper scored an A.\""
        },
        "retryQuestion": {
          "prompt": "If NIFTY 50 falls by 1%, what could still happen to a well-performing company with strong earnings?",
          "options": [
            "Its Demat account freezes until the index recovers",
            "Its price is required by law to fall 1% alongside it",
            "Its prior quarterly earnings are wiped off reports",
            "Its price can still rise if buyers outnumber sellers"
          ],
          "correctIndex": 3,
          "whyCorrect": "Each stock trades on its own supply and demand, though broad market mood can influence it.",
          "gentleCorrection": "Stocks do not move in lockstep—strong or weak individual demand can differ from the index.",
          "memoryTip": "Memory trick: \"Index = Tide; Individual Stock = Individual Boat.\""
        }
      }
    ]
  },
  {
    "id": "why-prices-change",
    "number": 12,
    "title": "Why do stock prices change?",
    "summary": "Supply, demand, business updates, and reading candlesticks carefully.",
    "concepts": [
      {
        "id": "l12-c1",
        "lessonId": "why-prices-change",
        "title": "Supply and demand in real time",
        "difficulty": "Easy",
        "points": [
          "Stock prices move continuously because of **supply** (shares offered for sale) and **demand** (buyers wanting shares).",
          "When **buyers outnumber sellers** at the current price, bids move higher and the price tends to rise.",
          "When **sellers outnumber buyers**, offers drop to find buyers and the price tends to fall."
        ],
        "everydayExample": "At a popular concert, if 200 people want 20 remaining tickets, ticket prices climb. If a storm cancels half the show and many sellers rush out, prices drop quickly.",
        "termNote": "Supply & Demand imbalance is the immediate force moving market prices up or down.",
        "visual": {
          "kind": "diagram",
          "diagram": "price_change",
          "caption": "Buyer demand vs. seller supply drives every price tick up or down."
        },
        "question": {
          "prompt": "What directly pushes a stock’s price down during a trading session?",
          "options": [
            "A company updating the name on its corporate headquarters",
            "Too many green candles appearing on yesterday’s chart",
            "More sellers wanting to exit than buyers at current prices",
            "An automatic timer cutting every share price each afternoon"
          ],
          "correctIndex": 2,
          "whyCorrect": "When selling supply exceeds buying demand, sellers accept lower prices to match buyers.",
          "gentleCorrection": "Price drops happen whenever sellers outnumber buyers at current prices—there is no timer.",
          "memoryTip": "Memory trick: \"More Buyers = Push Up; More Sellers = Push Down.\""
        },
        "retryQuestion": {
          "prompt": "Why might a stock price rise rapidly right after strong quarterly results?",
          "options": [
            "More investors want to buy (demand exceeds supply)",
            "The stock exchange automatically doubles prices daily",
            "Quarterly revenue converts directly into bonus shares",
            "Shareholders are legally barred from selling for days"
          ],
          "correctIndex": 0,
          "whyCorrect": "Positive business news attracts more buyers, shifting demand higher relative to available supply.",
          "gentleCorrection": "Exchanges never change prices artificially—extra buyer demand pushes matched prices up.",
          "memoryTip": "Memory trick: \"Good surprise → Buyer rush → Price bids higher.\""
        }
      },
      {
        "id": "l12-c2",
        "lessonId": "why-prices-change",
        "title": "What shifts investor demand?",
        "difficulty": "Building",
        "points": [
          "Demand shifts when **company earnings**, **debt levels**, or **future growth plans** surprise investors.",
          "Broader factors like **interest rates**, **raw material costs**, and **industry trends** also matter.",
          "Short-term prices can swing on **fear and excitement** even before business profits change."
        ],
        "everydayExample": "If rising fuel costs squeeze fictional airlines while boosting solar power demand, investor expectations—and buying interest—shift differently across sectors.",
        "termNote": "Sentiment describes the overall optimism or caution among market participants.",
        "visual": {
          "kind": "portal_sample",
          "caption": "Fictional example: business updates and debt levels shape investor expectations.",
          "company": "Meghna Pharma Labs (Fictional)",
          "ticker": "MEGHLAB",
          "price": "₹1,125.00",
          "change": "▼ -2.05% (Sample)",
          "secondaryLabel": "Key Watch",
          "secondaryValue": "Earnings + Regulatory Risk"
        },
        "question": {
          "prompt": "Which factors commonly shift demand and cause stock prices to change?",
          "options": [
            "Your personal login password for a Demat portal",
            "Earnings results, sector news, rates, and investor mood",
            "Whether the trading session falls on Tuesday afternoon",
            "Only the accent color chosen for a company’s website"
          ],
          "correctIndex": 1,
          "whyCorrect": "Financial performance, economic shifts, and changing expectations constantly reshape buyer/seller behavior.",
          "gentleCorrection": "Real economic and company news—plus market mood—drive changing supply and demand.",
          "memoryTip": "Memory trick: \"Earnings + Economy + Emotions = Shifting Demand.\""
        },
        "retryQuestion": {
          "prompt": "Can a stock drop in price even after reporting good sales if investors expected even higher growth?",
          "options": [
            "No—unless the company P/E ratio equals zero",
            "Only if the exchange closes an hour earlier",
            "No—strong quarterly sales always guarantee a rally",
            "Yes—prices react to expectations vs actual news"
          ],
          "correctIndex": 3,
          "whyCorrect": "If a high price already assumed 30% growth and the company delivered 15%, some disappointed holders may sell.",
          "gentleCorrection": "Markets are forward-looking: prices react to how results compare against prior expectations.",
          "memoryTip": "Memory trick: \"Price reflects expectations, not just raw numbers.\""
        }
      },
      {
        "id": "l12-c3",
        "lessonId": "why-prices-change",
        "title": "Visualizing price moves with candlesticks",
        "difficulty": "Applied",
        "points": [
          "A **candlestick** summarizes one period’s **Open**, **High**, **Low**, and **Close** prices.",
          "**Green** generally means **Close > Open**; **Red** generally means **Close < Open**.",
          "The **body** shows Open-to-Close movement, while thin **wicks** show the highest and lowest prices reached.",
          "Remember: **one single candle never predicts the future**—always look at the wider trend and business fundamentals."
        ],
        "everydayExample": "A fictional sample candle opens at ₹100, dips to ₹95 (lower wick), reaches ₹115 (upper wick), and closes at ₹110—making it green because ₹110 > ₹100.",
        "termNote": "OHLC stands for Open, High, Low, Close—the four numbers captured in every candlestick.",
        "visual": {
          "kind": "candle_sample",
          "caption": "Fictional sample candle: Open ₹100, High ₹115, Low ₹95, Close ₹110 (Green).",
          "open": 100,
          "high": 115,
          "low": 95,
          "close": 110
        },
        "question": {
          "prompt": "In the sample candle above (Open ₹100, High ₹115, Low ₹95, Close ₹110), why is the candle green?",
          "options": [
            "Green candles guarantee higher prices tomorrow morning",
            "Session Low price briefly dipped below Open (₹100)",
            "Close price (₹110) finished above Open price (₹100)",
            "Session High price briefly touched ₹115 intraday"
          ],
          "correctIndex": 2,
          "whyCorrect": "Candle color depends strictly on Close vs. Open: since ₹110 > ₹100, the body is green.",
          "gentleCorrection": "Wicks show High and Low extremes, while Green vs. Red depends on whether Close finished above or below Open.",
          "memoryTip": "Memory trick: \"Close > Open = Green; Close < Open = Red—and one candle never predicts tomorrow!\""
        },
        "retryQuestion": {
          "prompt": "If a fictional candle opens at ₹110, reaches a High of ₹118, drops to a Low of ₹98, and closes at ₹102, what color is it—and does it guarantee tomorrow’s move?",
          "options": [
            "Red, which guarantees another 10% drop tomorrow",
            "Red (Close ₹102 < Open ₹110), with no future guarantee",
            "Green because ₹102 finished above the ₹100 mark",
            "Green because High reached ₹118, guaranteeing a rally"
          ],
          "correctIndex": 1,
          "whyCorrect": "Since Close (₹102) finished below Open (₹110), the candle is red—and single candles never predict the future.",
          "gentleCorrection": "Compare Close (₹102) to Open (₹110): lower close = red candle, and never assume one candle predicts tomorrow.",
          "memoryTip": "Memory trick: \"Compare Close to Open for color; read the full story before deciding.\""
        }
      }
    ]
  }
];

export const TOTAL_MICRO_CONCEPTS = TUTOR_LESSONS.reduce(
  (sum, lesson) => sum + lesson.concepts.length,
  0
);
