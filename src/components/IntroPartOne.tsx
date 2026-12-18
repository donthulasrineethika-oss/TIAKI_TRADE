import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { ConceptDiagramType } from '../data/introAcademyData';
import {
  MicroConcept,
  TOTAL_MICRO_CONCEPTS,
  TUTOR_LESSONS,
  TutorQuestion,
  TutorVisualKind,
} from '../data/tutorCurriculum';

export interface TutorProgressMetrics {
  completedConceptIds: string[];
  questionsAttempted: number;
  correctAnswers: number;
  incorrectAnswers: number;
  topicsNeedingRevision: string[];
}

export interface RecordTutorAttemptPayload {
  conceptId: string;
  lessonId: string;
  isCorrect: boolean;
  isRetry: boolean;
}

interface IntroPartOneProps {
  metrics: TutorProgressMetrics;
  onRecordAttempt: (payload: RecordTutorAttemptPayload) => void;
  onProceedToPartTwo: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

/** Safe pure-React renderer for **bold** financial terms without raw HTML injection */
function renderBoldText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const ConceptVisualDiagram: React.FC<{
  type: ConceptDiagramType;
  caption: string;
}> = ({ type, caption }) => {
  return (
    <div className="bg-[#0F141C] border border-slate-800/90 rounded-xl p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <span className="text-slate-400">Visual Concept Diagram</span>
        <span className="text-[#C89F5D]">Fictional Educational Example</span>
      </div>
      <svg
        viewBox="0 0 520 170"
        className="w-full h-40 block"
        role="img"
        aria-label={caption}
      >
        {type === 'stock_market' && (
          <g>
            <rect x="24" y="45" width="126" height="72" rx="8" fill="#161E2A" stroke="#222B3A" />
            <text x="87" y="76" textAnchor="middle" fill="#6DB08D" fontSize="12" fontWeight="600">Buyers</text>
            <text x="87" y="96" textAnchor="middle" fill="#94A3B8" fontSize="10">Place Buy Orders</text>

            <rect x="195" y="30" width="130" height="102" rx="8" fill="#18212E" stroke="#6FAEB0" />
            <text x="260" y="70" textAnchor="middle" fill="#8CC0C2" fontSize="12" fontWeight="600">Stock Market</text>
            <text x="260" y="90" textAnchor="middle" fill="#CBD5E1" fontSize="10">Matches Orders</text>
            <text x="260" y="106" textAnchor="middle" fill="#7B8A9E" fontSize="9.5">Regulated Price Feed</text>

            <rect x="370" y="45" width="126" height="72" rx="8" fill="#161E2A" stroke="#222B3A" />
            <text x="433" y="76" textAnchor="middle" fill="#CA7C83" fontSize="12" fontWeight="600">Sellers</text>
            <text x="433" y="96" textAnchor="middle" fill="#94A3B8" fontSize="10">Offer Shares</text>

            <path d="M 152 81 L 191 81" stroke="#6DB08D" strokeWidth="2" />
            <polygon points="187,76 195,81 187,86" fill="#6DB08D" />
            <path d="M 368 81 L 329 81" stroke="#CA7C83" strokeWidth="2" />
            <polygon points="333,76 325,81 333,86" fill="#CA7C83" />
          </g>
        )}

        {type === 'company' && (
          <g>
            <rect x="28" y="36" width="120" height="90" rx="8" fill="#161E2A" stroke="#222B3A" />
            <text x="88" y="68" textAnchor="middle" fill="#E2E8F0" fontSize="11.5" fontWeight="600">Inputs</text>
            <text x="88" y="88" textAnchor="middle" fill="#94A3B8" fontSize="10">Team · Capital</text>
            <text x="88" y="104" textAnchor="middle" fill="#94A3B8" fontSize="10">Equipment</text>

            <rect x="195" y="28" width="130" height="106" rx="8" fill="#18212E" stroke="#6FAEB0" />
            <text x="260" y="68" textAnchor="middle" fill="#8CC0C2" fontSize="12" fontWeight="600">Company</text>
            <text x="260" y="88" textAnchor="middle" fill="#CBD5E1" fontSize="10">Builds Products</text>
            <text x="260" y="104" textAnchor="middle" fill="#7B8A9E" fontSize="9.5">Pays Costs &amp; Taxes</text>

            <rect x="372" y="36" width="120" height="90" rx="8" fill="#161E2A" stroke="#222B3A" />
            <text x="432" y="68" textAnchor="middle" fill="#6DB08D" fontSize="11.5" fontWeight="600">Results</text>
            <text x="432" y="88" textAnchor="middle" fill="#94A3B8" fontSize="10">Revenue</text>
            <text x="432" y="104" textAnchor="middle" fill="#94A3B8" fontSize="10">Profit or Loss</text>

            <path d="M 150 81 L 191 81" stroke="#7B8A9E" strokeWidth="2" />
            <polygon points="187,76 195,81 187,86" fill="#7B8A9E" />
            <path d="M 327 81 L 368 81" stroke="#6DB08D" strokeWidth="2" />
            <polygon points="364,76 372,81 364,86" fill="#6DB08D" />
          </g>
        )}

        {type === 'share' && (
          <g>
            <rect x="34" y="32" width="160" height="98" rx="8" fill="#18212E" stroke="#6FAEB0" />
            <text x="114" y="72" textAnchor="middle" fill="#8CC0C2" fontSize="12" fontWeight="600">Total Company</text>
            <text x="114" y="92" textAnchor="middle" fill="#94A3B8" fontSize="10">100% Ownership</text>

            <text x="235" y="86" textAnchor="middle" fill="#7B8A9E" fontSize="18" fontWeight="700">=</text>

            {[0, 1, 2, 3].map((idx) => (
              <g key={idx}>
                <rect
                  x={276 + (idx % 2) * 108}
                  y={32 + Math.floor(idx / 2) * 52}
                  width="96"
                  height="42"
                  rx="6"
                  fill="#161E2A"
                  stroke={idx === 0 ? '#529D78' : '#334155'}
                />
                <text
                  x={324 + (idx % 2) * 108}
                  y={57 + Math.floor(idx / 2) * 52}
                  textAnchor="middle"
                  fill={idx === 0 ? '#6DB08D' : '#CBD5E1'}
                  fontSize="11"
                  fontWeight="600"
                >
                  1 Share
                </text>
              </g>
            ))}
          </g>
        )}

        {type === 'ownership' && (
          <g>
            <circle cx="105" cy="84" r="46" fill="#161E2A" stroke="#222B3A" strokeWidth="2" />
            <path d="M 105 84 L 105 38 A 46 46 0 0 1 144 60 Z" fill="#5A999C" opacity="0.85" />
            <text x="105" y="148" textAnchor="middle" fill="#94A3B8" fontSize="10">Your 1 Share Slice</text>

            <rect x="200" y="28" width="286" height="46" rx="8" fill="#161E2A" stroke="#529D78" opacity="0.9" />
            <text x="218" y="49" fill="#6DB08D" fontSize="11" fontWeight="600">If business grows</text>
            <text x="218" y="64" fill="#CBD5E1" fontSize="10">Share value may rise · Potential dividends</text>

            <rect x="200" y="88" width="286" height="46" rx="8" fill="#161E2A" stroke="#B9656D" opacity="0.9" />
            <text x="218" y="109" fill="#CA7C83" fontSize="11" fontWeight="600">If business struggles</text>
            <text x="218" y="124" fill="#CBD5E1" fontSize="10">Share price can drop · Losses are possible</text>
          </g>
        )}

        {type === 'issue_shares' && (
          <g>
            <rect x="30" y="42" width="136" height="78" rx="8" fill="#161E2A" stroke="#6FAEB0" />
            <text x="98" y="75" textAnchor="middle" fill="#8CC0C2" fontSize="12" fontWeight="600">Company</text>
            <text x="98" y="95" textAnchor="middle" fill="#94A3B8" fontSize="10">Needs Growth Funds</text>

            <rect x="354" y="42" width="136" height="78" rx="8" fill="#161E2A" stroke="#529D78" />
            <text x="422" y="75" textAnchor="middle" fill="#6DB08D" fontSize="12" fontWeight="600">Public Investors</text>
            <text x="422" y="95" textAnchor="middle" fill="#94A3B8" fontSize="10">Provide Capital</text>

            <path d="M 170 64 L 348 64" stroke="#6FAEB0" strokeWidth="2" />
            <polygon points="344,59 352,64 344,69" fill="#6FAEB0" />
            <text x="260" y="55" textAnchor="middle" fill="#8CC0C2" fontSize="10">Issues Shares (Ownership)</text>

            <path d="M 350 100 L 172 100" stroke="#529D78" strokeWidth="2" />
            <polygon points="176,95 168,100 176,105" fill="#529D78" />
            <text x="260" y="118" textAnchor="middle" fill="#6DB08D" fontSize="10">Capital for Expansion</text>
          </g>
        )}

        {type === 'nse_bse' && (
          <g>
            <rect x="160" y="18" width="200" height="36" rx="6" fill="#18212E" stroke="#334155" />
            <text x="260" y="40" textAnchor="middle" fill="#CCA462" fontSize="11" fontWeight="600">SEBI Regulatory Oversight</text>

            <rect x="44" y="82" width="180" height="66" rx="8" fill="#161E2A" stroke="#6FAEB0" />
            <text x="134" y="110" textAnchor="middle" fill="#8CC0C2" fontSize="13" fontWeight="700">NSE</text>
            <text x="134" y="128" textAnchor="middle" fill="#94A3B8" fontSize="10">National Stock Exchange</text>

            <rect x="296" y="82" width="180" height="66" rx="8" fill="#161E2A" stroke="#529D78" />
            <text x="386" y="110" textAnchor="middle" fill="#6DB08D" fontSize="13" fontWeight="700">BSE</text>
            <text x="386" y="128" textAnchor="middle" fill="#94A3B8" fontSize="10">Bombay Stock Exchange</text>

            <line x1="210" y1="54" x2="134" y2="82" stroke="#475569" strokeWidth="1.5" />
            <line x1="310" y1="54" x2="386" y2="82" stroke="#475569" strokeWidth="1.5" />
          </g>
        )}

        {type === 'exchange' && (
          <g>
            <rect x="26" y="28" width="128" height="44" rx="6" fill="#161E2A" stroke="#529D78" />
            <text x="90" y="54" textAnchor="middle" fill="#6DB08D" fontSize="11">Buy Order: ₹200</text>
            <rect x="26" y="92" width="128" height="44" rx="6" fill="#161E2A" stroke="#B9656D" />
            <text x="90" y="118" textAnchor="middle" fill="#CA7C83" fontSize="11">Sell Order: ₹200</text>

            <rect x="196" y="34" width="136" height="96" rx="8" fill="#18212E" stroke="#6FAEB0" />
            <text x="264" y="72" textAnchor="middle" fill="#8CC0C2" fontSize="12" fontWeight="600">Exchange Engine</text>
            <text x="264" y="92" textAnchor="middle" fill="#CBD5E1" fontSize="10">Matches Price &amp; Time</text>
            <text x="264" y="108" textAnchor="middle" fill="#7B8A9E" fontSize="9.5">Publishes Trade</text>

            <rect x="372" y="44" width="122" height="76" rx="8" fill="#161E2A" stroke="#334155" />
            <text x="433" y="76" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="600">Trade Settled</text>
            <text x="433" y="96" textAnchor="middle" fill="#6DB08D" fontSize="10.5" fontFamily="JetBrains Mono, monospace">LTP: ₹200.00</text>

            <line x1="154" y1="50" x2="196" y2="72" stroke="#529D78" strokeWidth="1.5" />
            <line x1="154" y1="114" x2="196" y2="92" stroke="#B9656D" strokeWidth="1.5" />
            <line x1="332" y1="82" x2="372" y2="82" stroke="#6FAEB0" strokeWidth="1.5" />
          </g>
        )}

        {type === 'broker' && (
          <g>
            <rect x="24" y="44" width="118" height="74" rx="8" fill="#161E2A" stroke="#222B3A" />
            <text x="83" y="77" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontWeight="600">Investor</text>
            <text x="83" y="95" textAnchor="middle" fill="#94A3B8" fontSize="10">Clicks Buy / Sell</text>

            <rect x="192" y="34" width="136" height="94" rx="8" fill="#18212E" stroke="#6FAEB0" />
            <text x="260" y="71" textAnchor="middle" fill="#8CC0C2" fontSize="12" fontWeight="600">Stockbroker</text>
            <text x="260" y="90" textAnchor="middle" fill="#CBD5E1" fontSize="10">Licensed Portal</text>
            <text x="260" y="106" textAnchor="middle" fill="#7B8A9E" fontSize="9.5">Routes Your Order</text>

            <rect x="378" y="44" width="118" height="74" rx="8" fill="#161E2A" stroke="#529D78" />
            <text x="437" y="77" textAnchor="middle" fill="#6DB08D" fontSize="12" fontWeight="600">NSE / BSE</text>
            <text x="437" y="95" textAnchor="middle" fill="#94A3B8" fontSize="10">Executes Trade</text>

            <path d="M 144 81 L 188 81" stroke="#6FAEB0" strokeWidth="2" />
            <polygon points="184,76 192,81 184,86" fill="#6FAEB0" />
            <path d="M 330 81 L 374 81" stroke="#529D78" strokeWidth="2" />
            <polygon points="370,76 378,81 370,86" fill="#529D78" />
          </g>
        )}

        {type === 'demat' && (
          <g>
            <rect x="44" y="38" width="176" height="90" rx="8" fill="#161E2A" stroke="#334155" />
            <text x="132" y="74" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontWeight="600">Bank Account</text>
            <text x="132" y="94" textAnchor="middle" fill="#94A3B8" fontSize="10.5">Holds Digital Cash (₹)</text>

            <rect x="300" y="38" width="176" height="90" rx="8" fill="#18212E" stroke="#6FAEB0" />
            <text x="388" y="74" textAnchor="middle" fill="#8CC0C2" fontSize="12" fontWeight="600">Demat Account</text>
            <text x="388" y="94" textAnchor="middle" fill="#CBD5E1" fontSize="10.5">Holds Digital Shares</text>

            <path d="M 224 83 L 294 83" stroke="#475569" strokeWidth="1.5" strokeDasharray="4 4" />
          </g>
        )}

        {type === 'trading_account' && (
          <g>
            <rect x="24" y="46" width="118" height="72" rx="8" fill="#161E2A" stroke="#334155" />
            <text x="83" y="79" textAnchor="middle" fill="#E2E8F0" fontSize="11.5" fontWeight="600">Bank Account</text>
            <text x="83" y="97" textAnchor="middle" fill="#94A3B8" fontSize="10">Cash</text>

            <rect x="192" y="34" width="136" height="96" rx="8" fill="#18212E" stroke="#6FAEB0" />
            <text x="260" y="72" textAnchor="middle" fill="#8CC0C2" fontSize="12" fontWeight="600">Trading Account</text>
            <text x="260" y="92" textAnchor="middle" fill="#CBD5E1" fontSize="10">Places Buy/Sell</text>
            <text x="260" y="108" textAnchor="middle" fill="#7B8A9E" fontSize="9.5">Order Bridge</text>

            <rect x="378" y="46" width="118" height="72" rx="8" fill="#161E2A" stroke="#529D78" />
            <text x="437" y="79" textAnchor="middle" fill="#6DB08D" fontSize="11.5" fontWeight="600">Demat Account</text>
            <text x="437" y="97" textAnchor="middle" fill="#94A3B8" fontSize="10">Shares Stored</text>

            <path d="M 144 82 L 188 82" stroke="#6FAEB0" strokeWidth="2" />
            <path d="M 330 82 L 374 82" stroke="#529D78" strokeWidth="2" />
          </g>
        )}

        {type === 'indices' && (
          <g>
            {[0, 1, 2, 3, 4].map((idx) => (
              <rect
                key={idx}
                x={32 + idx * 42}
                y={36 + (idx % 2) * 14}
                width="34"
                height="48"
                rx="4"
                fill="#161E2A"
                stroke="#334155"
              />
            ))}
            <text x="132" y="122" textAnchor="middle" fill="#94A3B8" fontSize="10">Major Listed Companies</text>

            <path d="M 250 76 L 296 76" stroke="#6FAEB0" strokeWidth="2" />
            <polygon points="292,71 300,76 292,81" fill="#6FAEB0" />

            <rect x="306" y="34" width="184" height="92" rx="8" fill="#18212E" stroke="#6FAEB0" />
            <text x="398" y="64" textAnchor="middle" fill="#8CC0C2" fontSize="12" fontWeight="600">NIFTY 50 / SENSEX</text>
            <text x="398" y="84" textAnchor="middle" fill="#6DB08D" fontSize="11" fontFamily="JetBrains Mono, monospace">Sample Benchmark</text>
            <text x="398" y="104" textAnchor="middle" fill="#94A3B8" fontSize="9.5">Shows broad market mood</text>
          </g>
        )}

        {type === 'price_change' && (
          <g>
            <rect x="26" y="32" width="196" height="46" rx="6" fill="#161E2A" stroke="#529D78" />
            <text x="124" y="52" textAnchor="middle" fill="#6DB08D" fontSize="11" fontWeight="600">More Buyers &gt; Sellers</text>
            <text x="124" y="68" textAnchor="middle" fill="#CBD5E1" fontSize="10">Price tends to move UP</text>

            <rect x="26" y="92" width="196" height="46" rx="6" fill="#161E2A" stroke="#B9656D" />
            <text x="124" y="112" textAnchor="middle" fill="#CA7C83" fontSize="11" fontWeight="600">More Sellers &gt; Buyers</text>
            <text x="124" y="128" textAnchor="middle" fill="#CBD5E1" fontSize="10">Price tends to move DOWN</text>

            <rect x="264" y="36" width="226" height="98" rx="8" fill="#18212E" stroke="#334155" />
            <text x="377" y="68" textAnchor="middle" fill="#E2E8F0" fontSize="11.5" fontWeight="600">What shifts demand?</text>
            <text x="377" y="88" textAnchor="middle" fill="#94A3B8" fontSize="10">Earnings results · Sector news</text>
            <text x="377" y="104" textAnchor="middle" fill="#94A3B8" fontSize="10">Interest rates · Investor mood</text>
          </g>
        )}
      </svg>
      <p className="text-xs text-slate-400">{caption}</p>
    </div>
  );
};

const PortalSampleVisual: React.FC<{
  visual: Extract<TutorVisualKind, { kind: 'portal_sample' }>;
}> = ({ visual }) => {
  const isNegative = visual.change.trim().startsWith('-');
  return (
    <div className="bg-[#0F141C] border border-slate-800/90 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <span className="text-[#7BB1B4]">Sample Portal Interface View</span>
        <span className="text-[#C89F5D]">
          Fictional Educational Example · Not Real Market Data
        </span>
      </div>

      <div className="bg-[#161E2A] border border-slate-800 rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
        <div>
          <div className="text-xs font-mono text-slate-400">{visual.ticker}</div>
          <div className="text-sm font-semibold text-slate-100 mt-0.5">
            {visual.company}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Sample Last Price</div>
          <div className="flex items-baseline gap-2 mt-0.5 font-mono tabular-nums">
            <span className="text-base font-semibold text-slate-100">
              {visual.price}
            </span>
            <span
              className={`text-xs font-medium ${
                isNegative ? 'text-[#CC7B82]' : 'text-[#68AD87]'
              }`}
            >
              {visual.change}
            </span>
          </div>
        </div>
        <div className="sm:text-right">
          <div className="text-xs text-slate-400">{visual.secondaryLabel}</div>
          <div className="text-sm font-mono font-medium text-[#7BB1B4] tabular-nums mt-0.5">
            {visual.secondaryValue}
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-400">{visual.caption}</p>
    </div>
  );
};

const CandleSampleVisual: React.FC<{
  visual: Extract<TutorVisualKind, { kind: 'candle_sample' }>;
}> = ({ visual }) => {
  const isBullish = visual.close >= visual.open;
  const color = isBullish ? '#529D78' : '#B9656D';
  const textColor = isBullish ? 'text-[#68AD87]' : 'text-[#CC7B82]';

  const pad = Math.max(2, (visual.high - visual.low) * 0.15);
  const maxVal = visual.high + pad;
  const minVal = visual.low - pad;
  const range = Math.max(1, maxVal - minVal);
  const toY = (val: number) => 20 + ((maxVal - val) / range) * 120;

  const highY = toY(visual.high);
  const lowY = toY(visual.low);
  const openY = toY(visual.open);
  const closeY = toY(visual.close);
  const bodyTop = Math.min(openY, closeY);
  const bodyHeight = Math.max(10, Math.abs(closeY - openY));

  return (
    <div className="bg-[#0F141C] border border-slate-800/90 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <span className="text-[#7BB1B4]">Sample Candlestick Anatomy</span>
        <span className="text-[#C89F5D]">Fictional Educational Example</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        <div className="sm:col-span-6 bg-[#161E2A] border border-slate-800 rounded-lg p-2">
          <svg
            viewBox="0 0 260 160"
            className="w-full h-36 block"
            role="img"
            aria-label={visual.caption}
          >
            <line
              x1="100"
              y1={highY}
              x2="100"
              y2={lowY}
              stroke={color}
              strokeWidth="2.5"
            />
            <rect
              x="82"
              y={bodyTop}
              width="36"
              height={bodyHeight}
              rx="3"
              fill={color}
            />
            <line
              x1="102"
              y1={highY}
              x2="146"
              y2={highY}
              stroke="#475569"
              strokeDasharray="3 3"
            />
            <text x="152" y={highY + 4} fill="#CBD5E1" fontSize="10" fontFamily="JetBrains Mono, monospace">
              High: ₹{visual.high}
            </text>

            <line
              x1="118"
              y1={closeY}
              x2="146"
              y2={closeY}
              stroke="#475569"
              strokeDasharray="3 3"
            />
            <text
              x="152"
              y={closeY + 4}
              fill={color}
              fontSize="10"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              Close: ₹{visual.close}
            </text>

            <line
              x1="82"
              y1={openY}
              x2="58"
              y2={openY}
              stroke="#475569"
              strokeDasharray="3 3"
            />
            <text
              x="10"
              y={openY + 4}
              fill="#E2E8F0"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Open: ₹{visual.open}
            </text>

            <line
              x1="102"
              y1={lowY}
              x2="146"
              y2={lowY}
              stroke="#475569"
              strokeDasharray="3 3"
            />
            <text x="152" y={lowY + 4} fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Low: ₹{visual.low}
            </text>
          </svg>
        </div>

        <div className="sm:col-span-6 space-y-2 text-xs">
          <div className={`font-semibold ${textColor}`}>
            {isBullish
              ? 'Green Candle: Closed Above Open'
              : 'Red Candle: Closed Below Open'}
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-slate-300">
            <div className="bg-[#161E2A] border border-slate-800 rounded px-2.5 py-1.5">
              Open: ₹{visual.open}
            </div>
            <div className="bg-[#161E2A] border border-slate-800 rounded px-2.5 py-1.5">
              Close: ₹{visual.close}
            </div>
            <div className="bg-[#161E2A] border border-slate-800 rounded px-2.5 py-1.5">
              High: ₹{visual.high}
            </div>
            <div className="bg-[#161E2A] border border-slate-800 rounded px-2.5 py-1.5">
              Low: ₹{visual.low}
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-400">{visual.caption}</p>
    </div>
  );
};

const MicroConceptVisual: React.FC<{ visual: TutorVisualKind }> = ({
  visual,
}) => {
  if (visual.kind === 'diagram') {
    return <ConceptVisualDiagram type={visual.diagram} caption={visual.caption} />;
  }
  if (visual.kind === 'portal_sample') {
    return <PortalSampleVisual visual={visual} />;
  }
  return <CandleSampleVisual visual={visual} />;
};

export const IntroPartOne: React.FC<IntroPartOneProps> = ({
  metrics,
  onRecordAttempt,
  onProceedToPartTwo,
}) => {
  const [lessonIndex, setLessonIndex] = useState(0);
  const [conceptIndex, setConceptIndex] = useState(0);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Local active-recall state for the currently displayed micro-concept
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submittedOption, setSubmittedOption] = useState<number | null>(null);
  const [usingRetryQuestion, setUsingRetryQuestion] = useState(false);

  const whiteboardTopRef = useRef<HTMLDivElement | null>(null);
  const shouldScrollWhiteboardRef = useRef(false);

  const activeLesson = TUTOR_LESSONS[lessonIndex];
  const activeConcept: MicroConcept = activeLesson.concepts[conceptIndex];
  const activeQuestion: TutorQuestion = usingRetryQuestion
    ? activeConcept.retryQuestion
    : activeConcept.question;

  const isSubmitted = submittedOption !== null;
  const isCorrect =
    submittedOption !== null && submittedOption === activeQuestion.correctIndex;
  const isConceptDoneEarlier = metrics.completedConceptIds.includes(
    activeConcept.id
  );
  const allConceptsCompleted =
    metrics.completedConceptIds.length >= TOTAL_MICRO_CONCEPTS;

  const accuracyPct =
    metrics.questionsAttempted > 0
      ? Math.round((metrics.correctAnswers / metrics.questionsAttempted) * 100)
      : 0;

  const adaptiveNote = useMemo(() => {
    if (metrics.questionsAttempted === 0) {
      return 'Starting at Easy pace — answer each check to build into Applied concepts.';
    }
    if (metrics.topicsNeedingRevision.length > 0) {
      return `${metrics.topicsNeedingRevision.length} topic(s) flagged for quick review — retry similar checks anytime.`;
    }
    if (accuracyPct >= 80) {
      return 'Strong accuracy — progressing smoothly through Building & Applied challenges.';
    }
    return 'Steady progress — take your time reading examples before submitting.';
  }, [accuracyPct, metrics.questionsAttempted, metrics.topicsNeedingRevision.length]);

  const revisionLessons = useMemo(
    () =>
      TUTOR_LESSONS.filter((l) =>
        metrics.topicsNeedingRevision.includes(l.id)
      ),
    [metrics.topicsNeedingRevision]
  );

  // Scroll whiteboard to top smoothly whenever user changes lesson or advances concept
  useEffect(() => {
    if (!shouldScrollWhiteboardRef.current) return;
    shouldScrollWhiteboardRef.current = false;
    whiteboardTopRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, [lessonIndex, conceptIndex]);

  const resetQuestionState = () => {
    setSelectedOption(null);
    setSubmittedOption(null);
    setUsingRetryQuestion(false);
  };

  const navigateTo = (nextLessonIdx: number, nextConceptIdx: number) => {
    const safeLessonIdx = Math.max(
      0,
      Math.min(TUTOR_LESSONS.length - 1, nextLessonIdx)
    );
    const maxConceptIdx = TUTOR_LESSONS[safeLessonIdx].concepts.length - 1;
    const safeConceptIdx = Math.max(0, Math.min(maxConceptIdx, nextConceptIdx));

    shouldScrollWhiteboardRef.current = true;
    setLessonIndex(safeLessonIdx);
    setConceptIndex(safeConceptIdx);
    setMobileDrawerOpen(false);
    resetQuestionState();
  };

  const handleSelectLesson = (idx: number) => {
    // Opening a lesson must NEVER count as completing it
    navigateTo(idx, 0);
  };

  const handleSubmitAnswer = () => {
    if (selectedOption === null || isSubmitted) return;
    const correct = selectedOption === activeQuestion.correctIndex;
    setSubmittedOption(selectedOption);
    onRecordAttempt({
      conceptId: activeConcept.id,
      lessonId: activeLesson.id,
      isCorrect: correct,
      isRetry: usingRetryQuestion,
    });
  };

  const handleTryRetryQuestion = () => {
    setUsingRetryQuestion(true);
    setSelectedOption(null);
    setSubmittedOption(null);
  };

  const handleContinueAfterFeedback = () => {
    if (conceptIndex < activeLesson.concepts.length - 1) {
      navigateTo(lessonIndex, conceptIndex + 1);
      return;
    }
    if (lessonIndex < TUTOR_LESSONS.length - 1) {
      navigateTo(lessonIndex + 1, 0);
      return;
    }
    if (allConceptsCompleted) {
      onProceedToPartTwo();
    }
  };

  const renderLessonSidebarList = () => (
    <div className="space-y-1">
      {TUTOR_LESSONS.map((lesson, idx) => {
        const active = idx === lessonIndex;
        const doneCount = lesson.concepts.filter((c) =>
          metrics.completedConceptIds.includes(c.id)
        ).length;
        const lessonDone = doneCount === lesson.concepts.length;
        const needsReview = metrics.topicsNeedingRevision.includes(lesson.id);

        return (
          <button
            key={lesson.id}
            type="button"
            onClick={() => handleSelectLesson(idx)}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
              active
                ? 'bg-slate-800 text-[#7BB1B4] font-medium'
                : 'text-slate-300 hover:bg-slate-900/70'
            }`}
          >
            <span className="min-w-0">
              <span className="font-mono text-slate-500 mr-2">
                {String(lesson.number).padStart(2, '0')}.
              </span>
              <span className="truncate">{lesson.title}</span>
              {needsReview && !lessonDone && (
                <span className="block text-[11px] text-[#C89F5D] mt-0.5 pl-6">
                  Needs review
                </span>
              )}
            </span>

            <span className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums text-[11px] text-slate-400">
              <span>
                {doneCount}/{lesson.concepts.length}
              </span>
              {lessonDone && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#68AD87] shrink-0" />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );

  const continueLabel =
    conceptIndex < activeLesson.concepts.length - 1
      ? 'Continue to Next Concept'
      : lessonIndex < TUTOR_LESSONS.length - 1
        ? 'Continue to Next Lesson'
        : allConceptsCompleted
          ? 'Continue to Part 2: Demo Portal'
          : 'Finish Remaining Checks to Unlock Part 2';

  return (
    <div className="space-y-6">
      {/* Header & Live Tutor Progress Metrics */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div>
            <div className="text-xs font-mono text-[#6EA3A7]">
              Part 1 of 3 · Guided Micro-Concept AI Tutor
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-100 mt-1 text-balance">
              Stock Market Basics — One Concept at a Time
            </h2>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Read each short concept, inspect the visual, and answer one active
              recall question. Complete all {TOTAL_MICRO_CONCEPTS} micro-concepts
              across {TUTOR_LESSONS.length} lessons to unlock the interactive Demo
              Portal.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-300 shrink-0">
            {adaptiveNote}
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-[#0F141C] border border-slate-800/90 rounded-lg px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400">Concepts Completed</div>
            <div className="text-sm font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
              {metrics.completedConceptIds.length} / {TOTAL_MICRO_CONCEPTS}
            </div>
          </div>
          <div className="bg-[#0F141C] border border-slate-800/90 rounded-lg px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400">Questions Attempted</div>
            <div className="text-sm font-mono font-semibold text-slate-100 tabular-nums mt-0.5">
              {metrics.questionsAttempted}
            </div>
          </div>
          <div className="bg-[#0F141C] border border-slate-800/90 rounded-lg px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400">Correct Answers</div>
            <div className="text-sm font-mono font-semibold text-[#68AD87] tabular-nums mt-0.5">
              {metrics.correctAnswers}
            </div>
          </div>
          <div className="bg-[#0F141C] border border-slate-800/90 rounded-lg px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400">Incorrect Answers</div>
            <div className="text-sm font-mono font-semibold text-[#CC7B82] tabular-nums mt-0.5">
              {metrics.incorrectAnswers}
            </div>
          </div>
          <div className="bg-[#0F141C] border border-slate-800/90 rounded-lg px-3.5 py-2.5 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-slate-400">Overall Accuracy</div>
            <div className="text-sm font-mono font-semibold text-[#7BB1B4] tabular-nums mt-0.5">
              {metrics.questionsAttempted > 0 ? `${accuracyPct}%` : '—'}
            </div>
          </div>
        </div>

        {/* Topics Needing Revision */}
        {revisionLessons.length > 0 && (
          <div className="bg-[#262016]/75 border border-[#473B26] rounded-lg px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#C89F5D] shrink-0">
              Topics to Review:
            </span>
            {revisionLessons.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => handleSelectLesson(lesson.number - 1)}
                className="px-2.5 py-1 rounded bg-[#0F141C] border border-[#54462D] text-[#DEC089] hover:border-[#6A5736] transition-colors cursor-pointer"
              >
                {lesson.number}. {lesson.title}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mobile Lesson Drawer Trigger */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen((open) => !open)}
          aria-expanded={mobileDrawerOpen}
          className="w-full flex items-center justify-between gap-3 bg-[#161E2A] border border-slate-800/90 rounded-xl px-4 py-3 text-xs font-medium text-slate-200 cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-[#6EA3A7] shrink-0" />
            <span className="truncate">
              Lesson {activeLesson.number} of {TUTOR_LESSONS.length}:{' '}
              {activeLesson.title}
            </span>
          </span>
          {mobileDrawerOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {mobileDrawerOpen && (
          <div className="mt-2 bg-[#161E2A] border border-slate-800/90 rounded-xl p-3 space-y-2 max-h-80 overflow-y-auto">
            <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-800/80 text-xs text-slate-400">
              <span>Select a Lesson (auto-closes)</span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close lesson drawer"
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderLessonSidebarList()}
          </div>
        )}
      </div>

      {/* Two-Column Interactive Tutor Whiteboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Independent Scroll Left Lesson Navigation Sidebar (Desktop) */}
        <aside
          aria-label="Lesson navigation"
          className="hidden lg:block lg:col-span-4 bg-[#161E2A] border border-slate-800/90 rounded-xl p-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto"
        >
          <div className="px-2 pb-2.5 mb-2 border-b border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-200">
              12 Core Lessons
            </span>
            <span className="font-mono tabular-nums">
              {metrics.completedConceptIds.length}/{TOTAL_MICRO_CONCEPTS}
            </span>
          </div>
          {renderLessonSidebarList()}
        </aside>

        {/* Right Tutor Teaching Whiteboard */}
        <section
          ref={whiteboardTopRef}
          className="lg:col-span-8 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-7 space-y-6 scroll-mt-6"
        >
          {/* Whiteboard Context Header & Micro-Concept Stepper */}
          <div className="space-y-3 pb-4 border-b border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="text-[#6EA3A7]">
                Lesson {activeLesson.number} of {TUTOR_LESSONS.length} · Concept{' '}
                {conceptIndex + 1} of {activeLesson.concepts.length}
              </span>
              <span className="text-slate-300">
                Difficulty: {activeConcept.difficulty}
                {isConceptDoneEarlier ? ' · Completed' : ''}
              </span>
            </div>

            <div>
              <div className="text-xs text-slate-400">{activeLesson.title}</div>
              <h3 className="text-xl sm:text-2xl font-semibold text-slate-100 mt-0.5 text-balance">
                {activeConcept.title}
              </h3>
            </div>

            {/* Concept Step Dots inside current lesson */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {activeLesson.concepts.map((c, cIdx) => {
                const isCurrent = cIdx === conceptIndex;
                const done = metrics.completedConceptIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigateTo(lessonIndex, cIdx)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-slate-800 border-[#3B6D73]/70 text-[#7BB1B4]'
                        : done
                          ? 'bg-[#0F141C] border-[#264739] text-[#79B895] hover:border-[#2D5544]'
                          : 'bg-[#0F141C] border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span>
                      Concept {cIdx + 1}
                    </span>
                    {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3–4 Crisp Beginner-Friendly Points */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-300">
              Key Concept Breakdown
            </div>
            <ul className="space-y-2.5">
              {activeConcept.points.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-[15px] text-slate-300 leading-relaxed"
                >
                  <span className="font-mono text-xs text-[#6EA3A7] mt-1 shrink-0">
                    {idx + 1}.
                  </span>
                  <span>{renderBoldText(point)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Practical Everyday Example & Term Glossary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800/80">
            <div className="bg-[#0F141C] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
              <div className="text-xs font-semibold text-[#C89F5D]">
                Everyday Example
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {activeConcept.everydayExample}
              </p>
            </div>

            <div className="bg-[#0F141C] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
              <div className="text-xs font-semibold text-[#7BB1B4]">
                Plain-English Term
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {activeConcept.termNote}
              </p>
            </div>
          </div>

          {/* Concept Visual / Portal Sample / Candlestick Sample */}
          <MicroConceptVisual visual={activeConcept.visual} />

          {/* Active Recall Question (1 MCQ with A, B, C, D) */}
          <div className="pt-4 border-t border-slate-800/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#7BB1B4]">
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>
                  {usingRetryQuestion
                    ? 'Similar Practice Question (Retry)'
                    : 'Active Recall Check'}
                </span>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Choose A, B, C, or D and click Submit
              </span>
            </div>

            <p className="text-base font-medium text-slate-100">
              {activeQuestion.prompt}
            </p>

            <div className="space-y-2.5">
              {activeQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrectOption = idx === activeQuestion.correctIndex;
                const isSubmittedChoice = submittedOption === idx;

                let cardStyle =
                  'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-600';
                if (!isSubmitted && isSelected) {
                  cardStyle =
                    'bg-slate-800/80 border-[#3B6D73] text-slate-100';
                } else if (isSubmitted && isSubmittedChoice && isCorrectOption) {
                  cardStyle =
                    'bg-[#172B23] border-[#376852] text-[#B2D5C0]';
                } else if (isSubmitted && isSubmittedChoice && !isCorrectOption) {
                  cardStyle = 'bg-[#291B1F] border-[#6D3D44] text-[#E8B8BC]';
                } else if (isSubmitted && isCorrectOption) {
                  cardStyle =
                    'bg-[#172B23]/80 border-[#2D5544] text-[#9BC7AE]';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isSubmitted}
                    onClick={() => setSelectedOption(idx)}
                    className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-center justify-between gap-3 ${
                      isSubmitted ? 'cursor-default' : 'cursor-pointer'
                    } ${cardStyle}`}
                  >
                    <span className="flex items-start gap-3">
                      <span className="font-mono font-semibold text-xs px-2 py-0.5 rounded bg-[#161E2A] border border-slate-700 text-slate-200 shrink-0 mt-0.5">
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span>{opt}</span>
                    </span>

                    {isSubmitted && isCorrectOption && (
                      <CheckCircle2 className="w-4 h-4 text-[#68AD87] shrink-0" />
                    )}
                    {isSubmitted && isSubmittedChoice && !isCorrectOption && (
                      <XCircle className="w-4 h-4 text-[#CC7B82] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {!isSubmitted && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-slate-400">
                  {selectedOption !== null
                    ? `Selected Option ${OPTION_LETTERS[selectedOption]} — ready to submit.`
                    : 'Select an option above before submitting.'}
                </span>
                <button
                  type="button"
                  disabled={selectedOption === null}
                  onClick={handleSubmitAnswer}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-45 text-slate-100 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Submit Answer</span>
                </button>
              </div>
            )}

            {/* Detailed Tutor Feedback Panel */}
            {isSubmitted && (
              <div
                className={`rounded-xl border p-4 sm:p-5 space-y-3 text-sm ${
                  isCorrect
                    ? 'bg-[#172B23]/80 border-[#264739]/80 text-[#B2D5C0]'
                    : 'bg-[#262016]/80 border-[#473B26]/80 text-[#E8D2A7]'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#68AD87] shrink-0" />
                      <span>Correct! Concept progress updated.</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4 text-[#C89F5D] shrink-0" />
                      <span>
                        Good try — let us clear this up together.
                      </span>
                    </>
                  )}
                </div>

                {!isCorrect && (
                  <p className="text-xs text-[#DEC089] leading-relaxed">
                    {activeQuestion.gentleCorrection}
                  </p>
                )}

                <div className="text-xs text-slate-200 leading-relaxed">
                  <span className="font-semibold text-slate-100">
                    Correct Answer ({OPTION_LETTERS[activeQuestion.correctIndex]}
                    ):{' '}
                  </span>
                  {activeQuestion.options[activeQuestion.correctIndex]}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  <span className="font-semibold text-slate-100">Why: </span>
                  {activeQuestion.whyCorrect}
                </p>

                <div className="bg-[#0F141C]/80 border border-slate-800 rounded-lg px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#9CC3C5]">
                  <Lightbulb className="w-4 h-4 text-[#C89F5D] shrink-0 mt-0.5" />
                  <span>{activeQuestion.memoryTip}</span>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  {!isCorrect && (
                    <button
                      type="button"
                      onClick={handleTryRetryQuestion}
                      className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#7D602F] hover:bg-[#8D6D36] text-slate-100 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                      <span>Try Similar Practice Question</span>
                    </button>
                  )}

                  {(isCorrect || isConceptDoneEarlier) && (
                    <button
                      type="button"
                      disabled={
                        lessonIndex === TUTOR_LESSONS.length - 1 &&
                        conceptIndex === activeLesson.concepts.length - 1 &&
                        !allConceptsCompleted
                      }
                      onClick={handleContinueAfterFeedback}
                      className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] disabled:opacity-50 text-white font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>{continueLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Lesson Navigation Footer (Always keeps whiteboard scrolled cleanly to top) */}
          <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={lessonIndex === 0}
              onClick={() => navigateTo(lessonIndex - 1, 0)}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-45 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Previous Lesson</span>
            </button>

            <div className="flex flex-wrap items-center gap-3">
              {lessonIndex < TUTOR_LESSONS.length - 1 && (
                <button
                  type="button"
                  onClick={() => navigateTo(lessonIndex + 1, 0)}
                  className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Next Lesson</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              )}

              {allConceptsCompleted && (
                <button
                  type="button"
                  onClick={onProceedToPartTwo}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Continue to Part 2: Demo Portal</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
