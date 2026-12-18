import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  ActivityProgressRecord,
  BookmarkRecord,
  CertificateRecord,
  CourseEnrollmentRecord,
  LearningCentreState,
  LearningHistoryEvent,
  LessonProgressRecord,
  QuizAttemptRecord,
} from '../types/learningCentre';
import { createInitialLearningCentreState } from './learningCentreEngine';
import { PracticeSyncMode } from './practiceSupabaseSync';

interface EnrollmentRow {
  course_id: string;
  enrolled_at: string;
  last_accessed_lesson_id: string | null;
  last_accessed_at: string;
}

interface LessonProgressRow {
  lesson_id: string;
  course_id: string;
  completed: boolean;
  completed_at: string | null;
  last_viewed_at: string;
}

interface QuizAttemptRow {
  id: string;
  course_id: string;
  score: number;
  total_questions: number;
  score_pct: number;
  passed: boolean;
  selected_answers: Record<string, number> | null;
  submitted_at: string;
}

interface BookmarkRow {
  lesson_id: string;
  course_id: string;
  created_at: string;
}

interface CertificateRow {
  id: string;
  certificate_code: string;
  course_id: string;
  course_title: string;
  student_name: string;
  best_quiz_score_pct: number;
  issued_at: string;
}

interface ActivityProgressRow {
  activity_id: string;
  completed: boolean;
  score: number;
  max_score: number;
  last_completed_at: string;
}

function isMissingTableError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

