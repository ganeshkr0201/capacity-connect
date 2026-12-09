import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Upload,
  X,
} from 'lucide-react';
import { Button, Skeleton } from '@/components/ui';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { apiClient } from '@/lib/api-client.js';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);

function validateAnswerFile(file) {
  if (!file) return 'Select a PDF, JPG, or PNG file under 10 MB.';
  const dotIdx = file.name.lastIndexOf('.');
  const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : '';
  if (!ALLOWED_MIME_TYPES.has(file.type) && !ALLOWED_EXTENSIONS.has(ext)) {
    return 'Only PDF, JPG, or PNG files are allowed.';
  }
  if (file.size >= MAX_FILE_BYTES) {
    return 'File must be under 10 MB.';
  }
  return null;
}

function QuestionPaperIllustration() {
  return (
    <svg
      viewBox="0 0 96 80"
      fill="none"
      className="h-20 w-24 shrink-0 text-trainee-ink"
      aria-hidden="true"
    >
      <rect
        x="16"
        y="10"
        width="52"
        height="62"
        rx="6"
        stroke="currentColor"
        strokeWidth="1.75"
        fill="#FFFFFF"
      />
      <path d="M26 24H58M26 34H58M26 44H46" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="68" cy="54" r="14" fill="#EFF2F9" stroke="#283987" strokeWidth="1.75" />
      <path d="M62 54L66 58L74 50" stroke="#283987" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AssignmentLessonPanel({ courseId, lesson, onSubmitted }) {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [showPaperModal, setShowPaperModal] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.lessonSubmissions(courseId, lesson.id),
    queryFn: async () => {
      const res = await apiClient.get(
        `/trainee/learn/${courseId}/lessons/${lesson.id}/submissions`
      );
      return res.data?.data ?? null;
    },
    enabled: Boolean(courseId && lesson?.id),
  });

  const submitMutation = useMutation({
    mutationFn: async (file) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.post(
        `/trainee/learn/${courseId}/lessons/${lesson.id}/submissions`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      return res.data?.data;
    },
    onSuccess: () => {
      setSelectedFile(null);
      setFileError('');
      toast.success('Assignment submitted');
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.lessonSubmissions(courseId, lesson.id),
      });
      onSubmitted?.();
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Failed to submit assignment';
      toast.error(msg);
    },
  });

  const submissions = data?.submissions || [];
  const latestSubmission = submissions[0] || null;
  const maxPoints = data?.maxPoints ?? lesson.maxPoints ?? 100;
  const maxAttempts = data?.maxAttempts ?? lesson.maxAttempts ?? 3;
  const attemptsLeft = data?.attemptsLeft ?? Math.max(0, maxAttempts - submissions.length);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      setFileError('');
      return;
    }
    const validationError = validateAnswerFile(file);
    if (validationError) {
      setSelectedFile(null);
      setFileError(validationError);
      return;
    }
    setFileError('');
    setSelectedFile(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!selectedFile || attemptsLeft <= 0 || submitMutation.isPending) return;
    submitMutation.mutate(selectedFile);
  };

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-lg font-bold text-trainee-ink">
            Assignment : {lesson.title}
          </h2>
          <span className="rounded-full bg-trainee-primary-tint px-3 py-0.5 text-xs font-semibold text-trainee-primary-dark">
            {maxPoints} pts
          </span>
          <span className="rounded-full border border-trainee-border bg-trainee-surface px-3 py-0.5 text-xs font-semibold text-trainee-ink">
            {attemptsLeft} {attemptsLeft === 1 ? 'attempt' : 'attempts'} left
          </span>
        </div>
        <p className="text-sm text-trainee-muted">
          Go through the instructions before submitting.
        </p>
      </div>

      {/* Question Paper Card */}
      <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-5 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <h3 className="text-base font-bold text-trainee-ink">Question Paper</h3>
          <p className="max-w-xl text-sm text-trainee-muted">
            {lesson.instructions ||
              'Review the assignment prompt and deliverables before preparing your answer sheet.'}
          </p>
          <div className="pt-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowPaperModal(true)}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>View</span>
            </Button>
          </div>
        </div>
        <QuestionPaperIllustration />
      </div>

      {/* Answer Sheet Card */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-trainee-ink">Answer Sheet</h3>
          <span className="text-xs font-medium text-trainee-muted">
            This counts towards your course progress
          </span>
        </div>

        <label
          htmlFor={`answer-upload-${lesson.id}`}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed border-trainee-border bg-page px-4 py-6 text-center transition-colors hover:border-trainee-primary hover:bg-trainee-primary-tint/40"
        >
          <Upload className="h-6 w-6 text-trainee-primary" aria-hidden="true" />
          <span className="text-sm font-semibold text-trainee-ink">
            Choose file to upload
          </span>
          <span className="text-xs text-trainee-muted">
            PDF, JPG, or PNG under 10 MB
          </span>
          <input
            id={`answer-upload-${lesson.id}`}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            className="sr-only"
            onChange={handleFileChange}
            disabled={attemptsLeft <= 0 || submitMutation.isPending}
          />
        </label>

        {selectedFile && (
          <div className="flex items-center justify-between rounded-[8px] border border-trainee-border bg-trainee-primary-tint/50 px-3 py-2 text-xs">
            <span className="flex items-center gap-2 font-medium text-trainee-ink">
              <FileText className="h-4 w-4 text-trainee-primary" aria-hidden="true" />
              {selectedFile.name}
            </span>
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              className="text-trainee-muted hover:text-trainee-ink"
              aria-label="Remove selected file"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {fileError && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {fileError}
          </p>
        )}

        <div className="flex items-center justify-end">
          <Button
            type="submit"
            disabled={!selectedFile || attemptsLeft <= 0 || submitMutation.isPending}
          >
            {submitMutation.isPending ? 'Submitting...' : 'Submit'}
          </Button>
        </div>
      </form>

      {/* Result & Analysis Card */}
      <div className="space-y-3 rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
        <h3 className="text-base font-bold text-trainee-ink">Result &amp; Analysis</h3>
        {isLoading ? (
          <Skeleton className="h-14 w-full rounded-[8px]" />
        ) : !latestSubmission ? (
          <p className="text-sm text-trainee-muted">Not submitted</p>
        ) : latestSubmission.status === 'reviewed' ? (
          <div className="space-y-1.5 rounded-[8px] border border-emerald-200 bg-emerald-50 p-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {latestSubmission.marks}/{latestSubmission.maxPoints ?? maxPoints} ·{' '}
                {latestSubmission.feedback || 'Reviewed by trainer'}
              </span>
            </div>
            <p className="text-xs text-emerald-700">
              Submitted file: {latestSubmission.fileName}
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-[8px] border border-trainee-border bg-trainee-primary-tint/50 p-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-trainee-ink">
              <Clock className="h-4 w-4 text-trainee-primary" aria-hidden="true" />
              <span>Awaiting review</span>
            </div>
            <span className="text-xs text-trainee-muted">{latestSubmission.fileName}</span>
          </div>
        )}
      </div>

      {/* Question Paper Modal */}
      {showPaperModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`paper-title-${lesson.id}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-lg space-y-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <h4 id={`paper-title-${lesson.id}`} className="text-base font-bold text-trainee-ink">
                Question Paper — {lesson.title}
              </h4>
              <button
                type="button"
                onClick={() => setShowPaperModal(false)}
                aria-label="Close question paper"
                className="rounded-[8px] p-1 text-trainee-muted hover:bg-trainee-primary-tint hover:text-trainee-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-trainee-ink">
              {lesson.instructions ||
                'Complete the assignment and upload your answer sheet in PDF, JPG, or PNG format (under 10 MB).'}
            </p>
            {lesson.dueDate && (
              <p className="text-xs text-trainee-muted">Due date: {lesson.dueDate}</p>
            )}
            <div className="flex justify-end">
              <Button type="button" size="sm" onClick={() => setShowPaperModal(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
