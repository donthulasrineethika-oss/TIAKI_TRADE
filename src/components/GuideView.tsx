import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface GuideViewProps {
  onGoToSimulator: () => void;
}

export const GuideView: React.FC<GuideViewProps> = ({ onGoToSimulator }) => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">
            How to Read Candlesticks & Play
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            A quick visual reference for interpreting price action in TIME
            MACHINE.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToSimulator}
          className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer self-start sm:self-auto"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Return to Simulator</span>
        </button>
      </div>

      {/* Candlestick Visual Anatomy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-100">
            Candlestick Anatomy
          </h2>
          <svg
            viewBox="0 0 360 190"
            className="w-full h-44 bg-[#0F141C] border border-slate-800/80 rounded-lg"
            role="img"
            aria-label="Bullish and bearish candlestick anatomy diagram"
          >
            {/* Bullish Candle */}
            <line
              x1="90"
              y1="26"
              x2="90"
              y2="164"
              stroke="#529D78"
              strokeWidth="2"
            />
            <rect x="74" y="56" width="32" height="74" fill="#529D78" rx="2" />
            <text
              x="90"
              y="18"
              textAnchor="middle"
              fill="#6DB08D"
              fontSize="11"
              fontWeight="600"
              fontFamily="Outfit, sans-serif"
            >
              Bullish (Close &gt; Open)
            </text>
            <text
              x="116"
              y="34"
              fill="#94A3B8"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              High
            </text>
            <text
              x="116"
              y="62"
              fill="#6DB08D"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Close
            </text>
            <text
              x="116"
              y="130"
              fill="#CBD5E1"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Open
            </text>
            <text
              x="116"
              y="164"
              fill="#94A3B8"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Low
            </text>

            {/* Bearish Candle */}
            <line
              x1="255"
              y1="26"
              x2="255"
              y2="164"
              stroke="#B9656D"
              strokeWidth="2"
            />
            <rect x="239" y="56" width="32" height="74" fill="#B9656D" rx="2" />
            <text
              x="255"
              y="18"
              textAnchor="middle"
              fill="#CA7C83"
              fontSize="11"
              fontWeight="600"
              fontFamily="Outfit, sans-serif"
            >
              Bearish (Close &lt; Open)
            </text>
            <text
              x="281"
              y="34"
              fill="#94A3B8"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              High
            </text>
            <text
              x="281"
              y="62"
              fill="#CBD5E1"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Open
            </text>
            <text
              x="281"
              y="130"
              fill="#CA7C83"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Close
            </text>
            <text
              x="281"
              y="164"
              fill="#94A3B8"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Low
            </text>
          </svg>
          <p className="text-sm text-slate-400 leading-relaxed">
            Long lower wicks near support suggest buyers stepped in to reject
            lower prices. Long upper wicks near resistance show sellers pushing
            price back down.
          </p>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-100">
            Simulation Rules & Educational Focus
          </h2>
          <ul className="space-y-3 text-sm text-slate-300 leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-[#6EA3A7] mt-1">01.</span>
              <span>
                You start with a virtual portfolio of{' '}
                <span className="font-mono text-slate-100">₹1,00,000</span>.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-[#6EA3A7] mt-1">02.</span>
              <span>
                Each round displays historical daily price action up to the
                decision point with the company name and date hidden to
                eliminate hindsight bias.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-[#6EA3A7] mt-1">03.</span>
              <span>
                Choose <strong>Buy</strong> (allocating 25%, 50%, or 100% of
                your virtual balance) or <strong>Skip</strong> to protect capital.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-[#6EA3A7] mt-1">04.</span>
              <span>
                Watch the next 20 historical sessions unfold candle-by-candle,
                then study the real company, date, catalyst, and market lesson.
              </span>
            </li>
          </ul>
          <div className="pt-4 border-t border-slate-800/80 text-xs text-slate-400 leading-relaxed">
            Disclaimer: TIAKI_LEARN is strictly an educational simulation
            built with sample historical episodes. It does not execute real
            trades, guarantee outcomes, or provide financial advice.
          </div>
        </div>
      </div>
    </div>
  );
};
