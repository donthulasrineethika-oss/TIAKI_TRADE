export type LearningCentreTab =
  | 'dashboard'
  | 'courses'
  | 'my-learning'
  | 'quizzes'
  | 'bookmarks'
  | 'certificates';

export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type LessonDiagramType =
  | 'compounding-curve'
  | 'market-structure'
  | 'index-weighting'
  | 'valuation-ratios'
  | 'candlestick-anatomy'
  | 'mutual-fund-flow'
  | 'diversification-grid'
  | 'budget-50-30-20'
  | 'statement-triad'
  | 'sebi-red-flags';

export interface LessonTermDefinition {
  term: string;
  definition: string;
}

export interface LessonSection {
  heading: string;
  paragraphs: string[];
  exampleTitle?: string;
  exampleBody?: string;
}

export interface LessonTableData {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface LearningLesson {
  id: string; // Deterministic UUID
  courseId: string; // Deterministic UUID
  orderIndex: number;
  title: string;
  description: string;
  estimatedMinutes: number;
  isMandatory: boolean;
  sections: LessonSection[];
  keyTerms: LessonTermDefinition[];
  table?: LessonTableData;
  diagramType?: LessonDiagramType;
  relatedLessonIds: string[];
}

export interface LearningQuizQuestion {
  id: string; // Deterministic UUID
  courseId: string;
  orderIndex: number;
  prompt: string;
  options: [string, string, string, string];
  correctOptionIndex: number;
  explanation: string;
}

export interface LearningCourse {
  id: string; // Deterministic UUID
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J';
  slug: string;
  title: string;
  description: string;
  level: CourseLevel;
  estimatedDuration: string;
  objectives: string[];
  thumbnailTheme:
    | 'literacy'
    | 'markets'
    | 'indices'
    | 'fundamental'
    | 'technical'
    | 'mutual-funds'
    | 'diversification'
    | 'budgeting'
    | 'statements'
    | 'awareness';
}

export type LearningActivityType =
  | 'market-terms'
  | 'nav-math'
  | 'mf-compare'
  | 'diversification-mix'
  | 'statement-reader'
  | 'chart-pattern';

export interface LearningActivityItem {
  id: string;
  type: LearningActivityType;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  instructions: string;
}

export interface CourseEnrollmentRecord {
  courseId: string;
  enrolledAt: string;
  lastAccessedLessonId: string | null;
  lastAccessedAt: string;
}

export interface LessonProgressRecord {
  lessonId: string;
  courseId: string;
  completed: boolean;
  completedAt: string | null;
  lastViewedAt: string;
}

export interface QuizAttemptRecord {
  id: string;
  courseId: string;
  score: number;
  totalQuestions: number;
  scorePct: number;
  passed: boolean;
  selectedAnswers: Record<string, number>;
  submittedAt: string;
}

export interface BookmarkRecord {
  lessonId: string;
  courseId: string;
  createdAt: string;
}

export interface CertificateRecord {
  id: string;
  certificateCode: string;
  courseId: string;
  courseTitle: string;
  studentName: string;
  issuedAt: string;
  bestQuizScorePct: number;
}

export interface ActivityProgressRecord {
  activityId: string;
  completed: boolean;
  score: number;
  maxScore: number;
  lastCompletedAt: string;
}

export interface LearningHistoryEvent {
  id: string;
  kind: 'ENROLL' | 'LESSON' | 'QUIZ' | 'ACTIVITY' | 'CERTIFICATE';
  label: string;
  timestamp: string;
}

export interface LearningCentreState {
  studentDisplayName: string;
  enrollments: CourseEnrollmentRecord[];
  lessonProgress: Record<string, LessonProgressRecord>;
  quizAttempts: QuizAttemptRecord[];
  bookmarks: BookmarkRecord[];
  certificates: CertificateRecord[];
  activityProgress: Record<string, ActivityProgressRecord>;
  activityHistory: LearningHistoryEvent[];
}
