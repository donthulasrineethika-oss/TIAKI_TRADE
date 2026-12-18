import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Info,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { PRACTICE_SECTORS } from '../../data/practicePortalData';
import {
  PracticeCompany,
  PracticeSectorName,
  PracticeSectionId,
} from '../../types/practice';
import { formatPrice } from '../../utils/format';
import {
  computeCompanyScreenerRow,
  countActiveScreenerFilters,
  createEmptyScreenerFilters,
  MarketCapTier,
  matchesScreenerFilters,
  SCREENER_PRESETS,
  ScreenerFilterCriteria,
  ScreenerMetricsRow,
  ScreenerPresetId,
  ScreenerSortKey,
  sortScreenerRows,
} from '../../utils/fundamentalScreener';
import { MarketDataNotice } from '../common/MarketDataNotice';

interface FundamentalsScreenerViewProps {
  companies: PracticeCompany[];
  onSelectStock: (companyId: string, targetSection?: PracticeSectionId) => void;
  onSimulateTick: () => void;
}

type ScreenerExplainKey =
  | 'pe'
  | 'pb'
  | 'roeRoce'
  | 'de'
  | 'dividend'
  | 'epsGrowth';

interface RangeFieldConfig {
  label: string;
  unit: string;
  minKey: keyof ScreenerFilterCriteria;
  maxKey: keyof ScreenerFilterCriteria;
  minPlaceholder: string;
  maxPlaceholder: string;
  step?: string;
}

const RANGE_FIELDS: RangeFieldConfig[] = [
  {
    label: 'Market Cap',
    unit: '₹ Cr',
    minKey: 'marketCapMin',
    maxKey: 'marketCapMax',
    minPlaceholder: 'e.g. 10000',
    maxPlaceholder: 'e.g. 75000',
    step: '500',
  },
  {
    label: 'Current Price',
    unit: '₹',
    minKey: 'priceMin',
    maxKey: 'priceMax',
    minPlaceholder: 'e.g. 200',
    maxPlaceholder: 'e.g. 1500',
    step: '10',
  },
  {
    label: 'P/E Ratio',
    unit: 'x',
    minKey: 'peMin',
    maxKey: 'peMax',
    minPlaceholder: 'e.g. 10',
    maxPlaceholder: 'e.g. 25',
    step: '0.5',
  },
  {
    label: 'P/B Ratio',
    unit: 'x',
    minKey: 'pbMin',
    maxKey: 'pbMax',
    minPlaceholder: 'e.g. 1',
    maxPlaceholder: 'e.g. 4',
    step: '0.1',
  },
  {
    label: 'ROE',
    unit: '%',
    minKey: 'roeMin',
    maxKey: 'roeMax',
    minPlaceholder: 'e.g. 15',
    maxPlaceholder: 'e.g. 30',
    step: '0.5',
  },
  {
    label: 'ROCE',
    unit: '%',
    minKey: 'roceMin',
    maxKey: 'roceMax',
    minPlaceholder: 'e.g. 15',
    maxPlaceholder: 'e.g. 35',
    step: '0.5',
  },
  {
    label: 'Debt-to-Equity',
    unit: 'x',
    minKey: 'deMin',
    maxKey: 'deMax',
    minPlaceholder: 'e.g. 0',
    maxPlaceholder: 'e.g. 0.5',
    step: '0.05',
  },
  {
    label: 'Dividend Yield',
    unit: '%',
    minKey: 'divMin',
    maxKey: 'divMax',
    minPlaceholder: 'e.g. 1.0',
    maxPlaceholder: 'e.g. 3.0',
    step: '0.1',
  },
  {
    label: 'EPS',
    unit: '₹',
    minKey: 'epsMin',
    maxKey: 'epsMax',
    minPlaceholder: 'e.g. 15',
    maxPlaceholder: 'e.g. 100',
    step: '1',
  },
  {
    label: 'Revenue Growth',
    unit: '%',
    minKey: 'revGrowthMin',
    maxKey: 'revGrowthMax',
    minPlaceholder: 'e.g. 10',
    maxPlaceholder: 'e.g. 30',
    step: '0.5',
  },
  {
    label: 'Profit Growth',
    unit: '%',
    minKey: 'profitGrowthMin',
    maxKey: 'profitGrowthMax',
    minPlaceholder: 'e.g. 12',
    maxPlaceholder: 'e.g. 35',
    step: '0.5',
  },
];

