import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  PlayCircle,
} from 'lucide-react';
import {
  LearningActivityItem,
  LearningCentreState,
  LearningCourse,
  LearningLesson,
} from '../../../types/learningCentre';
import { getCourseCompletionStats } from '../../../utils/learningCentreEngine';

interface MyLearningViewProps {
  courses: LearningCourse[];
  lessons: LearningLesson[];
  activities: LearningActivityItem[];
  state: LearningCentreState;
  onOpenLesson: (lessonId: string) => void;
  onBrowseCourses: () => void;
  onOpenQuiz: (courseId: string) => void;
}

export const MyLearningView: React.FC<MyLearningViewProps> = ({
  courses,
  lessons,
  activities,
  state,
  onOpenLesson,
  onBrowseCourses,
  onOpenQuiz,
}) => {
  const [filter, setFilter] = useState<'all' | 'in-progress' | 'completed'>(
    'all'
  );

  const courseMap = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );
  const lessonMap = useMemo(
    () => new Map(lessons.map((l) => [l.id, l])),
    [lessons]
  );
  const activityMap = useMemo(
    () => new Map(activities.map((a) => [a.id, a])),
    [activities]
  );

  const enrolledItems = useMemo(() => {
    return state.enrollments
      .map((enr) => {
        const course = courseMap.get(enr.courseId);
        if (!course) return null;
        const stats = getCourseCompletionStats(state, course.id, lessons);
        const courseLessons = lessons
          .filter((l) => l.courseId === course.id)
          .sort((a, b) => a.orderIndex - b.orderIndex);
        const lastLesson =
          (enr.lastAccessedLessonId
            ? lessonMap.get(enr.lastAccessedLessonId)
            : undefined) ?? courseLessons[0];
        return { enrollment: enr, course, stats, lastLesson };
      })
      .filter(
        (
          x
        ): x is {
          enrollment: (typeof state.enrollments)[number];
          course: LearningCourse;
          stats: ReturnType<typeof getCourseCompletionStats>;
          lastLesson: LearningLesson;
        } => Boolean(x)
      );
  }, [courseMap, lessonMap, lessons, state]);

  const visibleItems = useMemo(() => {
    if (filter === 'in-progress') {
      return enrolledItems.filter((i) => !i.stats.certificateEligible);
    }
    if (filter === 'completed') {
      return enrolledItems.filter((i) => i.stats.certificateEligible);
    }
    return enrolledItems;
  }, [enrolledItems, filter]);

  return (
    <div className="space-y-5">
      {/* Enrolled / In-Progress / Completed Filter Header */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            MY ENROLLED TRACKS · {enrolledItems.length} ENROLLED
          </div>
          <h2 className="text-lg font-semibold text-slate-100 mt-0.5">
            Resume Courses, Quiz Scores &amp; Activity History
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: 'all', label: `All (${enrolledItems.length})` },
              {
                id: 'in-progress',
                label: `In Progress (${enrolledItems.filter((i) => !i.stats.certificateEligible).length})`,
              },
              {
                id: 'completed',
                label: `Completed (${enrolledItems.filter((i) => i.stats.certificateEligible).length})`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded text-xs cursor-pointer whitespace-nowrap ${
                filter === f.id
                  ? 'bg-slate-800 text-[#7BB1B4] font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Enrolled Courses List */}
      {visibleItems.length === 0 ? (
        <div className="bg-[#161E2A] border border-slate-800 rounded-xl p-8 text-center space-y-3 text-xs">
          <p className="text-slate-400">
            {enrolledItems.length === 0
              ? 'You have not enrolled in any courses yet. Start with any beginner or intermediate course from All Courses.'
              : 'No courses match this filter.'}
          </p>
          <button
            type="button"
            onClick={onBrowseCourses}
            className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold cursor-pointer"
          >
            Explore All 10 Courses
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleItems.map(({ course, stats, lastLesson }) => (
            <div
              key={course.id}
              className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between gap-4 text-xs"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-[#6EA3A7]">
                    Course {course.code} · {course.level}
                  </span>
                  {stats.certificateEligible ? (
                    <span className="inline-flex items-center gap-1 text-[#68AD87] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Completed
                    </span>
                  ) : (
                    <span className="text-slate-400">In Progress</span>
                  )}
                </div>

                <h3 className="text-base font-semibold text-slate-100">
                  {course.title}
                </h3>

                <div className="text-slate-400">
                  Last accessed:{' '}
                  <strong className="text-slate-200">{lastLesson.title}</strong>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between font-mono tabular-nums text-slate-400">
                  <span>
                    Lessons: {stats.completedLessons}/{stats.totalLessons}
                  </span>
                  <span className="text-[#7BB1B4]">{stats.progressPct}%</span>
                </div>
                <svg
                  viewBox="0 0 100 4"
                  className="w-full h-1.5 rounded bg-[#0F141C] border border-slate-800 block"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <rect
                    x="0"
                    y="0"
                    width={stats.progressPct}
                    height="4"
                    fill={stats.certificateEligible ? '#529D78' : '#5A999C'}
                  />
                </svg>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenLesson(lastLesson.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold cursor-pointer"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    <span>Resume Learning</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenQuiz(course.id)}
                    className="px-3 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
                  >
                    Quiz ({stats.bestQuizPct}%)
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quiz History & Practical Activity History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-100">
            <GraduationCap className="w-4 h-4 text-[#6EA3A7]" />
            <span>Quiz Attempt History ({state.quizAttempts.length})</span>
          </div>
          {state.quizAttempts.length === 0 ? (
            <p className="text-slate-400">No quiz attempts submitted yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {state.quizAttempts.map((att) => {
                const c = courseMap.get(att.courseId);
                return (
                  <div
                    key={att.id}
                    className="bg-[#0F141C] border border-slate-800 rounded-lg px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-medium text-slate-200">
                        {c ? `Course ${c.code}: ${c.title}` : att.courseId}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {new Date(att.submittedAt).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </div>
                    </div>
                    <span
                      className={`font-mono font-semibold shrink-0 ${
                        att.passed ? 'text-[#68AD87]' : 'text-[#C89F5D]'
                      }`}
                    >
                      {att.score}/{att.totalQuestions} ({att.scorePct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-100">
            <BookOpen className="w-4 h-4 text-[#68AD87]" />
            <span>
              Practical Activity Progress (
              {Object.keys(state.activityProgress).length}/{activities.length})
            </span>
          </div>
          {Object.keys(state.activityProgress).length === 0 ? (
            <p className="text-slate-400">
              No practical learning activities completed yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {Object.values(state.activityProgress).map((act) => {
                const meta = activityMap.get(act.activityId);
                return (
                  <div
                    key={act.activityId}
                    className="bg-[#0F141C] border border-slate-800 rounded-lg px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-medium text-slate-200">
                        {meta?.title ?? act.activityId}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        Completed{' '}
                        {new Date(act.lastCompletedAt).toLocaleDateString(
                          'en-IN',
                          { dateStyle: 'medium' }
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-[#68AD87] font-semibold">
                      {act.score}/{act.maxScore}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
