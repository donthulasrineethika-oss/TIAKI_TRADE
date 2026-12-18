import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  Bot,
  Compass,
  GraduationCap,
  LayoutDashboard,
  Layers,
} from 'lucide-react';
import {
  LEARNING_ACTIVITIES,
  LEARNING_COURSES,
  LEARNING_LESSONS,
  LEARNING_QUIZ_QUESTIONS,
} from '../../data/learningCentreData';
import {
  CertificateRecord,
  LearningCentreState,
  LearningCentreTab,
  LearningCourse,
  LearningLesson,
  LearningQuizQuestion,
  QuizAttemptRecord,
} from '../../types/learningCentre';
import {
  createInitialLearningCentreState,
  enrollInCourse,
  issueCourseCertificate,
  recordActivityCompletion,
  submitCourseQuizAttempt,
  toggleLessonBookmark,
  toggleLessonCompletion,
  touchLessonAccess,
} from '../../utils/learningCentreEngine';
import {
  loadLearningCentreFromSupabase,
  syncLearningCentreToSupabase,
} from '../../utils/learningCentreSupabaseSync';
import { PracticeSyncMode } from '../../utils/practiceSupabaseSync';
import { BookmarksView } from './learning-centre/BookmarksView';
import { CertificatesView } from './learning-centre/CertificatesView';
import { CourseCatalogueView } from './learning-centre/CourseCatalogueView';
import { LearningDashboardView } from './learning-centre/LearningDashboardView';
import { LearningQuizView } from './learning-centre/LearningQuizView';
import { LessonReaderView } from './learning-centre/LessonReaderView';
import { MyLearningView } from './learning-centre/MyLearningView';

interface LearningCentreViewProps {
  userId?: string | null;
  userEmail: string | null;
  isGuest: boolean;
  onOpenCentralTutor?: (prompt?: string) => void;
}

function defaultNameFromEmail(email: string | null): string {
  if (!email) return 'Tiaki Learner';
  const prefix = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim();
  if (!prefix) return 'Tiaki Learner';
  return prefix
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function loadLocalLearningState(
  storageKey: string,
  fallbackName: string
): LearningCentreState {
  if (typeof window === 'undefined') {
    return createInitialLearningCentreState(fallbackName);
  }
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return createInitialLearningCentreState(fallbackName);
    const parsed = JSON.parse(raw) as Partial<LearningCentreState>;
    if (!Array.isArray(parsed.enrollments) || !Array.isArray(parsed.quizAttempts)) {
      return createInitialLearningCentreState(fallbackName);
    }
    return {
      studentDisplayName:
        typeof parsed.studentDisplayName === 'string' &&
        parsed.studentDisplayName.trim()
          ? parsed.studentDisplayName
          : fallbackName,
      enrollments: parsed.enrollments,
      lessonProgress: parsed.lessonProgress ?? {},
      quizAttempts: parsed.quizAttempts,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      certificates: Array.isArray(parsed.certificates)
        ? parsed.certificates
        : [],
      activityProgress: parsed.activityProgress ?? {},
      activityHistory: Array.isArray(parsed.activityHistory)
        ? parsed.activityHistory
        : [],
    };
  } catch {
    return createInitialLearningCentreState(fallbackName);
  }
}

