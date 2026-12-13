export default function AlertBanner({ message }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="rounded-xl border border-coral/50 border-l-4 border-l-coral bg-coral/15 px-4 py-3 text-sm font-medium text-navy"
    >
      {message}
    </div>
  );
}
