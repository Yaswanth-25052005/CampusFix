import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import IssueCommentsSection from '../components/IssueCommentsSection.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import adminService from '../services/adminService.js';
import { formatDate, ISSUE_STATUSES } from '../utils/issueConstants.js';

export default function AdminIssueDetailsPage() {
  const { id } = useParams();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);

  const [status, setStatus] = useState('Open');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  const fetchIssue = useCallback(
    async (signal) => {
      setLoading(true);
      setLoadError('');
      setErrorStatus(null);
      try {
        const data = await adminService.getIssueById(id, signal ? { signal } : {});
        const fetched = data.issue ?? null;
        setIssue(fetched);
        if (fetched) {
          setStatus(fetched.status);
          setResolutionNotes(fetched.resolutionNotes ?? '');
        }
      } catch (err) {
        if (err?.isCanceled) return;
        setErrorStatus(err?.status ?? null);
        setLoadError(err?.message || 'Unable to load issue details.');
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [id]
  );

  useEffect(() => {
    setSaveError('');
    setSaveSuccess('');
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    fetchIssue(controller.signal);
    return () => controller.abort();
  }, [fetchIssue]);

  const handleStatusSubmit = async (event) => {
    event.preventDefault();
    setSaveError('');
    setSaveSuccess('');

    if (!ISSUE_STATUSES.includes(status)) {
      setSaveError('Please select a valid status.');
      return;
    }

    if (resolutionNotes.trim().length > 1000) {
      setSaveError('Resolution notes cannot exceed 1000 characters.');
      return;
    }

    setSaving(true);
    try {
      const data = await adminService.updateIssueStatus(id, {
        status,
        resolutionNotes: resolutionNotes.trim(),
      });
      setIssue(data.issue);
      setStatus(data.issue.status);
      setResolutionNotes(data.issue.resolutionNotes ?? '');
      setSaveSuccess('Issue status and resolution notes updated successfully.');
    } catch (err) {
      setSaveError(err?.message || 'Unable to update issue status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/admin/issues"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy underline decoration-coral decoration-2 underline-offset-4 hover:text-navy-light"
          >
            ← Back to All Issues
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
        ) : loadError ? (
          <section className="rounded-2xl border border-navy/15 bg-cream-card p-6 shadow-md sm:p-8 space-y-4">
            <h1 className="text-xl font-bold text-navy">
              {errorStatus === 404
                ? 'Issue Not Found'
                : errorStatus === 400
                  ? 'Invalid Issue ID'
                  : 'Unable to Load Issue'}
            </h1>
            <AlertBanner message={loadError} />
            <div className="flex flex-wrap gap-3">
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
                to="/admin/issues"
                className="rounded-xl bg-coral px-4 py-2 text-sm font-semibold text-navy transition-colors hover:bg-coral-hover"
              >
                Return to All Issues
              </Link>
            </div>
          </section>
        ) : issue ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              {/* Issue Details */}
              <section className="rounded-2xl border border-navy/15 bg-cream-card p-6 shadow-md sm:p-8 space-y-6">
              <div className="space-y-3 border-b border-navy/10 pb-5">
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

              <div className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-navy/60">
                  Description
                </h2>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-navy">
                  {issue.description}
                </p>
              </div>

              <div className="rounded-xl border border-navy/15 bg-cream/80 p-4 space-y-1.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-navy/65">
                  Current Resolution Notes
                </h2>
                <p className="whitespace-pre-wrap text-sm text-navy">
                  {issue.resolutionNotes
                    ? issue.resolutionNotes
                    : 'No resolution notes recorded yet.'}
                </p>
              </div>

              <dl className="grid grid-cols-1 gap-4 border-t border-navy/10 pt-5 sm:grid-cols-2 text-sm">
                <div className="rounded-xl border border-navy/10 bg-cream/60 p-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-navy/60">
                    Student Name
                  </dt>
                  <dd className="mt-1 font-semibold text-navy">
                    {issue.reportedBy?.name || 'Unknown'}
                  </dd>
                </div>

                <div className="rounded-xl border border-navy/10 bg-cream/60 p-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-navy/60">
                    Student Email
                  </dt>
                  <dd className="mt-1 font-semibold text-navy break-all">
                    {issue.reportedBy?.email || '—'}
                  </dd>
                </div>

                <div className="rounded-xl border border-navy/10 bg-cream/60 p-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-navy/60">
                    Submitted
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
              </section>

              <IssueCommentsSection issueId={issue._id} scope="admin" />
            </div>

            {/* Admin Status & Resolution Form */}
            <aside className="rounded-2xl border border-navy/15 bg-cream-card p-6 shadow-md h-fit space-y-5">
              <div className="border-b border-navy/10 pb-3">
                <h2 className="text-lg font-bold text-navy">Manage Status</h2>
                <p className="text-xs text-navy/65 mt-0.5">
                  Update workflow state and optional resolution notes.
                </p>
              </div>

              {saveSuccess && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-500/40 border-l-4 border-l-emerald-600 bg-emerald-100/80 px-4 py-3 text-xs font-semibold text-navy"
                >
                  {saveSuccess}
                </div>
              )}

              <AlertBanner message={saveError} />

              <form onSubmit={handleStatusSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="admin-status" className="block text-sm font-semibold text-navy">
                    Status
                  </label>
                  <select
                    id="admin-status"
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value);
                      if (saveError) setSaveError('');
                      if (saveSuccess) setSaveSuccess('');
                    }}
                    disabled={saving}
                    className="w-full rounded-xl border border-navy/20 bg-cream/60 px-3.5 py-2.5 text-sm text-navy transition-colors focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-coral/35 disabled:opacity-60"
                  >
                    {ISSUE_STATUSES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="admin-resolution-notes"
                      className="block text-sm font-semibold text-navy"
                    >
                      Resolution Notes
                    </label>
                    <span className="text-xs text-navy/60">
                      {resolutionNotes.trim().length}/1000
                    </span>
                  </div>
                  <textarea
                    id="admin-resolution-notes"
                    rows={5}
                    value={resolutionNotes}
                    onChange={(e) => {
                      setResolutionNotes(e.target.value);
                      if (saveError) setSaveError('');
                      if (saveSuccess) setSaveSuccess('');
                    }}
                    placeholder="Document technician assignment, fix summary, or rejection reason..."
                    disabled={saving}
                    className="w-full rounded-xl border border-navy/20 bg-cream/60 px-3.5 py-2.5 text-sm text-navy placeholder-navy/45 transition-colors focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-coral/35 disabled:opacity-60"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-coral px-4 py-2.5 text-sm font-semibold text-navy shadow-sm transition-colors hover:bg-coral-hover focus:outline-none focus:ring-2 focus:ring-coral/45 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <span className="h-4 w-4 rounded-full border-2 border-navy/30 border-t-navy animate-spin" />
                  )}
                  {saving ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </form>
            </aside>
          </div>
        ) : null}
      </div>
    </AdminLayout>
  );
}
