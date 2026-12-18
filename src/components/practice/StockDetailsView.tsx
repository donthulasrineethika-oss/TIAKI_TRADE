import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  Building2,
  FileSpreadsheet,
  HelpCircle,
  Info,
  LineChart,
  Newspaper,
  RefreshCw,
  ShieldAlert,
  Star,
  X,
} from 'lucide-react';
import { PRACTICE_NEWS } from '../../data/practicePortalData';
import {
  OrderSide,
  PracticeCompany,
  PracticeSectionId,
  PracticeTimeframe,
} from '../../types/practice';
import {
  formatINR,
  formatPrice,
  formatSignedPercent,
  formatVolume,
} from '../../utils/format';
import { AdvancedTechnicalChart } from './AdvancedTechnicalChart';
import { MarketDataNotice } from '../common/MarketDataNotice';

type DetailsTab =
  | 'overview'
  | 'chart'
  | 'fundamentals'
  | 'statements'
  | 'news'
  | 'profile';

type StatementTab = 'income' | 'balance' | 'cashflow';

type ExplainTermKey =
  | 'ltp'
  | 'prevClose'
  | 'dayRange'
  | 'week52'
  | 'volume'
  | 'marketCap'
  | 'pe'
  | 'pb'
  | 'roe'
  | 'roce'
  | 'debtToEquity'
  | 'currentRatio'
  | 'operatingMargin'
  | 'operatingCashFlow'
  | 'dividendYield';

interface ExplainTermDetail {
  title: string;
  definition: string;
  howToRead: string;
  caution: string;
}

interface StockDetailsViewProps {
  companies: PracticeCompany[];
  selectedCompany: PracticeCompany;
  watchlistIds: string[];
  onToggleWatchlist: (companyId: string) => void;
  onSelectStock: (companyId: string, targetSection?: PracticeSectionId) => void;
  onSimulateTick: () => void;
  onNavigateSection: (section: PracticeSectionId) => void;
  onOpenOrderTicket?: (companyId: string, side: OrderSide) => void;
  onAskAiTutor?: (companyId: string, prompt?: string) => void;
}

const TABS: {
  id: DetailsTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: '1. Overview', icon: Activity },
  { id: 'chart', label: '2. Chart', icon: LineChart },
  { id: 'fundamentals', label: '3. Fundamentals', icon: BarChart3 },
  { id: 'statements', label: '4. Financial Statements', icon: FileSpreadsheet },
  { id: 'news', label: '5. News & Announcements', icon: Newspaper },
  { id: 'profile', label: '6. Company Profile', icon: Building2 },
];

