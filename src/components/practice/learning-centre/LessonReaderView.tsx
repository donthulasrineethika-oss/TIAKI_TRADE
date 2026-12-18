import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
} from 'lucide-react';
import {
  LearningCentreState,
  LearningCourse,
  LearningLesson,
  LessonDiagramType,
} from '../../../types/learningCentre';

interface LessonReaderViewProps {
  course: LearningCourse;
  lesson: LearningLesson;
  courseLessons: LearningLesson[];
  allLessons: LearningLesson[];
  state: LearningCentreState;
  onSelectLesson: (lessonId: string) => void;
  onToggleComplete: (lesson: LearningLesson, completed: boolean) => void;
  onToggleBookmark: (courseId: string, lessonId: string) => void;
  onOpenCourseQuiz: (courseId: string) => void;
  onBackToCourses: () => void;
}

const LessonDiagram: React.FC<{ type: LessonDiagramType }> = ({ type }) => {
  return (
    <div className="bg-[#0F141C] border border-slate-800 rounded-xl p-4 space-y-2">
      <div className="text-[11px] font-mono text-[#6EA3A7]">
        Visual Concept Diagram
      </div>
      <svg
        viewBox="0 0 640 160"
        className="w-full h-36 block"
        role="img"
        aria-label={`Educational diagram for ${type}`}
      >
        <rect width="640" height="160" rx="8" fill="#131A24" />
        {type === 'compounding-curve' && (
          <g>
            <line x1="50" y1="130" x2="590" y2="130" stroke="#334155" strokeWidth="1.5" />
            <line x1="50" y1="20" x2="50" y2="130" stroke="#334155" strokeWidth="1.5" />
            <path d="M 55 125 L 580 86" fill="none" stroke="#94A3B8" strokeWidth="2" strokeDasharray="5 5" />
            <path d="M 55 125 Q 320 116 580 28" fill="none" stroke="#529D78" strokeWidth="3" />
            <text x="415" y="42" fill="#529D78" fontSize="12" fontFamily="monospace">Compounding (Reinvested)</text>
            <text x="430" y="80" fill="#94A3B8" fontSize="11" fontFamily="monospace">Simple Growth</text>
          </g>
        )}

        {type === 'market-structure' && (
          <g>
            <rect x="40" y="48" width="140" height="64" rx="8" fill="#161E2A" stroke="#7A9CC6" />
            <rect x="250" y="48" width="140" height="64" rx="8" fill="#161E2A" stroke="#529D78" />
            <rect x="460" y="48" width="140" height="64" rx="8" fill="#161E2A" stroke="#C29852" />
            <line x1="180" y1="80" x2="250" y2="80" stroke="#7B8A9E" strokeWidth="2" />
            <line x1="390" y1="80" x2="460" y2="80" stroke="#7B8A9E" strokeWidth="2" />
            <text x="110" y="76" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontFamily="sans-serif">1. Bank (UPI/ASBA)</text>
            <text x="110" y="94" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace">Holds Cash</text>
            <text x="320" y="76" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontFamily="sans-serif">2. Trading A/c</text>
            <text x="320" y="94" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace">Places NSE/BSE Orders</text>
            <text x="530" y="76" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontFamily="sans-serif">3. Demat (NSDL/CDSL)</text>
            <text x="530" y="94" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace">Stores Shares (T+1)</text>
          </g>
        )}

        {type === 'index-weighting' && (
          <g>
            <rect x="60" y="34" width="240" height="40" rx="6" fill="#161E2A" stroke="#7B8A9E" />
            <text x="180" y="59" textAnchor="middle" fill="#CBD5E1" fontSize="12" fontFamily="monospace">Full Market Cap = Price × All Shares</text>
            <rect x="340" y="34" width="240" height="40" rx="6" fill="#161E2A" stroke="#6FAEB0" />
            <text x="460" y="59" textAnchor="middle" fill="#6FAEB0" fontSize="12" fontFamily="monospace">Free Float = Excludes Locked Stake</text>
            <rect x="130" y="96" width="380" height="36" rx="6" fill="#161E2A" stroke="#529D78" />
            <text x="320" y="119" textAnchor="middle" fill="#529D78" fontSize="12" fontFamily="sans-serif">NIFTY 50 &amp; SENSEX use Free-Float Weighting + TRI for Dividends</text>
          </g>
        )}

        {type === 'valuation-ratios' && (
          <g>
            <rect x="44" y="36" width="170" height="88" rx="8" fill="#161E2A" stroke="#7A9CC6" />
            <rect x="235" y="36" width="170" height="88" rx="8" fill="#161E2A" stroke="#529D78" />
            <rect x="426" y="36" width="170" height="88" rx="8" fill="#161E2A" stroke="#C29852" />
            <text x="129" y="68" textAnchor="middle" fill="#7A9CC6" fontSize="13" fontFamily="monospace">Valuation</text>
            <text x="129" y="92" textAnchor="middle" fill="#CBD5E1" fontSize="11">P/E = Price ÷ EPS</text>
            <text x="320" y="68" textAnchor="middle" fill="#529D78" fontSize="13" fontFamily="monospace">Efficiency</text>
            <text x="320" y="92" textAnchor="middle" fill="#CBD5E1" fontSize="11">ROE &amp; ROCE (%)</text>
            <text x="511" y="68" textAnchor="middle" fill="#C29852" fontSize="13" fontFamily="monospace">Resilience</text>
            <text x="511" y="92" textAnchor="middle" fill="#CBD5E1" fontSize="11">Debt-to-Equity &amp; Moat</text>
          </g>
        )}

        {type === 'candlestick-anatomy' && (
          <g>
            <line x1="200" y1="22" x2="200" y2="136" stroke="#529D78" strokeWidth="2" />
            <rect x="182" y="48" width="36" height="58" fill="#529D78" />
            <text x="234" y="32" fill="#94A3B8" fontSize="11" fontFamily="monospace">High</text>
            <text x="234" y="54" fill="#529D78" fontSize="11" fontFamily="monospace">Close (Higher)</text>
            <text x="234" y="106" fill="#529D78" fontSize="11" fontFamily="monospace">Open</text>
            <text x="234" y="134" fill="#94A3B8" fontSize="11" fontFamily="monospace">Low</text>

            <line x1="420" y1="22" x2="420" y2="136" stroke="#B9656D" strokeWidth="2" />
            <rect x="402" y="48" width="36" height="58" fill="#B9656D" />
            <text x="454" y="54" fill="#B9656D" fontSize="11" fontFamily="monospace">Open</text>
            <text x="454" y="106" fill="#B9656D" fontSize="11" fontFamily="monospace">Close (Lower)</text>
          </g>
        )}

        {type === 'mutual-fund-flow' && (
          <g>
            <rect x="40" y="44" width="160" height="72" rx="8" fill="#161E2A" stroke="#7A9CC6" />
            <rect x="240" y="44" width="160" height="72" rx="8" fill="#161E2A" stroke="#529D78" />
            <rect x="440" y="44" width="160" height="72" rx="8" fill="#161E2A" stroke="#C29852" />
            <text x="120" y="75" textAnchor="middle" fill="#E2E8F0" fontSize="12">Pooled Investors</text>
            <text x="120" y="95" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace">Units = ₹ ÷ NAV</text>
            <text x="320" y="75" textAnchor="middle" fill="#E2E8F0" fontSize="12">AMC Basket</text>
            <text x="320" y="95" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace">Stocks / Bonds</text>
            <text x="520" y="75" textAnchor="middle" fill="#E2E8F0" fontSize="12">Daily Valuation</text>
            <text x="520" y="95" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace">Net of TER Fee</text>
          </g>
        )}

        {type === 'diversification-grid' && (
          <g>
            <rect x="45" y="34" width="250" height="92" rx="8" fill="#161E2A" stroke="#B9656D" />
            <text x="170" y="64" textAnchor="middle" fill="#B9656D" fontSize="12" fontFamily="monospace">1 Stock = High Company Risk</text>
            <text x="170" y="92" textAnchor="middle" fill="#CBD5E1" fontSize="11">-50% drop needs +100% to recover</text>
            <rect x="345" y="34" width="250" height="92" rx="8" fill="#161E2A" stroke="#529D78" />
            <text x="470" y="64" textAnchor="middle" fill="#529D78" fontSize="12" fontFamily="monospace">Diversified Sectors + Debt</text>
            <text x="470" y="92" textAnchor="middle" fill="#CBD5E1" fontSize="11">Cushions single-company shocks</text>
          </g>
        )}

        {type === 'budget-50-30-20' && (
          <g>
            <rect x="60" y="54" width="260" height="36" fill="#5C7FA8" />
            <rect x="324" y="54" width="156" height="36" fill="#A88244" />
            <rect x="484" y="54" width="96" height="36" fill="#3D7D5D" />
            <text x="190" y="76" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontFamily="monospace">50% Needs</text>
            <text x="402" y="76" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontFamily="monospace">30% Wants</text>
            <text x="532" y="76" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontFamily="monospace">20% Save</text>
            <text x="320" y="122" textAnchor="middle" fill="#94A3B8" fontSize="11">Build 6-Month Emergency Fund + Term &amp; Health Cover Before Equity Risk</text>
          </g>
        )}

        {type === 'statement-triad' && (
          <g>
            <rect x="44" y="36" width="170" height="88" rx="8" fill="#161E2A" stroke="#7A9CC6" />
            <rect x="235" y="36" width="170" height="88" rx="8" fill="#161E2A" stroke="#C29852" />
            <rect x="426" y="36" width="170" height="88" rx="8" fill="#161E2A" stroke="#529D78" />
            <text x="129" y="70" textAnchor="middle" fill="#7A9CC6" fontSize="12" fontFamily="monospace">Income Statement</text>
            <text x="129" y="92" textAnchor="middle" fill="#94A3B8" fontSize="10">Revenue → Net Profit</text>
            <text x="320" y="70" textAnchor="middle" fill="#C29852" fontSize="12" fontFamily="monospace">Balance Sheet</text>
            <text x="320" y="92" textAnchor="middle" fill="#94A3B8" fontSize="10">Assets = Liab + Equity</text>
            <text x="511" y="70" textAnchor="middle" fill="#529D78" fontSize="12" fontFamily="monospace">Cash Flow</text>
            <text x="511" y="92" textAnchor="middle" fill="#94A3B8" fontSize="10">Verifies Real OCF Cash</text>
          </g>
        )}

        {type === 'sebi-red-flags' && (
          <g>
            <rect x="44" y="36" width="256" height="88" rx="8" fill="#161E2A" stroke="#B9656D" />
            <text x="172" y="68" textAnchor="middle" fill="#B9656D" fontSize="12" fontFamily="monospace">RED FLAGS TO REJECT</text>
            <text x="172" y="94" textAnchor="middle" fill="#CBD5E1" fontSize="11">"Guaranteed 25%/mo" · Unverified Tips</text>
            <rect x="340" y="36" width="256" height="88" rx="8" fill="#161E2A" stroke="#529D78" />
            <text x="468" y="68" textAnchor="middle" fill="#529D78" fontSize="12" fontFamily="monospace">VERIFICATION HABITS</text>
            <text x="468" y="94" textAnchor="middle" fill="#CBD5E1" fontSize="11">SEBI Registration · Official Filings · SCORES</text>
          </g>
        )}
      </svg>
    </div>
  );
};

