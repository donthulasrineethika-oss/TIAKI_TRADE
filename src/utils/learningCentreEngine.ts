import {
  ActivityProgressRecord,
  CertificateRecord,
  LearningCentreState,
  LearningCourse,
  LearningHistoryEvent,
  LearningLesson,
  LearningQuizQuestion,
  QuizAttemptRecord,
} from '../types/learningCentre';

export const CERTIFICATE_PASS_THRESHOLD_PCT = 70;

export function createInitialLearningCentreState(
  defaultName = 'Tiaki Learner'
): LearningCentreState {
  return {
    studentDisplayName: defaultName,
    enrollments: [],
    lessonProgress: {},
    quizAttempts: [],
    bookmarks: [],
    certificates: [],
    activityProgress: {},
    activityHistory: [],
  };
}

function appendHistory(
  prev: LearningHistoryEvent[],
  event: Omit<LearningHistoryEvent, 'id' | 'timestamp'>
): LearningHistoryEvent[] {
  const entry: LearningHistoryEvent = {
    id: `LH-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    kind: event.kind,
    label: event.label,
    timestamp: new Date().toISOString(),
  };
  return [entry, ...prev].slice(0, 40);
}

export function enrollInCourse(
  state: LearningCentreState,
  course: LearningCourse,
  firstLessonId?: string
): LearningCentreState {
  const existing = state.enrollments.find((e) => e.courseId === course.id);
  if (existing) return state;

  const now = new Date().toISOString();
  return {
    ...state,
    enrollments: [
      {
        courseId: course.id,
        enrolledAt: now,
        lastAccessedLessonId: firstLessonId ?? null,
        lastAccessedAt: now,
      },
      ...state.enrollments,
    ],
    activityHistory: appendHistory(state.activityHistory, {
      kind: 'ENROLL',
      label: `Enrolled in ${course.title}`,
    }),
  };
}

export function touchLessonAccess(
  state: LearningCentreState,
  course: LearningCourse,
  lesson: LearningLesson
): LearningCentreState {
  const now = new Date().toISOString();
  const prevEnrollment = state.enrollments.find(
    (e) => e.courseId === course.id
  );
  const nextEnrollments = prevEnrollment
    ? state.enrollments.map((e) =>
        e.courseId === course.id
          ? { ...e, lastAccessedLessonId: lesson.id, lastAccessedAt: now }
          : e
      )
    : [
        {
          courseId: course.id,
          enrolledAt: now,
          lastAccessedLessonId: lesson.id,
          lastAccessedAt: now,
        },
        ...state.enrollments,
      ];

  const existingProgress = state.lessonProgress[lesson.id];
  return {
    ...state,
    enrollments: nextEnrollments,
    lessonProgress: {
      ...state.lessonProgress,
      [lesson.id]: {
        lessonId: lesson.id,
        courseId: course.id,
        completed: existingProgress?.completed ?? false,
        completedAt: existingProgress?.completedAt ?? null,
        lastViewedAt: now,
      },
    },
  };
}

export function toggleLessonCompletion(
  state: LearningCentreState,
  course: LearningCourse,
  lesson: LearningLesson,
  completed: boolean
): LearningCentreState {
  const touched = touchLessonAccess(state, course, lesson);
  const now = new Date().toISOString();
  const nextProgress = {
    ...touched.lessonProgress,
    [lesson.id]: {
      lessonId: lesson.id,
      courseId: course.id,
      completed,
      completedAt: completed ? now : null,
      lastViewedAt: now,
    },
  };

  return {
    ...touched,
    lessonProgress: nextProgress,
    activityHistory: completed
      ? appendHistory(touched.activityHistory, {
          kind: 'LESSON',
          label: `Completed lesson: ${lesson.title}`,
        })
      : touched.activityHistory,
  };
}

export function toggleLessonBookmark(
  state: LearningCentreState,
  courseId: string,
  lessonId: string
): LearningCentreState {
  const exists = state.bookmarks.some((b) => b.lessonId === lessonId);
  if (exists) {
    return {
      ...state,
      bookmarks: state.bookmarks.filter((b) => b.lessonId !== lessonId),
    };
  }
  return {
    ...state,
    bookmarks: [
      {
        lessonId,
        courseId,
        createdAt: new Date().toISOString(),
      },
      ...state.bookmarks,
    ],
  };
}

export function submitCourseQuizAttempt(
  state: LearningCentreState,
  course: LearningCourse,
  questions: LearningQuizQuestion[],
  selectedAnswers: Record<string, number>,
  lessonsForCourse: LearningLesson[]
): { nextState: LearningCentreState; attempt: QuizAttemptRecord } {
  let correct = 0;
  for (const q of questions) {
    if (selectedAnswers[q.id] === q.correctOptionIndex) {
      correct += 1;
    }
  }
  const totalQuestions = Math.max(1, questions.length);
  const scorePct = Math.round((correct / totalQuestions) * 100);
  const passed = scorePct >= CERTIFICATE_PASS_THRESHOLD_PCT;
  const now = new Date().toISOString();

  const attempt: QuizAttemptRecord = {
    id: `QA-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    courseId: course.id,
    score: correct,
    totalQuestions,
    scorePct,
    passed,
    selectedAnswers: { ...selectedAnswers },
    submittedAt: now,
  };

  const withEnrollment = state.enrollments.some((e) => e.courseId === course.id)
    ? state
    : enrollInCourse(state, course, lessonsForCourse[0]?.id);

  const nextState: LearningCentreState = {
    ...withEnrollment,
    quizAttempts: [attempt, ...withEnrollment.quizAttempts],
    activityHistory: appendHistory(withEnrollment.activityHistory, {
      kind: 'QUIZ',
      label: `Scored ${scorePct}% (${correct}/${totalQuestions}) on ${course.title} quiz`,
    }),
  };

  return { nextState, attempt };
}