function getTermExplanation(
  term: ExplainTermKey,
  company: PracticeCompany,
  metrics: {
    marketCapCr: number;
    peRatio: number;
    pbRatio: number;
    debtToEquity: number;
    currentRatio: number;
    operatingMarginPct: number;
  }
): ExplainTermDetail {
  switch (term) {
    case 'ltp':
      return {
        title: 'Last Traded Price (LTP)',
        definition:
          'The most recent price at which buyers and sellers agreed to exchange one share in the simulator.',
        howToRead: `Right now, ${company.ticker} has a sample LTP of ${formatPrice(company.ltp, '₹')}. Remember that share price alone does not tell you whether a company is cheap or expensive.`,
        caution:
          'A ₹200 share can actually be costlier relative to its profits than a ₹2,000 share if the ₹200 company earns very little per share.',
      };
    case 'prevClose':
      return {
        title: 'Previous Close',
        definition:
          'The final reference price from the prior trading session. Today’s percentage gain or loss is measured against this number.',
        howToRead: `${company.ticker} closed the previous sample session at ${formatPrice(company.prevClose, '₹')}, so today’s move reflects the difference between ${formatPrice(company.ltp, '₹')} and ${formatPrice(company.prevClose, '₹')}.`,
        caution:
          'One day’s percentage move is short-term market noise; long-term business performance unfolds over quarters and years.',
      };
    case 'dayRange':
      return {
        title: 'Day High & Day Low',
        definition:
          'The highest and lowest prices touched during the current trading session.',
        howToRead: `Today’s sample range for ${company.ticker} spans from ${formatPrice(company.dayLow, '₹')} to ${formatPrice(company.dayHigh, '₹')}. Wide intraday gaps indicate brisk buying or selling swings.`,
        caution:
          'Touching a Day High does not mean a stock will keep rising, nor does a Day Low guarantee a rebound.',
      };
    case 'week52':
      return {
        title: '52-Week High & 52-Week Low',
        definition:
          'The highest and lowest sample prices recorded over roughly the past one year of trading.',
        howToRead: `${company.ticker} has traded between ${formatPrice(company.week52Low, '₹')} and ${formatPrice(company.week52High, '₹')} over the sample 52-week window.`,
        caution:
          'A stock near its 52-week low is not automatically a bargain—profits may be shrinking. A stock near its 52-week high can also continue climbing or pull back.',
      };
    case 'volume':
      return {
        title: 'Trading Volume',
        definition:
          'The total number of shares bought and sold during the session.',
        howToRead: `${company.ticker} shows sample volume of ${formatVolume(company.volume)} shares. Higher volume indicates broader market participation and easier liquidity.`,
        caution:
          'High volume shows heavy activity, not whether buyers or sellers will dominate tomorrow.',
      };
    case 'marketCap':
      return {
        title: 'Market Capitalisation (Market Cap)',
        definition:
          'The total simulated market value of all outstanding shares: Share Price × Total Shares.',
        howToRead: `${formatPrice(company.ltp, '₹')} × ${company.sharesOutstandingCr.toFixed(1)} Cr shares = ${formatINR(metrics.marketCapCr)} Cr for ${company.name}.`,
        caution:
          'Market cap reflects company size in the market, not cash sitting in the company’s bank account.',
      };
    case 'pe':
      return {
        title: 'Price-to-Earnings (P/E) Ratio',
        definition:
          'Shows how many rupees investors are currently paying for ₹1 of annual net profit per share: Share Price ÷ EPS.',
        howToRead: `${company.ticker} trades at a sample P/E of ${metrics.peRatio.toFixed(1)}x. Higher P/E ratios often mean the market expects faster future profit growth.`,
        caution:
          'Compare P/E within the same sector (for example IT vs. IT), because banking, energy, and software businesses carry very different typical multiples.',
      };
    case 'pb':
      return {
        title: 'Price-to-Book (P/B) Ratio',
        definition:
          'Compares the share price against the accounting net worth (book value) per share.',
        howToRead: `With book value at ${formatPrice(company.fundamentals.bookValuePerShare, '₹')}, ${company.ticker} trades at ${metrics.pbRatio.toFixed(2)}x book value.`,
        caution:
          'P/B is especially watched for banks and asset-heavy lenders, whereas software firms often hold high intangible brand/talent value not shown on balance sheets.',
      };
    case 'roe':
      return {
        title: 'Return on Equity (ROE)',
        definition:
          'Measures how efficiently a company generates net profit from shareholders’ equity capital.',
        howToRead: `${company.ticker} shows a sample ROE of ${company.fundamentals.roePct.toFixed(1)}%. Consistent ROE above 15% often signals durable business economics.`,
        caution:
          'Very high debt can artificially inflate ROE by shrinking the equity base—always check Debt-to-Equity alongside ROE.',
      };
    case 'roce':
      return {
        title: 'Return on Capital Employed (ROCE)',
        definition:
          'Measures operating profit earned on ALL long-term capital used (both equity and debt combined).',
        howToRead: `${company.ticker} records a sample ROCE of ${company.fundamentals.rocePct.toFixed(1)}%. Comparing ROCE with borrowing interest rates shows whether capital creates value.`,
        caution:
          'One strong cyclical year can temporarily boost ROCE in commodity or auto sectors.',
      };
    case 'debtToEquity':
      return {
        title: 'Debt-to-Equity Ratio',
        definition:
          'Compares total borrowings against shareholders’ equity to indicate financial leverage.',
        howToRead: `${company.ticker} has a sample Debt-to-Equity ratio of ${metrics.debtToEquity.toFixed(2)}x (${formatINR(company.fundamentals.totalDebtCr)} Cr total debt).`,
        caution:
          'Banks and NBFCs naturally carry high debt because customer deposits and borrowings are their raw inventory; judge non-financial firms separately from banks.',
      };
    case 'currentRatio':
      return {
        title: 'Current Ratio',
        definition:
          'Current Assets ÷ Current Liabilities—shows short-term ability to pay bills due within 12 months.',
        howToRead: `${company.ticker} stands at ${metrics.currentRatio.toFixed(2)}x. Above 1.2x generally gives comfortable short-term breathing room for non-banking businesses.`,
        caution:
          'An unusually high current ratio might mean unsold inventory or uncollected customer dues piling up.',
      };
    case 'operatingMargin':
      return {
        title: 'Operating Margin (%)',
        definition:
          'Operating Profit ÷ Revenue—shows how many paise of core business profit remain from every rupee of sales before taxes and interest.',
        howToRead: `${company.ticker} earns a ${metrics.operatingMarginPct.toFixed(1)}% sample operating margin on ${formatINR(company.fundamentals.revenueCr)} Cr revenue.`,
        caution:
          'Compare margins across multiple years rather than a single quarter to see whether pricing power is strengthening or slipping.',
      };
    case 'operatingCashFlow':
      return {
        title: 'Operating Cash Flow',
        definition:
          'Actual cash generated by day-to-day business operations after collecting customer payments and paying suppliers.',
        howToRead: `${company.ticker} generated ${formatINR(company.fundamentals.operatingCashFlowCr)} Cr in sample operating cash flow versus ${formatINR(company.fundamentals.netProfitCr)} Cr accounting profit.`,
        caution:
          'When accounting profit grows every year while operating cash flow stays weak or negative, beginners should examine receivables and inventory carefully.',
      };
    case 'dividendYield':
      return {
        title: 'Dividend Yield (%)',
        definition:
          'Annual cash dividend per share divided by the current share price.',
        howToRead: `${company.ticker} shows a sample dividend yield of ${company.fundamentals.dividendYieldPct.toFixed(1)}%.`,
        caution:
          'High dividend yield can sometimes occur simply because the share price fell sharply—never rely on yield alone without checking profit stability.',
      };
  }
}