export const LearningCentreView: React.FC<LearningCentreViewProps> = ({
  userId,
  userEmail,
  isGuest,
  onOpenCentralTutor,
}) => {
  const defaultName = defaultNameFromEmail(userEmail);
  const ownerKey =
    !isGuest && (userId || userEmail) ? userId ?? userEmail ?? 'user' : 'guest';
  const storageKey = `tiaki_learn_lc_v1_${ownerKey}`;

  const [lcState, setLcState] = useState<LearningCentreState>(() =>
    loadLocalLearningState(storageKey, defaultName)
  );
  const [syncMode, setSyncMode] = useState<PracticeSyncMode>('guest_local');
  const [hydrating, setHydrating] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<LearningCentreTab>('dashboard');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [quizCourseId, setQuizCourseId] = useState<string | null>(null);
  const [quizSubMode, setQuizSubMode] = useState<'quizzes' | 'activities'>(
    'quizzes'
  );
  const [activityTargetId, setActivityTargetId] = useState<string | null>(null);

  const syncTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const localState = loadLocalLearningState(storageKey, defaultName);
    setLcState(localState);

    if (isGuest || !userId) {
      setSyncMode('guest_local');
      setHydrating(false);
      return;
    }

    let cancelled = false;
    setHydrating(true);
    loadLearningCentreFromSupabase(userId, defaultName).then((res) => {
      if (cancelled) return;
      if (res.state) {
        setLcState(res.state);
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(res.state));
        } catch {
          // ignore quota error
        }
      }
      setSyncMode(res.mode);
      setHydrating(false);
    });

    return () => {
      cancelled = true;
    };
  }, [defaultName, isGuest, storageKey, userId]);

  const persistState = (next: LearningCentreState) => {
    setLcState(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
    if (!isGuest && userId) {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        syncLearningCentreToSupabase(userId, next).then((res) => {
          setSyncMode(res.mode);
        });
      }, 250);
    }
  };

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, []);

  const openLesson = (lessonId: string) => {
    const lesson = LEARNING_LESSONS.find((l) => l.id === lessonId);
    const course = lesson
      ? LEARNING_COURSES.find((c) => c.id === lesson.courseId)
      : undefined;
    if (lesson && course) {
      persistState(touchLessonAccess(lcState, course, lesson));
      setActiveLessonId(lesson.id);
    }
  };

  const handleEnrollAndOpen = (courseId: string) => {
    const course = LEARNING_COURSES.find((c) => c.id === courseId);
    if (!course) return;
    const courseLessons = LEARNING_LESSONS.filter(
      (l) => l.courseId === courseId
    ).sort((a, b) => a.orderIndex - b.orderIndex);
    const existingEnr = lcState.enrollments.find(
      (e) => e.courseId === courseId
    );
    const targetLesson =
      (existingEnr?.lastAccessedLessonId
        ? courseLessons.find((l) => l.id === existingEnr.lastAccessedLessonId)
        : undefined) ??
      courseLessons.find((l) => !lcState.lessonProgress[l.id]?.completed) ??
      courseLessons[0];

    const enrolledState = enrollInCourse(
      lcState,
      course,
      targetLesson?.id
    );
    if (targetLesson) {
      persistState(touchLessonAccess(enrolledState, course, targetLesson));
      setActiveLessonId(targetLesson.id);
    } else {
      persistState(enrolledState);
    }
  };

  const handleToggleComplete = (lesson: LearningLesson, completed: boolean) => {
    const course = LEARNING_COURSES.find((c) => c.id === lesson.courseId);
    if (!course) return;
    persistState(toggleLessonCompletion(lcState, course, lesson, completed));
  };

  const handleToggleBookmark = (courseId: string, lessonId: string) => {
    persistState(toggleLessonBookmark(lcState, courseId, lessonId));
  };

  const handleSubmitQuiz = (
    course: LearningCourse,
    questions: LearningQuizQuestion[],
    selectedAnswers: Record<string, number>
  ): QuizAttemptRecord => {
    const courseLessons = LEARNING_LESSONS.filter(
      (l) => l.courseId === course.id
    );
    const { nextState, attempt } = submitCourseQuizAttempt(
      lcState,
      course,
      questions,
      selectedAnswers,
      courseLessons
    );
    persistState(nextState);
    return attempt;
  };

  const handleCompleteActivity = (
    activityId: string,
    title: string,
    score: number,
    maxScore: number
  ) => {
    persistState(
      recordActivityCompletion(lcState, activityId, title, score, maxScore)
    );
  };

  const handleGenerateCertificate = (
    course: LearningCourse,
    studentName: string
  ): { ok: boolean; error?: string; certificate?: CertificateRecord } => {
    const courseLessons = LEARNING_LESSONS.filter(
      (l) => l.courseId === course.id
    );
    const res = issueCourseCertificate(
      lcState,
      course,
      courseLessons,
      studentName
    );
    if (res.ok) {
      persistState(res.nextState);
    }
    return {
      ok: res.ok,
      error: res.error,
      certificate: res.certificate,
    };
  };

  const openCourseQuiz = (courseId: string) => {
    setActiveLessonId(null);
    setQuizCourseId(courseId);
    setQuizSubMode('quizzes');
    setActiveTab('quizzes');
  };

  const activeLesson = activeLessonId
    ? LEARNING_LESSONS.find((l) => l.id === activeLessonId) ?? null
    : null;
  const activeCourse = activeLesson
    ? LEARNING_COURSES.find((c) => c.id === activeLesson.courseId) ?? null
    : null;

  const syncLabel =
    syncMode === 'cloud_synced'
      ? 'Cloud Synced (Supabase)'
      : syncMode === 'cloud_pending_schema'
        ? 'Cloud Schema Pending · Local Sync'
        : 'Guest / Local Browser Storage';

  return (
    <div className="space-y-5">
      {/* Top Learning Centre Header & 6 Tabs */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#6EA3A7]">
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            <span>
              PHASE 7 · COMPLETE LEARNING CENTRE · {syncLabel.toUpperCase()}
            </span>
          </div>
          <h1 className="text-lg sm:text-xl font-semibold text-slate-100 mt-0.5">
            TIAKI_LEARN Academy — Indian Financial Literacy
          </h1>
        </div>

        <nav
          aria-label="Learning Centre navigation tabs"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              {
                id: 'dashboard',
                label: 'Learning Dashboard',
                icon: LayoutDashboard,
              },
              { id: 'courses', label: 'All Courses', icon: Compass },
              { id: 'my-learning', label: 'My Learning', icon: Layers },
              { id: 'quizzes', label: 'Quizzes', icon: BookOpen },
              {
                id: 'bookmarks',
                label: `Bookmarks (${lcState.bookmarks.length})`,
                icon: Bookmark,
              },
              {
                id: 'certificates',
                label: `Certificates (${lcState.certificates.length})`,
                icon: Award,
              },
            ] as {
              id: LearningCentreTab;
              label: string;
              icon: React.ComponentType<{ className?: string }>;
            }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = !activeLesson && activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveLessonId(null);
                  if (tab.id === 'quizzes') {
                    setQuizSubMode('quizzes');
                  }
                  setActiveTab(tab.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-800 border-[#3B6D73] text-[#7BB1B4]'
                    : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
          {onOpenCentralTutor && (
            <button
              type="button"
              onClick={() =>
                onOpenCentralTutor(
                  'Based on my completed lessons and quiz scores, what topics should I learn next?'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border bg-[#0F141C] border-[#2E555E] text-[#7BB1B4] hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Bot className="w-3.5 h-3.5 shrink-0" />
              <span>AI Study Tutor</span>
            </button>
          )}
        </nav>
      </div>

      {/* Hydrating Skeleton */}
      {hydrating && (
        <div
          aria-live="polite"
          className="bg-[#161E2A] border border-slate-800 rounded-xl p-5 space-y-3"
        >
          <div className="h-4 w-56 rounded bg-slate-800" />
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="h-16 rounded-lg bg-[#0F141C] border border-slate-800"
              />
            ))}
          </div>
        </div>
      )}

      {/* Active Lesson Reader or Active Tab View */}
      {activeLesson && activeCourse ? (
        <LessonReaderView
          course={activeCourse}
          lesson={activeLesson}
          courseLessons={LEARNING_LESSONS.filter(
            (l) => l.courseId === activeCourse.id
          )}
          allLessons={LEARNING_LESSONS}
          state={lcState}
          onSelectLesson={openLesson}
          onToggleComplete={handleToggleComplete}
          onToggleBookmark={handleToggleBookmark}
          onOpenCourseQuiz={openCourseQuiz}
          onBackToCourses={() => {
            setActiveLessonId(null);
            setActiveTab('courses');
          }}
        />
      ) : (
        <>
          {activeTab === 'dashboard' && (
            <LearningDashboardView
              courses={LEARNING_COURSES}
              lessons={LEARNING_LESSONS}
              activities={LEARNING_ACTIVITIES}
              state={lcState}
              onOpenLesson={openLesson}
              onNavigateTab={(t) => setActiveTab(t)}
              onStartActivity={(actId) => {
                setActivityTargetId(actId);
                setQuizSubMode('activities');
                setActiveTab('quizzes');
              }}
            />
          )}

          {activeTab === 'courses' && (
            <CourseCatalogueView
              courses={LEARNING_COURSES}
              lessons={LEARNING_LESSONS}
              state={lcState}
              onEnrollAndOpen={handleEnrollAndOpen}
              onOpenQuiz={openCourseQuiz}
            />
          )}

          {activeTab === 'my-learning' && (
            <MyLearningView
              courses={LEARNING_COURSES}
              lessons={LEARNING_LESSONS}
              activities={LEARNING_ACTIVITIES}
              state={lcState}
              onOpenLesson={openLesson}
              onBrowseCourses={() => setActiveTab('courses')}
              onOpenQuiz={openCourseQuiz}
            />
          )}

          {activeTab === 'quizzes' && (
            <LearningQuizView
              courses={LEARNING_COURSES}
              questions={LEARNING_QUIZ_QUESTIONS}
              activities={LEARNING_ACTIVITIES}
              state={lcState}
              initialCourseId={quizCourseId}
              initialSubMode={quizSubMode}
              initialActivityId={activityTargetId}
              onSubmitQuiz={handleSubmitQuiz}
              onCompleteActivity={handleCompleteActivity}
            />
          )}

          {activeTab === 'bookmarks' && (
            <BookmarksView
              courses={LEARNING_COURSES}
              lessons={LEARNING_LESSONS}
              state={lcState}
              onOpenLesson={openLesson}
              onRemoveBookmark={handleToggleBookmark}
              onBrowseCourses={() => setActiveTab('courses')}
            />
          )}

          {activeTab === 'certificates' && (
            <CertificatesView
              courses={LEARNING_COURSES}
              lessons={LEARNING_LESSONS}
              state={lcState}
              onUpdateDisplayName={(name) =>
                persistState({ ...lcState, studentDisplayName: name })
              }
              onGenerateCertificate={handleGenerateCertificate}
            />
          )}
        </>
      )}
    </div>
  );
};
