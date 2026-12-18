import React from 'react';
import { BookOpen, Lock } from 'lucide-react';
import { RoundResult, StockScenario } from '../types/game';
import { formatSignedPercent } from '../utils/format';

interface LessonsViewProps {
  scenarios: StockScenario[];
  results: RoundResult[];
  onGoToSimulator: () => void;
}

export const LessonsView: React.FC<LessonsViewProps> = ({
  scenarios,
  results,
  onGoToSimulator,
}) => {
  const resultMap = new Map<string, RoundResult>();
  results.forEach((r) => resultMap.set(r.scenarioId, r));

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">
            Market Lessons Library
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Each completed round unlocks its historical case study and key
            market principle without spoiling upcoming charts.
          </p>
        </div>
        <div className="text-xs font-mono text-[#6EA3A7] tabular-nums">
          {results.length} / {scenarios.length} Unlocked
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {scenarios.map((scenario, idx) => {
          const result = resultMap.get(scenario.id);
          if (!result) {
            return (
              <div
                key={scenario.id}
                className="bg-[#161E2A]/60 border border-slate-800/70 rounded-xl p-5 flex flex-col justify-between min-h-[170px]"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono">Case Study 0{idx + 1}</span>
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <div className="my-4">
                  <h2 className="text-base font-medium text-slate-400">
                    Locked Historical Case
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Play through Round {idx + 1} in the simulator to reveal this
                    company, date, and takeaway.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onGoToSimulator}
                  className="text-left text-xs font-medium text-[#6EA3A7] hover:text-[#96C2C4] transition-colors cursor-pointer"
                >
                  Open Simulator →
                </button>
              </div>
            );
          }

          return (
            <article
              key={scenario.id}
              className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="font-mono text-[#6EA3A7]">
                  {scenario.ticker} · {scenario.historicalPeriod}
                </div>
                <div
                  className={`font-mono tabular-nums font-medium ${
                    result.marketReturnPercent >= 0
                      ? 'text-[#68AD87]'
                      : 'text-[#CC7B82]'
                  }`}
                >
                  {result.marketReturnPercent >= 0 ? '▲' : '▼'}{' '}
                  {formatSignedPercent(result.marketReturnPercent)}
                </div>
              </div>

              <div>
                <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#C89F5D] shrink-0" />
                  <span>{scenario.lessonTitle}</span>
                </h2>
                <div className="text-xs text-slate-400 mt-0.5">
                  {scenario.companyName} · You chose {result.decision}
                </div>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">
                {scenario.lessonLearned}
              </p>

              <div className="pt-2 border-t border-slate-800/70 text-xs text-slate-400 leading-relaxed">
                <span className="text-slate-300 font-medium">Chart Clue: </span>
                {scenario.chartClue}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
