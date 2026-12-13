import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import issueService from '../services/issueService.js';
import {
  formatDate,
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from '../utils/issueConstants.js';

export default function MyIssuesPage() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const fetchIssues = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await issueService.getMyIssues(signal ? { signal } : {});
      setIssues(data.issues ?? []);
    } catch (err) {
      if (err?.isCanceled) return;
      setError(err?.message || 'Unable to load your issues.');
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

  const hasActiveFilters = Boolean(statusFilter || categoryFilter || priorityFilter);

  const filteredIssues = useMemo(
    () =>
      issues.filter((issue) => {
        if (statusFilter && issue.status !== statusFilter) return false;
        if (categoryFilter && issue.category !== categoryFilter) return false;
        if (priorityFilter && issue.priority !== priorityFilter) return false;
        return true;
      }),
    [issues, statusFilter, categoryFilter, priorityFilter]
  );

  const clearFilters = () => {
    setStatusFilter('');
    setCategoryFilter('');
    setPriorityFilter('');
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              My Issues
            </h1>
            <p className="text-sm text-navy/75">
              View, filter, and manage issues you have reported.
            </p>
          </div>
          <Link
            to="/issues/new"
            className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl bg-coral px-5 py-2.5 text-sm font-semibold text-navy shadow-sm transition-colors hover:bg-coral-hover focus:outline-none focus:ring-2 focus:ring-coral/45"
          >
            + Report New Issue
          </Link>
        </div>

        <section
          aria-label="Issue filters"
          className="rounded-2xl border border-navy/15 bg-cream-card p-4 shadow-xs sm:p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-4 items-end">
            <div className="space-y-1">
              <label htmlFor="filter-status" className="block text-xs font-semibold text-navy">
                Status
              </label>
              <select
                id="filter-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-xl border border-navy/20 bg-cream/60 px-3 py-2 text-sm text-navy focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-coral/35"
              >
                <option value="">All Statuses</option>
                {ISSUE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="filter-category" className="block text-xs font-semibold text-navy">
                Category
              </label>
              <select
                id="filter-category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full rounded-xl border border-navy/20 bg-cream/60 px-3 py-2 text-sm text-navy focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-coral/35"
              >
                <option value="">All Categories</option>
                {ISSUE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="filter-priority" className="block text-xs font-semibold text-navy">
                Priority
              </label>
              <select
                id="filter-priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full rounded-xl border border-navy/20 bg-cream/60 px-3 py-2 text-sm text-navy focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-coral/35"
              >
                <option value="">All Priorities</option>
                {ISSUE_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-3 lg:justify-end">
              <span className="text-xs font-medium text-navy/65">
                Showing {filteredIssues.length} of {issues.length}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-navy/20 bg-cream px-3 py-2 text-xs font-semibold text-navy transition-colors hover:bg-navy/5"
                >
                  Clear
                </button>
              )}
            </div>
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

        {loading ? (
          <div
            className="rounded-2xl border border-navy/15 bg-cream-card py-16 flex items-center justify-center"
            role="status"
          >
            <div className="flex items-center gap-3 text-sm text-navy/70">
              <span className="h-5 w-5 rounded-full border-2 border-navy/20 border-t-coral animate-spin" />
              Loading your issues...
            </div>
          </div>
        ) : issues.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-navy/25 bg-cream-card px-6 py-14 text-center space-y-3">
            <h2 className="text-lg font-bold text-navy">No issues found</h2>
            <p className="text-sm text-navy/70 max-w-md mx-auto">
              You haven&apos;t reported any campus issues yet. Create your first report
              and track its status here.
            </p>
            <div className="pt-2">
              <Link
                to="/issues/new"
                className="inline-flex items-center justify-center rounded-xl bg-coral px-5 py-2.5 text-sm font-semibold text-navy shadow-xs transition-colors hover:bg-coral-hover"
              >
                Report Your First Issue
              </Link>
            </div>
          </section>
        ) : filteredIssues.length === 0 ? (
          <section className="rounded-2xl border border-navy/15 bg-cream-card px-6 py-12 text-center space-y-3">
            <h2 className="text-base font-bold text-navy">
              No issues match the selected filters
            </h2>
            <p className="text-sm text-navy/70">
              Try adjusting or clearing your filter selection.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-cream transition-colors hover:bg-navy-light"
            >
              Reset Filters
            </button>
          </section>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-hidden rounded-2xl border border-navy/15 bg-cream-card shadow-md">
              <table className="w-full text-left border-collapse">
                <thead className="bg-navy text-cream text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Title</th>
                    <th className="px-5 py-3.5 font-semibold">Category</th>
                    <th className="px-5 py-3.5 font-semibold">Priority</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold">Created</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/10 text-sm">
                  {filteredIssues.map((issue) => (
                    <tr
                      key={issue._id}
                      className="transition-colors hover:bg-cream/70"
                    >
                      <td className="px-5 py-4 font-semibold text-navy max-w-xs truncate">
                        {issue.title}
                      </td>
                      <td className="px-5 py-4 text-navy/80">{issue.category}</td>
                      <td className="px-5 py-4">
                        <PriorityBadge priority={issue.priority} />
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={issue.status} />
                      </td>
                      <td className="px-5 py-4 text-navy/70 whitespace-nowrap">
                        {formatDate(issue.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <Link
                          to={`/issues/${issue._id}`}
                          className="inline-flex items-center rounded-lg bg-navy/10 px-3 py-1.5 text-xs font-semibold text-navy transition-colors hover:bg-coral"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile & tablet cards */}
            <div className="grid grid-cols-1 gap-4 md:hidden">
              {filteredIssues.map((issue) => (
                <article
                  key={issue._id}
                  className="rounded-2xl border border-navy/15 bg-cream-card p-5 shadow-xs space-y-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={issue.status} />
                      <PriorityBadge priority={issue.priority} />
                    </div>
                    <h2 className="text-base font-bold text-navy">{issue.title}</h2>
                    <p className="text-xs text-navy/65">
                      {issue.category} • {formatDate(issue.createdAt)}
                    </p>
                  </div>

                  <Link
                    to={`/issues/${issue._id}`}
                    className="inline-flex w-full items-center justify-center rounded-xl bg-navy px-4 py-2 text-xs font-semibold text-cream transition-colors hover:bg-navy-light"
                  >
                    View Details
                  </Link>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
