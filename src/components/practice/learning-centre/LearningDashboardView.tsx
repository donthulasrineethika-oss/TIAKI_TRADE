import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import {
  LearningActivityItem,
  LearningCentreState,
  LearningCentreTab,
  LearningCourse,
  LearningLesson,
} from '../../../types/learningCentre';
import {
  computeLearningDashboardMetrics,
  getCourseCompletionStats,
} from '../../../utils/learningCentreEngine';

interface LearningDashboardViewProps {
  courses: LearningCourse[];
  lessons: LearningLesson[];
  activities: LearningActivityItem[];
  state: LearningCentreState;
  onOpenLesson: (lessonId: string) => void;
  onNavigateTab: (tab: LearningCentreTab) => void;
  onStartActivity: (activityId: string) => void;
}

export const LearningDashboardView: React.FC<LearningDashboardViewProps> = ({
  courses,
  lessons,
  activities,
  state,
  onOpenLesson,
  onNavigateTab,
  onStartActivity,
}) => {
  const metrics = useMemo(
    () => computeLearningDashboardMetrics(state, courses, lessons),
    [courses, lessons, state]
  );

  const courseMap = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );
  const lessonMap = useMemo(
    () => new Map(lessons.map((l) => [l.id, l])),
    [lessons]
  );

  const continueTarget = useMemo(() => {
    const sortedEnrollments = [...state.enrollments].sort(
      (a, b) => Date.parse(b.lastAccessedAt) - Date.parse(a.lastAccessedAt)
    );
    for (const enr of sortedEnrollments) {
      const course = courseMap.get(enr.courseId);
      if (!course) continue;
      const courseLessons = lessons
        .filter((l) => l.courseId === course.id)
        .sort((a, b) => a.orderIndex - b.orderIndex);
      const nextUnfinished = courseLessons.find(
        (l) => !state.lessonProgress[l.id]?.completed
      );
      const targetLesson =
        nextUnfinished ??
        (enr.lastAccessedLessonId
          ? lessonMap.get(enr.lastAccessedLessonId)
          : undefined) ??
        courseLessons[0];
      if (targetLesson) {
        const stats = getCourseCompletionStats(state, course.id, lessons);
        return { course, lesson: targetLesson, stats };
      }
    }
    return null;
  }, [courseMap, lessonMap, lessons, state]);

  const recentLessons = useMemo(() => {
    return Object.values(state.lessonProgress)
      .sort((a, b) => Date.parse(b.lastViewedAt) - Date.parse(a.lastViewedAt))
      .slice(0, 4)
      .map((p) => ({
        progress: p,
        lesson: lessonMap.get(p.lessonId),
        course: courseMap.get(p.courseId),
      }))
      .filter(
        (
          item
        ): item is {
          progress: (typeof state.lessonProgress)[string];
          lesson: LearningLesson;
          course: LearningCourse;
        } => Boolean(item.lesson && item.course)
      );
  }, [courseMap, lessonMap, state.lessonProgress]);

  const recommendedNextLessons = useMemo(() => {
    const enrolledIds = new Set(state.enrollments.map((e) => e.courseId));
    const uncompletedEnrolled = lessons.filter(
      (l) => enrolledIds.has(l.courseId) && !state.lessonProgress[l.id]?.completed
    );
    if (uncompletedEnrolled.length >= 3) {
      return uncompletedEnrolled.slice(0, 4);
    }
    const remaining = lessons.filter(
      (l) => !state.lessonProgress[l.id]?.completed
    );
    return remaining.slice(0, 4);
  }, [lessons, state.enrollments, state.lessonProgress]);

  const completedActivitiesCount = useMemo(
    () =>
      Object.values(state.activityProgress).filter((a) => a.completed).length,
    [state.activityProgress]
  );

  return (
    <div className="space-y-5">
      {/* Persisted KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 font-mono tabular-nums text-xs">
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4">
          <div className="font-sans text-slate-400">Enrolled Courses</div>
          <div className="text-2xl font-bold text-slate-100 mt-1">
            {metrics.totalEnrolled} / {courses.length}
          </div>
        </div>
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4">
          <div className="font-sans text-slate-400">Courses Completed</div>
          <div className="text-2xl font-bold text-[#79B895] mt-1">
            {metrics.coursesCompleted}
          </div>
        </div>
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4">
          <div className="font-sans text-slate-400">Lessons Completed</div>
          <div className="text-2xl font-bold text-[#7BB1B4] mt-1">
            {metrics.lessonsCompleted} / {metrics.totalLessons}
          </div>
        </div>
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-2">
          <div className="font-sans text-slate-400">Overall Progress</div>
          <div className="text-2xl font-bold text-slate-100">
            {metrics.overallProgressPct}%
          </div>
          <svg
            viewBox="0 0 100 4"
            className="w-full h-1.5 rounded bg-[#0F141C] block"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <rect
              x="0"
              y="0"
              width={Math.min(100, Math.max(0, metrics.overallProgressPct))}
              height="4"
              fill="#5A999C"
            />
          </svg>
        </div>
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4">
          <div className="font-sans text-slate-400">Quiz Average Score</div>
          <div className="text-2xl font-bold text-[#C89F5D] mt-1">
            {metrics.quizAveragePct === null ? '—' : `${metrics.quizAveragePct}%`}
          </div>
        </div>
      </div>

      {/* Continue Learning + Practical Activities Shortcut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between gap-4">
          {continueTarget ? (
            <>
              <div className="space-y-2">
                <div className="text-xs font-mono text-[#6EA3A7]">
                  Continue Learning · Course {continueTarget.course.code}
                </div>
                <h2 className="text-lg font-semibold text-slate-100">
                  {continueTarget.course.title}
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Next lesson:{' '}
                  <strong className="text-slate-100">
                    {continueTarget.lesson.orderIndex}.{' '}
                    {continueTarget.lesson.title}
                  </strong>{' '}
                  ({continueTarget.lesson.estimatedMinutes} min read)
                </p>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400">
                  <span>
                    {continueTarget.stats.completedLessons} of{' '}
                    {continueTarget.stats.totalLessons} lessons complete
                  </span>
                  <span className="text-[#7BB1B4]">
                    {continueTarget.stats.progressPct}%
                  </span>
                </div>
                <svg
                  viewBox="0 0 100 4"
                  className="w-full h-2 rounded bg-[#0F141C] border border-slate-800 block"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <rect
                    x="0"
                    y="0"
                    width={continueTarget.stats.progressPct}
                    height="4"
                    fill="#529D78"
                  />
                </svg>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenLesson(continueTarget.lesson.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span>Resume Lesson</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('my-learning')}
                    className="px-3.5 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 cursor-pointer"
                  >
                    View My Learning
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <div className="text-xs font-mono text-[#6EA3A7]">
                  Start Your Structured Financial Literacy Track
                </div>
                <h2 className="text-lg font-semibold text-slate-100">
                  10 Guided Courses on Indian Markets &amp; Personal Finance
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Begin with Course A (Financial Literacy Fundamentals) or jump
                  straight to Indian Stock Market Basics, NIFTY 50 &amp; SENSEX,
                  Mutual Funds, or Financial Statements.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onOpenLesson(lessons[0].id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-xs cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Start Course A, Lesson 1</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('courses')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 cursor-pointer"
                >
                  <Compass className="w-4 h-4" />
                  <span>Browse All 10 Courses</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Hands-On Activities Card */}
        <div className="lg:col-span-5 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-[#68AD87]">
              <span>PRACTICAL LEARNING ACTIVITIES</span>
              <span>
                {completedActivitiesCount}/{activities.length} DONE
              </span>
            </div>
            <h2 className="text-base font-semibold text-slate-100">
              Apply Concepts in Safe Interactive Drills
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {activities.slice(0, 4).map((act) => {
                const done = state.activityProgress[act.id]?.completed;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => onStartActivity(act.id)}
                    className="text-left bg-[#0F141C] hover:bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-medium text-slate-100 truncate">
                        {act.title}
                      </span>
                      {done && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#68AD87] shrink-0" />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {act.estimatedMinutes} min drill
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('quizzes')}
            className="w-full py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs text-[#7BB1B4] font-medium cursor-pointer"
          >
            Open All 6 Activities &amp; Course Quizzes →
          </button>
        </div>
      </div>

      {/* Recently Accessed + Recommended Next Lessons + Activity History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recently Accessed Lessons */}
        <div className="lg:col-span-4 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
            <Clock className="w-4 h-4 text-[#6EA3A7]" />
            <span>Recently Accessed Lessons</span>
          </div>
          {recentLessons.length === 0 ? (
            <p className="text-xs text-slate-400 leading-relaxed">
              Lessons you read appear here automatically so you can jump back in
              with one click.
            </p>
          ) : (
            <div className="space-y-2">
              {recentLessons.map(({ lesson, course, progress }) => (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => onOpenLesson(lesson.id)}
                  className="w-full text-left bg-[#0F141C] hover:bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#6EA3A7]">
                      Course {course.code} · Lesson {lesson.orderIndex}
                    </span>
                    {progress.completed && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#68AD87] shrink-0" />
                    )}
                  </div>
                  <div className="font-medium text-slate-100">
                    {lesson.title}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recommended Next Lessons */}
        <div className="lg:col-span-4 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
            <Sparkles className="w-4 h-4 text-[#6EA3A7]" />
            <span>Recommended Next Lessons</span>
          </div>
          {recommendedNextLessons.length === 0 ? (
            <div className="bg-[#0F141C] border border-[#2D5544] rounded-lg p-4 text-xs text-[#9BC7AE] space-y-2">
              <div className="flex items-center gap-1.5 font-semibold">
                <Award className="w-4 h-4 text-[#68AD87]" />
                <span>All 30 Lessons Completed!</span>
              </div>
              <p className="text-slate-300">
                Visit Quizzes or Certificates to claim your educational
                completion certificates.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {recommendedNextLessons.map((lesson) => {
                const course = courseMap.get(lesson.courseId);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="w-full text-left bg-[#0F141C] hover:bg-slate-900 border border-slate-800 rounded-lg p-3 flex items-center justify-between gap-2 text-xs cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-slate-400">
                        {course ? `Course ${course.code}` : ''} ·{' '}
                        {lesson.estimatedMinutes} min
                      </div>
                      <div className="font-medium text-slate-100 truncate">
                        {lesson.title}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#6EA3A7] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Learning Activity History */}
        <div className="lg:col-span-4 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
            <BookOpen className="w-4 h-4 text-[#6EA3A7]" />
            <span>Learning Activity History</span>
          </div>
          {state.activityHistory.length === 0 ? (
            <p className="text-xs text-slate-400 leading-relaxed">
              Your enrollments, completed lessons, quiz scores, activities, and
              certificates will be logged here in chronological order.
            </p>
          ) : (
            <ul className="space-y-2 text-xs max-h-64 overflow-y-auto pr-1">
              {state.activityHistory.slice(0, 8).map((ev) => (
                <li
                  key={ev.id}
                  className="bg-[#0F141C] border border-slate-800 rounded-lg p-2.5 space-y-0.5"
                >
                  <div className="text-slate-200 leading-snug">{ev.label}</div>
                  <div className="text-[11px] font-mono text-slate-500">
                    {ev.kind} ·{' '}
                    {new Date(ev.timestamp).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
