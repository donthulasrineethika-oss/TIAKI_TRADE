import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  ClipboardList,
  Compass,
  Database,
  Eye,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LineChart,
  LogIn,
  LogOut,
  Menu,
  PieChart,
  Search,
  ShieldAlert,
  Star,
  User,
  Wallet,
  X,
} from 'lucide-react';
import {
  DEFAULT_WATCHLIST_IDS,
  PRACTICE_COMPANIES,
  PRACTICE_INDICES,
} from '../../data/practicePortalData';
import {
  OrderSide,
  PracticeCompany,
  PracticeIndex,
  PracticePortfolioState,
  PracticeSectorName,
  PracticeSectionId,
} from '../../types/practice';
import { formatINR, formatPrice, formatSignedPercent } from '../../utils/format';
import {
  cancelVirtualOrder,
  createInitialPracticePortfolioState,
  getAvailableCash,
  processPendingOrdersOnTick,
  resetPracticePortfolio,
  SubmitOrderInput,
  SubmitOrderResult,
  submitVirtualOrder,
} from '../../utils/practiceOrderEngine';
import {
  loadPracticePortfolioFromSupabase,
  PracticeSyncMode,
  syncPracticePortfolioToSupabase,
} from '../../utils/practiceSupabaseSync';
import { AiTutorContextHint } from '../../types/aiTutor';
import { UnifiedTutorInput } from '../../utils/aiTutorEngine';
import { CentralAiTutorView } from '../ai-tutor/CentralAiTutorView';
import { PortalStockChart } from '../PortalStockChart';
import { FundamentalsScreenerView } from './FundamentalsScreenerView';
import { HoldingsView } from './HoldingsView';
import { LearningCentreView } from './LearningCentreView';
import { MarketsView } from './MarketsView';
import { MarketDataAdminView } from './MarketDataAdminView';
import { MutualFundsView } from './MutualFundsView';
import { OrdersView } from './OrdersView';
import { PortfolioView } from './PortfolioView';
import { PracticeDashboardView } from './PracticeDashboardView';
import { StockDetailsView } from './StockDetailsView';
import { StockDirectoryView } from './StockDirectoryView';
import { TechnicalChartsView } from './TechnicalChartsView';
import { TransactionsView } from './TransactionsView';
import { VirtualOrderTicket } from './VirtualOrderTicket';
import { WatchlistView } from './WatchlistView';

interface PracticePortalShellProps {
  userId?: string | null;
  userEmail: string | null;
  isGuest: boolean;
  accessToken?: string | null;
  mode1Data: UnifiedTutorInput['mode1'];
  introProgress: UnifiedTutorInput['introProgress'];
  onBackToModeSelector: () => void;
  onSwitchToBlindMode: () => void;
  onSignOut: () => void;
  onRequestSignIn: () => void;
}

interface SidebarItem {
  id: PracticeSectionId;
  label: string;
  phaseNote?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'markets', label: 'Markets', icon: Compass },
  { id: 'stocks', label: 'Stocks', icon: Activity },
  { id: 'watchlist', label: 'Watchlist', icon: Eye },
  { id: 'details', label: 'Stock Details', icon: Building2 },
  { id: 'charts', label: 'Charts', icon: LineChart },
  { id: 'fundamentals', label: 'Fundamentals', icon: BarChart3 },
  { id: 'mutual-funds', label: 'Mutual Funds', icon: PieChart },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'holdings', label: 'Holdings', icon: Briefcase },
  { id: 'portfolio', label: 'Portfolio', icon: Wallet },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'learning-centre', label: 'Learning Centre', icon: GraduationCap },
  { id: 'ai-tutor', label: 'Central AI Tutor', icon: Bot },
  { id: 'market-data-admin', label: 'Admin: Market Data', icon: Database },
];

const VALID_COMPANY_IDS = new Set(PRACTICE_COMPANIES.map((c) => c.id));

function loadWatchlistFromStorage(storageKey: string): string[] {
  if (typeof window === 'undefined') return DEFAULT_WATCHLIST_IDS;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_WATCHLIST_IDS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_WATCHLIST_IDS;
    return parsed.filter(
      (id): id is string => typeof id === 'string' && VALID_COMPANY_IDS.has(id)
    );
  } catch {
    return DEFAULT_WATCHLIST_IDS;
  }
}