export function recordActivityCompletion(
  state: LearningCentreState,
  activityId: string,
  activityTitle: string,
  score: number,
  maxScore: number
): LearningCentreState {
  const prev = state.activityProgress[activityId];
  const bestScore = prev ? Math.max(prev.score, score) : score;
  const nextRecord: ActivityProgressRecord = {
    activityId,
    completed: true,
    score: bestScore,
    maxScore,
    lastCompletedAt: new Date().toISOString(),
  };

  return {
    ...state,
    activityProgress: {
      ...state.activityProgress,
      [activityId]: nextRecord,
    },
    activityHistory: appendHistory(state.activityHistory, {
      kind: 'ACTIVITY',
      label: `Completed activity: ${activityTitle} (${score}/${maxScore})`,
    }),
  };
}

export function getCourseCompletionStats(
  state: LearningCentreState,
  courseId: string,
  lessons: LearningLesson[]
) {
  const courseLessons = lessons.filter((l) => l.courseId === courseId);
  const mandatoryLessons = courseLessons.filter((l) => l.isMandatory);
  const completedCount = courseLessons.filter(
    (l) => state.lessonProgress[l.id]?.completed
  ).length;
  const mandatoryCompletedCount = mandatoryLessons.filter(
    (l) => state.lessonProgress[l.id]?.completed
  ).length;
  const allMandatoryDone =
    mandatoryLessons.length > 0 &&
    mandatoryCompletedCount === mandatoryLessons.length;
  const pct =
    courseLessons.length > 0
      ? Math.round((completedCount / courseLessons.length) * 100)
      : 0;

  const courseAttempts = state.quizAttempts.filter(
    (a) => a.courseId === courseId
  );
  const bestQuizPct = courseAttempts.reduce(
    (max, a) => Math.max(max, a.scorePct),
    0
  );
  const quizPassed = bestQuizPct >= CERTIFICATE_PASS_THRESHOLD_PCT;
  const certificateEligible = allMandatoryDone && quizPassed;

  return {
    totalLessons: courseLessons.length,
    completedLessons: completedCount,
    mandatoryTotal: mandatoryLessons.length,
    mandatoryCompleted: mandatoryCompletedCount,
    allMandatoryDone,
    progressPct: pct,
    bestQuizPct,
    attemptCount: courseAttempts.length,
    quizPassed,
    certificateEligible,
  };
}

export function issueCourseCertificate(
  state: LearningCentreState,
  course: LearningCourse,
  lessons: LearningLesson[],
  studentNameInput?: string
): {
  ok: boolean;
  error?: string;
  certificate?: CertificateRecord;
  nextState: LearningCentreState;
} {
  const existing = state.certificates.find((c) => c.courseId === course.id);
  if (existing) {
    return { ok: true, certificate: existing, nextState: state };
  }

  const stats = getCourseCompletionStats(state, course.id, lessons);
  if (!stats.allMandatoryDone) {
    return {
      ok: false,
      error: `Complete all ${stats.mandatoryTotal} mandatory lessons before generating your certificate (${stats.mandatoryCompleted}/${stats.mandatoryTotal} completed).`,
      nextState: state,
    };
  }
  if (!stats.quizPassed) {
    return {
      ok: false,
      error: `Achieve at least ${CERTIFICATE_PASS_THRESHOLD_PCT}% on the course quiz first (current best: ${stats.bestQuizPct}%).`,
      nextState: state,
    };
  }

  const cleanName = (studentNameInput ?? state.studentDisplayName).trim();
  if (!cleanName) {
    return {
      ok: false,
      error: 'Enter a student display name for the certificate.',
      nextState: state,
    };
  }

  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  const year = new Date().getUTCFullYear();
  const code = `TIAKI-${year}-${course.code}-${rand}`;
  const certificate: CertificateRecord = {
    id: `CERT-${Date.now().toString(36)}-${rand}`,
    certificateCode: code,
    courseId: course.id,
    courseTitle: course.title,
    studentName: cleanName,
    issuedAt: new Date().toISOString(),
    bestQuizScorePct: stats.bestQuizPct,
  };

  return {
    ok: true,
    certificate,
    nextState: {
      ...state,
      studentDisplayName: cleanName,
      certificates: [certificate, ...state.certificates],
      activityHistory: appendHistory(state.activityHistory, {
        kind: 'CERTIFICATE',
        label: `Earned completion certificate for ${course.title} (${code})`,
      }),
    },
  };
}

export function computeLearningDashboardMetrics(
  state: LearningCentreState,
  courses: LearningCourse[],
  lessons: LearningLesson[]
) {
  const enrolledIds = new Set(state.enrollments.map((e) => e.courseId));
  const totalEnrolled = enrolledIds.size;

  let coursesCompleted = 0;
  for (const c of courses) {
    const stats = getCourseCompletionStats(state, c.id, lessons);
    if (stats.certificateEligible) {
      coursesCompleted += 1;
    }
  }

  const lessonsCompleted = lessons.filter(
    (l) => state.lessonProgress[l.id]?.completed
  ).length;
  const totalLessons = lessons.length;
  const overallProgressPct =
    totalLessons > 0 ? Math.round((lessonsCompleted / totalLessons) * 100) : 0;

  // Quiz average across latest/best course scores or attempts
  const quizAveragePct =
    state.quizAttempts.length > 0
      ? Math.round(
          state.quizAttempts.reduce((sum, a) => sum + a.scorePct, 0) /
            state.quizAttempts.length
        )
      : null;

  return {
    totalEnrolled,
    coursesCompleted,
    lessonsCompleted,
    totalLessons,
    overallProgressPct,
    quizAveragePct,
  };
}