export const LessonReaderView: React.FC<LessonReaderViewProps> = ({
  course,
  lesson,
  courseLessons,
  allLessons,
  state,
  onSelectLesson,
  onToggleComplete,
  onToggleBookmark,
  onOpenCourseQuiz,
  onBackToCourses,
}) => {
  const isCompleted = Boolean(state.lessonProgress[lesson.id]?.completed);
  const isBookmarked = state.bookmarks.some((b) => b.lessonId === lesson.id);

  const sortedCourseLessons = [...courseLessons].sort(
    (a, b) => a.orderIndex - b.orderIndex
  );
  const currentIdx = sortedCourseLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = currentIdx > 0 ? sortedCourseLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < sortedCourseLessons.length - 1
      ? sortedCourseLessons[currentIdx + 1]
      : null;

  const relatedLessons = lesson.relatedLessonIds
    .map((id) => allLessons.find((l) => l.id === id))
    .filter((l): l is LearningLesson => Boolean(l));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Course Syllabus */}
      <aside className="lg:col-span-4 xl:col-span-3 bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-3">
        <button
          type="button"
          onClick={onBackToCourses}
          className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-[#96C2C4] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Courses</span>
        </button>

        <div className="pt-2 border-t border-slate-800">
          <div className="text-[11px] font-mono text-[#6EA3A7]">
            Course {course.code} · {course.level}
          </div>
          <h2 className="text-sm font-semibold text-slate-100 mt-0.5">
            {course.title}
          </h2>
        </div>

        <nav aria-label="Course lessons" className="space-y-1.5">
          {sortedCourseLessons.map((item) => {
            const done = Boolean(state.lessonProgress[item.id]?.completed);
            const active = item.id === lesson.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectLesson(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs flex items-start justify-between gap-2 cursor-pointer ${
                  active
                    ? 'bg-slate-800 border-[#3B6D73] text-[#9CC3C5] font-medium'
                    : 'bg-[#0F141C] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="leading-snug">
                  {item.orderIndex}. {item.title}
                </span>
                {done && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#68AD87] shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => onOpenCourseQuiz(course.id)}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs text-[#7BB1B4] cursor-pointer"
        >
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Course Assessment Quiz</span>
        </button>
      </aside>

      {/* Main Lesson Content */}
      <article className="lg:col-span-8 xl:col-span-9 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-6">
        {/* Header */}
        <header className="space-y-3 pb-4 border-b border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
            <span>
              Course {course.code} · Lesson {lesson.orderIndex} of{' '}
              {sortedCourseLessons.length}
              {lesson.isMandatory ? ' · Mandatory' : ''}
            </span>
            <span className="inline-flex items-center gap-1 text-[#7BB1B4]">
              <Clock className="w-3.5 h-3.5" />
              {lesson.estimatedMinutes} min read
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-slate-100">
            {lesson.title}
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            {lesson.description}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onToggleComplete(lesson, !isCompleted)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                isCompleted
                  ? 'bg-[#172B23] border border-[#376852] text-[#79B895]'
                  : 'bg-[#2C6B52] hover:bg-[#357D60] text-slate-100'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isCompleted ? 'Completed (Click to Undo)' : 'Mark as Complete'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(course.id, lesson.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs border cursor-pointer ${
                isBookmarked
                  ? 'bg-slate-800 border-[#6A5736] text-[#C89F5D]'
                  : 'bg-[#0F141C] border-slate-700 text-slate-300 hover:border-slate-600'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{isBookmarked ? 'Bookmarked' : 'Bookmark Lesson'}</span>
            </button>
          </div>
        </header>

        {/* Visual Educational Diagram */}
        {lesson.diagramType && <LessonDiagram type={lesson.diagramType} />}

        {/* Structured Sections */}
        <div className="space-y-5">
          {lesson.sections.map((sec, idx) => (
            <section key={idx} className="space-y-2.5">
              <h2 className="text-base font-semibold text-slate-100">
                {sec.heading}
              </h2>
              {sec.paragraphs.map((p, pIdx) => (
                <p
                  key={pIdx}
                  className="text-sm text-slate-300 leading-relaxed max-w-3xl"
                >
                  {p}
                </p>
              ))}
              {sec.exampleBody && (
                <div className="bg-[#0F141C] border border-[#284850] rounded-lg p-4 space-y-1 text-xs">
                  <div className="font-mono text-[#6EA3A7] font-semibold">
                    {sec.exampleTitle ?? 'Illustrative Example'}
                  </div>
                  <p className="text-slate-200 leading-relaxed">
                    {sec.exampleBody}
                  </p>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Educational Table */}
        {lesson.table && (
          <div className="bg-[#0F141C] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-800 text-xs font-semibold text-slate-200">
              {lesson.table.caption}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#131A24] text-slate-400">
                    {lesson.table.headers.map((h) => (
                      <th key={h} className="py-2.5 px-4 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums text-slate-200">
                  {lesson.table.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`py-2.5 px-4 ${
                            cIdx === 0 ? 'font-sans font-medium text-slate-100' : ''
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Important Terms & Definitions */}
        {lesson.keyTerms.length > 0 && (
          <div className="bg-[#0F141C] border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
              <BookOpen className="w-4 h-4 text-[#6EA3A7]" />
              <span>Important Terms &amp; Definitions</span>
            </div>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {lesson.keyTerms.map((kt) => (
                <div
                  key={kt.term}
                  className="bg-[#161E2A] border border-slate-800 rounded-lg p-3 space-y-1"
                >
                  <dt className="font-semibold text-[#7BB1B4]">{kt.term}</dt>
                  <dd className="text-slate-300 leading-relaxed">
                    {kt.definition}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Related Lessons */}
        {relatedLessons.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-mono text-slate-400">
              Related Lessons
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {relatedLessons.map((rel) => {
                const isPrevious =
                  rel.courseId === lesson.courseId &&
                  rel.orderIndex < lesson.orderIndex;

                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectLesson(rel.id)}
                    className={`text-left bg-[#0F141C] hover:bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs cursor-pointer flex items-center gap-2 ${
                      isPrevious ? 'justify-start' : 'justify-between'
                    }`}
                  >
                    {isPrevious ? (
                      <>
                        <ArrowLeft className="w-3.5 h-3.5 text-[#6EA3A7] shrink-0" />
                        <span className="font-medium text-slate-200 truncate">
                          {rel.title}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-slate-200 truncate">
                          {rel.title}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#6EA3A7] shrink-0" />
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Previous / Next Navigation */}
        <footer className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800/80 text-xs">
          {prevLesson ? (
            <button
              type="button"
              onClick={() => onSelectLesson(prevLesson.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous: {prevLesson.title}</span>
            </button>
          ) : (
            <span />
          )}

          {nextLesson ? (
            <button
              type="button"
              onClick={() => onSelectLesson(nextLesson.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold cursor-pointer"
            >
              <span>Next: {nextLesson.title}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenCourseQuiz(course.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold cursor-pointer"
            >
              <GraduationCap className="w-4 h-4" />
              <span>Take Course {course.code} Quiz</span>
            </button>
          )}
        </footer>
      </article>
    </div>
  );
};
