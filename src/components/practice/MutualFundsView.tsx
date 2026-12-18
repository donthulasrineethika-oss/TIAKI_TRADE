import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Bookmark,
  BookOpen,
  Bot,
  Briefcase,
  Columns2,
  Compass,
  Filter,
  GraduationCap,
  LayoutDashboard,
  PieChart,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  MF_DIRECTORY_CATEGORIES,
  SIMULATED_MUTUAL_FUNDS,
} from '../../data/mutualFundsData';
import {
  MfDirectoryCategory,
  MfPlanType,
  MfPortfolioState,
  MfRiskLevel,
  MutualFundScheme,
} from '../../types/mutualFunds';
import { formatINR, formatPrice, formatSignedPercent } from '../../utils/format';
import {
  computeMfPortfolioValuation,
  createInitialMfPortfolioState,
  executeVirtualMfPurchase,
  executeVirtualMfRedemption,
  MfTradeResult,
  resetMfPortfolio,
} from '../../utils/mutualFundEngine';
import {
  loadMfPortfolioFromSupabase,
  syncMfPortfolioToSupabase,
} from '../../utils/mutualFundSupabaseSync';
import { PracticeSyncMode } from '../../utils/practiceSupabaseSync';
import { MfActivitiesView } from './mutual-funds/MfActivitiesView';
import { MfCompareView } from './mutual-funds/MfCompareView';
import { MfDetailsView } from './mutual-funds/MfDetailsView';
import { MfEducatorView } from './mutual-funds/MfEducatorView';
import { MfOrderModal } from './mutual-funds/MfOrderModal';
import { MfPortfolioView } from './mutual-funds/MfPortfolioView';

interface MutualFundsViewProps {
  userId?: string | null;
  userEmail: string | null;
  isGuest: boolean;
  onOpenCentralTutor?: (fundId?: string | null, prompt?: string) => void;
}

type MfSubTab =
  | 'dashboard'
  | 'directory'
  | 'compare'
  | 'portfolio'
  | 'educator'
  | 'activities';

type SortField = 'name' | 'nav' | 'aumCr' | 'expenseRatioPct' | 'return1y';

const RISK_LEVELS: MfRiskLevel[] = [
  'Low',
  'Low to Moderate',
  'Moderate',
  'Moderately High',
  'High',
  'Very High',
];

const EDUCATIONAL_CATEGORY_GUIDES: {
  category: MfDirectoryCategory;
  summary: string;
}[] = [
  {
    category: 'Equity Mutual Funds',
    summary: 'Invest primarily in company shares for long-term growth potential.',
  },
  {
    category: 'Debt Mutual Funds',
    summary: 'Hold government or corporate bonds aiming for steadier income.',
  },
  {
    category: 'Hybrid Mutual Funds',
    summary: 'Blend equity and debt in one scheme to moderate volatility.',
  },
  {
    category: 'Index Funds',
    summary: 'Passively mirror a benchmark index like NIFTY 50 at low cost.',
  },
  {
    category: 'ELSS Funds',
    summary: 'Equity schemes carrying a 3-year lock-in period in India.',
  },
  {
    category: 'Liquid Funds',
    summary: 'Invest in very short-maturity money market instruments.',
  },
];

const PAGE_SIZE = 6;

function loadLocalMfState(storageKey: string): MfPortfolioState {
  if (typeof window === 'undefined') return createInitialMfPortfolioState();
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return createInitialMfPortfolioState();
    const parsed = JSON.parse(raw) as Partial<MfPortfolioState>;
    if (
      typeof parsed.cashBalance !== 'number' ||
      !Number.isFinite(parsed.cashBalance) ||
      !Array.isArray(parsed.holdings) ||
      !Array.isArray(parsed.transactions)
    ) {
      return createInitialMfPortfolioState();
    }
    return {
      cashBalance: parsed.cashBalance,
      realisedPnl:
        typeof parsed.realisedPnl === 'number' &&
        Number.isFinite(parsed.realisedPnl)
          ? parsed.realisedPnl
          : 0,
      holdings: parsed.holdings,
      transactions: parsed.transactions,
      savedFundIds: Array.isArray(parsed.savedFundIds)
        ? parsed.savedFundIds
        : [],
      recentlyViewedIds: Array.isArray(parsed.recentlyViewedIds)
        ? parsed.recentlyViewedIds
        : [],
      quizProgress: parsed.quizProgress ?? {
        completedActivityIds: [],
        quizScores: {},
      },
    };
  } catch {
    return createInitialMfPortfolioState();
  }
}

