import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Clock,
  LineChart,
  ShieldAlert,
} from 'lucide-react';

interface ModeSelectorProps {
  onSelectBlindMode: () => void;
  onSelectPracticeMode: () => void;
  onReviewIntroduction: () => void;
  onOpenCentralTutor: () => void;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  onSelectBlindMode,
  onSelectPracticeMode,
  onReviewIntroduction,
  onOpenCentralTutor,
}) => {
  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-8 space-y-6">
      <div className="bg-[#161E2A] border border-[#54462D] rounded-xl px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#C89F5D]">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>EDUCATIONAL SIMULATION — VIRTUAL MONEY ONLY</span>
        </div>
        <div className="text-xs text-slate-400">
          No real brokerage orders · No financial advice or profit guarantees
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#68AD87]">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Introduction Completed · Ready to Practice</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100 mt-1 text-balance">
            Choose Your TIAKI_LEARN Practice Mode
          </h1>
          <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
            TIAKI_LEARN has two focused learning modes backed by one unified
            Central AI Tutor. Start with either mode and switch freely anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenCentralTutor}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Bot className="w-3.5 h-3.5 shrink-0" />
            <span>Central AI Tutor</span>
          </button>
          <button
            type="button"
            onClick={onReviewIntroduction}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Review Learning Intro</span>
          </button>
        </div>
      </div>

      {/* Exactly Two Main Modes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Mode 1: Blind Time Machine */}
        <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-[#6EA3A7]">
              <span>Mode 01</span>
              <Clock className="w-4 h-4 shrink-0" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold text-slate-100">
                Blind Time Machine
              </h2>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Test chart reading without hindsight bias. Company names and
                dates stay hidden while you decide whether to Buy, Sell, or
                Skip with virtual ₹1,00,000, then fast-forward 20 sessions to
                study what actually happened.
              </p>
            </div>
            <ul className="space-y-2 text-xs text-slate-300 pt-3 border-t border-slate-800/80">
              <li>· 8 real historical market episodes with blind entry points</li>
              <li>· 20-EMA, Volume, Trade Log, and unlocked Market Lessons</li>
              <li>· Builds discipline around risk and avoiding FOMO</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={onSelectBlindMode}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
          >
            <span>Enter Blind Time Machine</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </section>

        {/* Mode 2: Smart Investment Practice */}
        <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-[#68AD87]">
              <span>Mode 02</span>
              <LineChart className="w-4 h-4 shrink-0" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold text-slate-100">
                Smart Investment Practice
              </h2>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Explore a realistic demo market portal with fictional companies,
                watchlists, fundamentals, multi-timeframe charts, and a virtual
                ₹1,00,000 order &amp; holdings simulator.
              </p>
            </div>
            <ul className="space-y-2 text-xs text-slate-300 pt-3 border-t border-slate-800/80">
              <li>· Analyze revenue, profit growth, debt, cash flow, and P/E</li>
              <li>· Practice Market and Limit BUY/SELL orders with virtual cash</li>
              <li>· Simulate price swings to see both gains and losses safely</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={onSelectPracticeMode}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
          >
            <span>Enter Smart Investment Practice</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </section>
      </div>
    </div>
  );
};
