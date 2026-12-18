import React, { useMemo } from 'react';
import { ArrowRight, Bookmark, CheckCircle2, Trash2 } from 'lucide-react';
import {
  LearningCentreState,
  LearningCourse,
  LearningLesson,
} from '../../../types/learningCentre';

interface BookmarksViewProps {
  courses: LearningCourse[];
  lessons: LearningLesson[];
  state: LearningCentreState;
  onOpenLesson: (lessonId: string) => void;
  onRemoveBookmark: (courseId: string, lessonId: string) => void;
  onBrowseCourses: () => void;
}

export const BookmarksView: React.FC<BookmarksViewProps> = ({
  courses,
  lessons,
  state,
  onOpenLesson,
  onRemoveBookmark,
  onBrowseCourses,
}) => {
  const courseMap = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );
  const lessonMap = useMemo(
    () => new Map(lessons.map((l) => [l.id, l])),
    [lessons]
  );

  const items = useMemo(
    () =>
      state.bookmarks
        .map((b) => ({
          bookmark: b,
          lesson: lessonMap.get(b.lessonId),
          course: courseMap.get(b.courseId),
        }))
        .filter(
          (
            x
          ): x is {
            bookmark: (typeof state.bookmarks)[number];
            lesson: LearningLesson;
            course: LearningCourse;
          } => Boolean(x.lesson && x.course)
        ),
    [courseMap, lessonMap, state.bookmarks]
  );

  return (
    <div className="space-y-4">
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#C89F5D]">
            <Bookmark className="w-3.5 h-3.5" />
            <span>SAVED LESSONS · {items.length} BOOKMARKED</span>
          </div>
          <h2 className="text-lg font-semibold text-slate-100 mt-0.5">
            Bookmarked Lessons for Revision
          </h2>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-[#161E2A] border border-slate-800 rounded-xl p-8 text-center space-y-3 text-xs">
          <p className="text-slate-400">
            You haven’t bookmarked any lessons yet. Click{' '}
            <strong>Bookmark Lesson</strong> inside any lesson reader to save it
            here across sessions.
          </p>
          <button
            type="button"
            onClick={onBrowseCourses}
            className="px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold cursor-pointer"
          >
            Browse Courses
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map(({ lesson, course, bookmark }) => {
            const done = Boolean(state.lessonProgress[lesson.id]?.completed);
            return (
              <div
                key={lesson.id}
                className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between gap-4 text-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-[#6EA3A7]">
                      Course {course.code} · {course.title}
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-[#68AD87]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Done
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-slate-100">
                    {lesson.title}
                  </h3>
                  <p className="text-slate-300 leading-relaxed">
                    {lesson.description}
                  </p>
                  <div className="text-[11px] font-mono text-slate-500">
                    Saved{' '}
                    {new Date(bookmark.createdAt).toLocaleDateString('en-IN', {
                      dateStyle: 'medium',
                    })}{' '}
                    · {lesson.estimatedMinutes} min read
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(course.id, lesson.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F141C] hover:bg-[#291B1F] border border-slate-800 hover:border-[#59333A] text-slate-400 hover:text-[#D68B92] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold cursor-pointer"
                  >
                    <span>Open Lesson</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
