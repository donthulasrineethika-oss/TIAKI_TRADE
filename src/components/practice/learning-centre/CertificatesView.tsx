import React, { useState } from 'react';
import { Award, CheckCircle2, Download, Lock, ShieldAlert } from 'lucide-react';
import {
  CertificateRecord,
  LearningCentreState,
  LearningCourse,
  LearningLesson,
} from '../../../types/learningCentre';
import {
  CERTIFICATE_PASS_THRESHOLD_PCT,
  getCourseCompletionStats,
} from '../../../utils/learningCentreEngine';

interface CertificatesViewProps {
  courses: LearningCourse[];
  lessons: LearningLesson[];
  state: LearningCentreState;
  onUpdateDisplayName: (name: string) => void;
  onGenerateCertificate: (
    course: LearningCourse,
    studentName: string
  ) => { ok: boolean; error?: string; certificate?: CertificateRecord };
}

function downloadCertificatePng(cert: CertificateRecord) {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 990;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  ctx.fillStyle = '#0F141C';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer & Inner Borders
  ctx.strokeStyle = '#5A999C';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

  ctx.strokeStyle = '#222B3A';
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 64, canvas.width - 128, canvas.height - 128);

  // Top Brand Header
  ctx.fillStyle = '#6FAEB0';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TIAKI_LEARN · FINANCIAL LITERACY ACADEMY', canvas.width / 2, 145);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('Certificate of Educational Completion', canvas.width / 2, 235);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '24px sans-serif';
  ctx.fillText('This educational record recognizes that', canvas.width / 2, 325);

  // Student Name
  ctx.fillStyle = '#6DB08D';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(cert.studentName, canvas.width / 2, 405);

  // Divider
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(320, 435);
  ctx.lineTo(1080, 435);
  ctx.stroke();

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '24px sans-serif';
  ctx.fillText(
    'has successfully completed all mandatory educational lessons and achieved a passing assessment score in',
    canvas.width / 2,
    505
  );

  // Course Title
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText(cert.courseTitle, canvas.width / 2, 575);

  ctx.fillStyle = '#6FAEB0';
  ctx.font = '22px monospace';
  ctx.fillText(
    `Assessment Score: ${cert.bestQuizScorePct}%   |   Completion Date: ${new Date(
      cert.issuedAt
    ).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })}`,
    canvas.width / 2,
    655
  );

  ctx.fillStyle = '#94A3B8';
  ctx.font = '20px monospace';
  ctx.fillText(`Certificate ID: ${cert.certificateCode}`, canvas.width / 2, 710);

  // Educational Statement (Non-accreditation disclaimer)
  ctx.fillStyle = '#CCA462';
  ctx.font = '18px sans-serif';
  ctx.fillText(
    'Educational Completion Statement: Issued solely for completing TIAKI_LEARN self-paced financial literacy modules.',
    canvas.width / 2,
    820
  );
  ctx.fillStyle = '#94A3B8';
  ctx.font = '17px sans-serif';
  ctx.fillText(
    'This certificate does not confer professional accreditation, regulatory licensing, SEBI registration, or investment advisory qualification.',
    canvas.width / 2,
    855
  );

  const link = document.createElement('a');
  link.download = `${cert.certificateCode}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export const CertificatesView: React.FC<CertificatesViewProps> = ({
  courses,
  lessons,
  state,
  onUpdateDisplayName,
  onGenerateCertificate,
}) => {
  const [nameInput, setNameInput] = useState(state.studentDisplayName);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewCertId, setPreviewCertId] = useState<string | null>(
    state.certificates[0]?.id ?? null
  );

  const activePreviewCert =
    state.certificates.find((c) => c.id === previewCertId) ??
    state.certificates[0] ??
    null;

  const handleGenerate = (course: LearningCourse) => {
    setErrorMsg(null);
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setErrorMsg('Please enter your Student Display Name before generating.');
      return;
    }
    onUpdateDisplayName(trimmed);
    const res = onGenerateCertificate(course, trimmed);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Completion requirements not met.');
      return;
    }
    if (res.certificate) {
      setPreviewCertId(res.certificate.id);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Student Name Config */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#6EA3A7]">
            <Award className="w-4 h-4" />
            <span>EDUCATIONAL COMPLETION CERTIFICATES</span>
          </div>
          <h2 className="text-lg font-semibold text-slate-100 mt-0.5">
            Download Verified Tiaki Learn Course Certificates
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Unlocked when all mandatory lessons in a course are completed AND
            you score at least {CERTIFICATE_PASS_THRESHOLD_PCT}% on that
            course’s quiz.
          </p>
        </div>

        <label className="space-y-1 text-xs shrink-0">
          <span className="text-slate-400 block">
            Student Display Name on Certificate
          </span>
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            maxLength={60}
            placeholder="Your Name"
            aria-label="Student display name on certificate"
            className="w-full sm:w-64 px-3 py-2 rounded-lg bg-[#0F141C] border border-slate-700 text-slate-100 focus:outline-none focus:border-[#538F94]"
          />
        </label>
      </div>

      {errorMsg && (
        <div className="bg-[#291B1F] border border-[#59333A] rounded-xl p-3.5 text-xs text-[#DFA0A5] flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#CC7B82] shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Selected Certificate Live Visual Preview + Download */}
      {activePreviewCert && (
        <div className="bg-[#161E2A] border border-[#2E555E] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-mono text-[#68AD87]">
              ISSUED CERTIFICATE PREVIEW · {activePreviewCert.certificateCode}
            </div>
            <button
              type="button"
              onClick={() => downloadCertificatePng(activePreviewCert)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold text-xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Certificate (PNG)</span>
            </button>
          </div>

          <div className="bg-[#0F141C] border-2 border-[#3B6D73] rounded-xl p-6 sm:p-8 text-center space-y-3">
            <div className="text-xs font-mono tracking-widest text-[#6EA3A7]">
              TIAKI_LEARN · EDUCATIONAL COMPLETION RECORD
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-100">
              Certificate of Completion
            </h3>
            <p className="text-xs text-slate-400">Presented to</p>
            <div className="text-2xl sm:text-3xl font-bold text-[#79B895]">
              {activePreviewCert.studentName}
            </div>
            <p className="text-xs text-slate-300 max-w-xl mx-auto">
              for completing all mandatory lessons and passing the course
              assessment ({activePreviewCert.bestQuizScorePct}%) in{' '}
              <strong className="text-slate-100">
                {activePreviewCert.courseTitle}
              </strong>
              .
            </p>
            <div className="flex flex-wrap items-center justify-center gap-6 pt-2 text-xs font-mono text-slate-400">
              <span>
                Issued:{' '}
                {new Date(activePreviewCert.issuedAt).toLocaleDateString(
                  'en-IN',
                  { dateStyle: 'long' }
                )}
              </span>
              <span>ID: {activePreviewCert.certificateCode}</span>
            </div>
            <p className="text-[11px] text-[#C89F5D]/90 pt-3 border-t border-slate-800 max-w-2xl mx-auto leading-relaxed">
              Educational Completion Statement: Issued strictly for completing
              Tiaki Learn self-paced educational modules. Does not represent
              professional accreditation, regulatory certification, or investment
              advisory qualification.
            </p>
          </div>
        </div>
      )}

      {/* All 10 Courses Eligibility Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {courses.map((course) => {
          const stats = getCourseCompletionStats(state, course.id, lessons);
          const issued = state.certificates.find(
            (c) => c.courseId === course.id
          );

          return (
            <div
              key={course.id}
              className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 flex flex-col justify-between gap-3 text-xs"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-[#6EA3A7]">Course {course.code}</span>
                  {issued ? (
                    <span className="text-[#68AD87] font-semibold">
                      Issued ({issued.certificateCode})
                    </span>
                  ) : stats.certificateEligible ? (
                    <span className="text-[#79B895]">Ready to Claim</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Lock className="w-3 h-3" /> Locked
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-semibold text-slate-100">
                  {course.title}
                </h4>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-slate-400">
                  <span
                    className={
                      stats.allMandatoryDone ? 'text-[#68AD87]' : ''
                    }
                  >
                    Mandatory Lessons: {stats.mandatoryCompleted}/
                    {stats.mandatoryTotal}
                  </span>
                  <span className={stats.quizPassed ? 'text-[#68AD87]' : ''}>
                    Best Quiz: {stats.bestQuizPct}% (Need 70%+)
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800/80">
                {issued ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setPreviewCertId(issued.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#0F141C] border border-slate-700 text-slate-200 cursor-pointer"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadCertificatePng(issued)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] text-slate-100 font-semibold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PNG</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={!stats.certificateEligible}
                    onClick={() => handleGenerate(course)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-40 text-slate-100 font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {stats.certificateEligible
                        ? 'Generate Certificate'
                        : 'Requirements Pending'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
