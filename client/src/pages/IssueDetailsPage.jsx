import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import IssueForm from '../components/IssueForm.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import IssueCommentsSection from '../components/IssueCommentsSection.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import issueService from '../services/issueService.js';
import { formatDate } from '../utils/issueConstants.js';

export default function IssueDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);
  const [editing, setEditing] = useState(false);
  const [feedback, setFeedback] = useState(() =>
    location.state?.justCreated ? 'Issue submitted successfully.' : ''
  );

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const fetchIssue = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      setErrorStatus(null);
      try {
        const data = await issueService.getIssueById(id, signal ? { signal } : {});
        setIssue(data.issue ?? null);
      } catch (err) {
        if (err?.isCanceled) return;
        setErrorStatus(err?.status ?? null);
        setError(err?.message || 'Unable to load issue details.');
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [id]
  );

  useEffect(() => {
    setEditing(false);
    setConfirmOpen(false);
    setDeleteError('');
    setFeedback(location.state?.justCreated ? 'Issue submitted successfully.' : '');
  }, [id, location.state?.justCreated]);

  useEffect(() => {
    const controller = new AbortController();
    fetchIssue(controller.signal);
    return () => controller.abort();
  }, [fetchIssue]);

  const handleUpdate = async (payload) => {
    const data = await issueService.updateIssue(id, payload);
    setIssue(data.issue);
    setEditing(false);
    setFeedback('Issue updated successfully.');
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await issueService.deleteIssue(id);
      navigate('/issues', { replace: true });
    } catch (err) {
      setDeleteError(err?.message || 'Unable to delete this issue.');
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const canModify = issue?.status === 'Open';

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/issues"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy underline decoration-coral decoration-2 underline-offset-4 hover:text-navy-light"
          >
            ← Back to My Issues
          </Link>
        </div>

        {loading ? (
          <div
            className="rounded-2xl border border-navy/15 bg-cream-card py-16 flex items-center justify-center"
            role="status"
          >
            <div className="flex items-center gap-3 text-sm text-navy/70">
              <span className="h-5 w-5 rounded-full border-2 border-navy/20 border-t-coral animate-spin" />
              Loading issue details...
            </div>
          </div>
        ) : error ? (
          <section className="rounded-2xl border border-navy/15 bg-cream-card p-6 shadow-md sm:p-8 space-y-4">
            <h1 className="text-xl font-bold text-navy">
              {errorStatus === 404
                ? 'Issue Not Found'
                : errorStatus === 400
                  ? 'Invalid Issue Reference'
                  : 'Unable to Load Issue'}
            </h1>
            <AlertBanner message={error} />
            <div className="flex flex-wrap gap-3 pt-1">
              {errorStatus !== 404 && errorStatus !== 400 && (
                <button
                  type="button"
                  onClick={() => fetchIssue()}
                  className="rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-cream transition-colors hover:bg-navy-light"
                >
                  Retry
                </button>
              )}
              <Link
                to="/issues"
                className="rounded-xl bg-coral px-4 py-2 text-sm font-semibold text-navy transition-colors hover:bg-coral-hover"
              >
                Return to My Issues
              </Link>
            </div>
          </section>
        ) : issue ? (
          <>
            {feedback && (
              <div
                role="status"
                className="rounded-xl border border-emerald-500/40 border-l-4 border-l-emerald-600 bg-emerald-100/80 px-4 py-3 text-sm font-medium text-navy"
              >
                {feedback}
              </div>
            )}

            <AlertBanner message={deleteError} />

            <section className="rounded-2xl border border-navy/15 bg-cream-card p-6 shadow-md sm:p-8 space-y-6">
              {editing ? (
                <div className="space-y-4">
                  <div className="border-b border-navy/10 pb-4">
                    <h1 className="text-xl font-bold text-navy sm:text-2xl">
                      Edit Issue
                    </h1>
                    <p className="text-xs text-navy/70 mt-1">
                      You can update title, description, category, and priority while the issue is Open.
                    </p>
                  </div>
                  <IssueForm
                    initialValues={{
                      title: issue.title,
                      description: issue.description,
                      category: issue.category,
                      priority: issue.priority,
                    }}
                    submitLabel="Save Changes"
                    submittingLabel="Saving Changes..."
                    onSubmit={handleUpdate}
                    onCancel={() => setEditing(false)}
                  />
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-4 border-b border-navy/10 pb-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={issue.status} />
                        <PriorityBadge priority={issue.priority} />
                        <span className="rounded-full border border-navy/15 bg-cream px-2.5 py-0.5 text-xs font-medium text-navy/80">
                          {issue.category}
                        </span>
                      </div>
                      <h1 className="text-2xl font-bold tracking-tight text-navy">
                        {issue.title}
                      </h1>
                    </div>

                    {canModify && (
                      <div className="flex items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setFeedback('');
                            setEditing(true);
                          }}
                          className="rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-cream transition-colors hover:bg-navy-light focus:outline-none focus:ring-2 focus:ring-navy/40"
                        >
                          Edit Issue
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmOpen(true)}
                          className="rounded-xl bg-coral px-4 py-2 text-sm font-semibold text-navy shadow-xs transition-colors hover:bg-coral-hover focus:outline-none focus:ring-2 focus:ring-coral/45"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-navy/60">
                      Description
                    </h2>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-navy">
                      {issue.description}
                    </p>
                  </div>

                  {issue.resolutionNotes && (
                    <div className="rounded-xl border border-navy/15 bg-cream/80 p-4 space-y-1.5">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-navy/65">
                        Resolution Notes
                      </h2>
                      <p className="whitespace-pre-wrap text-sm text-navy">
                        {issue.resolutionNotes}
                      </p>
                    </div>
                  )}

                  {!canModify && (
                    <div className="rounded-xl border border-navy/15 bg-cream/70 px-4 py-3 text-xs font-medium text-navy/75">
                      This issue is currently <span className="font-bold">{issue.status}</span> and can no longer be edited or deleted.
                    </div>
                  )}

                  <dl className="grid grid-cols-1 gap-4 border-t border-navy/10 pt-5 sm:grid-cols-3 text-sm">
                    <div className="rounded-xl border border-navy/10 bg-cream/60 p-3.5">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-navy/60">
                        Reported By
                      </dt>
                      <dd className="mt-1 font-semibold text-navy">
                        {issue.reportedBy?.name || 'You'}
                      </dd>
                    </div>

                    <div className="rounded-xl border border-navy/10 bg-cream/60 p-3.5">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-navy/60">
                        Created
                      </dt>
                      <dd className="mt-1 font-semibold text-navy">
                        {formatDate(issue.createdAt, { includeTime: true })}
                      </dd>
                    </div>

                    <div className="rounded-xl border border-navy/10 bg-cream/60 p-3.5">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-navy/60">
                        Last Updated
                      </dt>
                      <dd className="mt-1 font-semibold text-navy">
                        {formatDate(issue.updatedAt, { includeTime: true })}
                      </dd>
                    </div>
                  </dl>
                </>
              )}
            </section>

            <IssueCommentsSection issueId={issue._id} scope="student" />
          </>
        ) : null}
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete this issue?"
        message="This action permanently removes your Open issue report and cannot be undone."
        confirmLabel="Delete Issue"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </DashboardLayout>
  );
}
