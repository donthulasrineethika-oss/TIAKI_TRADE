import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  GraduationCap,
  PlayCircle,
  Search,
} from 'lucide-react';
import {
  CourseLevel,
  LearningCentreState,
  LearningCourse,
  LearningLesson,
} from '../../../types/learningCentre';
import { getCourseCompletionStats } from '../../../utils/learningCentreEngine';
import { CourseThumbnail } from './CourseThumbnail';

interface CourseCatalogueViewProps {
  courses: LearningCourse[];
  lessons: LearningLesson[];
  state: LearningCentreState;
  onEnrollAndOpen: (courseId: string) => void;
  onOpenQuiz: (courseId: string) => void;
}

export const CourseCatalogueView: React.FC<CourseCatalogueViewProps> = ({
  courses,
  lessons,
  state,
  onEnrollAndOpen,
  onOpenQuiz,
}) => {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'ALL' | CourseLevel>('ALL');

  const enrolledSet = useMemo(
    () => new Set(state.enrollments.map((e) => e.courseId)),
    [state.enrollments]
  );

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (levelFilter !== 'ALL' && c.level !== levelFilter) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [courses, levelFilter, search]);

  return (
    <div className="space-y-4">
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            STRUCTURED FINANCIAL CURRICULUM · {filteredCourses.length} OF{' '}
            {courses.length} COURSES
          </div>
          <h2 className="text-lg font-semibold text-slate-100 mt-0.5">
            All Tiaki Learn Courses (A – J)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses..."
              aria-label="Search learning courses"
              className="pl-9 pr-3 py-2 rounded-lg bg-[#0F141C] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0F141C] border border-slate-800 rounded-lg">
            {(['ALL', 'Beginner', 'Intermediate', 'Advanced'] as const).map(
              (lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`px-2.5 py-1 rounded text-xs cursor-pointer whitespace-nowrap ${
                    levelFilter === lvl
                      ? 'bg-slate-800 text-[#7BB1B4] font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lvl === 'ALL' ? 'All Levels' : lvl}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="bg-[#161E2A] border border-slate-800 rounded-xl p-8 text-center space-y-3 text-xs">
          <p className="text-slate-300">
            No courses match your search or selected difficulty level.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setLevelFilter('ALL');
            }}
            className="px-4 py-2 rounded-lg bg-[#2B6E73] text-slate-100 font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCourses.map((course) => {
            const isEnrolled = enrolledSet.has(course.id);
            const stats = getCourseCompletionStats(state, course.id, lessons);

            return (
              <article
                key={course.id}
                className="bg-[#161E2A] border border-slate-800/90 hover:border-slate-700 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <CourseThumbnail
                    theme={course.thumbnailTheme}
                    code={course.code}
                    title={course.title}
                  />

                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                    <span className="text-[#6EA3A7]">
                      Course {course.code} · {course.level}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {course.estimatedDuration} · {stats.totalLessons} lessons
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-slate-100">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {course.description}
                    </p>
                  </div>

                  <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-3 space-y-1 text-xs">
                    <div className="font-mono text-[11px] text-slate-400">
                      Learning Objectives
                    </div>
                    <ul className="space-y-1 text-slate-300">
                      {course.objectives.map((obj, idx) => (
                        <li key={idx} className="leading-snug">
                          • {obj}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-800/80">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                      <span>
                        Progress: {stats.completedLessons}/{stats.totalLessons}{' '}
                        lessons
                      </span>
                      <span
                        className={
                          stats.certificateEligible
                            ? 'text-[#68AD87] font-semibold'
                            : 'text-[#7BB1B4]'
                        }
                      >
                        {stats.progressPct}%
                        {stats.certificateEligible ? ' · Certified Ready' : ''}
                      </span>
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
                        fill={
                          stats.certificateEligible ? '#529D78' : '#5A999C'
                        }
                      />
                    </svg>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => onEnrollAndOpen(course.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold cursor-pointer"
                    >
                      {stats.completedLessons > 0 ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <PlayCircle className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isEnrolled ? 'Continue Course' : 'Enroll & Start'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenQuiz(course.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
                    >
                      <GraduationCap className="w-3.5 h-3.5 text-[#6EA3A7]" />
                      <span>
                        {stats.attemptCount > 0
                          ? `Quiz (Best: ${stats.bestQuizPct}%)`
                          : 'Take Course Quiz'}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
