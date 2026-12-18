import React, { useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { TOTAL_MICRO_CONCEPTS, TUTOR_LESSONS } from '../data/tutorCurriculum';
import {
  IntroPartOne,
  RecordTutorAttemptPayload,
  TutorProgressMetrics,
} from './IntroPartOne';
import { DemoPortalView } from './DemoPortalView';
import { IntroPartThree } from './IntroPartThree';

interface LearningIntroFlowProps {
  introCompleted: boolean;
  tutorMetrics: TutorProgressMetrics;
  onRecordTutorAttempt: (payload: RecordTutorAttemptPayload) => void;
  onCompleteIntroduction: () => void;
  onReturnToModes?: () => void;
}

type IntroPart = 1 | 2 | 3;

export const LearningIntroFlow: React.FC<LearningIntroFlowProps> = ({
  introCompleted,
  tutorMetrics,
  onRecordTutorAttempt,
  onCompleteIntroduction,
  onReturnToModes,
}) => {
  const [activePart, setActivePart] = useState<IntroPart>(1);
  const [partTwoManuallyOpened, setPartTwoManuallyOpened] = useState(false);
  const [partThreeUnlocked, setPartThreeUnlocked] =
    useState<boolean>(introCompleted);

  const partTwoUnlocked =
    introCompleted ||
    partTwoManuallyOpened ||
    tutorMetrics.completedConceptIds.length >= TOTAL_MICRO_CONCEPTS;

  const handleUnlockPartTwo = () => {
    setPartTwoManuallyOpened(true);
    setActivePart(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUnlockPartThree = () => {
    setPartThreeUnlocked(true);
    setActivePart(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {/* Mandatory Pre-Mode Learning Stepper Banner */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            Mandatory Learning Journey · Before Entering Practice Modes
          </div>
          <h1 className="text-lg sm:text-xl font-semibold text-slate-100 mt-0.5">
            Stock Market Introduction for Beginners
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            {
              part: 1 as IntroPart,
              label: `Part 1: AI Tutor (${TUTOR_LESSONS.length} Lessons)`,
              unlocked: true,
              done: partTwoUnlocked,
            },
            {
              part: 2 as IntroPart,
              label: 'Part 2: Demo Portal',
              unlocked: partTwoUnlocked,
              done: partThreeUnlocked || introCompleted,
            },
            {
              part: 3 as IntroPart,
              label: 'Part 3: Virtual Trade Demo',
              unlocked: partThreeUnlocked || introCompleted,
              done: introCompleted,
            },
          ].map((item) => {
            const active = activePart === item.part;
            return (
              <button
                key={item.part}
                type="button"
                disabled={!item.unlocked}
                onClick={() => setActivePart(item.part)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-800 text-[#7BB1B4] border-slate-700 cursor-pointer'
                    : item.unlocked
                      ? 'bg-[#0F141C] text-slate-300 border-slate-800 hover:border-slate-700 cursor-pointer'
                      : 'bg-[#0F141C] text-slate-500 border-slate-800/60 opacity-60 cursor-not-allowed'
                }`}
              >
                {item.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#68AD87] shrink-0" />
                ) : !item.unlocked ? (
                  <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                ) : null}
                <span>{item.label}</span>
              </button>
            );
          })}

          {introCompleted && onReturnToModes && (
            <button
              type="button"
              onClick={onReturnToModes}
              className="px-3.5 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs whitespace-nowrap cursor-pointer"
            >
              Back to 2 Modes
            </button>
          )}
        </div>
      </div>

      {activePart === 1 && (
        <IntroPartOne
          metrics={tutorMetrics}
          onRecordAttempt={onRecordTutorAttempt}
          onProceedToPartTwo={handleUnlockPartTwo}
        />
      )}

      {activePart === 2 && (
        <DemoPortalView
          practiceMode={false}
          onProceedToPartThree={handleUnlockPartThree}
        />
      )}

      {activePart === 3 && (
        <IntroPartThree onCompleteIntroduction={onCompleteIntroduction} />
      )}
    </div>
  );
};