function loadPortfolioFromStorage(storageKey: string): PracticePortfolioState {
  if (typeof window === 'undefined') {
    return createInitialPracticePortfolioState();
  }
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return createInitialPracticePortfolioState();
    const parsed = JSON.parse(raw) as Partial<PracticePortfolioState>;
    if (
      typeof parsed.cashBalance !== 'number' ||
      !Number.isFinite(parsed.cashBalance) ||
      !Array.isArray(parsed.holdings) ||
      !Array.isArray(parsed.orders) ||
      !Array.isArray(parsed.transactions)
    ) {
      return createInitialPracticePortfolioState();
    }
    return {
      cashBalance: parsed.cashBalance,
      realisedPnl:
        typeof parsed.realisedPnl === 'number' &&
        Number.isFinite(parsed.realisedPnl)
          ? parsed.realisedPnl
          : 0,
      holdings: parsed.holdings,
      orders: parsed.orders,
      transactions: parsed.transactions,
    };
  } catch {
    return createInitialPracticePortfolioState();
  }
}

export const PracticePortalShell: React.FC<PracticePortalShellProps> = ({
  userId = null,
  userEmail,
  isGuest,
  accessToken = null,
  mode1Data,
  introProgress,
  onBackToModeSelector,
  onSwitchToBlindMode,
  onSignOut,
  onRequestSignIn,
}) => {
  const [activeSection, setActiveSection] =
    useState<PracticeSectionId>('dashboard');
  const [selectedStockId, setSelectedStockId] = useState<string>(
    PRACTICE_COMPANIES[0].id
  );
  const [tutorHint, setTutorHint] = useState<AiTutorContextHint>({
    originMode: 'practice',
    originSection: 'dashboard',
  });
  const [tutorReturnSection, setTutorReturnSection] =
    useState<PracticeSectionId>('dashboard');
  const [selectedSector, setSelectedSector] =
    useState<PracticeSectorName | null>(null);
  const ownerKey = userId ?? userEmail ?? (isGuest ? 'guest' : 'learner');
  const watchlistStorageKey = `time_machine_practice_wl_v1_${userEmail ?? (isGuest ? 'guest' : 'learner')}`;
  const tradeStorageKey = `time_machine_practice_trade_v1_${ownerKey}`;

  const [watchlistIds, setWatchlistIds] = useState<string[]>(() =>
    loadWatchlistFromStorage(watchlistStorageKey)
  );
  const [portfolioState, setPortfolioState] = useState<PracticePortfolioState>(
    () => loadPortfolioFromStorage(tradeStorageKey)
  );
  const [syncMode, setSyncMode] = useState<PracticeSyncMode>('guest_local');
  const [marketOpen, setMarketOpen] = useState<boolean>(true);
  const [tickCount, setTickCount] = useState<number>(0);
  const [priceMoves, setPriceMoves] = useState<Record<string, number>>({});
  const [indexMoves, setIndexMoves] = useState<Record<string, number>>({});
  const [tickFillNotice, setTickFillNotice] = useState<string | null>(null);

  const [quickOrderOpen, setQuickOrderOpen] = useState<boolean>(false);
  const [quickOrderSide, setQuickOrderSide] = useState<OrderSide>('BUY');
  const [quickOrderTriggerKey, setQuickOrderTriggerKey] = useState<number>(0);

  useEffect(() => {
    setWatchlistIds(loadWatchlistFromStorage(watchlistStorageKey));
  }, [watchlistStorageKey]);

  useEffect(() => {
    const localState = loadPortfolioFromStorage(tradeStorageKey);
    setPortfolioState(localState);

    if (!userId || isGuest) {
      setSyncMode('guest_local');
      return;
    }

    let cancelled = false;
    loadPracticePortfolioFromSupabase(userId).then(({ state, mode }) => {
      if (cancelled) return;
      setSyncMode(mode);
      if (mode === 'cloud_synced' && state) {
        setPortfolioState(state);
        try {
          window.localStorage.setItem(tradeStorageKey, JSON.stringify(state));
        } catch {
          // Ignore storage errors
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isGuest, tradeStorageKey, userId]);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const mainTopRef = useRef<HTMLDivElement | null>(null);

  const virtualBalance = getAvailableCash(portfolioState);

  const liveCompanies = useMemo<PracticeCompany[]>(() => {
    return PRACTICE_COMPANIES.map((c) => {
      const ltp = priceMoves[c.id] ?? c.ltp;
      return {
        ...c,
        ltp,
        dayHigh: Math.max(c.dayHigh, ltp),
        dayLow: Math.min(c.dayLow, ltp),
      };
    });
  }, [priceMoves]);

  const liveIndices = useMemo<PracticeIndex[]>(() => {
    return PRACTICE_INDICES.map((idx) => ({
      ...idx,
      value: indexMoves[idx.id] ?? idx.value,
    }));
  }, [indexMoves]);

  const selectedCompany =
    liveCompanies.find((c) => c.id === selectedStockId) ?? liveCompanies[0];

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return liveCompanies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.ticker.toLowerCase().includes(q) ||
        c.sector.toLowerCase().includes(q)
    );
  }, [liveCompanies, searchQuery]);

  const navigateSection = (section: PracticeSectionId) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    setProfileOpen(false);
    mainTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openCentralTutor = (
    originSection: PracticeSectionId,
    opts?: {
      stockId?: string | null;
      fundId?: string | null;
      prompt?: string;
    }
  ) => {
    setTutorReturnSection(originSection);
    setTutorHint({
      originMode: 'practice',
      originSection,
      selectedCompanyId: opts?.stockId ?? null,
      selectedFundId: opts?.fundId ?? null,
      initialPrompt: opts?.prompt ?? null,
    });
    navigateSection('ai-tutor');
  };

  const handleSelectStock = (
    companyId: string,
    targetSection: PracticeSectionId = 'details'
  ) => {
    setSelectedStockId(companyId);
    setSearchQuery('');
    setSearchOpen(false);
    navigateSection(targetSection);
  };

  const handleSelectSector = (sector: PracticeSectorName) => {
    setSelectedSector(sector);
    navigateSection('markets');
  };

  const savePortfolioState = (next: PracticePortfolioState) => {
    try {
      window.localStorage.setItem(tradeStorageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    if (userId && !isGuest) {
      syncPracticePortfolioToSupabase(userId, next).then(({ mode }) => {
        setSyncMode(mode);
      });
    }
  };

  const handleSubmitOrder = (input: SubmitOrderInput): SubmitOrderResult => {
    const result = submitVirtualOrder(portfolioState, input);
    if (result.ok) {
      setPortfolioState(result.nextState);
      savePortfolioState(result.nextState);
    }
    return result;
  };

  const handleCancelOrder = (orderId: string) => {
    setPortfolioState((prev) => {
      const next = cancelVirtualOrder(prev, orderId);
      savePortfolioState(next);
      return next;
    });
  };

  const handleResetPortfolio = () => {
    setPortfolioState((prev) => {
      const resetState = resetPracticePortfolio(prev);
      savePortfolioState(resetState);
      return resetState;
    });
    setTickFillNotice(null);
  };

  const handleOpenOrderTicket = (companyId: string, side: OrderSide = 'BUY') => {
    setSelectedStockId(companyId);
    setQuickOrderSide(side);
    setQuickOrderTriggerKey((k) => k + 1);
    setQuickOrderOpen(true);
  };

  const handleSimulateTick = () => {
    const nextTick = tickCount + 1;
    setTickCount(nextTick);

    const nextPrices: Record<string, number> = { ...priceMoves };
    PRACTICE_COMPANIES.forEach((c, idx) => {
      const current = priceMoves[c.id] ?? c.ltp;
      const pctSwing = Math.sin(nextTick * 1.65 + idx * 2.1) * 0.028;
      nextPrices[c.id] = Number(Math.max(20, current * (1 + pctSwing)).toFixed(2));
    });
    setPriceMoves(nextPrices);

    setIndexMoves((prev) => {
      const next: Record<string, number> = { ...prev };
      PRACTICE_INDICES.forEach((idxItem, i) => {
        const current = prev[idxItem.id] ?? idxItem.value;
        const swing = Math.sin(nextTick * 1.4 + i * 1.1) * 0.008;
        next[idxItem.id] = Number((current * (1 + swing)).toFixed(2));
      });
      return next;
    });

    const updatedCompanies: PracticeCompany[] = PRACTICE_COMPANIES.map((c) => {
      const ltp = nextPrices[c.id] ?? c.ltp;
      return {
        ...c,
        ltp,
        dayHigh: Math.max(c.dayHigh, ltp),
        dayLow: Math.min(c.dayLow, ltp),
      };
    });

    setPortfolioState((prev) => {
      const { nextState, filledSummaries } = processPendingOrdersOnTick(
        prev,
        updatedCompanies
      );
      if (filledSummaries.length > 0) {
        savePortfolioState(nextState);
        setTickFillNotice(
          `Simulated price move filled pending limit order(s): ${filledSummaries.join(' · ')}`
        );
      }
      return nextState;
    });
  };

  const saveWatchlist = (nextIds: string[]) => {
    try {
      window.localStorage.setItem(watchlistStorageKey, JSON.stringify(nextIds));
    } catch {
      // Ignore storage quota errors
    }
  };

  const toggleWatchlist = (companyId: string) => {
    setWatchlistIds((prev) => {
      const next = prev.includes(companyId)
        ? prev.filter((id) => id !== companyId)
        : [...prev, companyId];
      saveWatchlist(next);
      return next;
    });
  };

  const handleResetWatchlist = () => {
    setWatchlistIds(DEFAULT_WATCHLIST_IDS);
    saveWatchlist(DEFAULT_WATCHLIST_IDS);
  };

  const dayDiff = selectedCompany.ltp - selectedCompany.prevClose;
  const dayPct = (dayDiff / selectedCompany.prevClose) * 100;
  const inWatchlist = watchlistIds.includes(selectedCompany.id);

  return (
    <div className="min-h-screen flex flex-col bg-[#0F141C] text-slate-100 pb-16 lg:pb-0">
      {/* Mode 2 Desktop & Mobile Top Navigation */}
      <header className="border-b border-slate-800/90 bg-[#131A24]">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand + Mobile Menu */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle section menu"
              className="lg:hidden p-2 rounded-lg bg-[#161E2A] border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onBackToModeSelector}
              className="font-display text-lg font-bold tracking-wider text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E888E] rounded"
            >
              TIAKI_LEARN
            </button>
          </div>

          {/* Center: Top Navigation Links + Live Stock Search */}
          <div className="hidden lg:flex items-center gap-5 flex-1 max-w-3xl justify-center">
            <nav
              aria-label="Portal top navigation"
              className="flex items-center gap-5 text-xs font-medium shrink-0"
            >
              <button
                type="button"
                onClick={() => navigateSection('dashboard')}
                className={`py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                  activeSection === 'dashboard'
                    ? 'text-[#7BB1B4] border-[#538F94]'
                    : 'text-slate-300 border-transparent hover:text-white'
                }`}
              >
                Market Overview
              </button>
              <button
                type="button"
                onClick={() => navigateSection('watchlist')}
                className={`py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                  activeSection === 'watchlist'
                    ? 'text-[#7BB1B4] border-[#538F94]'
                    : 'text-slate-300 border-transparent hover:text-white'
                }`}
              >
                Watchlist ({watchlistIds.length})
              </button>
              <button
                type="button"
                onClick={() => navigateSection('portfolio')}
                className={`py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                  activeSection === 'portfolio'
                    ? 'text-[#7BB1B4] border-[#538F94]'
                    : 'text-slate-300 border-transparent hover:text-white'
                }`}
              >
                Portfolio
              </button>
              <button
                type="button"
                onClick={() => openCentralTutor(activeSection)}
                className={`inline-flex items-center gap-1 py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                  activeSection === 'ai-tutor'
                    ? 'text-[#7BB1B4] border-[#538F94]'
                    : 'text-[#6EA3A7] border-transparent hover:text-[#A4CDCF]'
                }`}
              >
                <Bot className="w-3.5 h-3.5 shrink-0" />
                <span>AI Tutor</span>
              </button>
            </nav>

            {/* Stock Search Input */}
            <div className="relative flex-1 max-w-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search stock or ticker..."
                  aria-label="Search stock by name or ticker"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0F141C] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
                />
              </div>

              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-[#161E2A] border border-slate-700 rounded-xl shadow-sm shadow-black/25 z-40 overflow-hidden">
                  {searchResults.length === 0 ? (
                    <div className="px-3.5 py-3 text-xs text-slate-400">
                      No fictional companies matched "{searchQuery}".
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/70">
                      {searchResults.map((c) => {
                        const pct = ((c.ltp - c.prevClose) / c.prevClose) * 100;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => handleSelectStock(c.id, 'details')}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-slate-800/70 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-slate-100 truncate">
                                {c.name}
                              </div>
                              <div className="text-[11px] font-mono text-[#6EA3A7]">
                                {c.ticker} · {c.sector}
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums text-xs shrink-0">
                              <div className="text-slate-100">
                                {formatPrice(c.ltp, '₹')}
                              </div>
                              <div
                                className={
                                  pct >= 0
                                    ? 'text-[#68AD87]'
                                    : 'text-[#CC7B82]'
                                }
                              >
                                {formatSignedPercent(pct)}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Virtual Balance, Learning Help & Profile */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="text-right hidden sm:block pr-2 border-r border-slate-800">
              <div className="text-[10px] font-mono text-slate-400">
                Virtual Balance
              </div>
              <div className="text-xs font-mono font-bold text-[#68AD87] tabular-nums">
                {formatINR(virtualBalance)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161E2A] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 whitespace-nowrap cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#6EA3A7] shrink-0" />
              <span className="hidden sm:inline">Learning Help</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 whitespace-nowrap cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-[#7BB1B4] shrink-0" />
                <span className="hidden sm:inline">Profile</span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-[#161E2A] border border-slate-700 rounded-xl p-3.5 space-y-3 shadow-sm shadow-black/25 z-40">
                  <div className="pb-2.5 border-b border-slate-800">
                    <div className="text-[11px] font-mono text-slate-400">
                      Signed-in Learner
                    </div>
                    <div className="text-xs font-medium text-slate-100 truncate mt-0.5">
                      {userEmail ?? (isGuest ? 'Guest Mode (Local)' : 'Learner')}
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <button
                      type="button"
                      onClick={onSwitchToBlindMode}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 text-[#7BB1B4] font-medium cursor-pointer"
                    >
                      Switch to Mode 1: Blind Time Machine
                    </button>
                    <button
                      type="button"
                      onClick={onBackToModeSelector}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
                    >
                      Mode Selector
                    </button>
                    {userEmail ? (
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 text-[#D68B92] flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 shrink-0" />
                        <span>Sign Out</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onRequestSignIn}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 text-[#79B895] flex items-center gap-2 cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5 shrink-0" />
                        <span>Sign In</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Search Strip */}
        <div className="lg:hidden px-4 pb-3 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search stock or ticker..."
              aria-label="Mobile search stock"
              className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
            />
            {searchOpen && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 bg-[#161E2A] border border-slate-700 rounded-xl shadow-sm shadow-black/25 z-40 max-h-64 overflow-y-auto divide-y divide-slate-800/70">
                {searchResults.length === 0 ? (
                  <div className="px-3.5 py-3 text-xs text-slate-400">
                    No matching companies.
                  </div>
                ) : (
                  searchResults.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectStock(c.id, 'details')}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-slate-800/70 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="text-xs text-slate-100 truncate">
                        {c.name} ({c.ticker})
                      </span>
                      <span className="text-xs font-mono text-[#7BB1B4] shrink-0">
                        {formatPrice(c.ltp, '₹')}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="text-right font-mono tabular-nums shrink-0">
            <div className="text-[10px] text-slate-400">Virtual</div>
            <div className="text-xs font-semibold text-[#68AD87]">
              {formatINR(virtualBalance)}
            </div>
          </div>
        </div>

        {/* Collapsible Mobile Sidebar Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile portal sections"
            className="lg:hidden border-t border-slate-800 bg-[#161E2A] px-4 py-3 grid grid-cols-2 gap-1.5 max-h-80 overflow-y-auto"
          >
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateSection(item.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs text-left cursor-pointer ${
                    active
                      ? 'bg-slate-800 text-[#7BB1B4] font-medium'
                      : 'text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Desktop Sidebar + Content Workspace */}
      <div className="flex-1 w-full max-w-[1520px] mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Left Navigation Sidebar (13 sections) */}
        <aside
          aria-label="Mode 2 portal navigation"
          className="hidden lg:block lg:col-span-3 xl:col-span-2 bg-[#161E2A] border border-slate-800/90 rounded-xl p-2.5 lg:sticky lg:top-5 lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto"
        >
          <div className="px-2.5 py-2 mb-1 border-b border-slate-800/80 text-[11px] font-mono text-slate-400">
            Smart Investment Practice
          </div>
          <nav className="space-y-0.5">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateSection(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-800 text-[#7BB1B4] font-medium'
                      : 'text-slate-300 hover:bg-slate-900/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.phaseNote && (
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">
                      {item.phaseNote}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Viewport */}
        <main
          ref={mainTopRef}
          className="lg:col-span-9 xl:col-span-10 space-y-5 min-w-0 scroll-mt-4"
        >
          {/* Persistent Simulated Data Safety Banner + Quick Order Trigger */}
          <div className="bg-[#161E2A] border border-[#54462D] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-mono font-semibold text-[#C89F5D]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>SIMULATED EDUCATIONAL DATA — VIRTUAL MONEY ONLY</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-slate-400 hidden sm:inline">
                Mode 2 · Smart Investment Practice · No real brokerage orders
              </span>
              <button
                type="button"
                onClick={() => handleOpenOrderTicket(selectedCompany.id, 'BUY')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs whitespace-nowrap cursor-pointer"
              >
                <ClipboardList className="w-3.5 h-3.5 shrink-0" />
                <span>Quick Order</span>
              </button>
            </div>
          </div>

          {tickFillNotice && (
            <div className="bg-[#172B23] border border-[#2D5544] rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#9BC7AE]">
              <span>{tickFillNotice}</span>
              <button
                type="button"
                onClick={() => setTickFillNotice(null)}
                aria-label="Dismiss order fill notification"
                className="text-[#79B895] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeSection === 'dashboard' && (
            <PracticeDashboardView
              indices={liveIndices}
              companies={liveCompanies}
              marketOpen={marketOpen}
              onToggleMarketOpen={() => setMarketOpen((v) => !v)}
              onSimulateTick={handleSimulateTick}
              onSelectStock={handleSelectStock}
              onSelectSector={handleSelectSector}
              onNavigateSection={navigateSection}
            />
          )}

          {activeSection === 'markets' && (
            <MarketsView
              indices={liveIndices}
              companies={liveCompanies}
              selectedSector={selectedSector}
              onSelectSector={setSelectedSector}
              onSelectStock={handleSelectStock}
              onSimulateTick={handleSimulateTick}
            />
          )}

          {activeSection === 'stocks' && (
            <StockDirectoryView
              companies={liveCompanies}
              watchlistIds={watchlistIds}
              onToggleWatchlist={toggleWatchlist}
              onSelectStock={handleSelectStock}
            />
          )}

          {activeSection === 'watchlist' && (
            <WatchlistView
              companies={liveCompanies}
              watchlistIds={watchlistIds}
              onToggleWatchlist={toggleWatchlist}
              onResetWatchlist={handleResetWatchlist}
              onSelectStock={handleSelectStock}
              onNavigateSection={navigateSection}
            />
          )}

          {activeSection === 'details' && (
            <StockDetailsView
              companies={liveCompanies}
              selectedCompany={selectedCompany}
              watchlistIds={watchlistIds}
              onToggleWatchlist={toggleWatchlist}
              onSelectStock={handleSelectStock}
              onSimulateTick={handleSimulateTick}
              onNavigateSection={navigateSection}
              onOpenOrderTicket={handleOpenOrderTicket}
              onAskAiTutor={(companyId, prompt) =>
                openCentralTutor('details', { stockId: companyId, prompt })
              }
            />
          )}

          {activeSection === 'charts' && (
            <TechnicalChartsView
              companies={liveCompanies}
              selectedCompany={selectedCompany}
              onSelectCompanyId={setSelectedStockId}
              onOpenDetails={(id) => handleSelectStock(id, 'details')}
              onSimulateTick={handleSimulateTick}
              onOpenOrderTicket={handleOpenOrderTicket}
              onAskAiTutor={(stockId, prompt) =>
                openCentralTutor('charts', { stockId, prompt })
              }
            />
          )}

          {activeSection === 'fundamentals' && (
            <FundamentalsScreenerView
              companies={liveCompanies}
              onSelectStock={handleSelectStock}
              onSimulateTick={handleSimulateTick}
            />
          )}

          {activeSection === 'mutual-funds' && (
            <MutualFundsView
              userId={userId}
              userEmail={userEmail}
              isGuest={isGuest}
              onOpenCentralTutor={(fundId, prompt) =>
                openCentralTutor('mutual-funds', { fundId: fundId ?? null, prompt })
              }
            />
          )}

          {activeSection === 'orders' && (
            <OrdersView
              companies={liveCompanies}
              selectedCompanyId={selectedCompany.id}
              onSelectCompanyId={setSelectedStockId}
              portfolioState={portfolioState}
              onSubmitOrder={handleSubmitOrder}
              onCancelOrder={handleCancelOrder}
              onSimulateTick={handleSimulateTick}
              onResetPortfolio={handleResetPortfolio}
              onSelectStock={handleSelectStock}
            />
          )}

          {activeSection === 'holdings' && (
            <HoldingsView
              companies={liveCompanies}
              portfolioState={portfolioState}
              onSimulateTick={handleSimulateTick}
              onSelectStock={handleSelectStock}
              onOpenOrderTicket={handleOpenOrderTicket}
              onNavigateSection={navigateSection}
            />
          )}

          {activeSection === 'portfolio' && (
            <PortfolioView
              companies={liveCompanies}
              portfolioState={portfolioState}
              syncMode={syncMode}
              onSimulateTick={handleSimulateTick}
              onNavigateSection={navigateSection}
              onAskAiTutor={(prompt) => openCentralTutor('portfolio', { prompt })}
            />
          )}

          {activeSection === 'transactions' && (
            <TransactionsView
              portfolioState={portfolioState}
              onSelectStock={handleSelectStock}
              onNavigateSection={navigateSection}
            />
          )}

          {activeSection === 'learning-centre' && (
            <LearningCentreView
              userId={userId}
              userEmail={userEmail}
              isGuest={isGuest}
              onOpenCentralTutor={(prompt) =>
                openCentralTutor('learning-centre', { prompt })
              }
            />
          )}

          {activeSection === 'ai-tutor' && (
            <CentralAiTutorView
              userId={userId}
              userEmail={userEmail}
              isGuest={isGuest}
              accessToken={accessToken}
              mode1Data={mode1Data}
              introProgress={introProgress}
              livePracticeCompanies={liveCompanies}
              livePracticePortfolio={portfolioState}
              liveWatchlistIds={watchlistIds}
              contextHint={tutorHint}
              onBack={() => navigateSection(tutorReturnSection)}
              onBackLabel={`Back to ${
                SIDEBAR_ITEMS.find((s) => s.id === tutorReturnSection)?.label ??
                'Dashboard'
              }`}
              onOpenLearningCentre={() => navigateSection('learning-centre')}
            />
          )}

          {activeSection === 'market-data-admin' && (
            <MarketDataAdminView
              supabaseAccessToken={accessToken}
              userEmail={userEmail}
            />
          )}

          {activeSection !== 'dashboard' &&
            activeSection !== 'markets' &&
            activeSection !== 'stocks' &&
            activeSection !== 'watchlist' &&
            activeSection !== 'details' &&
            activeSection !== 'charts' &&
            activeSection !== 'fundamentals' &&
            activeSection !== 'mutual-funds' &&
            activeSection !== 'orders' &&
            activeSection !== 'holdings' &&
            activeSection !== 'portfolio' &&
            activeSection !== 'transactions' &&
            activeSection !== 'learning-centre' &&
            activeSection !== 'ai-tutor' &&
            activeSection !== 'market-data-admin' && (
              <div className="space-y-5">
                {/* Preview for Upcoming Phases (Phase 3–9) */}
                <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
                    <div>
                      <div className="text-xs font-mono text-[#6EA3A7]">
                        Selected Section:{' '}
                        {SIDEBAR_ITEMS.find((s) => s.id === activeSection)?.label}{' '}
                        (Preview Ready · Full Interactive Build in{' '}
                        {SIDEBAR_ITEMS.find((s) => s.id === activeSection)
                          ?.phaseNote ?? 'Next Phase'}
                        )
                      </div>
                      <h2 className="text-xl font-semibold text-slate-100 mt-1">
                        {selectedCompany.name} ({selectedCompany.ticker})
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">
                        {selectedCompany.exchange} · {selectedCompany.sector} ·{' '}
                        {selectedCompany.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-lg font-bold text-slate-100">
                          {formatPrice(selectedCompany.ltp, '₹')}
                        </div>
                        <div
                          className={`text-xs ${
                            dayDiff >= 0 ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                          }`}
                        >
                          {formatSignedPercent(dayPct)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleWatchlist(selectedCompany.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                          inWatchlist
                            ? 'bg-slate-800 text-[#C89F5D] border-[#54462D]'
                            : 'bg-[#0F141C] text-slate-200 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Sample Chart Preview */}
                  <PortalStockChart
                    ticker={selectedCompany.ticker}
                    candles={selectedCompany.charts['1M']}
                    timeframe="1M"
                    onTimeframeChange={() => {}}
                    showMa={true}
                    showSupportResistance={true}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="text-xs text-slate-400">
                      Full interactive tools for{' '}
                      <strong className="text-slate-200">
                        {SIDEBAR_ITEMS.find((s) => s.id === activeSection)?.label}
                      </strong>{' '}
                      arrive in{' '}
                      {SIDEBAR_ITEMS.find((s) => s.id === activeSection)
                        ?.phaseNote ?? 'the next phase'}
                      . Meanwhile, you can explore the full 6-tab Stock Details
                      or Directory.
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigateSection('orders')}
                        className="px-4 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-[#79B895] font-medium text-xs whitespace-nowrap cursor-pointer"
                      >
                        Open Orders &amp; Holdings
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateSection('details')}
                        className="px-4 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-slate-200 font-medium text-xs whitespace-nowrap cursor-pointer"
                      >
                        Open Stock Details
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateSection('dashboard')}
                        className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs whitespace-nowrap cursor-pointer"
                      >
                        Back to Market Dashboard
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
        </main>
      </div>

      {/* Mobile Bottom Quick Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#131A24] border-t border-slate-800 px-2 py-1.5 flex items-center justify-around z-30"
      >
        {(
          [
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'markets', label: 'Markets', icon: Compass },
            { id: 'stocks', label: 'Stocks', icon: Activity },
            { id: 'orders', label: 'Orders', icon: ClipboardList },
            { id: 'portfolio', label: 'Portfolio', icon: Wallet },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateSection(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded text-[11px] cursor-pointer ${
                active ? 'text-[#7BB1B4] font-medium' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Learning Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-[#161E2A] border border-slate-700 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#7BB1B4]">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Smart Investment Practice — Learning Guide</span>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close learning help"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
              <p>
                Mode 2 simulates an Indian stock-market portal using fictional
                companies and ₹1,00,000 in virtual cash. Nothing here connects
                to a real broker or offers investment recommendations.
              </p>
              <p>
                <strong className="text-slate-100">
                  Phase 1–7 Active Now:
                </strong>{' '}
                Explore Market Overview, NIFTY 50 &amp; SENSEX sample indices,
                7 industry sectors, full Stock Directory, Watchlist comparison,
                6-tab Stock Details, the Virtual BUY/SELL Order Engine,
                Holdings with sector allocation, Portfolio net worth with Explain
                This, read-only Transactions history, Technical Charts (Candles,
                Line, SMA/EMA, RSI 14), the Fundamentals Screener (12 filters and
                7 presets), the Mutual Funds Module (₹1,00,000 separate MF
                sandbox, NAV charts, AI MF Educator), and the Complete Learning
                Centre (10 courses, 30 lessons, quizzes, 6 activities, bookmarks,
                and downloadable certificates).
              </p>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick-Order Slide-Over Panel */}
      {quickOrderOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick Virtual Order Panel"
          className="fixed inset-0 bg-black/70 z-50 flex justify-end"
        >
          <div className="w-full max-w-md bg-[#0F141C] border-l border-slate-800 h-full overflow-y-auto p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <div className="text-[11px] font-mono text-[#6EA3A7]">
                  Quick Order Panel · Simulated Practice
                </div>
                <h2 className="text-sm font-semibold text-slate-100">
                  {selectedCompany.name} ({selectedCompany.ticker})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setQuickOrderOpen(false)}
                aria-label="Close quick order panel"
                className="p-1.5 rounded-lg bg-[#161E2A] border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <VirtualOrderTicket
              companies={liveCompanies}
              selectedCompanyId={selectedCompany.id}
              onSelectCompanyId={setSelectedStockId}
              initialSide={quickOrderSide}
              sideTriggerKey={quickOrderTriggerKey}
              portfolioState={portfolioState}
              onSubmitOrder={handleSubmitOrder}
              onViewOrders={() => {
                setQuickOrderOpen(false);
                navigateSection('orders');
              }}
              compact
            />
          </div>
        </div>
      )}
    </div>
  );
};
