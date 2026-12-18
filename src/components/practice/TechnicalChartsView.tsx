import React, { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bot,
  LineChart,
  RefreshCw,
} from 'lucide-react';
import {
  OrderSide,
  PracticeCompany,
  PracticeTimeframe,
} from '../../types/practice';
import {
  formatPrice,
  formatSignedPercent,
  formatVolume,
} from '../../utils/format';
import { AdvancedTechnicalChart } from './AdvancedTechnicalChart';
import { MarketDataNotice } from '../common/MarketDataNotice';

interface TechnicalChartsViewProps {
  companies: PracticeCompany[];
  selectedCompany: PracticeCompany;
  onSelectCompanyId: (stockId: string) => void;
  onOpenDetails: (stockId: string) => void;
  onSimulateTick: () => void;
  onOpenOrderTicket: (stockId: string, side: OrderSide) => void;
  onAskAiTutor?: (stockId: string, prompt?: string) => void;
}

export const TechnicalChartsView: React.FC<TechnicalChartsViewProps> = ({
  companies,
  selectedCompany,
  onSelectCompanyId,
  onOpenDetails,
  onSimulateTick,
  onOpenOrderTicket,
  onAskAiTutor,
}) => {
  const [timeframe, setTimeframe] = useState<PracticeTimeframe>('1M');

  const dayDiff = selectedCompany.ltp - selectedCompany.prevClose;
  const dayPct =
    selectedCompany.prevClose > 0
      ? (dayDiff / selectedCompany.prevClose) * 100
      : 0;
  const isPositive = dayDiff >= 0;

  return (
    <div className="space-y-5">
      {/* Charts Workstation Header */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#192B32] border border-[#284850] text-[#7BB1B4] font-medium">
                <LineChart className="w-3.5 h-3.5 shrink-0" />
                <span>Technical Charts Workstation</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-[#0F141C] border border-slate-800 text-slate-400 font-mono text-[11px]">
                SIMULATED EDUCATIONAL DATA
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-100">
                {selectedCompany.name}
              </h1>
              <span className="text-xs font-mono text-[#6EA3A7]">
                {selectedCompany.ticker} · {selectedCompany.exchange} ·{' '}
                {selectedCompany.sector}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 bg-[#0F141C] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300">
              <span className="text-slate-400 whitespace-nowrap">Stock:</span>
              <select
                value={selectedCompany.id}
                onChange={(e) => onSelectCompanyId(e.target.value)}
                aria-label="Select simulated company for technical chart"
                className="bg-transparent text-slate-100 font-medium focus:outline-none cursor-pointer"
              >
                {companies.map((c) => (
                  <option
                    key={c.id}
                    value={c.id}
                    className="bg-[#161E2A] text-slate-100"
                  >
                    {c.ticker} — {c.name}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={onSimulateTick}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-[#7BB1B4] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>Simulate Price Move</span>
            </button>
          </div>
        </div>

        {/* Live Quote Strip & Order Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-3 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <div>
              <div className="text-[11px] text-slate-400">
                Simulated Last Price
              </div>
              <div className="flex items-baseline gap-2 font-mono tabular-nums">
                <span className="text-xl font-bold text-slate-100">
                  {formatPrice(selectedCompany.ltp, '₹')}
                </span>
                <span
                  className={`text-xs font-medium ${
                    isPositive ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                  }`}
                >
                  {dayDiff >= 0 ? '+' : ''}
                  {dayDiff.toFixed(2)} ({formatSignedPercent(dayPct)})
                </span>
              </div>
            </div>

            <div className="text-xs font-mono tabular-nums">
              <div className="text-[11px] text-slate-400 font-sans">
                Day Range
              </div>
              <div className="text-slate-200">
                {formatPrice(selectedCompany.dayLow, '₹')} –{' '}
                {formatPrice(selectedCompany.dayHigh, '₹')}
              </div>
            </div>

            <div className="text-xs font-mono tabular-nums">
              <div className="text-[11px] text-slate-400 font-sans">
                Sample Volume
              </div>
              <div className="text-slate-200">
                {formatVolume(selectedCompany.volume)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenOrderTicket(selectedCompany.id, 'BUY')}
              className="px-3.5 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold text-xs cursor-pointer whitespace-nowrap"
            >
              Virtual BUY
            </button>
            <button
              type="button"
              onClick={() => onOpenOrderTicket(selectedCompany.id, 'SELL')}
              className="px-3.5 py-2 rounded-lg bg-[#8A424B] hover:bg-[#9D4C56] text-slate-100 font-semibold text-xs cursor-pointer whitespace-nowrap"
            >
              Virtual SELL
            </button>
            <button
              type="button"
              onClick={() => onOpenDetails(selectedCompany.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Activity className="w-3.5 h-3.5 text-[#6EA3A7] shrink-0" />
              <span>Open Full Stock Details</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
            {onAskAiTutor && (
              <button
                type="button"
                onClick={() =>
                  onAskAiTutor(
                    selectedCompany.id,
                    `Explain this stock chart for ${selectedCompany.name} (${selectedCompany.ticker}), including trend, SMA/EMA, and RSI.`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-[#2E555E] text-[#7BB1B4] text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                <Bot className="w-3.5 h-3.5 shrink-0" />
                <span>Explain This Chart</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <MarketDataNotice
        instrumentIdentifier={selectedCompany.id}
        contextLabel="Advanced Technical Charts"
      />

      {/* Interactive Technical Chart */}
      <AdvancedTechnicalChart
        company={selectedCompany}
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
      />
    </div>
  );
};
