import React, { useMemo, useState } from 'react';
import {
  Award,
  Calculator,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';
import { MF_LEARNING_ACTIVITIES } from '../../../data/mutualFundsData';
import { MfQuizProgress } from '../../../types/mutualFunds';
import { formatINR } from '../../../utils/format';

interface MfActivitiesViewProps {
  quizProgress: MfQuizProgress;
  onSaveActivityResult: (
    activityId: string,
    score: number,
    total: number
  ) => void;
}

export const MfActivitiesView: React.FC<MfActivitiesViewProps> = ({
  quizProgress,
  onSaveActivityResult,
}) => {
  const [selectedActivityId, setSelectedActivityId] = useState<string>(
    MF_LEARNING_ACTIVITIES[0].id
  );
  const [answers, setAnswers] = useState<Record<string, number>>({});

  // Interactive calculators for NAV Learning & Expense Ratio Challenge
  const [calcInvestment, setCalcInvestment] = useState<number>(10000);
  const [calcNav, setCalcNav] = useState<number>(50);
  const [expPrincipal, setExpPrincipal] = useState<number>(100000);
  const [expYears, setExpYears] = useState<number>(10);

  const activity = useMemo(
    () =>
      MF_LEARNING_ACTIVITIES.find((a) => a.id === selectedActivityId) ??
      MF_LEARNING_ACTIVITIES[0],
    [selectedActivityId]
  );

  const completedCount = quizProgress.completedActivityIds.length;
  const totalCount = MF_LEARNING_ACTIVITIES.length;
  const savedScore = quizProgress.quizScores[activity.id];

  const calculatedUnits = calcNav > 0 ? calcInvestment / calcNav : 0;

  // Educational expense comparison at illustrative 10% gross growth (clearly labeled illustrative math)
  const directValue =
    expPrincipal * Math.pow(1 + (0.1 - 0.002), expYears);
  const regularValue =
    expPrincipal * Math.pow(1 + (0.1 - 0.015), expYears);
  const illustrativeFeeGap = Math.max(0, directValue - regularValue);

  const allAnswered = activity.questions.every(
    (_, idx) => answers[`${activity.id}-${idx}`] !== undefined
  );

  const handleSubmitQuiz = () => {
    let score = 0;
    activity.questions.forEach((q, idx) => {
      if (answers[`${activity.id}-${idx}`] === q.correctIndex) {
        score += 1;
      }
    });
    onSaveActivityResult(activity.id, score, activity.questions.length);
  };

  return (
    <div className="space-y-5">
      {/* Progress Overview */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#6EA3A7]">
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>MUTUAL FUND LEARNING ACTIVITIES &amp; QUIZZES</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-100 mt-1">
              Interactive Practice Modules ({completedCount}/{totalCount} Completed)
            </h2>
          </div>

          <div className="text-xs font-mono tabular-nums text-[#79B895]">
            Progress: {Math.round((completedCount / totalCount) * 100)}%
          </div>
        </div>

        <svg
          viewBox="0 0 100 3"
          className="w-full h-2 rounded bg-[#0F141C] border border-slate-800 block"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect
            x="0"
            y="0"
            width={(completedCount / totalCount) * 100}
            height="3"
            fill="#529D78"
          />
        </svg>

        <div className="flex flex-wrap gap-2 pt-1">
          {MF_LEARNING_ACTIVITIES.map((act) => {
            const done = quizProgress.completedActivityIds.includes(act.id);
            const active = act.id === activity.id;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => setSelectedActivityId(act.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs border cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#192B32] border-[#3B6D73] text-[#7BB1B4] font-medium'
                    : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {done && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#68AD87] shrink-0" />
                )}
                <span>{act.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Activity Workspace */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
          <div>
            <div className="text-xs font-mono text-slate-400">
              {activity.durationLabel}
            </div>
            <h3 className="text-lg font-semibold text-slate-100 mt-0.5">
              {activity.title}
            </h3>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              {activity.summary}
            </p>
          </div>
          {savedScore && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#172B23] border border-[#2D5544] text-xs font-mono text-[#79B895]">
              <Award className="w-4 h-4 shrink-0" />
              <span>
                Best Score: {savedScore.score}/{savedScore.total}
              </span>
            </div>
          )}
        </div>

        {/* Key Takeaways */}
        <ul className="space-y-1.5 text-xs text-slate-200 bg-[#0F141C] border border-slate-800 rounded-lg p-4">
          {activity.keyTakeaways.map((pt, i) => (
            <li key={i} className="leading-relaxed">
              <span className="font-mono text-[#6EA3A7] mr-2">0{i + 1}.</span>
              {pt}
            </li>
          ))}
        </ul>

        {/* Hands-on Calculators for NAV Learning and Expense Ratio Challenge */}
        {activity.id === 'act-nav' && (
          <div className="bg-[#0F141C] border border-[#284850] rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#7BB1B4]">
              <Calculator className="w-4 h-4 shrink-0" />
              <span>Interactive NAV Unit Calculator</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400 block">
                  Sample Investment (₹)
                </span>
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={calcInvestment}
                  onChange={(e) =>
                    setCalcInvestment(Math.max(0, Number(e.target.value)))
                  }
                  className="w-full px-3 py-2 rounded bg-[#161E2A] border border-slate-700 font-mono text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Sample NAV (₹)</span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={calcNav}
                  onChange={(e) =>
                    setCalcNav(Math.max(1, Number(e.target.value)))
                  }
                  className="w-full px-3 py-2 rounded bg-[#161E2A] border border-slate-700 font-mono text-slate-100"
                />
              </label>
              <div className="bg-[#161E2A] border border-slate-800 rounded p-2.5 flex flex-col justify-center">
                <span className="text-slate-400 text-[11px]">
                  Allotted Sample Units
                </span>
                <span className="text-base font-bold font-mono text-[#7BB1B4]">
                  {calculatedUnits.toFixed(3)} units
                </span>
              </div>
            </div>
          </div>
        )}

        {activity.id === 'act-expense-ratio' && (
          <div className="bg-[#0F141C] border border-[#284850] rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#7BB1B4]">
              <Calculator className="w-4 h-4 shrink-0" />
              <span>
                Expense Ratio Cost Illustration (0.20% Direct vs. 1.50% Regular
                at Illustrative 10% Annual Growth)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400 block">
                  Sample Starting Amount (₹)
                </span>
                <input
                  type="number"
                  min={1000}
                  step={5000}
                  value={expPrincipal}
                  onChange={(e) =>
                    setExpPrincipal(Math.max(0, Number(e.target.value)))
                  }
                  className="w-full px-3 py-2 rounded bg-[#161E2A] border border-slate-700 font-mono text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">
                  Illustrative Years ({expYears}Y)
                </span>
                <input
                  type="range"
                  min={1}
                  max={25}
                  value={expYears}
                  onChange={(e) => setExpYears(Number(e.target.value))}
                  className="w-full accent-[#4F9296] mt-2"
                />
              </label>
              <div className="bg-[#161E2A] border border-slate-800 rounded p-2.5">
                <span className="text-slate-400 text-[11px] block">
                  Illustrative Fee Difference Kept
                </span>
                <span className="text-base font-bold font-mono text-[#79B895]">
                  {formatINR(illustrativeFeeGap)}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Hypothetical arithmetic illustration only—real market returns
              fluctuate and are never guaranteed.
            </p>
          </div>
        )}

        {/* Short Quiz */}
        <div className="space-y-4">
          <div className="text-sm font-semibold text-slate-100">
            Quick Concept Check ({activity.questions.length} Questions)
          </div>

          {activity.questions.map((q, qIdx) => {
            const key = `${activity.id}-${qIdx}`;
            const chosen = answers[key];
            const showFeedback = Boolean(savedScore) && chosen !== undefined;

            return (
              <div
                key={key}
                className="bg-[#0F141C] border border-slate-800 rounded-lg p-4 space-y-2.5 text-xs"
              >
                <div className="font-medium text-slate-100">
                  {qIdx + 1}. {q.prompt}
                </div>
                <div className="space-y-1.5">
                  {q.options.map((opt, oIdx) => {
                    const selected = chosen === oIdx;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [key]: oIdx }))
                        }
                        className={`w-full text-left px-3 py-2 rounded border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#192B32] border-[#3B6D73] text-[#9CC3C5]'
                            : 'bg-[#161E2A] border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {showFeedback && (
                  <div
                    className={`p-2.5 rounded border ${
                      chosen === q.correctIndex
                        ? 'bg-[#172B23] border-[#2D5544] text-[#9BC7AE]'
                        : 'bg-[#262016] border-[#54462D] text-[#DEC089]'
                    }`}
                  >
                    <strong>
                      {chosen === q.correctIndex ? 'Correct: ' : 'Review: '}
                    </strong>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!allAnswered}
              onClick={handleSubmitQuiz}
              className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-40 text-slate-100 font-semibold text-xs cursor-pointer"
            >
              Check Answers &amp; Save Progress
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
