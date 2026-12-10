import { useState } from 'react';
import { Flag, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';

function StarsRow({ rating }) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= Math.round(rating)
              ? 'fill-amber-400 text-amber-400'
              : 'text-[#E3E8F0]'
          }`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function ProfileReviewsSection({ reviews, isOwner = false }) {
  const [visibleCount, setVisibleCount] = useState(5);
  const [reportingId, setReportingId] = useState(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const items = Array.isArray(reviews?.items) ? reviews.items : [];
  const totalCount = reviews?.totalCount || items.length;
  const averageRating = reviews?.averageRating || 0;
  const breakdown = reviews?.breakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const visibleItems = items.slice(0, visibleCount);

  const handleReportSubmit = async (e, reviewId) => {
    e.preventDefault();
    if (!reason.trim() || reason.trim().length < 5) {
      toast.error('Please enter at least 5 characters for the report reason.');
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post(`/profiles/reviews/${reviewId}/report`, {
        reason: reason.trim(),
      });
      toast.success('Review reported to admin.');
      setReportingId(null);
      setReason('');
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="scroll-mt-32 border-b border-[#E3E8F0] py-8"
    >
      <h2 id="reviews-heading" className="mb-5 text-xl font-bold text-[#1C1F29]">
        Reviews
      </h2>

      {totalCount === 0 ? (
        isOwner ? (
          <div className="rounded-xl border border-dashed border-[#E3E8F0] bg-[#FDFDFD] p-5 text-sm text-[#5C6271]">
            Learner ratings from your lessons will appear here.
          </div>
        ) : (
          <p className="text-sm text-[#5C6271]">No learner reviews yet.</p>
        )
      ) : (
        <div className="space-y-8">
          {/* Summary */}
          <div className="grid grid-cols-1 gap-6 rounded-2xl border border-[#E3E8F0] bg-white p-6 sm:grid-cols-12">
            <div className="flex flex-col justify-center sm:col-span-4">
              <div className="text-4xl font-bold text-[#1C1F29]">{averageRating}</div>
              <div className="mt-1.5">
                <StarsRow rating={averageRating} />
              </div>
              <p className="mt-1 text-xs text-[#5C6271]">
                Based on {totalCount} {totalCount === 1 ? 'review' : 'reviews'}
              </p>
            </div>

            <div className="space-y-2 sm:col-span-8">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = breakdown[star] || 0;
                const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-3 text-xs">
                    <span className="w-10 font-medium text-[#1C1F29]">{star} star</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFF2F9]">
                      <div
                        className="h-full rounded-full bg-[#283987]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-[#5C6271]">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Review list */}
          <div className="space-y-4">
            {visibleItems.map((rev) => (
              <article
                key={rev.id}
                className="rounded-xl border border-[#E3E8F0] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#1C1F29]">
                        {rev.reviewerName}
                      </span>
                      <span className="text-xs text-[#5C6271]">
                        {rev.createdAt
                          ? new Date(rev.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })
                          : ''}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-[#283987]">{rev.courseTitle}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <StarsRow rating={rev.rating} />
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => {
                          setReportingId(reportingId === rev.id ? null : rev.id);
                          setReason('');
                        }}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#5C6271] hover:bg-[#EFF2F9] hover:text-[#283987]"
                      >
                        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Report</span>
                      </button>
                    )}
                  </div>
                </div>

                {rev.comment ? (
                  <p className="mt-3 whitespace-pre-line text-sm text-[#1C1F29]">{rev.comment}</p>
                ) : null}

                {isOwner && reportingId === rev.id && (
                  <form
                    onSubmit={(e) => handleReportSubmit(e, rev.id)}
                    className="mt-4 space-y-2 rounded-lg border border-[#E3E8F0] bg-[#FDFDFD] p-3"
                  >
                    <label
                      htmlFor={`report-reason-${rev.id}`}
                      className="block text-xs font-medium text-[#1C1F29]"
                    >
                      Reason for reporting to admin
                    </label>
                    <textarea
                      id={`report-reason-${rev.id}`}
                      rows={2}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Describe why this review should be reviewed by an admin"
                      className="w-full rounded-lg border border-[#E3E8F0] bg-white px-3 py-2 text-sm text-[#1C1F29] focus:border-[#283987] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setReportingId(null)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" variant="primary" disabled={submitting}>
                        {submitting ? 'Submitting...' : 'Submit report'}
                      </Button>
                    </div>
                  </form>
                )}
              </article>
            ))}
          </div>

          {items.length > visibleCount && (
            <div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setVisibleCount((c) => c + 5)}
                className="border border-[#E3E8F0] bg-white text-[#283987] hover:bg-[#EFF2F9]"
              >
                Show more
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