const EXPLAIN_METRICS: Record<
  ScreenerExplainKey,
  { title: string; meaning: string; watchOut: string }
> = {
  pe: {
    title: 'P/E Ratio (Price to Earnings)',
    meaning:
      'Shows how many rupees of share price investors are paying for every ₹1 of annual net profit per share (Price ÷ EPS).',
    watchOut:
      'A low P/E does not automatically mean "cheap"—profits may be slowing, while fast-growing firms often trade at higher P/E.',
  },
  pb: {
    title: 'P/B Ratio (Price to Book Value)',
    meaning:
      'Compares the share price against net accounting asset value per share (assets minus liabilities). Widely used for banks and lenders.',
    watchOut:
      'Software and asset-light consumer brands naturally have higher P/B ratios because brand value and code are not fully on the balance sheet.',
  },
  roeRoce: {
    title: 'ROE vs. ROCE',
    meaning:
      'ROE measures profit earned on shareholders’ equity, whereas ROCE measures operating profit earned on total capital employed (equity + debt).',
    watchOut:
      'A company with heavy debt can show a deceptively high ROE while its ROCE stays modest—always check both together.',
  },
  de: {
    title: 'Debt-to-Equity (D/E)',
    meaning:
      'Compares total borrowings against shareholders’ equity. Lower ratios generally indicate stronger financial cushion during slowdowns.',
    watchOut:
      'Banks and NBFCs naturally carry high Debt/Equity because customer deposits and institutional borrowings are their raw inventory.',
  },
  dividend: {
    title: 'Dividend Yield (%)',
    meaning:
      'Annual cash dividend divided by current share price, expressed as a percentage return from cash payouts.',
    watchOut:
      'Yield rises mechanically if a stock price crashes—verify profit stability before assuming a dividend will continue.',
  },
  epsGrowth: {
    title: 'EPS, Revenue Growth & Profit Growth',
    meaning:
      'EPS is net profit per share. Revenue Growth tracks top-line sales momentum, while Profit Growth tracks bottom-line earnings expansion.',
    watchOut:
      'Sustainable businesses grow profits alongside sales and operating cash flow rather than through one-off accounting gains.',
  },
};

export const FundamentalsScreenerView: React.FC<
  FundamentalsScreenerViewProps
