import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  GraduationCap,
  RotateCcw,
} from 'lucide-react';
import {
  LearningActivityItem,
  LearningCentreState,
  LearningCourse,
  LearningQuizQuestion,
  QuizAttemptRecord,
} from '../../../types/learningCentre';
import { CERTIFICATE_PASS_THRESHOLD_PCT } from '../../../utils/learningCentreEngine';
import { LearningActivitiesHub } from './LearningActivitiesHub';

interface LearningQuizViewProps {
  courses: LearningCourse[];
  questions: LearningQuizQuestion[];
  activities: LearningActivityItem[];
  state: LearningCentreState;
  initialCourseId?: string | null;
  initialSubMode?: 'quizzes' | 'activities';
  initialActivityId?: string | null;
  onSubmitQuiz: (
    course: LearningCourse,
    questions: LearningQuizQuestion[],
    selectedAnswers: Record<string, number>
  ) => QuizAttemptRecord;
  onCompleteActivity: (
    activityId: string,
    title: string,
    score: number,
    maxScore: number
  ) => void;
}

export const LearningQuizView: React.FC<LearningQuizViewProps> = ({
  courses,
  questions,
  activities,
  state,
  initialCourseId,
  initialSubMode = 'quizzes',
  initialActivityId,
  onSubmitQuiz,
  onCompleteActivity,
}) => {
  const [subMode, setSubMode] = useState<'quizzes' | 'activities'>(
    initialSubMode
  );
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    initialCourseId ?? courses[0].id
  );
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, number>
  >({});
  const [submittedAttempt, setSubmittedAttempt] =
    useState<QuizAttemptRecord | null>(null);

  const selectedCourse =
    courses.find((c) => c.id === selectedCourseId) ?? courses[0];

  const courseQuestions = useMemo(
    () =>
      questions
        .filter((q) => q.courseId === selectedCourse.id)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [questions, selectedCourse.id]
  );

  const courseAttempts = useMemo(
    () =>
      state.quizAttempts.filter((a) => a.courseId === selectedCourse.id),
    [selectedCourse.id, state.quizAttempts]
  );

  const allAnswered =
    courseQuestions.length > 0 &&
    courseQuestions.every((q) => selectedAnswers[q.id] !== undefined);

  const handleSelectCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    setSelectedAnswers({});
    setSubmittedAttempt(null);
  };

  const handleSubmit = () => {
    if (!allAnswered) return;
    const result = onSubmitQuiz(
      selectedCourse,
      courseQuestions,
      selectedAnswers
    );
    setSubmittedAttempt(result);
  };

  const handleRetry = () => {
    setSelectedAnswers({});
    setSubmittedAttempt(null);
  };

  return (
    <div className="space-y-5">
      {/* Mode Switch: Course Quizzes vs Practical Activities */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            ASSESSMENTS &amp; HANDS-ON LEARNING DRILLS
          </div>
          <h2 className="text-lg font-semibold text-slate-100 mt-0.5">
            {subMode === 'quizzes'
              ? 'Course-Wise Quizzes (70% Required for Certificate)'
              : '6 Practical Financial Literacy Activities'}
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSubMode('quizzes')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium cursor-pointer whitespace-nowrap ${
              subMode === 'quizzes'
                ? 'bg-slate-800 text-[#7BB1B4]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Course Quizzes (10)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubMode('activities')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium cursor-pointer whitespace-nowrap ${
              subMode === 'activities'
                ? 'bg-slate-800 text-[#79B895]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Practical Activities (6)</span>
          </button>
        </div>
      </div>

      {subMode === 'activities' ? (
        <LearningActivitiesHub
          activities={activities}
          activityProgress={state.activityProgress}
          initialActivityId={initialActivityId}
          onCompleteActivity={onCompleteActivity}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Course-Wise Quiz Performance Sidebar */}
          <aside className="lg:col-span-4 bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-100">
              Course-Wise Quiz Performance
            </div>
            <div className="space-y-1.5">
              {courses.map((c) => {
                const attempts = state.quizAttempts.filter(
                  (a) => a.courseId === c.id
                );
                const best = attempts.reduce(
                  (m, a) => Math.max(m, a.scorePct),
                  0
                );
                const passed = best >= CERTIFICATE_PASS_THRESHOLD_PCT;
                const active = c.id === selectedCourse.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectCourse(c.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                      active
                        ? 'bg-slate-800 border-[#3B6D73] text-[#9CC3C5]'
                        : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate font-medium">
                      {c.code}. {c.title}
                    </span>
                    <span
                      className={`font-mono text-[11px] shrink-0 ${
                        attempts.length === 0
                          ? 'text-slate-500'
                          : passed
                            ? 'text-[#68AD87] font-semibold'
                            : 'text-[#C89F5D]'
                      }`}
                    >
                      {attempts.length === 0 ? 'Not taken' : `${best}%`}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Quiz Assessment Panel */}
          <div className="lg:col-span-8 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
              <div>
                <div className="text-xs font-mono text-[#6EA3A7]">
                  Course {selectedCourse.code} Assessment ·{' '}
                  {courseQuestions.length} Questions
                </div>
                <h3 className="text-lg font-semibold text-slate-100 mt-0.5">
                  {selectedCourse.title}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Correct answers and explanations remain hidden until you
                  submit your attempt. Passing threshold: 70%.
                </p>
              </div>
              {submittedAttempt && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs text-[#7BB1B4] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Quiz</span>
                </button>
              )}
            </div>

            {/* Score Banner after Submission */}
            {submittedAttempt && (
              <div
                className={`rounded-xl p-4 border flex flex-wrap items-center justify-between gap-3 text-xs ${
                  submittedAttempt.passed
                    ? 'bg-[#172B23]/90 border-[#2D5544] text-[#9BC7AE]'
                    : 'bg-[#262016]/90 border-[#54462D] text-[#DEC089]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {submittedAttempt.passed ? (
                    <CheckCircle2 className="w-5 h-5 text-[#68AD87] shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-[#BF9452] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold text-sm">
                      Score: {submittedAttempt.score} /{' '}
                      {submittedAttempt.totalQuestions} (
                      {submittedAttempt.scorePct}%) —{' '}
                      {submittedAttempt.passed
                        ? 'Passed (70%+ Achieved)'
                        : 'Needs Review (<70%)'}
                    </div>
                    <p className="text-slate-300 mt-0.5">
                      {submittedAttempt.passed
                        ? 'Great work! Complete all mandatory lessons in this course to unlock your completion certificate.'
                        : 'Review the explanations below and retry anytime to reach 70%+.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Questions List */}
            <div className="space-y-4">
              {courseQuestions.map((q, qIdx) => {
                const chosen = submittedAttempt
                  ? submittedAttempt.selectedAnswers[q.id]
                  : selectedAnswers[q.id];
                const isRevealed = Boolean(submittedAttempt);

                return (
                  <div
                    key={q.id}
                    className="bg-[#0F141C] border border-slate-800 rounded-xl p-4 space-y-3 text-xs"
                  >
                    <div className="font-medium text-slate-100 leading-relaxed">
                      {qIdx + 1}. {q.prompt}
                    </div>

                    <div className="space-y-1.5">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = chosen === optIdx;
                        const isCorrectOpt = q.correctOptionIndex === optIdx;

                        let btnClass =
                          'bg-[#161E2A] border-slate-800 text-slate-300 hover:border-slate-700';

                        if (!isRevealed && isSelected) {
                          btnClass =
                            'bg-[#192B32] border-[#3B6D73] text-[#9CC3C5] font-medium';
                        } else if (isRevealed && isCorrectOpt) {
                          btnClass =
                            'bg-[#172B23] border-[#376852] text-[#9BC7AE] font-medium';
                        } else if (isRevealed && isSelected && !isCorrectOpt) {
                          btnClass =
                            'bg-[#291B1F] border-[#6D3D44] text-[#DFA0A5]';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={isRevealed}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [q.id]: optIdx,
                              }))
                            }
                            className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
                              isRevealed ? 'cursor-default' : 'cursor-pointer'
                            } ${btnClass}`}
                          >
                            <span className="font-mono text-slate-500 mr-2">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {isRevealed && (
                      <div
                        className={`p-3 rounded-lg border leading-relaxed ${
                          chosen === q.correctOptionIndex
                            ? 'bg-[#172B23]/85 border-[#264739] text-[#9BC7AE]'
                            : 'bg-[#262016]/85 border-[#473B26] text-[#DEC089]'
                        }`}
                      >
                        <strong>
                          {chosen === q.correctOptionIndex
                            ? 'Correct Answer: '
                            : `Incorrect (Correct is ${String.fromCharCode(65 + q.correctOptionIndex)}): `}
                        </strong>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!submittedAttempt && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-xs text-slate-400 font-mono">
                  Answered {Object.keys(selectedAnswers).length} of{' '}
                  {courseQuestions.length}
                </span>
                <button
                  type="button"
                  disabled={!allAnswered}
                  onClick={handleSubmit}
                  className="px-5 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-40 text-slate-100 font-semibold text-xs cursor-pointer"
                >
                  Submit Quiz &amp; Grade Attempt
                </button>
              </div>
            )}

            {/* Past Attempts for this Course */}
            {courseAttempts.length > 0 && (
              <div className="pt-4 border-t border-slate-800 space-y-2">
                <div className="text-xs font-semibold text-slate-300">
                  Saved Attempts for Course {selectedCourse.code}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                  {courseAttempts.slice(0, 4).map((att) => (
                    <div
                      key={att.id}
                      className="bg-[#0F141C] border border-slate-800 rounded-lg px-3 py-2 flex items-center justify-between"
                    >
                      <span className="text-slate-400">
                        {new Date(att.submittedAt).toLocaleDateString('en-IN', {
                          dateStyle: 'medium',
                        })}
                      </span>
                      <span
                        className={
                          att.passed ? 'text-[#68AD87]' : 'text-[#C89F5D]'
                        }
                      >
                        {att.score}/{att.totalQuestions} ({att.scorePct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