export async function loadLearningCentreFromSupabase(
  userId: string,
  defaultStudentName: string
): Promise<{
  state: LearningCentreState | null;
  mode: PracticeSyncMode;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { state: null, mode: 'guest_local' };
  }

  try {
    const [enrollRes, progressRes, attemptRes, bookmarkRes, certRes, actRes] =
      await Promise.all([
        supabase
          .from('learning_enrollments')
          .select(
            'course_id, enrolled_at, last_accessed_lesson_id, last_accessed_at'
          )
          .eq('user_id', userId)
          .order('last_accessed_at', { ascending: false })
          .returns<EnrollmentRow[]>(),
        supabase
          .from('learning_lesson_progress')
          .select(
            'lesson_id, course_id, completed, completed_at, last_viewed_at'
          )
          .eq('user_id', userId)
          .returns<LessonProgressRow[]>(),
        supabase
          .from('learning_quiz_attempts')
          .select(
            'id, course_id, score, total_questions, score_pct, passed, selected_answers, submitted_at'
          )
          .eq('user_id', userId)
          .order('submitted_at', { ascending: false })
          .returns<QuizAttemptRow[]>(),
        supabase
          .from('learning_bookmarks')
          .select('lesson_id, course_id, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .returns<BookmarkRow[]>(),
        supabase
          .from('learning_certificates')
          .select(
            'id, certificate_code, course_id, course_title, student_name, best_quiz_score_pct, issued_at'
          )
          .eq('user_id', userId)
          .order('issued_at', { ascending: false })
          .returns<CertificateRow[]>(),
        supabase
          .from('learning_activity_progress')
          .select(
            'activity_id, completed, score, max_score, last_completed_at'
          )
          .eq('user_id', userId)
          .returns<ActivityProgressRow[]>(),
      ]);

    const firstError =
      enrollRes.error ||
      progressRes.error ||
      attemptRes.error ||
      bookmarkRes.error ||
      certRes.error ||
      actRes.error;

    if (firstError) {
      if (isMissingTableError(firstError)) {
        return { state: null, mode: 'cloud_pending_schema' };
      }
      return {
        state: null,
        mode: 'cloud_pending_schema',
        error: firstError.message,
      };
    }

    const enrollments: CourseEnrollmentRecord[] = (enrollRes.data ?? []).map(
      (r) => ({
        courseId: r.course_id,
        enrolledAt: r.enrolled_at,
        lastAccessedLessonId: r.last_accessed_lesson_id,
        lastAccessedAt: r.last_accessed_at,
      })
    );

    const lessonProgress: Record<string, LessonProgressRecord> = {};
    for (const r of progressRes.data ?? []) {
      lessonProgress[r.lesson_id] = {
        lessonId: r.lesson_id,
        courseId: r.course_id,
        completed: r.completed,
        completedAt: r.completed_at,
        lastViewedAt: r.last_viewed_at,
      };
    }

    const quizAttempts: QuizAttemptRecord[] = (attemptRes.data ?? []).map(
      (r) => ({
        id: r.id,
        courseId: r.course_id,
        score: r.score,
        totalQuestions: r.total_questions,
        scorePct: r.score_pct,
        passed: r.passed,
        selectedAnswers: r.selected_answers ?? {},
        submittedAt: r.submitted_at,
      })
    );

    const bookmarks: BookmarkRecord[] = (bookmarkRes.data ?? []).map((r) => ({
      lessonId: r.lesson_id,
      courseId: r.course_id,
      createdAt: r.created_at,
    }));

    const certificates: CertificateRecord[] = (certRes.data ?? []).map((r) => ({
      id: r.id,
      certificateCode: r.certificate_code,
      courseId: r.course_id,
      courseTitle: r.course_title,
      studentName: r.student_name,
      issuedAt: r.issued_at,
      bestQuizScorePct: r.best_quiz_score_pct,
    }));

    const activityProgress: Record<string, ActivityProgressRecord> = {};
    for (const r of actRes.data ?? []) {
      activityProgress[r.activity_id] = {
        activityId: r.activity_id,
        completed: r.completed,
        score: r.score,
        maxScore: r.max_score,
        lastCompletedAt: r.last_completed_at,
      };
    }

    const history: LearningHistoryEvent[] = [
      ...certificates.map((c) => ({
        id: `H-CERT-${c.id}`,
        kind: 'CERTIFICATE' as const,
        label: `Earned completion certificate for ${c.courseTitle} (${c.certificateCode})`,
        timestamp: c.issuedAt,
      })),
      ...quizAttempts.slice(0, 10).map((q) => ({
        id: `H-QUIZ-${q.id}`,
        kind: 'QUIZ' as const,
        label: `Scored ${q.scorePct}% (${q.score}/${q.totalQuestions}) on course quiz`,
        timestamp: q.submittedAt,
      })),
      ...Object.values(activityProgress).map((a) => ({
        id: `H-ACT-${a.activityId}`,
        kind: 'ACTIVITY' as const,
        label: `Completed interactive activity (${a.score}/${a.maxScore})`,
        timestamp: a.lastCompletedAt,
      })),
    ]
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .slice(0, 30);

    const base = createInitialLearningCentreState(
      certificates[0]?.studentName || defaultStudentName
    );

    return {
      state: {
        ...base,
        enrollments,
        lessonProgress,
        quizAttempts,
        bookmarks,
        certificates,
        activityProgress,
        activityHistory: history,
      },
      mode: 'cloud_synced',
    };
  } catch (err) {
    return {
      state: null,
      mode: 'cloud_pending_schema',
      error: err instanceof Error ? err.message : 'Unable to reach Supabase.',
    };
  }
}

