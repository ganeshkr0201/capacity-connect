import { Link } from 'react-router';
import { Award, Download, Target } from 'lucide-react';
import { Button } from '@/components/ui';
import { getTraineeCourseRoute } from '@/config/routes.js';

export function ProfileLearningSection({ learning = [], isOwner = false }) {
  const items = Array.isArray(learning) ? learning : [];

  return (
    <section
      id="learning"
      aria-labelledby="learning-heading"
      className="scroll-mt-32 border-b border-[#E3E8F0] py-8"
    >
      <h2 id="learning-heading" className="mb-5 text-xl font-bold text-[#1C1F29]">
        Learning
      </h2>

      {items.length === 0 ? (
        isOwner ? (
          <div className="rounded-xl border border-dashed border-[#E3E8F0] bg-[#FDFDFD] p-5 text-sm text-[#5C6271]">
            Enroll in a course to track your learning progress here.
          </div>
        ) : (
          <p className="text-sm text-[#5C6271]">No courses to display.</p>
        )
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {items.map((item) => {
            const pct = Math.min(100, Math.max(0, item.progressPercent ?? 0));
            const isCompleted = item.status === 'completed' || pct >= 100;
            const slug = item.courseSlug || item.courseId;
            return (
              <div
                key={item.enrollmentId || item.courseId}
                className="rounded-xl border border-[#E3E8F0] bg-white p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={getTraineeCourseRoute(slug)}
                    className="text-sm font-bold text-[#1C1F29] hover:text-[#283987]"
                  >
                    {item.courseTitle}
                  </Link>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isCompleted
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-[#EFF2F9] text-[#283987]'
                    }`}
                  >
                    {isCompleted ? 'Completed' : 'In progress'}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-[#5C6271]">
                    <span>Progress</span>
                    <span className="font-semibold text-[#1C1F29]">{pct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFF2F9]">
                    <div
                      className={`h-full rounded-full ${
                        isCompleted ? 'bg-emerald-600' : 'bg-[#283987]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function ProfileTraineeSkillsSection({ competencySkills, isOwner = false }) {
  const items = Array.isArray(competencySkills?.items) ? competencySkills.items : [];
  const openGapsCount = competencySkills?.openGapsCount ?? 0;

  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className="scroll-mt-32 border-b border-[#E3E8F0] py-8"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="skills-heading" className="text-xl font-bold text-[#1C1F29]">
          Skills
        </h2>
        {competencySkills && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF2F9] px-3 py-1 text-xs font-semibold text-[#283987]">
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {openGapsCount} open {openGapsCount === 1 ? 'gap' : 'gaps'}
            </span>
          </span>
        )}
      </div>

      {items.length === 0 ? (
        isOwner ? (
          <div className="rounded-xl border border-dashed border-[#E3E8F0] bg-[#FDFDFD] p-5 text-sm text-[#5C6271]">
            Complete competency assessments to view your skill levels and gaps.
          </div>
        ) : (
          <p className="text-sm text-[#5C6271]">No competency levels recorded yet.</p>
        )
      ) : (
        <div className="space-y-4 rounded-2xl border border-[#E3E8F0] bg-white p-6">
          {items.map((item) => {
            const maxLevel = 4;
            const currentPct = Math.round((item.currentLevel / maxLevel) * 100);
            const targetPct = Math.round((item.targetLevel / maxLevel) * 100);
            return (
              <div key={item.id || item.competencyId}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <span className="font-semibold text-[#1C1F29]">{item.name}</span>
                    {item.category ? (
                      <span className="ml-2 text-xs text-[#5C6271]">{item.category}</span>
                    ) : null}
                  </div>
                  <span className="text-xs text-[#5C6271]">
                    Level {item.currentLevel} / {item.targetLevel}
                    {item.gap === 0 ? (
                      <span className="ml-2 font-semibold text-emerald-700">Target met</span>
                    ) : null}
                  </span>
                </div>
                <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EFF2F9]">
                  <div
                    className={`h-full rounded-full ${
                      item.gap === 0 ? 'bg-emerald-600' : 'bg-[#283987]'
                    }`}
                    style={{ width: `${currentPct}%` }}
                  />
                  <span
                    aria-hidden="true"
                    title={`Target level ${item.targetLevel}`}
                    className="absolute top-0 h-full w-0.5 bg-[#1C1F29]/40"
                    style={{ left: `${targetPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function downloadCertificate(cert, learnerName) {
  const issuedDate = cert.issuedAt
    ? new Date(cert.issuedAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';
  const content = [
    'CAPACITY CONNECT — CERTIFICATE OF COMPLETION',
    '============================================',
    '',
    `Awarded to: ${learnerName}`,
    `Course: ${cert.courseTitle}`,
    issuedDate ? `Issued on: ${issuedDate}` : '',
    `Certificate ID: ${cert.id}`,
  ]
    .filter(Boolean)
    .join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(cert.courseTitle || 'certificate').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-certificate.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ProfileCertificatesSection({
  certificates = [],
  learnerName = 'Learner',
  isOwner = false,
}) {
  const items = Array.isArray(certificates) ? certificates : [];

  return (
    <section
      id="certificates"
      aria-labelledby="certificates-heading"
      className="scroll-mt-32 border-b border-[#E3E8F0] py-8"
    >
      <h2 id="certificates-heading" className="mb-5 text-xl font-bold text-[#1C1F29]">
        Certificates
      </h2>

      {items.length === 0 ? (
        isOwner ? (
          <div className="rounded-xl border border-dashed border-[#E3E8F0] bg-[#FDFDFD] p-5 text-sm text-[#5C6271]">
            Complete a course to earn your verified certificate.
          </div>
        ) : null
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {items.map((cert) => (
            <div
              key={cert.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-[#E3E8F0] bg-white p-5"
            >
              <div className="flex items-start gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF2F9] text-[#283987]"
                  aria-hidden="true"
                >
                  <Award className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#1C1F29]">{cert.courseTitle}</h3>
                  {cert.issuedAt && (
                    <p className="mt-0.5 text-xs text-[#5C6271]">
                      Issued{' '}
                      {new Date(cert.issuedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  )}
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => downloadCertificate(cert, learnerName)}
                className="shrink-0 border border-[#E3E8F0] bg-white text-xs text-[#283987] hover:bg-[#EFF2F9]"
              >
                <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Download
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
