import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import adminService from '../services/adminService.js';
import {
  formatDate,
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from '../utils/issueConstants.js';

const PAGE_LIMIT = 10;

export default function AdminIssuesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const statusFilter = searchParams.get('status') || '';
  const categoryFilter = searchParams.get('category') || '';
  const priorityFilter = searchParams.get('priority') || '';
  const rawPage = Number(searchParams.get('page'));
  const currentPage = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [issues, setIssues] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchIssues = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const data = await adminService.getAllIssues(
          {
            status: statusFilter,
            category: categoryFilter,
            priority: priorityFilter,
            page: currentPage,
            limit: PAGE_LIMIT,
          },
          signal ? { signal } : {}
        );
        setIssues(data.issues ?? []);
        setMeta({
          total: data.total ?? 0,
          page: data.page ?? currentPage,
          totalPages: data.totalPages ?? 0,
        });
      } catch (err) {
        if (err?.isCanceled) return;
        setError(err?.message || 'Unable to fetch campus issues.');
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [statusFilter, categoryFilter, priorityFilter, currentPage]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchIssues(controller.signal);
    return () => controller.abort();
  }, [fetchIssues]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const goToPage = (pageNum) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(pageNum));
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(statusFilter || categoryFilter || priorityFilter);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              All Campus Issues
            </h1>
            <p className="text-sm text-navy/75">
              Filter, paginate, and update status across all student reports.
            </p>
          </div>
          <Link
            to="/admin/dashboard"
            className="text-sm font-semibold text-navy underline decoration-coral decoration-2 underline-offset-4 hover:text-navy-light"
          >
            ← Back to Overview
          </Link>
        </div>

        <section
          aria-label="Admin issue filters"
          className="rounded-2xl border border-navy/15 bg-cream-card p-4 shadow-xs sm:p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-4 items-end">
            <div className="space-y-1">
              <label htmlFor="admin-filter-status" className="block text-xs font-semibold text-navy">
                Status
              </label>
              <select
                id="admin-filter-status"
                value={statusFilter}
                onChange={(e) => updateFilter('status', e.target.value)}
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
              <label htmlFor="admin-filter-category" className="block text-xs font-semibold text-navy">
                Category
              </label>
              <select
                id="admin-filter-category"
                value={categoryFilter}
                onChange={(e) => updateFilter('category', e.target.value)}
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
              <label htmlFor="admin-filter-priority" className="block text-xs font-semibold text-navy">
                Priority
              </label>
              <select
                id="admin-filter-priority"
                value={priorityFilter}
                onChange={(e) => updateFilter('priority', e.target.value)}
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
                {meta.total} matching {meta.total === 1 ? 'issue' : 'issues'}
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
              Loading campus issues...
            </div>
          </div>
        ) : issues.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-navy/25 bg-cream-card px-6 py-14 text-center space-y-3">
            <h2 className="text-lg font-bold text-navy">
              {hasActiveFilters
                ? 'No issues match the selected filters'
                : 'No issues have been submitted yet'}
            </h2>
            <p className="text-sm text-navy/70">
              {hasActiveFilters
                ? 'Adjust or reset your filters to view other complaints.'
                : 'Student complaints will appear here once submitted.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-cream transition-colors hover:bg-navy-light"
              >
                Reset Filters
              </button>
            )}
          </section>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block overflow-hidden rounded-2xl border border-navy/15 bg-cream-card shadow-md">
              <table className="w-full text-left border-collapse">
                <thead className="bg-navy text-cream text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Title</th>
                    <th className="px-5 py-3.5 font-semibold">Student</th>
                    <th className="px-5 py-3.5 font-semibold">Category</th>
                    <th className="px-5 py-3.5 font-semibold">Priority</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold">Submitted</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/10 text-sm">
                  {issues.map((issue) => (
                    <tr
                      key={issue._id}
                      className="transition-colors hover:bg-cream/70"
                    >
                      <td className="px-5 py-4 font-semibold text-navy max-w-xs truncate">
                        {issue.title}
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-navy">
                          {issue.reportedBy?.name || 'Unknown'}
                        </div>
                        <div className="text-xs text-navy/65">
                          {issue.reportedBy?.email || '—'}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-navy/80 whitespace-nowrap">
                        {issue.category}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <PriorityBadge priority={issue.priority} />
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <StatusBadge status={issue.status} />
                      </td>
                      <td className="px-5 py-4 text-navy/70 whitespace-nowrap">
                        {formatDate(issue.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <Link
                          to={`/admin/issues/${issue._id}`}
                          className="inline-flex items-center rounded-lg bg-coral px-3 py-1.5 text-xs font-semibold text-navy shadow-xs transition-colors hover:bg-coral-hover"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile & tablet cards */}
            <div className="grid grid-cols-1 gap-4 lg:hidden">
              {issues.map((issue) => (
                <article
                  key={issue._id}
                  className="rounded-2xl border border-navy/15 bg-cream-card p-5 shadow-xs space-y-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={issue.status} />
                      <PriorityBadge priority={issue.priority} />
                      <span className="text-xs font-medium text-navy/70">
                        {issue.category}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-navy">{issue.title}</h2>
                    <p className="text-xs text-navy/70">
                      Reported by <span className="font-semibold">{issue.reportedBy?.name || 'Unknown'}</span> ({issue.reportedBy?.email || '—'})
                    </p>
                    <p className="text-xs text-navy/60">
                      Submitted {formatDate(issue.createdAt)}
                    </p>
                  </div>

                  <Link
                    to={`/admin/issues/${issue._id}`}
                    className="inline-flex w-full items-center justify-center rounded-xl bg-coral px-4 py-2 text-xs font-semibold text-navy transition-colors hover:bg-coral-hover"
                  >
                    Manage Issue
                  </Link>
                </article>
              ))}
            </div>

            {meta.totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-navy/15 bg-cream-card px-5 py-3.5 shadow-xs"
              >
                <p className="text-xs font-medium text-navy/75">
                  Page <span className="font-bold text-navy">{meta.page}</span> of{' '}
                  <span className="font-bold text-navy">{meta.totalPages}</span> ({meta.total}{' '}
                  total)
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => goToPage(meta.page - 1)}
                    disabled={meta.page <= 1}
                    className="rounded-lg border border-navy/20 bg-cream px-3.5 py-1.5 text-xs font-semibold text-navy transition-colors hover:bg-navy/5 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => goToPage(meta.page + 1)}
                    disabled={meta.page >= meta.totalPages}
                    className="rounded-lg bg-navy px-3.5 py-1.5 text-xs font-semibold text-cream transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Next
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}