export async function syncLearningCentreToSupabase(
  userId: string,
  state: LearningCentreState
): Promise<{ mode: PracticeSyncMode; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { mode: 'guest_local' };
  }

  try {
    if (state.enrollments.length > 0) {
      const { error } = await supabase.from('learning_enrollments').upsert(
        state.enrollments.map((e) => ({
          user_id: userId,
          course_id: e.courseId,
          enrolled_at: e.enrolledAt,
          last_accessed_lesson_id: e.lastAccessedLessonId,
          last_accessed_at: e.lastAccessedAt,
        })),
        { onConflict: 'user_id,course_id' }
      );
      if (error) {
        return { mode: 'cloud_pending_schema', error: error.message };
      }
    }

    const progressRows = Object.values(state.lessonProgress);
    if (progressRows.length > 0) {
      const { error } = await supabase
        .from('learning_lesson_progress')
        .upsert(
          progressRows.map((p) => ({
            user_id: userId,
            course_id: p.courseId,
            lesson_id: p.lessonId,
            completed: p.completed,
            completed_at: p.completedAt,
            last_viewed_at: p.lastViewedAt,
          })),
          { onConflict: 'user_id,lesson_id' }
        );
      if (error) {
        return { mode: 'cloud_pending_schema', error: error.message };
      }
    }

    if (state.quizAttempts.length > 0) {
      // Only insert UUID-formatted attempt IDs or let DB generate UUID keyed by submitted_at+course
      const { data: existingAttempts } = await supabase
        .from('learning_quiz_attempts')
        .select('course_id, submitted_at')
        .eq('user_id', userId);

      const seenKeys = new Set(
        (existingAttempts ?? []).map(
          (a) => `${a.course_id}|${new Date(a.submitted_at as string).toISOString()}`
        )
      );

      const newAttempts = state.quizAttempts.filter(
        (a) =>
          !seenKeys.has(
            `${a.courseId}|${new Date(a.submittedAt).toISOString()}`
          )
      );

      if (newAttempts.length > 0) {
        const { error } = await supabase
          .from('learning_quiz_attempts')
          .insert(
            newAttempts.map((a) => ({
              user_id: userId,
              course_id: a.courseId,
              score: a.score,
              total_questions: a.totalQuestions,
              score_pct: a.scorePct,
              passed: a.passed,
              selected_answers: a.selectedAnswers,
              submitted_at: a.submittedAt,
            }))
          );
        if (error) {
          return { mode: 'cloud_pending_schema', error: error.message };
        }
      }
    }

    // Bookmarks sync (upsert + delete removed)
    if (state.bookmarks.length > 0) {
      const { error } = await supabase.from('learning_bookmarks').upsert(
        state.bookmarks.map((b) => ({
          user_id: userId,
          course_id: b.courseId,
          lesson_id: b.lessonId,
          created_at: b.createdAt,
        })),
        { onConflict: 'user_id,lesson_id', ignoreDuplicates: true }
      );
      if (error) {
        return { mode: 'cloud_pending_schema', error: error.message };
      }
    }

    const { data: existingBookmarks } = await supabase
      .from('learning_bookmarks')
      .select('lesson_id')
      .eq('user_id', userId);

    if (existingBookmarks) {
      const activeIds = new Set(state.bookmarks.map((b) => b.lessonId));
      const removed = existingBookmarks
        .map((r) => r.lesson_id as string)
        .filter((id) => !activeIds.has(id));
      if (removed.length > 0) {
        await supabase
          .from('learning_bookmarks')
          .delete()
          .eq('user_id', userId)
          .in('lesson_id', removed);
      }
    }

    // Activity Progress sync
    const actRows = Object.values(state.activityProgress);
    if (actRows.length > 0) {
      const { error } = await supabase
        .from('learning_activity_progress')
        .upsert(
          actRows.map((a) => ({
            user_id: userId,
            activity_id: a.activityId,
            completed: a.completed,
            score: a.score,
            max_score: a.maxScore,
            last_completed_at: a.lastCompletedAt,
          })),
          { onConflict: 'user_id,activity_id' }
        );
      if (error) {
        return { mode: 'cloud_pending_schema', error: error.message };
      }
    }

    // Certificates sync (insert missing; trigger verifies completion requirements)
    if (state.certificates.length > 0) {
      const { data: existingCerts } = await supabase
        .from('learning_certificates')
        .select('course_id')
        .eq('user_id', userId);
      const issuedCourses = new Set(
        (existingCerts ?? []).map((r) => r.course_id as string)
      );
      const toInsert = state.certificates.filter(
        (c) => !issuedCourses.has(c.courseId)
      );
      if (toInsert.length > 0) {
        await supabase.from('learning_certificates').insert(
          toInsert.map((c) => ({
            certificate_code: c.certificateCode,
            user_id: userId,
            course_id: c.courseId,
            course_title: c.courseTitle,
            student_name: c.studentName,
            best_quiz_score_pct: c.bestQuizScorePct,
            issued_at: c.issuedAt,
          }))
        );
      }
    }

    return { mode: 'cloud_synced' };
  } catch (err) {
    return {
      mode: 'cloud_pending_schema',
      error: err instanceof Error ? err.message : 'Unable to sync to Supabase.',
    };
  }
}