export const MutualFundsView: React.FC<MutualFundsViewProps> = ({
  userId,
  userEmail,
  isGuest,
  onOpenCentralTutor,
}) => {
  const ownerKey =
    !isGuest && (userId || userEmail) ? userId ?? userEmail ?? 'user' : 'guest';
  const storageKey = `tiaki_learn_mf_v1_${ownerKey}`;

  const [mfState, setMfState] = useState<MfPortfolioState>(() =>
    loadLocalMfState(storageKey)
  );
  const [syncMode, setSyncMode] = useState<PracticeSyncMode>('guest_local');
  const [hydrating, setHydrating] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<MfSubTab>('dashboard');
  const [selectedFundId, setSelectedFundId] = useState<string | null>(null);
  const [educatorFundId, setEducatorFundId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([
    'mf-sahyadri-largecap',
    'mf-indus-nifty50-index',
  ]);
  const [tradeModal, setTradeModal] = useState<{
    fund: MutualFundScheme;
    mode: 'PURCHASE' | 'REDEMPTION';
  } | null>(null);

  // Directory filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [amcFilter, setAmcFilter] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [maxExpenseFilter, setMaxExpenseFilter] = useState<string>('ALL');
  const [aumBandFilter, setAumBandFilter] = useState<string>('ALL');
  const [fundTypeFilter, setFundTypeFilter] = useState<string>('ALL');
  const [planFilter, setPlanFilter] = useState<'ALL' | MfPlanType>('ALL');
  const [sortField, setSortField] = useState<SortField>('aumCr');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);

  const syncTimerRef = useRef<number | null>(null);

  // Hydrate per-user local + Supabase MF portfolio
  useEffect(() => {
    const localInitial = loadLocalMfState(storageKey);
    setMfState(localInitial);

    if (isGuest || !userId) {
      setSyncMode('guest_local');
      setHydrating(false);
      return;
    }

    let cancelled = false;
    setHydrating(true);
    loadMfPortfolioFromSupabase(userId).then((res) => {
      if (cancelled) return;
      if (res.state) {
        setMfState(res.state);
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(res.state));
        } catch {
          // ignore storage quota
        }
      }
      setSyncMode(res.mode);
      setHydrating(false);
    });

    return () => {
      cancelled = true;
    };
  }, [isGuest, storageKey, userId]);

  const persistState = (next: MfPortfolioState) => {
    setMfState(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
    if (!isGuest && userId) {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        syncMfPortfolioToSupabase(userId, next).then((res) => {
          setSyncMode(res.mode);
        });
      }, 250);
    }
  };

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, []);

  const valuation = useMemo(
    () => computeMfPortfolioValuation(mfState, SIMULATED_MUTUAL_FUNDS),
    [mfState]
  );

  const amcOptions = useMemo(
    () =>
      Array.from(new Set(SIMULATED_MUTUAL_FUNDS.map((f) => f.amcName))).sort(),
    []
  );

  const categoryCounts = useMemo(() => {
    const counts = {
      total: SIMULATED_MUTUAL_FUNDS.length,
      Equity: 0,
      Debt: 0,
      Hybrid: 0,
      Index: 0,
    };
    for (const f of SIMULATED_MUTUAL_FUNDS) {
      counts[f.broadCategory] += 1;
    }
    return counts;
  }, []);

  const filteredFunds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = SIMULATED_MUTUAL_FUNDS.filter((f) => {
      if (
        q &&
        !f.name.toLowerCase().includes(q) &&
        !f.amcName.toLowerCase().includes(q) &&
        !f.subCategory.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (
        categoryFilter !== 'ALL' &&
        !f.categories.includes(categoryFilter as MfDirectoryCategory)
      ) {
        return false;
      }
      if (amcFilter !== 'ALL' && f.amcName !== amcFilter) return false;
      if (riskFilter !== 'ALL' && f.riskLevel !== riskFilter) return false;
      if (maxExpenseFilter !== 'ALL') {
        const cap = Number(maxExpenseFilter);
        if (f.expenseRatioPct > cap) return false;
      }
      if (aumBandFilter === 'UNDER_10K' && f.aumCr >= 10000) return false;
      if (
        aumBandFilter === '10K_20K' &&
        (f.aumCr < 10000 || f.aumCr > 20000)
      ) {
        return false;
      }
      if (aumBandFilter === 'OVER_20K' && f.aumCr <= 20000) return false;
      if (fundTypeFilter !== 'ALL' && f.fundType !== fundTypeFilter) {
        return false;
      }
      if (planFilter !== 'ALL' && f.planType !== planFilter) return false;
      return true;
    });

    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortField === 'nav') cmp = a.nav - b.nav;
      else if (sortField === 'aumCr') cmp = a.aumCr - b.aumCr;
      else if (sortField === 'expenseRatioPct')
        cmp = a.expenseRatioPct - b.expenseRatioPct;
      else if (sortField === 'return1y') {
        cmp = (a.returnsPct.y1 ?? -999) - (b.returnsPct.y1 ?? -999);
      }
      return sortAsc ? cmp : -cmp;
    });

    return sorted;
  }, [
    amcFilter,
    aumBandFilter,
    categoryFilter,
    fundTypeFilter,
    maxExpenseFilter,
    planFilter,
    riskFilter,
    searchQuery,
    sortAsc,
    sortField,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredFunds.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedFunds = useMemo(
    () =>
      filteredFunds.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredFunds, safePage]
  );

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (searchQuery.trim()) n += 1;
    if (categoryFilter !== 'ALL') n += 1;
    if (amcFilter !== 'ALL') n += 1;
    if (riskFilter !== 'ALL') n += 1;
    if (maxExpenseFilter !== 'ALL') n += 1;
    if (aumBandFilter !== 'ALL') n += 1;
    if (fundTypeFilter !== 'ALL') n += 1;
    if (planFilter !== 'ALL') n += 1;
    return n;
  }, [
    amcFilter,
    aumBandFilter,
    categoryFilter,
    fundTypeFilter,
    maxExpenseFilter,
    planFilter,
    riskFilter,
    searchQuery,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('ALL');
    setAmcFilter('ALL');
    setRiskFilter('ALL');
    setMaxExpenseFilter('ALL');
    setAumBandFilter('ALL');
    setFundTypeFilter('ALL');
    setPlanFilter('ALL');
    setPage(1);
  };

  const openFundDetails = (fundId: string) => {
    setSelectedFundId(fundId);
    const nextViewed = [
      fundId,
      ...mfState.recentlyViewedIds.filter((id) => id !== fundId),
    ].slice(0, 6);
    persistState({
      ...mfState,
      recentlyViewedIds: nextViewed,
    });
  };

  const toggleSavedFund = (fundId: string) => {
    const exists = mfState.savedFundIds.includes(fundId);
    const nextSaved = exists
      ? mfState.savedFundIds.filter((id) => id !== fundId)
      : [fundId, ...mfState.savedFundIds];
    persistState({
      ...mfState,
      savedFundIds: nextSaved,
    });
  };

  const toggleCompareFund = (fundId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(fundId)) return prev.filter((id) => id !== fundId);
      if (prev.length >= 4) return [...prev.slice(1), fundId];
      return [...prev, fundId];
    });
  };

  const handlePurchase = (
    fund: MutualFundScheme,
    amount: number
  ): MfTradeResult => {
    const res = executeVirtualMfPurchase(mfState, fund, amount);
    if (res.ok) {
      persistState(res.nextState);
    }
    return res;
  };

  const handleRedemption = (
    fund: MutualFundScheme,
    units: number
  ): MfTradeResult => {
    const res = executeVirtualMfRedemption(mfState, fund, units);
    if (res.ok) {
      persistState(res.nextState);
    }
    return res;
  };

  const handleSaveQuizResult = (
    activityId: string,
    score: number,
    total: number
  ) => {
    const completed = mfState.quizProgress.completedActivityIds.includes(
      activityId
    )
      ? mfState.quizProgress.completedActivityIds
      : [...mfState.quizProgress.completedActivityIds, activityId];

    const prevBest = mfState.quizProgress.quizScores[activityId]?.score ?? -1;
    const bestScore = Math.max(prevBest, score);

    persistState({
      ...mfState,
      quizProgress: {
        completedActivityIds: completed,
        quizScores: {
          ...mfState.quizProgress.quizScores,
          [activityId]: {
            score: bestScore,
            total,
            completedAt: new Date().toISOString(),
          },
        },
      },
    });
  };

  const selectedFund =
    SIMULATED_MUTUAL_FUNDS.find((f) => f.id === selectedFundId) ?? null;

  const recentlyViewedFunds = useMemo(
    () =>
      mfState.recentlyViewedIds
        .map((id) => SIMULATED_MUTUAL_FUNDS.find((f) => f.id === id))
        .filter((f): f is MutualFundScheme => Boolean(f)),
    [mfState.recentlyViewedIds]
  );

  const savedFunds = useMemo(
    () =>
      mfState.savedFundIds
        .map((id) => SIMULATED_MUTUAL_FUNDS.find((f) => f.id === id))
        .filter((f): f is MutualFundScheme => Boolean(f)),
    [mfState.savedFundIds]
  );

  return (
    <div className="space-y-5">
      {/* Module Top Sub-Navigation */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#6EA3A7]">
            <PieChart className="w-3.5 h-3.5 shrink-0" />
            <span>
              PHASE 6 · MUTUAL FUNDS SIMULATION &amp; LEARNING STUDIO
            </span>
          </div>
          <h1 className="text-lg sm:text-xl font-semibold text-slate-100 mt-0.5">
            TIAKI_LEARN Mutual Funds Lab
          </h1>
        </div>

        <nav
          aria-label="Mutual funds section tabs"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'directory', label: 'Directory', icon: Compass },
              {
                id: 'compare',
                label: `Compare (${compareIds.length}/4)`,
                icon: Columns2,
              },
              { id: 'portfolio', label: 'MF Portfolio', icon: Briefcase },
              { id: 'educator', label: 'AI Educator', icon: Sparkles },
              { id: 'activities', label: 'Activities', icon: GraduationCap },
            ] as {
              id: MfSubTab;
              label: string;
              icon: React.ComponentType<{ className?: string }>;
            }[]
          ).map((t) => {
            const Icon = t.icon;
            const isActive = !selectedFund && activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedFundId(null);
                  setActiveTab(t.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-800 border-[#3B6D73] text-[#7BB1B4]'
                    : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
          {onOpenCentralTutor && (
            <button
              type="button"
              onClick={() =>
                onOpenCentralTutor(
                  selectedFundId,
                  selectedFundId
                    ? 'Explain this mutual fund’s NAV, expense ratio, and riskometer.'
                    : 'Analyse my mutual fund holdings and asset mix.'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border bg-[#0F141C] border-[#2E555E] text-[#7BB1B4] hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Bot className="w-3.5 h-3.5 shrink-0" />
              <span>Central AI Tutor</span>
            </button>
          )}
        </nav>
      </div>

      {/* Hydrating Skeleton */}
      {hydrating && (
        <div
          aria-live="polite"
          className="bg-[#161E2A] border border-slate-800 rounded-xl p-5 space-y-3"
        >
          <div className="h-4 w-56 rounded bg-slate-800" />
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-16 rounded-lg bg-[#0F141C] border border-slate-800" />
            ))}
          </div>
        </div>
      )}

      {/* Fund Details View */}
      {selectedFund ? (
        <MfDetailsView
          fund={selectedFund}
          portfolioState={mfState}
          isSaved={mfState.savedFundIds.includes(selectedFund.id)}
          isCompared={compareIds.includes(selectedFund.id)}
          onToggleSaved={toggleSavedFund}
          onToggleCompare={toggleCompareFund}
          onOpenTrade={(fund, mode) => setTradeModal({ fund, mode })}
          onAskAiEducator={(id) => {
            if (onOpenCentralTutor) {
              onOpenCentralTutor(
                id,
                `Explain ${selectedFund.name}'s NAV, expense ratio (${selectedFund.expenseRatioPct.toFixed(2)}%), and ${selectedFund.riskLevel} riskometer profile.`
              );
              return;
            }
            setEducatorFundId(id);
            setSelectedFundId(null);
            setActiveTab('educator');
          }}
          onBackToDirectory={() => {
            setSelectedFundId(null);
            setActiveTab('directory');
          }}
        />
      ) : (
        <>
          {/* 1. MUTUAL FUNDS DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-5">
              {/* Top Catalog & Portfolio KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 font-mono tabular-nums text-xs">
                <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4">
                  <div className="font-sans text-slate-400">
                    Total Available Funds
                  </div>
                  <div className="text-2xl font-bold text-slate-100 mt-1">
                    {categoryCounts.total}
                  </div>
                  <div className="font-sans text-[11px] text-[#6EA3A7] mt-1">
                    Simulated Educational Catalog
                  </div>
                </div>
                <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4">
                  <div className="font-sans text-slate-400">Equity Funds</div>
                  <div className="text-2xl font-bold text-[#79B895] mt-1">
                    {categoryCounts.Equity}
                  </div>
                  <div className="font-sans text-[11px] text-slate-500 mt-1">
                    Large, Mid, Small, Flexi, ELSS
                  </div>
                </div>
                <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4">
                  <div className="font-sans text-slate-400">Debt Funds</div>
                  <div className="text-2xl font-bold text-[#7BB1B4] mt-1">
                    {categoryCounts.Debt}
                  </div>
                  <div className="font-sans text-[11px] text-slate-500 mt-1">
                    Liquid, Corporate &amp; Short Duration
                  </div>
                </div>
                <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4">
                  <div className="font-sans text-slate-400">Hybrid Funds</div>
                  <div className="text-2xl font-bold text-[#C89F5D] mt-1">
                    {categoryCounts.Hybrid}
                  </div>
                  <div className="font-sans text-[11px] text-slate-500 mt-1">
                    Equity + Debt Balanced Mix
                  </div>
                </div>
                <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4">
                  <div className="font-sans text-slate-400">Index Funds</div>
                  <div className="text-2xl font-bold text-slate-100 mt-1">
                    {categoryCounts.Index}
                  </div>
                  <div className="font-sans text-[11px] text-slate-500 mt-1">
                    Passive Index Trackers
                  </div>
                </div>
              </div>

              {/* User Virtual MF Portfolio Summary + Recently Viewed */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono text-[#6EA3A7]">
                        SEPARATE ₹1,00,000 VIRTUAL MF SANDBOX
                      </div>
                      <h2 className="text-base font-semibold text-slate-100 mt-0.5">
                        Your Virtual Mutual Fund Portfolio
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('portfolio')}
                      className="px-3.5 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
                    >
                      Open Virtual Portfolio
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums text-xs">
                    <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
                      <div className="font-sans text-slate-400 text-[11px]">
                        MF Virtual Cash
                      </div>
                      <div className="text-sm font-bold text-[#7BB1B4] mt-1">
                        {formatINR(valuation.cashBalance)}
                      </div>
                    </div>
                    <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
                      <div className="font-sans text-slate-400 text-[11px]">
                        Current Holdings
                      </div>
                      <div className="text-sm font-bold text-slate-100 mt-1">
                        {formatINR(valuation.currentValue)}
                      </div>
                    </div>
                    <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
                      <div className="font-sans text-slate-400 text-[11px]">
                        Unrealised P&amp;L
                      </div>
                      <div
                        className={`text-sm font-bold mt-1 ${
                          valuation.totalUnrealisedPnl >= 0
                            ? 'text-[#68AD87]'
                            : 'text-[#CC7B82]'
                        }`}
                      >
                        {valuation.totalUnrealisedPnl >= 0 ? '+' : ''}
                        {formatINR(valuation.totalUnrealisedPnl)}
                      </div>
                    </div>
                    <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3">
                      <div className="font-sans text-slate-400 text-[11px]">
                        Total MF Net Worth
                      </div>
                      <div className="text-sm font-bold text-[#79B895] mt-1">
                        {formatINR(valuation.totalNetWorth)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-100">
                      Recently Viewed &amp; Saved Funds
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('directory')}
                      className="text-[#6EA3A7] hover:text-[#96C2C4] cursor-pointer"
                    >
                      Explore All →
                    </button>
                  </div>

                  {recentlyViewedFunds.length > 0 ? (
                    <div className="space-y-2">
                      {recentlyViewedFunds.slice(0, 3).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => openFundDetails(f.id)}
                          className="w-full text-left bg-[#0F141C] hover:bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-slate-100 font-medium truncate">
                              {f.name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {f.subCategory} · {f.planType}
                            </div>
                          </div>
                          <span className="font-mono tabular-nums text-[#7BB1B4] shrink-0">
                            {formatPrice(f.nav, '₹')}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-400">
                        You haven’t opened a fund sheet in this session yet.
                        Starter saved schemes:
                      </p>
                      {savedFunds.slice(0, 2).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => openFundDetails(f.id)}
                          className="w-full text-left bg-[#0F141C] hover:bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <span className="text-slate-100 font-medium truncate">
                            {f.name}
                          </span>
                          <span className="font-mono tabular-nums text-[#7BB1B4] shrink-0">
                            {formatPrice(f.nav, '₹')}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Educational Fund Categories */}
              <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                    <BookOpen className="w-4 h-4 text-[#6EA3A7]" />
                    <span>Educational Mutual Fund Categories</span>
                  </div>
                  <span className="text-xs text-slate-400">
                    Click any category to filter the Mutual Fund Directory
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {EDUCATIONAL_CATEGORY_GUIDES.map((cat) => {
                    const count = SIMULATED_MUTUAL_FUNDS.filter((f) =>
                      f.categories.includes(cat.category)
                    ).length;
                    return (
                      <button
                        key={cat.category}
                        type="button"
                        onClick={() => {
                          resetFilters();
                          setCategoryFilter(cat.category);
                          setActiveTab('directory');
                        }}
                        className="text-left bg-[#0F141C] hover:bg-slate-900 border border-slate-800 hover:border-[#3F7076] rounded-lg p-4 space-y-1.5 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#7BB1B4]">
                            {cat.category}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {count} scheme{count === 1 ? '' : 's'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {cat.summary}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 2 & 3. MUTUAL FUND DIRECTORY + SEARCH & FILTERS */}
          {activeTab === 'directory' && (
            <div className="space-y-4">
              <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono text-[#6EA3A7]">
                      <Filter className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        SIMULATED MUTUAL FUND DIRECTORY · {filteredFunds.length}{' '}
                        OF {SIMULATED_MUTUAL_FUNDS.length} SCHEMES
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Every scheme uses sample educational data — never live
                      AMFI market NAVs.
                    </p>
                  </div>

                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F141C] border border-slate-700 text-xs text-[#7BB1B4] cursor-pointer self-start sm:self-auto"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Filters ({activeFilterCount})</span>
                    </button>
                  )}
                </div>

                {/* Search + Filter Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Search fund, AMC, or category..."
                      aria-label="Search mutual funds"
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
                    />
                  </div>

                  <select
                    value={categoryFilter}
                    onChange={(e) => {
                      setCategoryFilter(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Filter by fund category"
                    className="px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-200 focus:outline-none"
                  >
                    <option value="ALL">All 10 Categories</option>
                    {MF_DIRECTORY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    value={amcFilter}
                    onChange={(e) => {
                      setAmcFilter(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Filter by AMC"
                    className="px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-200 focus:outline-none"
                  >
                    <option value="ALL">All AMCs</option>
                    {amcOptions.map((amc) => (
                      <option key={amc} value={amc}>
                        {amc}
                      </option>
                    ))}
                  </select>

                  <select
                    value={riskFilter}
                    onChange={(e) => {
                      setRiskFilter(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Filter by risk level"
                    className="px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-200 focus:outline-none"
                  >
                    <option value="ALL">All Riskometer Levels</option>
                    {RISK_LEVELS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>

                  <select
                    value={maxExpenseFilter}
                    onChange={(e) => {
                      setMaxExpenseFilter(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Filter by expense ratio"
                    className="px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-200 focus:outline-none"
                  >
                    <option value="ALL">Any Expense Ratio</option>
                    <option value="0.25">Expense Ratio ≤ 0.25%</option>
                    <option value="0.75">Expense Ratio ≤ 0.75%</option>
                    <option value="1.0">Expense Ratio ≤ 1.00%</option>
                    <option value="1.5">Expense Ratio ≤ 1.50%</option>
                  </select>

                  <select
                    value={aumBandFilter}
                    onChange={(e) => {
                      setAumBandFilter(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Filter by AUM"
                    className="px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-200 focus:outline-none"
                  >
                    <option value="ALL">Any Sample AUM</option>
                    <option value="UNDER_10K">Under ₹10,000 Cr</option>
                    <option value="10K_20K">₹10,000 – ₹20,000 Cr</option>
                    <option value="OVER_20K">Above ₹20,000 Cr</option>
                  </select>

                  <select
                    value={fundTypeFilter}
                    onChange={(e) => {
                      setFundTypeFilter(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Filter by fund type"
                    className="px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-200 focus:outline-none"
                  >
                    <option value="ALL">All Fund Types</option>
                    <option value="Open-Ended">Open-Ended</option>
                    <option value="Open-Ended (3Y Lock-in)">
                      Open-Ended (3Y Lock-in)
                    </option>
                  </select>

                  <div className="flex gap-2">
                    <select
                      value={planFilter}
                      onChange={(e) => {
                        setPlanFilter(e.target.value as 'ALL' | MfPlanType);
                        setPage(1);
                      }}
                      aria-label="Filter by plan type"
                      className="flex-1 px-2.5 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-200 focus:outline-none"
                    >
                      <option value="ALL">Direct &amp; Regular</option>
                      <option value="Direct">Direct Plan</option>
                      <option value="Regular">Regular Plan</option>
                    </select>

                    <select
                      value={sortField}
                      onChange={(e) =>
                        setSortField(e.target.value as SortField)
                      }
                      aria-label="Sort mutual funds"
                      className="flex-1 px-2.5 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-200 focus:outline-none"
                    >
                      <option value="aumCr">Sort: AUM</option>
                      <option value="nav">Sort: NAV</option>
                      <option value="expenseRatioPct">Sort: Expense</option>
                      <option value="return1y">Sort: 1Y Return</option>
                      <option value="name">Sort: Name</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => setSortAsc((v) => !v)}
                      aria-label="Toggle sort direction"
                      className="px-2.5 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-300 hover:text-[#96C2C4] cursor-pointer"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Directory Results */}
              {paginatedFunds.length === 0 ? (
                <div className="bg-[#161E2A] border border-slate-800 rounded-xl p-10 text-center space-y-3">
                  <p className="text-sm text-slate-300">
                    No mutual funds match your current search or filter criteria.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {paginatedFunds.map((f) => {
                    const isSaved = mfState.savedFundIds.includes(f.id);
                    const isCompared = compareIds.includes(f.id);
                    return (
                      <article
                        key={f.id}
                        className="bg-[#161E2A] border border-slate-800/90 hover:border-slate-700 rounded-xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-[11px] font-mono text-[#6EA3A7]">
                                {f.amcName} · {f.planType} · {f.subCategory}
                              </div>
                              <button
                                type="button"
                                onClick={() => openFundDetails(f.id)}
                                className="text-left text-base font-semibold text-slate-100 hover:text-[#96C2C4] mt-0.5 cursor-pointer"
                              >
                                {f.name}
                              </button>
                            </div>
                            <span className="text-[10px] font-mono text-slate-400 border border-slate-800 bg-[#0F141C] px-2 py-1 rounded shrink-0">
                              Simulated Data
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
                            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-2.5">
                              <div className="font-sans text-[11px] text-slate-400">
                                Latest NAV
                              </div>
                              <div className="text-slate-100 font-bold mt-0.5">
                                {formatPrice(f.nav, '₹')}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {f.navDate}
                              </div>
                            </div>
                            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-2.5">
                              <div className="font-sans text-[11px] text-slate-400">
                                Sample AUM
                              </div>
                              <div className="text-slate-100 font-semibold mt-0.5">
                                ₹{f.aumCr.toLocaleString('en-IN')} Cr
                              </div>
                            </div>
                            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-2.5">
                              <div className="font-sans text-[11px] text-slate-400">
                                Expense Ratio
                              </div>
                              <div className="text-slate-100 font-semibold mt-0.5">
                                {f.expenseRatioPct.toFixed(2)}%
                              </div>
                            </div>
                            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-2.5">
                              <div className="font-sans text-[11px] text-slate-400">
                                1Y Sim Return
                              </div>
                              <div
                                className={`font-semibold mt-0.5 ${
                                  (f.returnsPct.y1 ?? 0) >= 0
                                    ? 'text-[#68AD87]'
                                    : 'text-[#CC7B82]'
                                }`}
                              >
                                {f.returnsPct.y1 === null
                                  ? 'N/A'
                                  : formatSignedPercent(f.returnsPct.y1)}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                            <span>
                              Riskometer:{' '}
                              <strong className="text-slate-200">
                                {f.riskLevel}
                              </strong>
                            </span>
                            <span>
                              Type:{' '}
                              <strong className="text-slate-200">
                                {f.fundType}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/80 text-xs">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleSavedFund(f.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border cursor-pointer ${
                                isSaved
                                  ? 'bg-slate-800 border-[#5F4E31] text-[#C89F5D]'
                                  : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <Bookmark className="w-3.5 h-3.5" />
                              <span>{isSaved ? 'Saved' : 'Save'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCompareFund(f.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border cursor-pointer ${
                                isCompared
                                  ? 'bg-slate-800 border-[#3B6D73] text-[#7BB1B4]'
                                  : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <Columns2 className="w-3.5 h-3.5" />
                              <span>{isCompared ? 'Compared' : 'Compare'}</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openFundDetails(f.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setTradeModal({ fund: f, mode: 'PURCHASE' })
                              }
                              className="px-3 py-1.5 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold cursor-pointer"
                            >
                              Virtual Invest
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between gap-3 bg-[#161E2A] border border-slate-800 rounded-xl px-4 py-3 text-xs">
                  <span className="text-slate-400 font-mono">
                    Page {safePage} of {totalPages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPage(p)}
                          className={`px-3 py-1.5 rounded border font-mono cursor-pointer ${
                            p === safePage
                              ? 'bg-[#2B6E73] border-[#3B7C82] text-slate-100 font-bold'
                              : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          {p}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 6. COMPARISON */}
          {activeTab === 'compare' && (
            <MfCompareView
              funds={SIMULATED_MUTUAL_FUNDS}
              compareIds={compareIds}
              onAddFund={(id) =>
                setCompareIds((prev) =>
                  prev.includes(id) || prev.length >= 4 ? prev : [...prev, id]
                )
              }
              onRemoveFund={(id) =>
                setCompareIds((prev) => prev.filter((x) => x !== id))
              }
              onOpenDetails={openFundDetails}
            />
          )}

          {/* 7 & 8. VIRTUAL PORTFOLIO */}
          {activeTab === 'portfolio' && (
            <MfPortfolioView
              funds={SIMULATED_MUTUAL_FUNDS}
              portfolioState={mfState}
              syncMode={syncMode}
              onOpenDetails={openFundDetails}
              onOpenTrade={(fund, mode) => setTradeModal({ fund, mode })}
              onResetPortfolio={() => persistState(resetMfPortfolio(mfState))}
              onBrowseDirectory={() => setActiveTab('directory')}
            />
          )}

          {/* 9. AI MUTUAL FUND EDUCATOR */}
          {activeTab === 'educator' && (
            <MfEducatorView
              funds={SIMULATED_MUTUAL_FUNDS}
              selectedFundId={educatorFundId}
              onSelectFundContext={setEducatorFundId}
            />
          )}

          {/* 10. LEARNING ACTIVITIES */}
          {activeTab === 'activities' && (
            <MfActivitiesView
              quizProgress={mfState.quizProgress}
              onSaveActivityResult={handleSaveQuizResult}
            />
          )}
        </>
      )}

      {/* Virtual Purchase / Redemption Modal */}
      {tradeModal && (
        <MfOrderModal
          fund={tradeModal.fund}
          initialMode={tradeModal.mode}
          portfolioState={mfState}
          onExecutePurchase={handlePurchase}
          onExecuteRedemption={handleRedemption}
          onClose={() => setTradeModal(null)}
        />
      )}
    </div>
  );
};
