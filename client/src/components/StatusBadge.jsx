const STATUS_STYLES = {
  Open: 'border-coral/60 bg-coral/20 text-navy',
  'In Progress': 'border-navy bg-navy text-cream',
  Resolved: 'border-emerald-500/50 bg-emerald-100 text-navy',
  Rejected: 'border-rose-400/60 bg-rose-100 text-navy',
};

const PRIORITY_STYLES = {
  High: 'border-coral/60 bg-coral/25 text-navy',
  Medium: 'border-navy/25 bg-navy/10 text-navy',
  Low: 'border-navy/15 bg-cream text-navy/80',
};

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'border-navy/20 bg-cream text-navy';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {status === 'Open' && <span className="h-1.5 w-1.5 rounded-full bg-coral" />}
      {status === 'In Progress' && (
        <span className="h-1.5 w-1.5 rounded-full bg-coral animate-pulse" />
      )}
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] || 'border-navy/20 bg-cream text-navy';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {priority}
    </span>
  );
}