export const StockDetailsView: React.FC<StockDetailsViewProps> = ({
  companies,
  selectedCompany,
  watchlistIds,
  onToggleWatchlist,
  onSelectStock,
  onSimulateTick,
  onNavigateSection,
  onOpenOrderTicket,
  onAskAiTutor,
}) => {
  const [activeTab, setActiveTab] = useState<DetailsTab>('overview');
  const [statementTab, setStatementTab] = useState<StatementTab>('income');
  const [chartTimeframe, setChartTimeframe] = useState<PracticeTimeframe>('1M');
  const [activeExplainTerm, setActiveExplainTerm] =
    useState<ExplainTermKey | null>('pe');

  const inWatchlist = watchlistIds.includes(selectedCompany.id);
  const dayDiff = selectedCompany.ltp - selectedCompany.prevClose;
  const dayPct = (dayDiff / selectedCompany.prevClose) * 100;

  const computed = useMemo(() => {
    const f = selectedCompany.fundamentals;
    const marketCapCr = Math.round(
      selectedCompany.ltp * selectedCompany.sharesOutstandingCr
    );
    const eps = f.netProfitCr / selectedCompany.sharesOutstandingCr;
    const peRatio = selectedCompany.ltp / Math.max(0.01, eps);
    const pbRatio = selectedCompany.ltp / Math.max(0.01, f.bookValuePerShare);
    const operatingMarginPct = (f.operatingProfitCr / Math.max(1, f.revenueCr)) * 100;
    const netMarginPct = (f.netProfitCr / Math.max(1, f.revenueCr)) * 100;
    const equityCr = f.bookValuePerShare * selectedCompany.sharesOutstandingCr;
    const debtToEquity = f.totalDebtCr / Math.max(1, equityCr);
    const currentRatio = f.currentAssetsCr / Math.max(1, f.currentLiabilitiesCr);

    const rangeSpan = Math.max(
      1,
      selectedCompany.week52High - selectedCompany.week52Low
    );
    const week52PosPct = Math.max(
      4,
      Math.min(
        96,
        ((selectedCompany.ltp - selectedCompany.week52Low) / rangeSpan) * 100
      )
    );

    return {
      marketCapCr,
      eps,
      peRatio,
      pbRatio,
      operatingMarginPct,
      netMarginPct,
      equityCr,
      debtToEquity,
      currentRatio,
      week52PosPct,
    };
  }, [selectedCompany]);

  // Consistent 3-year fictional statement rows derived from fundamentals
  const statements = useMemo(() => {
    const f = selectedCompany.fundamentals;
    const g = Math.max(0.03, Math.min(0.28, f.revenueGrowthPct / 100));
    const fy24Factor = 1 / (1 + g);
    const fy23Factor = fy24Factor / (1 + g * 0.92);

    const rev25 = f.revenueCr;
    const rev24 = Math.round(rev25 * fy24Factor);
    const rev23 = Math.round(rev25 * fy23Factor);

    const op25 = f.operatingProfitCr;
    const op24 = Math.round(op25 * fy24Factor * 0.98);
    const op23 = Math.round(op25 * fy23Factor * 0.96);

    const pat25 = f.netProfitCr;
    const pat24 = Math.round(pat25 * fy24Factor * 0.97);
    const pat23 = Math.round(pat25 * fy23Factor * 0.95);

    const tax25 = Math.round(pat25 * 0.33);
    const tax24 = Math.round(pat24 * 0.33);
    const tax23 = Math.round(pat23 * 0.33);

    const eq25 = Math.round(computed.equityCr);
    const eq24 = Math.max(100, eq25 - Math.round(pat25 * 0.75));
    const eq23 = Math.max(100, eq24 - Math.round(pat24 * 0.75));

    const debt25 = f.totalDebtCr;
    const debt24 = Math.round(debt25 * 1.04);
    const debt23 = Math.round(debt25 * 1.08);

    const cash25 = f.cashAndEquivalentsCr;
    const cash24 = Math.round(cash25 * 0.89);
    const cash23 = Math.round(cash25 * 0.8);

    const ca25 = f.currentAssetsCr;
    const ca24 = Math.round(ca25 * 0.92);
    const ca23 = Math.round(ca25 * 0.85);

    const cl25 = f.currentLiabilitiesCr;
    const cl24 = Math.round(cl25 * 0.94);
    const cl23 = Math.round(cl25 * 0.88);

    const totalAssets25 = eq25 + debt25 + cl25;
    const totalAssets24 = eq24 + debt24 + cl24;
    const totalAssets23 = eq23 + debt23 + cl23;

    const fixedAssets25 = Math.max(120, totalAssets25 - ca25);
    const fixedAssets24 = Math.max(120, totalAssets24 - ca24);
    const fixedAssets23 = Math.max(120, totalAssets23 - ca23);

    const ocf25 = f.operatingCashFlowCr;
    const ocf24 = Math.round(ocf25 * fy24Factor);
    const ocf23 = Math.round(ocf25 * fy23Factor);

    const capex25 = -Math.round(ocf25 * 0.34);
    const capex24 = -Math.round(ocf24 * 0.36);
    const capex23 = -Math.round(ocf23 * 0.32);

    const fin25 = -Math.round(ocf25 * 0.22);
    const fin24 = -Math.round(ocf24 * 0.2);
    const fin23 = -Math.round(ocf23 * 0.18);

    return {
      income: [
        {
          label: 'Revenue from Operations',
          fy23: rev23,
          fy24: rev24,
          fy25: rev25,
          highlight: false,
        },
        {
          label: 'Operating Expenses & Costs',
          fy23: rev23 - op23,
          fy24: rev24 - op24,
          fy25: rev25 - op25,
          highlight: false,
        },
        {
          label: 'Operating Profit (EBIT / EBITDA proxy)',
          fy23: op23,
          fy24: op24,
          fy25: op25,
          highlight: true,
        },
        {
          label: 'Estimated Taxes & Interest',
          fy23: tax23,
          fy24: tax24,
          fy25: tax25,
          highlight: false,
        },
        {
          label: 'Net Profit (PAT)',
          fy23: pat23,
          fy24: pat24,
          fy25: pat25,
          highlight: true,
        },
      ],
      balance: [
        {
          label: 'Shareholders’ Equity (Net Worth)',
          fy23: eq23,
          fy24: eq24,
          fy25: eq25,
          highlight: true,
        },
        {
          label: 'Total Borrowings (Debt)',
          fy23: debt23,
          fy24: debt24,
          fy25: debt25,
          highlight: false,
        },
        {
          label: 'Current Liabilities',
          fy23: cl23,
          fy24: cl24,
          fy25: cl25,
          highlight: false,
        },
        {
          label: 'Total Liabilities & Equity',
          fy23: totalAssets23,
          fy24: totalAssets24,
          fy25: totalAssets25,
          highlight: true,
        },
        {
          label: 'Fixed & Long-Term Assets',
          fy23: fixedAssets23,
          fy24: fixedAssets24,
          fy25: fixedAssets25,
          highlight: false,
        },
        {
          label: 'Current Assets (incl. Cash)',
          fy23: ca23,
          fy24: ca24,
          fy25: ca25,
          highlight: false,
        },
        {
          label: 'Cash & Equivalents',
          fy23: cash23,
          fy24: cash24,
          fy25: cash25,
          highlight: false,
        },
      ],
      cashflow: [
        {
          label: 'Cash from Operating Activities',
          fy23: ocf23,
          fy24: ocf24,
          fy25: ocf25,
          highlight: true,
        },
        {
          label: 'Cash Used in Investing / Capex',
          fy23: capex23,
          fy24: capex24,
          fy25: capex25,
          highlight: false,
        },
        {
          label: 'Cash from Financing (Debt / Dividends)',
          fy23: fin23,
          fy24: fin24,
          fy25: fin25,
          highlight: false,
        },
        {
          label: 'Net Change in Cash Balance',
          fy23: ocf23 + capex23 + fin23,
          fy24: ocf24 + capex24 + fin24,
          fy25: ocf25 + capex25 + fin25,
          highlight: true,
        },
      ],
    };
  }, [computed.equityCr, selectedCompany.fundamentals]);

  const relatedNews = useMemo(() => {
    const companyMatches = PRACTICE_NEWS.filter(
      (n) =>
        n.sector === selectedCompany.sector ||
        n.title.toLowerCase().includes(selectedCompany.name.toLowerCase()) ||
        n.sector === 'Broad Market'
    );
    const baseItems =
      companyMatches.length > 0 ? companyMatches : PRACTICE_NEWS.slice(0, 2);

    const syntheticFilings = [
      {
        id: `filing-res-${selectedCompany.id}`,
        category: 'Earnings Filing (Sample)',
        title: `${selectedCompany.name} publishes fictional annual revenue of ${formatINR(selectedCompany.fundamentals.revenueCr)} Cr (${formatSignedPercent(selectedCompany.fundamentals.revenueGrowthPct)} YoY)`,
        summary: `Simulated management commentary notes operating cash flow of ${formatINR(selectedCompany.fundamentals.operatingCashFlowCr)} Cr alongside ${selectedCompany.revenueSources[0] ?? 'core operations'}.`,
        impactNote:
          'Beginners use annual results announcements to check whether sales growth actually turned into operating profit and real cash flow.',
        timestampLabel: 'Fictional Educational Filing · Latest Quarter',
      },
      {
        id: `filing-risk-${selectedCompany.id}`,
        category: 'Risk Disclosure (Sample)',
        title: `${selectedCompany.ticker} annual report highlights key sector and balance-sheet watchpoints`,
        summary: selectedCompany.majorRisks[0],
        impactNote:
          'Exchange disclosures list business risks openly so learners evaluate downside scenarios before making decisions.',
        timestampLabel: 'Fictional Educational Filing · Annual Review',
      },
    ];

    return { syntheticFilings, sectorNews: baseItems };
  }, [selectedCompany]);

  const activeExplanation = activeExplainTerm
    ? getTermExplanation(activeExplainTerm, selectedCompany, computed)
    : null;

  const renderExplainTrigger = (term: ExplainTermKey, label: string) => {
    const isActive = activeExplainTerm === term;
    return (
      <button
        type="button"
        onClick={() =>
          setActiveExplainTerm((prev) => (prev === term ? null : term))
        }
        aria-label={`Explain ${label}`}
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
          isActive
            ? 'bg-[#192B32] text-[#7BB1B4] border border-[#3B6D73]'
            : 'bg-[#0F141C] text-slate-400 hover:text-[#96C2C4] border border-slate-800'
        }`}
      >
        <HelpCircle className="w-3 h-3 shrink-0" />
        <span>Explain This</span>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Stock Switcher + Safety Label */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#161E2A] border border-slate-800/90 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="stock-details-picker"
            className="text-xs font-mono text-slate-400 whitespace-nowrap"
          >
            Inspect Company:
          </label>
          <select
            id="stock-details-picker"
            value={selectedCompany.id}
            onChange={(e) => onSelectStock(e.target.value, 'details')}
            className="px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-[#538F94] cursor-pointer"
          >
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.ticker}) · {c.sector}
              </option>
            ))}
          </select>
          <span className="text-[11px] font-mono text-[#C89F5D]">
            SIMULATED EDUCATIONAL DATA
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenOrderTicket && (
            <>
              <button
                type="button"
                onClick={() => onOpenOrderTicket(selectedCompany.id, 'BUY')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <span>Virtual BUY</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenOrderTicket(selectedCompany.id, 'SELL')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#8A424B] hover:bg-[#9D4C56] text-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <span>Virtual SELL</span>
              </button>
            </>
          )}
          {onAskAiTutor && (
            <button
              type="button"
              onClick={() =>
                onAskAiTutor(
                  selectedCompany.id,
                  `Explain ${selectedCompany.name} (${selectedCompany.ticker}) fundamentals, P/E, ROE, and debt profile in simple terms.`
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-[#2E555E] text-[#7BB1B4] text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Bot className="w-3.5 h-3.5 shrink-0" />
              <span>Ask AI Tutor</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSimulateTick}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#6EA3A7] shrink-0" />
            <span>Simulate Price Move</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleWatchlist(selectedCompany.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
              inWatchlist
                ? 'bg-slate-800 text-[#C89F5D] border-[#54462D]'
                : 'bg-[#0F141C] text-slate-200 border-slate-800 hover:border-slate-700'
            }`}
          >
            <Star className="w-3.5 h-3.5 shrink-0" />
            <span>{inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}</span>
          </button>
        </div>
      </div>

      <MarketDataNotice
        instrumentIdentifier={selectedCompany.id}
        contextLabel="Stock Details"
      />

      {/* Main Stock Information Header */}
      <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-800/80">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="text-[#7BB1B4] font-semibold">
                {selectedCompany.ticker}
              </span>
              <span className="text-slate-600">·</span>
              <span className="px-2 py-0.5 rounded bg-[#0F141C] border border-slate-800 text-slate-300">
                {selectedCompany.exchange} (Educational Label)
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-300">{selectedCompany.sector}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100">
              {selectedCompany.name}
            </h1>
            <p className="text-sm text-slate-400 max-w-3xl">
              {selectedCompany.description}
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end shrink-0 font-mono tabular-nums">
            <div className="flex items-center gap-2">
              <span className="text-3xl font-bold text-slate-100">
                {formatPrice(selectedCompany.ltp, '₹')}
              </span>
              {renderExplainTrigger('ltp', 'Last Traded Price')}
            </div>
            <div
              className={`text-sm font-semibold mt-1 ${
                dayDiff >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
              }`}
            >
              {dayDiff >= 0 ? '▲' : '▼'}{' '}
              {dayDiff >= 0 ? '+' : '-'}₹{Math.abs(dayDiff).toFixed(2)} (
              {formatSignedPercent(dayPct)}) vs Prev Close
            </div>
          </div>
        </div>

        {/* Key Stock Quote Strip (All Requested Metrics + Explain This) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
              <span>Prev Close</span>
              {renderExplainTrigger('prevClose', 'Previous Close')}
            </div>
            <div className="text-sm font-mono font-semibold text-slate-100 tabular-nums">
              {formatPrice(selectedCompany.prevClose, '₹')}
            </div>
          </div>

          <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
              <span>Day High / Low</span>
              {renderExplainTrigger('dayRange', 'Day High & Low')}
            </div>
            <div className="text-xs font-mono font-semibold text-slate-100 tabular-nums">
              {formatPrice(selectedCompany.dayHigh, '₹')} /{' '}
              {formatPrice(selectedCompany.dayLow, '₹')}
            </div>
          </div>

          <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
              <span>52W High / Low</span>
              {renderExplainTrigger('week52', '52-Week Range')}
            </div>
            <div className="text-xs font-mono font-semibold text-slate-100 tabular-nums">
              {formatPrice(selectedCompany.week52High, '₹')} /{' '}
              {formatPrice(selectedCompany.week52Low, '₹')}
            </div>
          </div>

          <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
              <span>Sample Volume</span>
              {renderExplainTrigger('volume', 'Trading Volume')}
            </div>
            <div className="text-sm font-mono font-semibold text-slate-100 tabular-nums">
              {formatVolume(selectedCompany.volume)}
            </div>
          </div>

          <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
              <span>Market Cap</span>
              {renderExplainTrigger('marketCap', 'Market Capitalisation')}
            </div>
            <div className="text-sm font-mono font-semibold text-slate-100 tabular-nums">
              {formatINR(computed.marketCapCr)} Cr
            </div>
          </div>

          <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
              <span>Sample P/E</span>
              {renderExplainTrigger('pe', 'P/E Ratio')}
            </div>
            <div className="text-sm font-mono font-semibold text-[#7BB1B4] tabular-nums">
              {computed.peRatio.toFixed(1)}x
            </div>
          </div>
        </div>
      </section>

      {/* Contextual "Explain This" Active Lesson Card */}
      {activeExplanation && (
        <section
          aria-live="polite"
          className="bg-[#161E2A] border border-[#2E555E] rounded-xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#7BB1B4]">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Explain This: {activeExplanation.title}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveExplainTerm(null)}
              aria-label="Close term explanation"
              className="text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 space-y-1">
              <div className="font-mono text-slate-400">What It Means</div>
              <p className="text-slate-200">{activeExplanation.definition}</p>
            </div>
            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 space-y-1">
              <div className="font-mono text-[#6EA3A7]">
                Using {selectedCompany.ticker} as Example
              </div>
              <p className="text-slate-200">{activeExplanation.howToRead}</p>
            </div>
            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 space-y-1">
              <div className="font-mono text-[#C89F5D]">Beginner Caution</div>
              <p className="text-slate-300">{activeExplanation.caution}</p>
            </div>
          </div>
        </section>
      )}

      {/* 6-Tab Navigation Bar */}
      <div
        role="tablist"
        aria-label="Stock details sections"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-800"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-t-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                active
                  ? 'bg-[#161E2A] text-[#7BB1B4] border-[#538F94]'
                  : 'text-slate-400 hover:text-slate-200 border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-5">
            {/* 52-Week Price Position Visual */}
            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">
                  52-Week Sample Price Range
                </h2>
                {renderExplainTrigger('week52', '52-Week High & Low')}
              </div>

              <div className="space-y-2">
                <svg
                  viewBox="0 0 100 10"
                  className="w-full h-3 block"
                  role="img"
                  aria-label="52-week price position bar"
                >
                  <rect
                    x="0"
                    y="3"
                    width="100"
                    height="4"
                    rx="2"
                    fill="#222B3A"
                  />
                  <rect
                    x="0"
                    y="3"
                    width={computed.week52PosPct}
                    height="4"
                    rx="2"
                    fill="#6FAEB0"
                  />
                  <circle
                    cx={computed.week52PosPct}
                    cy="5"
                    r="3.2"
                    fill="#F8FAFC"
                    stroke="#0F141C"
                    strokeWidth="1"
                  />
                </svg>

                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400">
                  <span>
                    52W Low: {formatPrice(selectedCompany.week52Low, '₹')}
                  </span>
                  <span className="text-[#7BB1B4] font-semibold">
                    Current: {formatPrice(selectedCompany.ltp, '₹')}
                  </span>
                  <span>
                    52W High: {formatPrice(selectedCompany.week52High, '₹')}
                  </span>
                </div>
              </div>
            </div>

            {/* Business Model & Revenue Breakdown */}
            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-semibold text-slate-100">
                How {selectedCompany.name} Makes Money
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {selectedCompany.businessModel}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 space-y-2">
                  <div className="text-xs font-mono text-[#6EA3A7]">
                    Main Revenue Sources
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-200">
                    {selectedCompany.revenueSources.map((src) => (
                      <li key={src} className="flex items-start gap-2">
                        <span className="text-[#6EA3A7]">•</span>
                        <span>{src}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 space-y-2">
                  <div className="text-xs font-mono text-[#C89F5D]">
                    Major Business Risks
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {selectedCompany.majorRisks.map((risk) => (
                      <li key={risk} className="flex items-start gap-2">
                        <span className="text-[#BF9452]">•</span>
                        <span>{risk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            {/* Core Ratio Snapshot */}
            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">
                  Quick Fundamental Summary
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('fundamentals')}
                  className="text-xs text-[#6EA3A7] hover:text-[#96C2C4] cursor-pointer"
                >
                  Open Tab 3 →
                </button>
              </div>

              <div className="divide-y divide-slate-800/70 text-xs">
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-400">Annual Revenue (Sample)</span>
                  <span className="font-mono text-slate-100 tabular-nums">
                    {formatINR(selectedCompany.fundamentals.revenueCr)} Cr
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-400">Annual Net Profit</span>
                  <span className="font-mono text-slate-100 tabular-nums">
                    {formatINR(selectedCompany.fundamentals.netProfitCr)} Cr
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-400">Earnings Per Share (EPS)</span>
                  <span className="font-mono text-slate-100 tabular-nums">
                    ₹{computed.eps.toFixed(2)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-400">ROE / ROCE</span>
                  <span className="font-mono text-[#68AD87] tabular-nums">
                    {selectedCompany.fundamentals.roePct.toFixed(1)}% /{' '}
                    {selectedCompany.fundamentals.rocePct.toFixed(1)}%
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-400">Debt-to-Equity</span>
                  <span className="font-mono text-slate-100 tabular-nums">
                    {computed.debtToEquity.toFixed(2)}x
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-400">Operating Cash Flow</span>
                  <span className="font-mono text-slate-100 tabular-nums">
                    {formatINR(selectedCompany.fundamentals.operatingCashFlowCr)}{' '}
                    Cr
                  </span>
                </div>
              </div>
            </div>

            {/* Learning Navigation Helpers */}
            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
              <div className="text-xs font-mono text-[#6EA3A7]">
                Continue Exploring {selectedCompany.ticker}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('chart')}
                  className="px-3 py-2.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 text-left cursor-pointer"
                >
                  2. Inspect Candlestick Chart →
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('statements')}
                  className="px-3 py-2.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 text-left cursor-pointer"
                >
                  4. Read Financial Statements →
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="px-3 py-2.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 text-left cursor-pointer"
                >
                  6. View Full Company Profile →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection('stocks')}
                  className="px-3 py-2.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 text-left cursor-pointer"
                >
                  Back to All Stocks →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CHART */}
      {activeTab === 'chart' && (
        <AdvancedTechnicalChart
          company={selectedCompany}
          timeframe={chartTimeframe}
          onTimeframeChange={setChartTimeframe}
        />
      )}

      {/* TAB 3: FUNDAMENTALS */}
      {activeTab === 'fundamentals' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Valuation */}
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#7BB1B4]">
              1. Valuation Multiples
            </h2>
            <div className="space-y-3 text-xs">
              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Market Cap</span>
                  {renderExplainTrigger('marketCap', 'Market Cap')}
                </div>
                <div className="text-base font-mono font-semibold text-slate-100 tabular-nums">
                  {formatINR(computed.marketCapCr)} Cr
                </div>
              </div>

              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">P/E Ratio</span>
                  {renderExplainTrigger('pe', 'P/E Ratio')}
                </div>
                <div className="text-base font-mono font-semibold text-slate-100 tabular-nums">
                  {computed.peRatio.toFixed(1)}x
                </div>
              </div>

              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">P/B Ratio</span>
                  {renderExplainTrigger('pb', 'P/B Ratio')}
                </div>
                <div className="text-base font-mono font-semibold text-slate-100 tabular-nums">
                  {computed.pbRatio.toFixed(2)}x
                </div>
              </div>

              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Dividend Yield</span>
                  {renderExplainTrigger('dividendYield', 'Dividend Yield')}
                </div>
                <div className="text-base font-mono font-semibold text-slate-100 tabular-nums">
                  {selectedCompany.fundamentals.dividendYieldPct.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          {/* Profitability */}
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#79B895]">
              2. Profitability &amp; Efficiency
            </h2>
            <div className="space-y-3 text-xs">
              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Operating Margin</span>
                  {renderExplainTrigger('operatingMargin', 'Operating Margin')}
                </div>
                <div className="text-base font-mono font-semibold text-slate-100 tabular-nums">
                  {computed.operatingMarginPct.toFixed(1)}%
                </div>
              </div>

              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Return on Equity (ROE)</span>
                  {renderExplainTrigger('roe', 'ROE')}
                </div>
                <div className="text-base font-mono font-semibold text-[#68AD87] tabular-nums">
                  {selectedCompany.fundamentals.roePct.toFixed(1)}%
                </div>
              </div>

              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">ROCE</span>
                  {renderExplainTrigger('roce', 'ROCE')}
                </div>
                <div className="text-base font-mono font-semibold text-[#68AD87] tabular-nums">
                  {selectedCompany.fundamentals.rocePct.toFixed(1)}%
                </div>
              </div>

              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <span className="text-slate-400">Net Profit Margin</span>
                <div className="text-base font-mono font-semibold text-slate-100 tabular-nums">
                  {computed.netMarginPct.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          {/* Financial Health */}
          <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#C89F5D]">
              3. Balance Sheet &amp; Cash Health
            </h2>
            <div className="space-y-3 text-xs">
              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Debt-to-Equity</span>
                  {renderExplainTrigger('debtToEquity', 'Debt-to-Equity')}
                </div>
                <div className="text-base font-mono font-semibold text-slate-100 tabular-nums">
                  {computed.debtToEquity.toFixed(2)}x
                </div>
              </div>

              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Current Ratio</span>
                  {renderExplainTrigger('currentRatio', 'Current Ratio')}
                </div>
                <div className="text-base font-mono font-semibold text-slate-100 tabular-nums">
                  {computed.currentRatio.toFixed(2)}x
                </div>
              </div>

              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Operating Cash Flow</span>
                  {renderExplainTrigger(
                    'operatingCashFlow',
                    'Operating Cash Flow'
                  )}
                </div>
                <div className="text-base font-mono font-semibold text-slate-100 tabular-nums">
                  {formatINR(selectedCompany.fundamentals.operatingCashFlowCr)}{' '}
                  Cr
                </div>
              </div>

              <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1">
                <span className="text-slate-400">Cash &amp; Equivalents</span>
                <div className="text-base font-mono font-semibold text-slate-100 tabular-nums">
                  {formatINR(selectedCompany.fundamentals.cashAndEquivalentsCr)}{' '}
                  Cr
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FINANCIAL STATEMENTS */}
      {activeTab === 'statements' && (
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Sample Financial Statements (₹ in Crores)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Fictional educational figures derived consistently from{' '}
                {selectedCompany.name}’s simulated annual data.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg self-start sm:self-auto">
              {(
                [
                  { id: 'income', label: 'Income Statement' },
                  { id: 'balance', label: 'Balance Sheet' },
                  { id: 'cashflow', label: 'Cash Flow' },
                ] as { id: StatementTab; label: string }[]
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatementTab(st.id)}
                  className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer whitespace-nowrap ${
                    statementTab === st.id
                      ? 'bg-slate-800 text-[#7BB1B4]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400">
                  <th className="py-2.5 pr-4">Line Item (Fictional Sample)</th>
                  <th className="py-2.5 px-4 text-right">FY23</th>
                  <th className="py-2.5 px-4 text-right">FY24</th>
                  <th className="py-2.5 pl-4 text-right text-[#7BB1B4]">
                    FY25 (Current)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-xs">
                {statements[statementTab].map((row) => (
                  <tr
                    key={row.label}
                    className={row.highlight ? 'bg-[#0F141C]/70 font-semibold' : ''}
                  >
                    <td className="py-3 pr-4 text-slate-200">{row.label}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-400">
                      {formatINR(row.fy23)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                      {formatINR(row.fy24)}
                    </td>
                    <td className="py-3 pl-4 text-right font-mono tabular-nums text-slate-100">
                      {formatINR(row.fy25)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3.5 text-xs text-slate-300 leading-relaxed">
            {statementTab === 'income' && (
              <>
                <strong className="text-[#7BB1B4]">
                  How to read an Income Statement:
                </strong>{' '}
                It tracks sales (revenue), subtracts operating costs and taxes,
                and arrives at Net Profit over a 12-month period.
              </>
            )}
            {statementTab === 'balance' && (
              <>
                <strong className="text-[#7BB1B4]">
                  How to read a Balance Sheet:
                </strong>{' '}
                It is a snapshot on one date showing what the business owns
                (Assets) versus what it owes (Liabilities) plus Shareholders’
                Equity.
              </>
            )}
            {statementTab === 'cashflow' && (
              <>
                <strong className="text-[#7BB1B4]">
                  How to read a Cash Flow Statement:
                </strong>{' '}
                It shows real cash moving in and out across operations, equipment
                investments (Capex), and financing (loans or dividends).
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: NEWS & ANNOUNCEMENTS */}
      {activeTab === 'news' && (
        <div className="space-y-5">
          <div className="bg-[#161E2A] border border-[#54462D] rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-[#C89F5D]">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>
              All corporate announcements and news items below are fictional
              educational simulations showing how investors read exchange filings.
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {relatedNews.syntheticFilings.map((item) => (
              <article
                key={item.id}
                className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-[#6EA3A7]">{item.category}</span>
                  <span className="text-slate-500">{item.timestampLabel}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-100">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {item.summary}
                </p>
                <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                  <strong className="text-slate-200">Learning Takeaway:</strong>{' '}
                  {item.impactNote}
                </div>
              </article>
            ))}

            {relatedNews.sectorNews.map((item) => (
              <article
                key={item.id}
                className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-[#68AD87]">
                    {item.category} · {item.sector}
                  </span>
                  <span className="text-slate-500">{item.timestampLabel}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-100">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {item.summary}
                </p>
                <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                  <strong className="text-slate-200">Sector Link:</strong>{' '}
                  {item.impactNote}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: COMPANY PROFILE */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-100">
              Company Profile — {selectedCompany.name}
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <div className="font-mono text-[#6EA3A7] mb-1">
                  What the Company Does
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {selectedCompany.description}
                </p>
              </div>

              <div>
                <div className="font-mono text-[#6EA3A7] mb-1">
                  Business Model
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {selectedCompany.businessModel}
                </p>
              </div>

              <div>
                <div className="font-mono text-[#6EA3A7] mb-1">
                  Products &amp; Services
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedCompany.productsAndServices.map((prod) => (
                    <li
                      key={prod}
                      className="bg-[#0F141C] border border-slate-800 rounded-lg px-3 py-2 text-slate-200"
                    >
                      {prod}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3 text-xs">
              <div className="font-mono text-[#6EA3A7]">
                Industry, Peers &amp; Revenue Mix
              </div>
              <div className="space-y-1">
                <div className="text-slate-400">Sector &amp; Exchange Label</div>
                <div className="text-slate-100 font-medium">
                  {selectedCompany.sector} · Listed on {selectedCompany.exchange}{' '}
                  (Educational Label)
                </div>
              </div>

              <div className="space-y-1 pt-2">
                <div className="text-slate-400">Main Sources of Revenue</div>
                <ul className="space-y-1 text-slate-200">
                  {selectedCompany.revenueSources.map((src) => (
                    <li key={src}>• {src}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1 pt-2">
                <div className="text-slate-400">Sample Competitors</div>
                <ul className="space-y-1 text-slate-200">
                  {selectedCompany.competitors.map((comp) => (
                    <li key={comp}>• {comp}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-2.5 text-xs">
              <div className="font-mono text-[#C89F5D]">
                Major Business Risks to Remember
              </div>
              <ul className="space-y-1.5 text-slate-300">
                {selectedCompany.majorRisks.map((risk) => (
                  <li key={risk} className="flex items-start gap-2">
                    <span className="text-[#BF9452]">•</span>
                    <span>{risk}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