> = ({ companies, onSelectStock, onSimulateTick }) => {
  const [draftFilters, setDraftFilters] = useState<ScreenerFilterCriteria>(() =>
    createEmptyScreenerFilters()
  );
  const [appliedFilters, setAppliedFilters] = useState<ScreenerFilterCriteria>(
    () => createEmptyScreenerFilters()
  );
  const [activePresetId, setActivePresetId] =
    useState<ScreenerPresetId | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortKey, setSortKey] = useState<ScreenerSortKey>('marketCapCr');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [pageSize, setPageSize] = useState<number>(5);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [filtersExpanded, setFiltersExpanded] = useState<boolean>(true);
  const [activeExplain, setActiveExplain] =
    useState<ScreenerExplainKey | null>(null);

  // Precompute fundamental rows matching StockDetailsView calculations
  const allRows = useMemo<ScreenerMetricsRow[]>(
    () => companies.map((company) => computeCompanyScreenerRow(company)),
    [companies]
  );

  // Filter & sort rows using appliedFilters + live search query
  const filteredAndSortedRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = allRows.filter((row) => {
      if (
        q &&
        !row.company.name.toLowerCase().includes(q) &&
        !row.company.ticker.toLowerCase().includes(q) &&
        !row.company.sector.toLowerCase().includes(q)
      ) {
        return false;
      }
      return matchesScreenerFilters(row, appliedFilters);
    });

    return sortScreenerRows(matched, sortKey, sortAsc);
  }, [allRows, appliedFilters, searchQuery, sortAsc, sortKey]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedRows.length / pageSize)
  );
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRows = useMemo(() => {
    const startIdx = (safePage - 1) * pageSize;
    return filteredAndSortedRows.slice(startIdx, startIdx + pageSize);
  }, [filteredAndSortedRows, pageSize, safePage]);

  const activeFilterCount = useMemo(
    () => countActiveScreenerFilters(appliedFilters, searchQuery),
    [appliedFilters, searchQuery]
  );

  const hasPendingEdits = useMemo(
    () => JSON.stringify(draftFilters) !== JSON.stringify(appliedFilters),
    [appliedFilters, draftFilters]
  );

  const activePreset = useMemo(
    () => SCREENER_PRESETS.find((p) => p.id === activePresetId) ?? null,
    [activePresetId]
  );

  const handleUpdateRangeField = (
    key: keyof ScreenerFilterCriteria,
    value: string
  ) => {
    setDraftFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleToggleSector = (sector: PracticeSectorName) => {
    setDraftFilters((prev) => {
      const exists = prev.sectors.includes(sector);
      const nextSectors = exists
        ? prev.sectors.filter((s) => s !== sector)
        : [...prev.sectors, sector];
      return { ...prev, sectors: nextSectors };
    });
  };

  const handleSectorDropdownChange = (value: string) => {
    if (value === 'ALL') {
      setDraftFilters((prev) => ({ ...prev, sectors: [] }));
    } else if (value !== 'MULTI') {
      setDraftFilters((prev) => ({
        ...prev,
        sectors: [value as PracticeSectorName],
      }));
    }
  };

  const handleToggleExchange = (exchange: 'NSE' | 'BSE') => {
    setDraftFilters((prev) => {
      const exists = prev.exchanges.includes(exchange);
      return {
        ...prev,
        exchanges: exists
          ? prev.exchanges.filter((ex) => ex !== exchange)
          : [...prev.exchanges, exchange],
      };
    });
  };

  const handleToggleCapTier = (tier: MarketCapTier) => {
    setDraftFilters((prev) => {
      const exists = prev.marketCapTiers.includes(tier);
      return {
        ...prev,
        marketCapTiers: exists
          ? prev.marketCapTiers.filter((t) => t !== tier)
          : [...prev.marketCapTiers, tier],
      };
    });
  };

  const handleApplyFilters = () => {
    setAppliedFilters(draftFilters);
    setActivePresetId(null);
    setCurrentPage(1);
  };

  const handleClearOrResetAll = () => {
    const empty = createEmptyScreenerFilters();
    setDraftFilters(empty);
    setAppliedFilters(empty);
    setActivePresetId(null);
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handleSelectPreset = (presetId: ScreenerPresetId) => {
    if (activePresetId === presetId) {
      handleClearOrResetAll();
      return;
    }
    const preset = SCREENER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const nextFilters: ScreenerFilterCriteria = {
      ...createEmptyScreenerFilters(),
      ...preset.filters,
    };
    setDraftFilters(nextFilters);
    setAppliedFilters(nextFilters);
    setActivePresetId(presetId);
    setCurrentPage(1);
  };

  const handleSortColumn = (column: ScreenerSortKey) => {
    if (sortKey === column) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(column);
      setSortAsc(column === 'name' || column === 'ticker' || column === 'sector');
    }
    setCurrentPage(1);
  };

  const renderSortIcon = (column: ScreenerSortKey) => {
    if (sortKey !== column) {
      return <ArrowUpDown className="w-3 h-3 text-slate-500 shrink-0" />;
    }
    return sortAsc ? (
      <ArrowUp className="w-3 h-3 text-[#6EA3A7] shrink-0" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#6EA3A7] shrink-0" />
    );
  };

  const sectorDropdownValue =
    draftFilters.sectors.length === 0
      ? 'ALL'
      : draftFilters.sectors.length === 1
        ? draftFilters.sectors[0]
        : 'MULTI';

  const startItemNum =
    filteredAndSortedRows.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItemNum = Math.min(
    safePage * pageSize,
    filteredAndSortedRows.length
  );

  return (
    <div className="space-y-5">
      {/* 1. Screener Dashboard Header & Summary Metrics */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#6EA3A7]">
              <BarChart3 className="w-3.5 h-3.5 shrink-0" />
              <span>SIMULATED EDUCATIONAL DATA</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400">Sample Financial Ratios</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 text-balance">
              Fundamentals Screener
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Filter fictional Indian sample companies by valuation, return on
              capital, leverage, dividends, and growth metrics to understand how
              fundamental screening narrows down a market universe.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSimulateTick}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-[#7BB1B4] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>Simulate Price Move</span>
            </button>
            <button
              type="button"
              onClick={handleClearOrResetAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-800/80">
          <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg px-4 py-3">
            <div className="text-xs text-slate-400">Total Stocks Available</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-100 mt-0.5">
              {companies.length}
            </div>
          </div>
          <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg px-4 py-3">
            <div className="text-xs text-slate-400">Filtered Results</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#7BB1B4] mt-0.5">
              {filteredAndSortedRows.length}
            </div>
          </div>
          <div className="bg-[#0F141C] border border-slate-800/80 rounded-lg px-4 py-3">
            <div className="text-xs text-slate-400">Active Filter Count</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-100 mt-0.5">
              {activeFilterCount}
            </div>
          </div>
        </div>
      </div>

      <MarketDataNotice contextLabel="Fundamentals Screener" />

      {/* 2. Educational Preset Screeners */}
      <section
        aria-label="Preset educational screeners"
        className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100">
            Educational Preset Screeners
          </h2>
          <span className="text-xs text-[#C89F5D]">
            Educational filters only — not investment recommendations
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {SCREENER_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#192B32] border-[#3B6D73] text-[#7BB1B4]'
                    : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {activePreset ? (
          <div className="bg-[#0F141C] border border-[#284850] rounded-lg p-3.5 text-xs space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#7BB1B4]">
                Active Preset: {activePreset.label} ({activePreset.ruleSummary})
              </span>
              <button
                type="button"
                onClick={handleClearOrResetAll}
                className="text-slate-400 hover:text-slate-200 underline cursor-pointer"
              >
                Clear Preset
              </button>
            </div>
            <p className="text-slate-300 leading-relaxed">
              {activePreset.educationalNote} Selecting a preset demonstrates a
              classic screening idea and is not a recommendation to buy or sell
              any security.
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-400 leading-relaxed">
            Click any preset above to automatically populate and apply common
            fundamental screening criteria, or build your own filter combination
            below.
          </p>
        )}
      </section>

      {/* 3. Comprehensive Screening Filter Builder */}
      <section
        aria-label="Stock screening filters"
        className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setFiltersExpanded((v) => !v)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#6EA3A7] shrink-0" />
            <span>Screening Criteria (12 Fundamental Filters)</span>
            <span className="text-xs font-mono text-slate-400">
              {filtersExpanded ? '[Hide]' : '[Show]'}
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {hasPendingEdits && (
              <span className="text-xs font-mono text-[#C89F5D]">
                Unapplied filter edits
              </span>
            )}
            <button
              type="button"
              onClick={handleClearOrResetAll}
              className="px-3.5 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={handleApplyFilters}
              className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer whitespace-nowrap"
            >
              Apply Filters
            </button>
          </div>
        </div>

        {filtersExpanded && (
          <div className="space-y-4 pt-3 border-t border-slate-800/80">
            {/* Categorical Filters: Sector Dropdown + Multi-Select Sectors, Exchange, Cap Tier */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-6 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="screener-sector-select"
                    className="text-xs font-medium text-slate-300"
                  >
                    Sector (Dropdown or Multi-Select)
                  </label>
                  <select
                    id="screener-sector-select"
                    value={sectorDropdownValue}
                    onChange={(e) => handleSectorDropdownChange(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0F141C] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-[#538F94]"
                  >
                    <option value="ALL">All Sectors</option>
                    {PRACTICE_SECTORS.map((sec) => (
                      <option key={sec.name} value={sec.name}>
                        {sec.name}
                      </option>
                    ))}
                    {draftFilters.sectors.length > 1 && (
                      <option value="MULTI">
                        Multiple Selected ({draftFilters.sectors.length})
                      </option>
                    )}
                  </select>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PRACTICE_SECTORS.map((sec) => {
                    const selected = draftFilters.sectors.includes(sec.name);
                    return (
                      <button
                        key={sec.name}
                        type="button"
                        onClick={() => handleToggleSector(sec.name)}
                        className={`px-2.5 py-1.5 rounded text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-[#192B32] border-[#3B6D73] text-[#7BB1B4] font-medium'
                            : 'bg-[#0F141C] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {sec.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-3 space-y-2">
                <div className="text-xs font-medium text-slate-300">
                  Market Cap Tier (Multi-Select)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'large', label: 'Large (≥25k Cr)' },
                      { id: 'mid', label: 'Mid (15k–25k)' },
                      { id: 'small', label: 'Small (<15k)' },
                    ] as { id: MarketCapTier; label: string }[]
                  ).map((tier) => {
                    const selected = draftFilters.marketCapTiers.includes(
                      tier.id
                    );
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => handleToggleCapTier(tier.id)}
                        className={`px-2.5 py-1.5 rounded text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-[#192B32] border-[#3B6D73] text-[#7BB1B4] font-medium'
                            : 'bg-[#0F141C] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-3 space-y-2">
                <div className="text-xs font-medium text-slate-300">
                  Exchange Label (Multi-Select)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['NSE', 'BSE'] as const).map((ex) => {
                    const selected = draftFilters.exchanges.includes(ex);
                    return (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => handleToggleExchange(ex)}
                        className={`px-3 py-1.5 rounded text-xs font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-[#192B32] border-[#3B6D73] text-[#7BB1B4] font-medium'
                            : 'bg-[#0F141C] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {ex} (Edu)
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 11 Min/Max Numeric Range Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pt-3 border-t border-slate-800/70">
              {RANGE_FIELDS.map((field) => (
                <div
                  key={field.label}
                  className="bg-[#0F141C] border border-slate-800/90 rounded-lg p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">
                      {field.label}
                    </span>
                    <span className="font-mono text-slate-500">
                      {field.unit}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step={field.step ?? 'any'}
                      value={draftFilters[field.minKey] as string}
                      onChange={(e) =>
                        handleUpdateRangeField(field.minKey, e.target.value)
                      }
                      placeholder={`Min (${field.minPlaceholder.replace('e.g. ', '')})`}
                      aria-label={`Minimum ${field.label}`}
                      className="w-full px-2.5 py-1.5 rounded bg-[#161E2A] border border-slate-800 text-xs font-mono tabular-nums text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#538F94]"
                    />
                    <input
                      type="number"
                      step={field.step ?? 'any'}
                      value={draftFilters[field.maxKey] as string}
                      onChange={(e) =>
                        handleUpdateRangeField(field.maxKey, e.target.value)
                      }
                      placeholder={`Max (${field.maxPlaceholder.replace('e.g. ', '')})`}
                      aria-label={`Maximum ${field.label}`}
                      className="w-full px-2.5 py-1.5 rounded bg-[#161E2A] border border-slate-800 text-xs font-mono tabular-nums text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#538F94]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 4. Search, Sort Controls & Results Table */}
      <section
        aria-label="Screener results"
        className="bg-[#161E2A] border border-slate-800/90 rounded-xl overflow-hidden"
      >
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search stocks by company name or symbol..."
              aria-label="Search screener results by company name or symbol"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Mobile / Quick Sort Controls */}
            <div className="flex items-center gap-1.5">
              <select
                value={sortKey}
                onChange={(e) => {
                  setSortKey(e.target.value as ScreenerSortKey);
                  setCurrentPage(1);
                }}
                aria-label="Sort results by column"
                className="px-2.5 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-[#538F94]"
              >
                <option value="marketCapCr">Sort: Market Cap</option>
                <option value="name">Sort: Company Name</option>
                <option value="ticker">Sort: Symbol</option>
                <option value="sector">Sort: Sector</option>
                <option value="price">Sort: Current Price</option>
                <option value="peRatio">Sort: P/E Ratio</option>
                <option value="pbRatio">Sort: P/B Ratio</option>
                <option value="roePct">Sort: ROE %</option>
                <option value="rocePct">Sort: ROCE %</option>
                <option value="debtToEquity">Sort: Debt-to-Equity</option>
                <option value="dividendYieldPct">Sort: Dividend Yield</option>
                <option value="eps">Sort: EPS</option>
                <option value="revenueGrowthPct">Sort: Revenue Growth</option>
                <option value="profitGrowthPct">Sort: Profit Growth</option>
              </select>
              <button
                type="button"
                onClick={() => setSortAsc((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#0F141C] border border-slate-800 hover:border-slate-700 font-mono text-slate-200 cursor-pointer whitespace-nowrap"
              >
                {sortAsc ? (
                  <ArrowUp className="w-3.5 h-3.5 text-[#6EA3A7]" />
                ) : (
                  <ArrowDown className="w-3.5 h-3.5 text-[#6EA3A7]" />
                )}
                <span>{sortAsc ? 'Asc' : 'Desc'}</span>
              </button>
            </div>

            <label className="flex items-center gap-1.5 text-slate-400">
              <span className="whitespace-nowrap">Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                aria-label="Rows per page"
                className="px-2 py-2 rounded-lg bg-[#0F141C] border border-slate-800 font-mono text-slate-200 focus:outline-none focus:border-[#538F94]"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
              </select>
            </label>
          </div>
        </div>

        {/* Empty State */}
        {filteredAndSortedRows.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-200">
              No sample stocks match your selected screening criteria.
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Try loosening one of your minimum/maximum ratio bounds or clearing
              filters to inspect all {companies.length} simulated companies.
            </p>
            <button
              type="button"
              onClick={handleClearOrResetAll}
              className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            {/* Desktop / Tablet Horizontally Scrollable Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800/80 text-[11px] text-slate-400 bg-[#131A24]">
                    {(
                      [
                        { key: 'name', label: 'Company Name', align: 'left' },
                        { key: 'ticker', label: 'Symbol', align: 'left' },
                        { key: 'sector', label: 'Sector', align: 'left' },
                        { key: 'price', label: 'Price', align: 'right' },
                        {
                          key: 'marketCapCr',
                          label: 'Market Cap',
                          align: 'right',
                        },
                        { key: 'peRatio', label: 'P/E', align: 'right' },
                        { key: 'pbRatio', label: 'P/B', align: 'right' },
                        { key: 'roePct', label: 'ROE', align: 'right' },
                        { key: 'rocePct', label: 'ROCE', align: 'right' },
                        {
                          key: 'debtToEquity',
                          label: 'Debt/Eq',
                          align: 'right',
                        },
                        {
                          key: 'dividendYieldPct',
                          label: 'Div Yield',
                          align: 'right',
                        },
                        { key: 'eps', label: 'EPS', align: 'right' },
                        {
                          key: 'revenueGrowthPct',
                          label: 'Rev Gr',
                          align: 'right',
                        },
                        {
                          key: 'profitGrowthPct',
                          label: 'Prof Gr',
                          align: 'right',
                        },
                      ] as {
                        key: ScreenerSortKey;
                        label: string;
                        align: 'left' | 'right';
                      }[]
                    ).map((col) => (
                      <th
                        key={col.key}
                        className={`py-3 px-3 font-medium whitespace-nowrap ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSortColumn(col.key)}
                          className={`inline-flex items-center gap-1 hover:text-[#96C2C4] cursor-pointer ${
                            sortKey === col.key
                              ? 'text-[#7BB1B4]'
                              : 'text-slate-400'
                          }`}
                        >
                          <span>{col.label}</span>
                          {renderSortIcon(col.key)}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {paginatedRows.map((row) => (
                    <tr
                      key={row.company.id}
                      onClick={() => onSelectStock(row.company.id, 'details')}
                      className="hover:bg-slate-900/60 transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-medium text-slate-100 group-hover:text-[#96C2C4]">
                          {row.company.name}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[#6EA3A7] whitespace-nowrap">
                        {row.company.ticker}
                      </td>
                      <td className="py-3 px-3 text-slate-300 whitespace-nowrap">
                        {row.company.sector}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-100 whitespace-nowrap">
                        {formatPrice(row.company.ltp, '₹')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                        ₹{row.marketCapCr.toLocaleString('en-IN')} Cr
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                        {row.peRatio.toFixed(1)}x
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                        {row.pbRatio.toFixed(2)}x
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#79B895] whitespace-nowrap">
                        {row.roePct.toFixed(1)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#79B895] whitespace-nowrap">
                        {row.rocePct.toFixed(1)}%
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                          row.debtToEquity <= 0.3
                            ? 'text-[#79B895]'
                            : row.debtToEquity >= 1.5
                              ? 'text-[#C89F5D]'
                              : 'text-slate-200'
                        }`}
                      >
                        {row.debtToEquity.toFixed(2)}x
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                        {row.dividendYieldPct.toFixed(1)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        ₹{row.eps.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#7BB1B4] whitespace-nowrap">
                        +{row.revenueGrowthPct.toFixed(1)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#7BB1B4] whitespace-nowrap">
                        +{row.profitGrowthPct.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Responsive Mobile Card Layout */}
            <div className="md:hidden divide-y divide-slate-800/70">
              {paginatedRows.map((row) => (
                <button
                  key={row.company.id}
                  type="button"
                  onClick={() => onSelectStock(row.company.id, 'details')}
                  className="w-full text-left p-4 space-y-3 hover:bg-slate-900/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-100">
                        {row.company.name}
                      </div>
                      <div className="text-xs font-mono text-[#6EA3A7] mt-0.5">
                        {row.company.ticker} · {row.company.sector} ·{' '}
                        {row.company.exchange}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-sm font-bold text-slate-100">
                        {formatPrice(row.company.ltp, '₹')}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        ₹{row.marketCapCr.toLocaleString('en-IN')} Cr
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums bg-[#0F141C] border border-slate-800/70 rounded-lg p-2.5">
                    <div>
                      <span className="text-[10px] text-slate-500 block font-sans">
                        P/E · P/B
                      </span>
                      <span className="text-slate-200">
                        {row.peRatio.toFixed(1)}x / {row.pbRatio.toFixed(2)}x
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block font-sans">
                        ROE · ROCE
                      </span>
                      <span className="text-[#79B895]">
                        {row.roePct.toFixed(1)}% / {row.rocePct.toFixed(1)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block font-sans">
                        Debt/Eq · Div
                      </span>
                      <span className="text-slate-200">
                        {row.debtToEquity.toFixed(2)}x /{' '}
                        {row.dividendYieldPct.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-3 border-t border-slate-800/80 bg-[#131A24] flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="font-mono tabular-nums text-slate-400">
                Showing {startItemNum}–{endItemNum} of{' '}
                {filteredAndSortedRows.length} matching sample stocks (click any
                stock for full Stock Details)
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-slate-200 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-2.5 py-1.5 rounded-lg font-mono text-xs border cursor-pointer ${
                        pageNum === safePage
                          ? 'bg-[#2B6E73] border-[#3B7C82] text-slate-100 font-semibold'
                          : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={safePage >= totalPages}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-slate-200 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* 5. Contextual Explain This Guide */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Info className="w-4 h-4 text-[#6EA3A7] shrink-0" />
            <span>
              Click <strong className="text-slate-100">Explain This</strong> on
              any ratio to see how beginners read screener numbers:
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'pe', label: 'P/E Ratio' },
                { key: 'pb', label: 'P/B Ratio' },
                { key: 'roeRoce', label: 'ROE vs ROCE' },
                { key: 'de', label: 'Debt-to-Equity' },
                { key: 'dividend', label: 'Dividend Yield' },
                { key: 'epsGrowth', label: 'EPS & Growth' },
              ] as { key: ScreenerExplainKey; label: string }[]
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  setActiveExplain((prev) =>
                    prev === item.key ? null : item.key
                  )
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer whitespace-nowrap ${
                  activeExplain === item.key
                    ? 'bg-[#192B32] text-[#7BB1B4] border-[#3B6D73]'
                    : 'bg-[#0F141C] text-slate-300 hover:text-[#96C2C4] border-slate-800'
                }`}
              >
                <HelpCircle className="w-3 h-3 shrink-0" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {activeExplain && (
          <div className="bg-[#0F141C] border border-[#284850] rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#7BB1B4]">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Explain This: {EXPLAIN_METRICS[activeExplain].title}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveExplain(null)}
                aria-label="Close screener ratio explanation"
                className="text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
              <div className="space-y-1">
                <div className="font-mono text-slate-400">What It Measures</div>
                <p className="text-slate-200">
                  {EXPLAIN_METRICS[activeExplain].meaning}
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[#C89F5D]">Beginner Caution</div>
                <p className="text-slate-300">
                  {EXPLAIN_METRICS[activeExplain].watchOut}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
