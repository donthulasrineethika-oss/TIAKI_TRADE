import React, { useState } from 'react';
import { Award, CheckCircle2, FlaskConical } from 'lucide-react';
import {
  ActivityProgressRecord,
  LearningActivityItem,
} from '../../../types/learningCentre';
import { formatINR } from '../../../utils/format';

interface LearningActivitiesHubProps {
  activities: LearningActivityItem[];
  activityProgress: Record<string, ActivityProgressRecord>;
  initialActivityId?: string | null;
  onCompleteActivity: (
    activityId: string,
    title: string,
    score: number,
    maxScore: number
  ) => void;
}

export const LearningActivitiesHub: React.FC<LearningActivitiesHubProps> = ({
  activities,
  activityProgress,
  initialActivityId,
  onCompleteActivity,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialActivityId ?? activities[0].id
  );

  // Activity 1: Market Terms
  const [termChoices, setTermChoices] = useState<Record<string, string>>({});
  const [termChecked, setTermChecked] = useState(false);

  // Activity 2: NAV Math
  const [navInvestAmt, setNavInvestAmt] = useState(20000);
  const [navPrice, setNavPrice] = useState(40);
  const [navQuizChoice, setNavQuizChoice] = useState<number | null>(null);
  const [navChecked, setNavChecked] = useState(false);

  // Activity 3: Compare Hypothetical MFs
  const [mfCompareChoice, setMfCompareChoice] = useState<number | null>(null);
  const [mfCompareHorizonChoice, setMfCompareHorizonChoice] = useState<
    number | null
  >(null);
  const [mfCompareChecked, setMfCompareChecked] = useState(false);

  // Activity 4: Diversification interactive mix
  const [bankingPct, setBankingPct] = useState(60);
  const [itPct, setItPct] = useState(25);
  const [healthPct, setHealthPct] = useState(10);
  const [debtPct, setDebtPct] = useState(5);
  const [divChecked, setDivChecked] = useState(false);

  // Activity 5: Simple Financial Statements ("Vindhya Logistics Ltd")
  const [stmtQ1, setStmtQ1] = useState<number | null>(null);
  const [stmtQ2, setStmtQ2] = useState<number | null>(null);
  const [stmtChecked, setStmtChecked] = useState(false);

  // Activity 6: Interpret Basic Chart Patterns
  const [chartAnswers, setChartAnswers] = useState<Record<string, string>>({});
  const [chartChecked, setChartChecked] = useState(false);

  const activeActivity =
    activities.find((a) => a.id === selectedId) ?? activities[0];
  const saved = activityProgress[activeActivity.id];

  // Diversification normalized impact
  const totalMix = Math.max(1, bankingPct + itPct + healthPct + debtPct);
  const normalizedBanking = (bankingPct / totalMix) * 100;
  // Simulate -30% Banking sector shock (Debt unaffected, other equities -6% sympathy)
  const portfolioDropPct = Number(
    (
      normalizedBanking * 0.3 +
      (((itPct + healthPct) / totalMix) * 100) * 0.06
    ).toFixed(1)
  );
  const isWellDiversified = normalizedBanking <= 40 && debtPct / totalMix >= 0.15;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Activity Selector */}
      <aside className="lg:col-span-4 bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
          <FlaskConical className="w-4 h-4 text-[#68AD87]" />
          <span>6 Practical Activities (Educational Only)</span>
        </div>
        <div className="space-y-1.5">
          {activities.map((act, idx) => {
            const prog = activityProgress[act.id];
            const active = act.id === activeActivity.id;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => setSelectedId(act.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs flex items-start justify-between gap-2 cursor-pointer ${
                  active
                    ? 'bg-slate-800 border-[#376852] text-[#9BC7AE]'
                    : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="font-medium">
                    {idx + 1}. {act.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {act.estimatedMinutes} mins
                  </div>
                </div>
                {prog?.completed && (
                  <CheckCircle2 className="w-4 h-4 text-[#68AD87] shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Active Drill Stage */}
      <div className="lg:col-span-8 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
          <div>
            <div className="text-xs font-mono text-[#68AD87]">
              HANDS-ON DRILL · NO REAL TRADES
            </div>
            <h3 className="text-lg font-semibold text-slate-100 mt-0.5">
              {activeActivity.title}
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              {activeActivity.instructions}
            </p>
          </div>
          {saved && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#172B23] border border-[#2D5544] text-xs font-mono text-[#79B895]">
              <Award className="w-4 h-4" />
              <span>
                Best: {saved.score}/{saved.maxScore}
              </span>
            </div>
          )}
        </div>

        {/* 1. Identify Basic Stock-Market Terms */}
        {activeActivity.type === 'market-terms' && (
          <div className="space-y-3 text-xs">
            {[
              {
                id: 't1',
                clue: 'Account at NSDL or CDSL holding your shares electronically.',
                answer: 'Demat Account',
              },
              {
                id: 't2',
                clue: 'Order specifying the exact maximum price you agree to pay per share.',
                answer: 'Limit Order',
              },
              {
                id: 't3',
                clue: 'Settlement rule where shares arrive the next working day after trade.',
                answer: 'T+1 Settlement',
              },
              {
                id: 't4',
                clue: 'Primary-market process where a private company sells new shares to public investors.',
                answer: 'IPO',
              },
            ].map((row) => (
              <div
                key={row.id}
                className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <span className="text-slate-200">{row.clue}</span>
                <select
                  value={termChoices[row.id] ?? ''}
                  onChange={(e) => {
                    setTermChecked(false);
                    setTermChoices((prev) => ({
                      ...prev,
                      [row.id]: e.target.value,
                    }));
                  }}
                  aria-label={`Select term for ${row.clue}`}
                  className="px-3 py-1.5 rounded bg-[#161E2A] border border-slate-700 text-slate-100 shrink-0"
                >
                  <option value="">Choose term...</option>
                  <option value="Demat Account">Demat Account</option>
                  <option value="Limit Order">Limit Order</option>
                  <option value="T+1 Settlement">T+1 Settlement</option>
                  <option value="IPO">IPO</option>
                </select>
              </div>
            ))}

            <button
              type="button"
              onClick={() => {
                setTermChecked(true);
                const key: Record<string, string> = {
                  t1: 'Demat Account',
                  t2: 'Limit Order',
                  t3: 'T+1 Settlement',
                  t4: 'IPO',
                };
                const score = Object.keys(key).filter(
                  (k) => termChoices[k] === key[k]
                ).length;
                onCompleteActivity(activeActivity.id, activeActivity.title, score, 4);
              }}
              className="px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold cursor-pointer"
            >
              Check Terms &amp; Save
            </button>

            {termChecked && (
              <div className="bg-[#0F141C] border border-[#2D5544] rounded-lg p-3 text-[#9BC7AE]">
                Answers saved! Key: 1) Demat Account, 2) Limit Order, 3) T+1
                Settlement, 4) IPO.
              </div>
            )}
          </div>
        )}

        {/* 2. Understand NAV Calculations */}
        {activeActivity.type === 'nav-math' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#0F141C] border border-slate-800 rounded-lg p-4">
              <label className="space-y-1">
                <span className="text-slate-400 block">
                  Hypothetical Investment (₹)
                </span>
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={navInvestAmt}
                  onChange={(e) =>
                    setNavInvestAmt(Math.max(0, Number(e.target.value)))
                  }
                  className="w-full px-3 py-2 rounded bg-[#161E2A] border border-slate-700 font-mono text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">
                  Simulated Scheme NAV (₹)
                </span>
                <input
                  type="number"
                  min={5}
                  step={5}
                  value={navPrice}
                  onChange={(e) =>
                    setNavPrice(Math.max(1, Number(e.target.value)))
                  }
                  className="w-full px-3 py-2 rounded bg-[#161E2A] border border-slate-700 font-mono text-slate-100"
                />
              </label>
              <div className="bg-[#161E2A] border border-slate-800 rounded p-2.5">
                <span className="text-slate-400 block text-[11px]">
                  Allotted Units (Amount ÷ NAV)
                </span>
                <span className="text-lg font-bold font-mono text-[#7BB1B4]">
                  {(navInvestAmt / Math.max(1, navPrice)).toFixed(3)} units
                </span>
              </div>
            </div>

            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-4 space-y-2">
              <div className="font-medium text-slate-100">
                Verification Check: Both Scheme A (NAV ₹15) and Scheme B (NAV
                ₹150) hold the exact same NIFTY 50 portfolio. If you invest
                ₹15,000 in each and NIFTY 50 rises 12%, which holds more rupee
                value?
              </div>
              {[
                'Scheme A because you got 10x more units',
                'Scheme B because higher NAV compounds faster',
                'Both are worth the exact same ₹16,800',
              ].map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setNavChecked(false);
                    setNavQuizChoice(idx);
                  }}
                  className={`w-full text-left px-3 py-2 rounded border cursor-pointer ${
                    navQuizChoice === idx
                      ? 'bg-[#192B32] border-[#3B6D73] text-[#9CC3C5]'
                      : 'bg-[#161E2A] border-slate-800 text-slate-300'
                  }`}
                >
                  {opt}
                </button>
              ))}
              <button
                type="button"
                disabled={navQuizChoice === null}
                onClick={() => {
                  setNavChecked(true);
                  onCompleteActivity(
                    activeActivity.id,
                    activeActivity.title,
                    navQuizChoice === 2 ? 1 : 0,
                    1
                  );
                }}
                className="px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] disabled:opacity-40 text-slate-100 font-semibold cursor-pointer mt-2"
              >
                Verify Calculation
              </button>
              {navChecked && (
                <p className="text-[#79B895] pt-1">
                  {navQuizChoice === 2
                    ? 'Correct! 1,000 units × ₹16.80 = ₹16,800, and 100 units × ₹168.00 = ₹16,800.'
                    : 'Not quite—percentage portfolio return drives rupee value identically regardless of NAV size.'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* 3. Compare Hypothetical Mutual Funds */}
        {activeActivity.type === 'mf-compare' && (
          <div className="space-y-4 text-xs">
            <div className="overflow-x-auto bg-[#0F141C] border border-slate-800 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#131A24] text-slate-400">
                    <th className="py-2.5 px-3">Metric</th>
                    <th className="py-2.5 px-3">Sample Fund Alpha (Direct)</th>
                    <th className="py-2.5 px-3">Sample Fund Alpha (Regular)</th>
                    <th className="py-2.5 px-3">Sample Liquid Fund (Direct)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono tabular-nums text-slate-200">
                  <tr>
                    <td className="py-2 px-3 font-sans text-slate-400">Category</td>
                    <td className="py-2 px-3 font-sans">Large Cap Equity</td>
                    <td className="py-2 px-3 font-sans">Large Cap Equity</td>
                    <td className="py-2 px-3 font-sans">Debt / Liquid</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans text-slate-400">Expense Ratio</td>
                    <td className="py-2 px-3 text-[#79B895]">0.55%</td>
                    <td className="py-2 px-3 text-[#C89F5D]">1.65%</td>
                    <td className="py-2 px-3 text-[#79B895]">0.18%</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans text-slate-400">Riskometer</td>
                    <td className="py-2 px-3 font-sans">Very High</td>
                    <td className="py-2 px-3 font-sans">Very High</td>
                    <td className="py-2 px-3 font-sans">Low to Moderate</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="space-y-3 bg-[#0F141C] border border-slate-800 rounded-lg p-4">
              <div className="font-medium text-slate-100">
                1. Why does Alpha (Direct) leave more net wealth over 15 years
                than Alpha (Regular) when both hold identical stocks?
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  'Lower annual expense ratio (0.55% vs 1.65%)',
                  'Different equity stock portfolio',
                ].map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setMfCompareChoice(idx)}
                    className={`text-left px-3 py-2 rounded border cursor-pointer ${
                      mfCompareChoice === idx
                        ? 'bg-[#192B32] border-[#3B6D73] text-[#9CC3C5]'
                        : 'bg-[#161E2A] border-slate-800 text-slate-300'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="font-medium text-slate-100 pt-2">
                2. Which fund above fits parking cash needed in 3 months?
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  'Sample Fund Alpha (Very High Risk)',
                  'Sample Liquid Fund (Low to Moderate Risk)',
                ].map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setMfCompareHorizonChoice(idx)}
                    className={`text-left px-3 py-2 rounded border cursor-pointer ${
                      mfCompareHorizonChoice === idx
                        ? 'bg-[#192B32] border-[#3B6D73] text-[#9CC3C5]'
                        : 'bg-[#161E2A] border-slate-800 text-slate-300'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={
                  mfCompareChoice === null || mfCompareHorizonChoice === null
                }
                onClick={() => {
                  setMfCompareChecked(true);
                  const score =
                    (mfCompareChoice === 0 ? 1 : 0) +
                    (mfCompareHorizonChoice === 1 ? 1 : 0);
                  onCompleteActivity(
                    activeActivity.id,
                    activeActivity.title,
                    score,
                    2
                  );
                }}
                className="px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] disabled:opacity-40 text-slate-100 font-semibold cursor-pointer"
              >
                Submit Comparison Check
              </button>
              {mfCompareChecked && (
                <p className="text-[#79B895]">
                  Comparison saved! Direct plans reduce annual cost drag, and
                  short 3-month reserves match Liquid Funds.
                </p>
              )}
            </div>
          </div>
        )}

        {/* 4. Understand Diversification */}
        {activeActivity.type === 'diversification-mix' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#0F141C] border border-slate-800 rounded-lg p-4">
              {[
                {
                  label: `Banking Weight (${bankingPct} parts)`,
                  val: bankingPct,
                  set: setBankingPct,
                },
                {
                  label: `IT Services Weight (${itPct} parts)`,
                  val: itPct,
                  set: setItPct,
                },
                {
                  label: `Healthcare Weight (${healthPct} parts)`,
                  val: healthPct,
                  set: setHealthPct,
                },
                {
                  label: `Short-Term Debt Cushion (${debtPct} parts)`,
                  val: debtPct,
                  set: setDebtPct,
                },
              ].map((s) => (
                <label key={s.label} className="space-y-1">
                  <span className="text-slate-300 block">{s.label}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={s.val}
                    onChange={(e) => {
                      setDivChecked(false);
                      s.set(Number(e.target.value));
                    }}
                    className="w-full accent-[#4F9296]"
                  />
                </label>
              ))}
            </div>

            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 font-mono tabular-nums">
              <div>
                <div className="font-sans text-slate-400">
                  Hypothetical Stress Test: Banking Sector Drops −30%
                </div>
                <div className="text-base font-bold text-[#C89F5D] mt-0.5">
                  Estimated Portfolio Drawdown: −{portfolioDropPct}% (
                  {formatINR(100000 * (portfolioDropPct / 100))} on ₹1,00,000)
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDivChecked(true);
                  onCompleteActivity(
                    activeActivity.id,
                    activeActivity.title,
                    isWellDiversified ? 1 : 0,
                    1
                  );
                }}
                className="px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-sans font-semibold cursor-pointer"
              >
                Test Balance Target
              </button>
            </div>

            {divChecked && (
              <p
                className={
                  isWellDiversified ? 'text-[#79B895]' : 'text-[#C89F5D]'
                }
              >
                {isWellDiversified
                  ? 'Great balance! Keeping Banking <= 40% and holding >= 15% Debt cushion kept shock damage contained.'
                  : 'Goal: Lower Banking concentration to <= 40% of total weight and raise Debt cushion to >= 15%, then click Test Balance Target again.'}
              </p>
            )}
          </div>
        )}

        {/* 5. Read Simple Financial Statements */}
        {activeActivity.type === 'statement-reader' && (
          <div className="space-y-4 text-xs">
            <div className="overflow-x-auto bg-[#0F141C] border border-slate-800 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#131A24] text-slate-400">
                    <th className="py-2.5 px-3">Vindhya Logistics (Fictional, ₹ Cr)</th>
                    <th className="py-2.5 px-3 text-right">FY24</th>
                    <th className="py-2.5 px-3 text-right">FY25</th>
                    <th className="py-2.5 px-3 text-right">FY26</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono tabular-nums text-slate-200">
                  <tr>
                    <td className="py-2 px-3 font-sans">Revenue (Top Line)</td>
                    <td className="py-2 px-3 text-right">₹1,200</td>
                    <td className="py-2 px-3 text-right">₹1,450</td>
                    <td className="py-2 px-3 text-right">₹1,700</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans">Net Profit (P&amp;L)</td>
                    <td className="py-2 px-3 text-right">₹110</td>
                    <td className="py-2 px-3 text-right">₹140</td>
                    <td className="py-2 px-3 text-right">₹180</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans">Operating Cash Flow (OCF)</td>
                    <td className="py-2 px-3 text-right text-[#79B895]">₹125</td>
                    <td className="py-2 px-3 text-right text-[#CC7B82]">−₹30</td>
                    <td className="py-2 px-3 text-right text-[#CC7B82]">−₹85</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans">Total Assets / Total Liabilities</td>
                    <td className="py-2 px-3 text-right">900 / 350</td>
                    <td className="py-2 px-3 text-right">1,100 / 600</td>
                    <td className="py-2 px-3 text-right">1,350 / 900</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-4 space-y-3">
              <div className="font-medium text-slate-100">
                1. What is FY26 Shareholders’ Equity (Assets − Liabilities)?
              </div>
              <div className="grid grid-cols-3 gap-2">
                {['₹450 Cr', '₹900 Cr', '₹2,250 Cr'].map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStmtQ1(idx)}
                    className={`px-3 py-2 rounded border font-mono cursor-pointer ${
                      stmtQ1 === idx
                        ? 'bg-[#192B32] border-[#3B6D73] text-[#9CC3C5]'
                        : 'bg-[#161E2A] border-slate-800 text-slate-300'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="font-medium text-slate-100 pt-1">
                2. What major warning sign appears when comparing Net Profit and
                Operating Cash Flow in FY25–FY26?
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  'Rising Net Profit is NOT converting into real Operating Cash Flow',
                  'Revenue grew faster than ₹1,000 Cr',
                ].map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStmtQ2(idx)}
                    className={`text-left px-3 py-2 rounded border cursor-pointer ${
                      stmtQ2 === idx
                        ? 'bg-[#192B32] border-[#3B6D73] text-[#9CC3C5]'
                        : 'bg-[#161E2A] border-slate-800 text-slate-300'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={stmtQ1 === null || stmtQ2 === null}
                onClick={() => {
                  setStmtChecked(true);
                  const score =
                    (stmtQ1 === 0 ? 1 : 0) + (stmtQ2 === 0 ? 1 : 0);
                  onCompleteActivity(
                    activeActivity.id,
                    activeActivity.title,
                    score,
                    2
                  );
                }}
                className="px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] disabled:opacity-40 text-slate-100 font-semibold cursor-pointer"
              >
                Grade Statement Diagnosis
              </button>
              {stmtChecked && (
                <p className="text-[#79B895]">
                  Saved! FY26 Equity = ₹1,350 − ₹900 = ₹450 Cr, and negative OCF
                  alongside rising profit warns of uncollected receivables.
                </p>
              )}
            </div>
          </div>
        )}

        {/* 6. Interpret Basic Chart Patterns */}
        {activeActivity.type === 'chart-pattern' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: 'p1',
                  title: 'Pattern 1: Support Bounce',
                  svg: (
                    <svg viewBox="0 0 220 90" className="w-full h-24 bg-[#161E2A] rounded border border-slate-800">
                      <line x1="15" y1="68" x2="205" y2="68" stroke="#6FAEB0" strokeDasharray="4 4" />
                      <polyline points="20,30 60,67 105,36 145,67 195,25" fill="none" stroke="#529D78" strokeWidth="2.5" />
                    </svg>
                  ),
                  correct: 'Support Zone Hold',
                },
                {
                  id: 'p2',
                  title: 'Pattern 2: Price Below Falling SMA 50',
                  svg: (
                    <svg viewBox="0 0 220 90" className="w-full h-24 bg-[#161E2A] rounded border border-slate-800">
                      <polyline points="20,24 100,42 195,62" fill="none" stroke="#C29852" strokeWidth="2" />
                      <polyline points="20,32 70,54 130,68 195,78" fill="none" stroke="#B9656D" strokeWidth="2.5" />
                    </svg>
                  ),
                  correct: 'Downtrend Below Moving Average',
                },
              ].map((pat) => (
                <div
                  key={pat.id}
                  className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-2"
                >
                  <div className="font-medium text-slate-200">{pat.title}</div>
                  {pat.svg}
                  <select
                    value={chartAnswers[pat.id] ?? ''}
                    onChange={(e) => {
                      setChartChecked(false);
                      setChartAnswers((prev) => ({
                        ...prev,
                        [pat.id]: e.target.value,
                      }));
                    }}
                    aria-label={`Interpret ${pat.title}`}
                    className="w-full px-2.5 py-1.5 rounded bg-[#161E2A] border border-slate-700 text-slate-100"
                  >
                    <option value="">Identify pattern...</option>
                    <option value="Support Zone Hold">Support Zone Hold</option>
                    <option value="Downtrend Below Moving Average">
                      Downtrend Below Moving Average
                    </option>
                  </select>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setChartChecked(true);
                const score =
                  (chartAnswers.p1 === 'Support Zone Hold' ? 1 : 0) +
                  (chartAnswers.p2 === 'Downtrend Below Moving Average'
                    ? 1
                    : 0);
                onCompleteActivity(
                  activeActivity.id,
                  activeActivity.title,
                  score,
                  2
                );
              }}
              className="px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold cursor-pointer"
            >
              Check Chart Interpretation
            </button>
            {chartChecked && (
              <p className="text-[#79B895]">
                Chart check saved! Patterns summarize past buyer/seller zones
                and never guarantee future moves.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
