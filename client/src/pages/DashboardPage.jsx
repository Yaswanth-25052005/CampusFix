import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import issueService from '../services/issueService.js';
import { formatDate } from '../utils/issueConstants.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchIssues = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await issueService.getMyIssues(signal ? { signal } : {});
      setIssues(data.issues ?? []);
    } catch (err) {
      if (err?.isCanceled) return;
      setError(err?.message || 'Unable to load your dashboard issues.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchIssues(controller.signal);
    return () => controller.abort();
  }, [fetchIssues]);

  const stats = useMemo(() => {
    const counts = {
      total: issues.length,
      open: 0,
      inProgress: 0,
      resolved: 0,
    };

    for (const issue of issues) {
      if (issue.status === 'Open') counts.open += 1;
      else if (issue.status === 'In Progress') counts.inProgress += 1;
      else if (issue.status === 'Resolved') counts.resolved += 1;
    }

    return counts;
  }, [issues]);

  const recentIssues = useMemo(() => issues.slice(0, 5), [issues]);

  const statCards = [
    { label: 'Total Reported', value: stats.total, accent: 'border-t-navy' },
    { label: 'Open', value: stats.open, accent: 'border-t-coral' },
    { label: 'In Progress', value: stats.inProgress, accent: 'border-t-navy-light' },
    { label: 'Resolved', value: stats.resolved, accent: 'border-t-emerald-600' },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <section className="rounded-2xl border border-navy/15 bg-cream-card p-6 shadow-md sm:p-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-navy/60">
              Student Portal
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Welcome back, {user?.name || 'Student'}
            </h1>
            <p className="text-sm text-navy/75">
              Track your campus maintenance reports or submit a new issue for resolution.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              to="/issues/new"
              className="inline-flex items-center justify-center rounded-xl bg-coral px-5 py-2.5 text-sm font-semibold text-navy shadow-sm transition-colors hover:bg-coral-hover focus:outline-none focus:ring-2 focus:ring-coral/45"
            >
              + Report New Issue
            </Link>
            <Link
              to="/issues"
              className="inline-flex items-center justify-center rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-cream shadow-sm transition-colors hover:bg-navy-light focus:outline-none focus:ring-2 focus:ring-navy/40"
            >
              View All Issues
            </Link>
          </div>
        </section>

        {error && (
          <div className="space-y-3">
            <AlertBanner message={error} />
            <button
              type="button"
              onClick={() => fetchIssues()}
              className="rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-cream transition-colors hover:bg-navy-light"
            >
              Retry
            </button>
          </div>
        )}

        <section aria-label="Issue statistics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className={`rounded-2xl border border-navy/15 border-t-4 ${card.accent} bg-cream-card p-5 shadow-xs`}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-navy/60">
                {card.label}
              </p>
              <p className="mt-2 text-3xl font-bold text-navy">
                {loading ? '—' : card.value}
              </p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-navy/15 bg-cream-card p-6 shadow-md space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-navy/10 pb-4">
            <div>
              <h2 className="text-lg font-bold text-navy">Recent Issues</h2>
              <p className="text-xs text-navy/65">
                Your latest campus issue submissions
              </p>
            </div>
            <Link
              to="/issues"
              className="text-sm font-semibold text-navy underline decoration-coral decoration-2 underline-offset-4 hover:text-navy-light"
            >
              View all
            </Link>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12" role="status">
              <div className="flex items-center gap-3 text-sm text-navy/70">
                <span className="h-5 w-5 rounded-full border-2 border-navy/20 border-t-coral animate-spin" />
                Loading your issues...
              </div>
            </div>
          ) : recentIssues.length === 0 ? (
            <div className="rounded-xl border border-dashed border-navy/20 bg-cream/60 px-6 py-10 text-center space-y-3">
              <p className="text-base font-semibold text-navy">
                No issues reported yet
              </p>
              <p className="text-sm text-navy/70 max-w-md mx-auto">
                Spotted a broken fixture, Wi-Fi outage, or cleanliness concern?
                Submit your first report to get started.
              </p>
              <div className="pt-1">
                <Link
                  to="/issues/new"
                  className="inline-flex items-center justify-center rounded-xl bg-coral px-5 py-2.5 text-sm font-semibold text-navy shadow-xs transition-colors hover:bg-coral-hover"
                >
                  Report an Issue
                </Link>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-navy/10">
              {recentIssues.map((issue) => (
                <li key={issue._id} className="py-4 first:pt-1 last:pb-1">
                  <Link
                    to={`/issues/${issue._id}`}
                    className="group flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl p-2 -mx-2 transition-colors hover:bg-cream/80"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-semibold text-navy group-hover:underline decoration-coral underline-offset-4 truncate">
                        {issue.title}
                      </p>
                      <p className="text-xs text-navy/65">
                        {issue.category} • Reported {formatDate(issue.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <PriorityBadge priority={issue.priority} />
                      <StatusBadge status={issue.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
