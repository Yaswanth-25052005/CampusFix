import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AdminLayout from '../layouts/AdminLayout.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import adminService from '../services/adminService.js';
import { formatDate } from '../utils/issueConstants.js';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
  });
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    const config = signal ? { signal } : {};

    try {
      const [allRes, openRes, inProgressRes, resolvedRes, rejectedRes] =
        await Promise.all([
          adminService.getAllIssues({ page: 1, limit: 5 }, config),
          adminService.getAllIssues({ status: 'Open', limit: 1 }, config),
          adminService.getAllIssues({ status: 'In Progress', limit: 1 }, config),
          adminService.getAllIssues({ status: 'Resolved', limit: 1 }, config),
          adminService.getAllIssues({ status: 'Rejected', limit: 1 }, config),
        ]);

      setRecentIssues(allRes.issues ?? []);
      setStats({
        total: allRes.total ?? 0,
        open: openRes.total ?? 0,
        inProgress: inProgressRes.total ?? 0,
        resolved: resolvedRes.total ?? 0,
        rejected: rejectedRes.total ?? 0,
      });
    } catch (err) {
      if (err?.isCanceled) return;
      setError(err?.message || 'Unable to load admin dashboard statistics.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchDashboardData(controller.signal);
    return () => controller.abort();
  }, [fetchDashboardData]);

  const statCards = [
    { label: 'Total Issues', value: stats.total, accent: 'border-t-navy' },
    { label: 'Open', value: stats.open, accent: 'border-t-coral' },
    { label: 'In Progress', value: stats.inProgress, accent: 'border-t-navy-light' },
    { label: 'Resolved', value: stats.resolved, accent: 'border-t-emerald-600' },
    { label: 'Rejected', value: stats.rejected, accent: 'border-t-rose-500' },
  ];

  return (
    <AdminLayout>
      <div className="space-y-8">
        <section className="rounded-2xl border border-navy/15 bg-cream-card p-6 shadow-md sm:p-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-navy/60">
              Administration Console
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Welcome, {user?.name || 'Administrator'}
            </h1>
            <p className="text-sm text-navy/75">
              Monitor campus complaints, prioritize open tickets, and record resolutions.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/admin/issues?status=Open"
              className="inline-flex items-center justify-center rounded-xl bg-coral px-5 py-2.5 text-sm font-semibold text-navy shadow-sm transition-colors hover:bg-coral-hover focus:outline-none focus:ring-2 focus:ring-coral/45"
            >
              Review Open Issues
            </Link>
            <Link
              to="/admin/issues"
              className="inline-flex items-center justify-center rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-cream shadow-sm transition-colors hover:bg-navy-light focus:outline-none focus:ring-2 focus:ring-navy/40"
            >
              All Issues
            </Link>
          </div>
        </section>

        {error && (
          <div className="space-y-3">
            <AlertBanner message={error} />
            <button
              type="button"
              onClick={() => fetchDashboardData()}
              className="rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-cream transition-colors hover:bg-navy-light"
            >
              Retry
            </button>
          </div>
        )}

        <section
          aria-label="Campus issue statistics"
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
        >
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
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-navy/10 pb-4">
            <div>
              <h2 className="text-lg font-bold text-navy">Recent Complaints</h2>
              <p className="text-xs text-navy/65">
                Latest student submissions across all categories
              </p>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <Link
                to="/admin/issues?status=In+Progress"
                className="font-semibold text-navy/80 hover:text-navy underline decoration-navy/30 underline-offset-4"
              >
                In Progress Queue
              </Link>
              <Link
                to="/admin/issues"
                className="font-semibold text-navy underline decoration-coral decoration-2 underline-offset-4 hover:text-navy-light"
              >
                View all issues
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12" role="status">
              <div className="flex items-center gap-3 text-sm text-navy/70">
                <span className="h-5 w-5 rounded-full border-2 border-navy/20 border-t-coral animate-spin" />
                Loading campus complaints...
              </div>
            </div>
          ) : recentIssues.length === 0 ? (
            <div className="rounded-xl border border-dashed border-navy/20 bg-cream/60 px-6 py-10 text-center space-y-2">
              <p className="text-base font-semibold text-navy">
                No complaints submitted yet
              </p>
              <p className="text-sm text-navy/70">
                Student issue reports will appear here as soon as they are submitted.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-navy/10">
              {recentIssues.map((issue) => (
                <li key={issue._id} className="py-4 first:pt-1 last:pb-1">
                  <Link
                    to={`/admin/issues/${issue._id}`}
                    className="group flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl p-2 -mx-2 transition-colors hover:bg-cream/80"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-semibold text-navy group-hover:underline decoration-coral underline-offset-4 truncate">
                        {issue.title}
                      </p>
                      <p className="text-xs text-navy/65">
                        {issue.category} • Reported by{' '}
                        <span className="font-medium text-navy/85">
                          {issue.reportedBy?.name || 'Student'}
                        </span>{' '}
                        • {formatDate(issue.createdAt)}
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
    </AdminLayout>
  );
}
