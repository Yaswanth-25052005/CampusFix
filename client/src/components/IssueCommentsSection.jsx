import { useCallback, useEffect, useState } from 'react';
import AlertBanner from './AlertBanner.jsx';
import commentService from '../services/commentService.js';
import { formatDate } from '../utils/issueConstants.js';

const MAX_COMMENT_LENGTH = 1000;

export default function IssueCommentsSection({ issueId, scope = 'student' }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [message, setMessage] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchComments = useCallback(
    async ({ signal, silent = false } = {}) => {
      if (!issueId) return;
      if (!silent) {
        setLoading(true);
      }
      setLoadError('');

      try {
        const data = await commentService.getComments(issueId, {
          scope,
          ...(signal && { signal }),
        });
        setComments(data.comments ?? []);
      } catch (err) {
        if (err?.isCanceled) return;
        setLoadError(err?.message || 'Unable to load activity comments.');
      } finally {
        if (!signal?.aborted && !silent) {
          setLoading(false);
        }
      }
    },
    [issueId, scope]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchComments({ signal: controller.signal });
    return () => controller.abort();
  }, [fetchComments]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setFieldError('');
    setSubmitError('');
    setSubmitSuccess('');

    const trimmed = message.trim();
    if (!trimmed) {
      setFieldError('Comment message cannot be empty.');
      return;
    }

    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setFieldError(`Comment message cannot exceed ${MAX_COMMENT_LENGTH} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      await commentService.addComment(issueId, trimmed, { scope });
      setMessage('');
      setSubmitSuccess('Comment added to activity timeline.');
      await fetchComments({ silent: true });
    } catch (err) {
      setSubmitError(err?.message || 'Unable to post comment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="activity-timeline-heading"
      className="rounded-2xl border border-navy/15 bg-cream-card p-6 shadow-md sm:p-8 space-y-6"
    >
      <div className="flex items-center justify-between gap-4 border-b border-navy/10 pb-4">
        <div>
          <h2 id="activity-timeline-heading" className="text-lg font-bold text-navy">
            Comments &amp; Activity Timeline
          </h2>
          <p className="text-xs text-navy/65">
            Updates and conversation between the reporter and campus administration
          </p>
        </div>
        {!loading && (
          <span className="rounded-full border border-navy/15 bg-cream px-3 py-1 text-xs font-semibold text-navy">
            {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
          </span>
        )}
      </div>

      {loadError ? (
        <div className="space-y-3">
          <AlertBanner message={loadError} />
          <button
            type="button"
            onClick={() => fetchComments()}
            className="rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-cream transition-colors hover:bg-navy-light"
          >
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center py-8" role="status">
          <div className="flex items-center gap-3 text-sm text-navy/70">
            <span className="h-4 w-4 rounded-full border-2 border-navy/20 border-t-coral animate-spin" />
            Loading activity timeline...
          </div>
        </div>
      ) : comments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-navy/20 bg-cream/60 px-5 py-7 text-center space-y-1">
          <p className="text-sm font-semibold text-navy">No comments yet</p>
          <p className="text-xs text-navy/70">
            Post a follow-up note or status update below to start the timeline.
          </p>
        </div>
      ) : (
        <ol className="relative space-y-4 border-l-2 border-navy/15 pl-5 ml-2">
          {comments.map((comment) => {
            const isAdminAuthor = comment.author?.role === 'admin';
            return (
              <li key={comment._id} className="relative">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-cream-card ${
                    isAdminAuthor ? 'bg-coral' : 'bg-navy'
                  }`}
                />
                <div className="rounded-xl border border-navy/12 bg-cream/70 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-navy">
                        {comment.author?.name || 'User'}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                          isAdminAuthor
                            ? 'border-coral/50 bg-coral/20 text-navy'
                            : 'border-navy/20 bg-cream text-navy/85'
                        }`}
                      >
                        {comment.author?.role || 'student'}
                      </span>
                    </div>
                    <time
                      dateTime={comment.createdAt}
                      className="text-xs font-medium text-navy/60"
                    >
                      {formatDate(comment.createdAt, { includeTime: true })}
                    </time>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-navy">
                    {comment.message}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <form onSubmit={handleSubmit} noValidate className="border-t border-navy/10 pt-5 space-y-4">
        {submitSuccess && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/40 border-l-4 border-l-emerald-600 bg-emerald-100/80 px-4 py-2.5 text-xs font-semibold text-navy"
          >
            {submitSuccess}
          </div>
        )}

        <AlertBanner message={submitError} />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor={`comment-message-${scope}`}
              className="block text-sm font-semibold text-navy"
            >
              Add a Comment
            </label>
            <span className="text-xs text-navy/60">
              {message.trim().length}/{MAX_COMMENT_LENGTH}
            </span>
          </div>
          <textarea
            id={`comment-message-${scope}`}
            rows={3}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (fieldError) setFieldError('');
              if (submitError) setSubmitError('');
              if (submitSuccess) setSubmitSuccess('');
            }}
            placeholder="Write a comment or update..."
            disabled={submitting}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={fieldError ? `comment-error-${scope}` : undefined}
            className={`w-full rounded-xl border bg-cream/60 px-3.5 py-2.5 text-sm text-navy placeholder-navy/45 transition-colors focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
              fieldError
                ? 'border-coral focus:border-coral focus:ring-coral/30'
                : 'border-navy/20 hover:border-navy/35 focus:border-navy focus:ring-coral/35'
            }`}
          />
          {fieldError && (
            <p id={`comment-error-${scope}`} className="text-xs font-medium text-red-700">
              {fieldError}
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-coral px-5 py-2.5 text-sm font-semibold text-navy shadow-xs transition-colors hover:bg-coral-hover focus:outline-none focus:ring-2 focus:ring-coral/45 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && (
              <span className="h-4 w-4 rounded-full border-2 border-navy/30 border-t-navy animate-spin" />
            )}
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </div>
      </form>
    </section>
  );
}
