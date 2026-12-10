import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { ArrowRight, UploadCloud } from 'lucide-react';
import { Badge, Button, Card, CardContent, Input } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { getTraineeCourseRoute } from '@/config/routes.js';

const TARGET_ROLES = [
  'Full-Stack',
  'AI / Agentic AI',
  'Backend',
  'Cloud',
  'Data & Analytics',
];

export function SkillGapAnalyzerCard() {
  const [resumeFile, setResumeFile] = useState(null);
  const [techStack, setTechStack] = useState('');
  const [targetRole, setTargetRole] = useState('Full-Stack');
  const [validationError, setValidationError] = useState('');

  const analyzeMutation = useMutation({
    mutationFn: async (formData) => {
      const res = await apiClient.post('/trainee/skill-gap/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data?.data;
    },
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    setValidationError('');

    if (!resumeFile && !techStack.trim()) {
      setValidationError('Please upload a resume or enter your current tech stack.');
      return;
    }

    const formData = new FormData();
    if (resumeFile) {
      formData.append('resume', resumeFile);
    }
    formData.append('techStack', techStack.trim());
    formData.append('targetRole', targetRole);

    analyzeMutation.mutate(formData);
  };

  const result = analyzeMutation.data;

  return (
    <Card className="border-[#E3E8F0] bg-white shadow-xs">
      <CardContent className="space-y-5 pt-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#E3E8F0] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-trainee-primary">
              Resume &amp; Stack Course Match
            </p>
            <h2 className="mt-1 text-xl font-bold text-trainee-ink">Skill Gap</h2>
            <p className="mt-1 text-sm text-trainee-muted">
              Upload your resume and share your current tech stack to identify skill gaps and find
              matching Capacity Connect courses.
            </p>
          </div>
          <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-trainee-primary-tint sm:flex">
            <img
              src="https://cdn-icons-png.flaticon.com/512/2103/2103633.png"
              alt=""
              aria-hidden="true"
              className="h-8 w-8 object-contain"
            />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="skill-gap-resume"
                className="mb-1.5 block text-sm font-medium text-trainee-ink"
              >
                Upload resume (PDF, DOCX, DOC, or TXT)
              </label>
              <label
                htmlFor="skill-gap-resume"
                className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[8px] border border-dashed border-trainee-border bg-page px-3 py-2 text-sm text-trainee-muted hover:border-trainee-primary hover:text-trainee-ink"
              >
                <UploadCloud className="h-4 w-4 shrink-0 text-trainee-primary" aria-hidden="true" />
                <span className="truncate">
                  {resumeFile ? resumeFile.name : 'Choose resume file'}
                </span>
              </label>
              <input
                id="skill-gap-resume"
                type="file"
                accept=".pdf,.txt,.doc,.docx,application/pdf,text/plain,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => {
                  setValidationError('');
                  setResumeFile(e.target.files?.[0] || null);
                }}
                className="sr-only"
              />
            </div>

            <div>
              <label
                htmlFor="skill-gap-target-role"
                className="mb-1.5 block text-sm font-medium text-trainee-ink"
              >
                Target role
              </label>
              <select
                id="skill-gap-target-role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="min-h-[44px] w-full rounded-[8px] border border-trainee-border bg-page px-3 py-2 text-sm text-trainee-ink focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
              >
                {TARGET_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            id="skill-gap-tech-stack"
            label="Current tech stack"
            value={techStack}
            onChange={(e) => {
              setValidationError('');
              setTechStack(e.target.value);
            }}
            placeholder="e.g. React, JavaScript, SQL, Docker"
          />

          {(validationError || analyzeMutation.isError) && (
            <p role="alert" className="text-sm font-medium text-red-600">
              {validationError ||
                analyzeMutation.error?.response?.data?.error?.message ||
                'Unable to analyze skill gaps right now.'}
            </p>
          )}

          <div className="flex justify-end">
            <Button type="submit" isLoading={analyzeMutation.isPending}>
              Analyze Skill Gap
            </Button>
          </div>
        </form>

        {result && (
          <div className="space-y-4 border-t border-[#E3E8F0] pt-4">
            {Array.isArray(result.identifiedSkills) && result.identifiedSkills.length > 0 && (
              <div className="rounded-[10px] border border-[#E3E8F0] bg-[#F8FAFC] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-trainee-muted">
                  Identified Skills
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {result.identifiedSkills.map((skill) => (
                    <Badge key={skill} variant="success">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(result.skillGaps) && result.skillGaps.length > 0 && (
              <div className="rounded-[10px] border border-[#E3E8F0] bg-[#F8FAFC] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-trainee-muted">
                  Skill Gaps to Close
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {result.skillGaps.map((gap) => (
                    <Badge key={gap} variant="primary">
                      {gap}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-trainee-muted">
                Recommended Capacity Connect Courses
              </h3>
              {Array.isArray(result.recommendedCourses) && result.recommendedCourses.length > 0 ? (
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {result.recommendedCourses.map((course) => (
                    <Link
                      key={course.id}
                      to={getTraineeCourseRoute(course.slug || course.id)}
                      className="flex flex-col justify-between rounded-[10px] border border-[#E3E8F0] bg-white p-4 shadow-xs transition-all hover:border-[#233A8C]/40 hover:shadow-sm"
                    >
                      <div>
                        <p className="text-sm font-semibold text-trainee-ink">{course.title}</p>
                        {course.matchReason && (
                          <p className="mt-1 text-xs text-trainee-muted">{course.matchReason}</p>
                        )}
                      </div>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-trainee-primary">
                        Open course <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-trainee-muted">
                  No published courses match those gaps yet.
                </p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
