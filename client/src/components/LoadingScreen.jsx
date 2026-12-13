export default function LoadingScreen({ message = 'Restoring your session...' }) {
  return (
    <div
      className="min-h-screen bg-cream text-navy flex items-center justify-center px-6"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-navy/15 bg-cream-card px-8 py-7 text-center shadow-md">
        <div className="h-10 w-10 rounded-full border-4 border-navy/15 border-t-coral animate-spin" />
        <div className="space-y-1">
          <p className="text-base font-bold tracking-tight text-navy">CampusFix</p>
          <p className="text-sm text-navy/70">{message}</p>
        </div>
      </div>
    </div>
  );
}
