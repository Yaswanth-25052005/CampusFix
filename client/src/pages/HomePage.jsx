import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingScreen from '../components/LoadingScreen.jsx';

export default function HomePage() {
  const { isAuthenticated, loading, user } = useAuth();
  const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/dashboard';

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen bg-cream text-navy flex flex-col">
      <header className="bg-navy text-cream border-b-2 border-coral">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-cream"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-coral" />
            CampusFix
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-2">
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="rounded-lg bg-coral px-3.5 py-1.5 text-sm font-semibold text-navy transition-colors hover:bg-coral-hover"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-cream/90 transition-colors hover:bg-navy-light hover:text-cream"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-coral px-3.5 py-1.5 text-sm font-semibold text-navy transition-colors hover:bg-coral-hover"
                >
                  Create Account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <section className="max-w-xl w-full rounded-2xl border border-navy/15 bg-cream-card p-8 shadow-lg text-center space-y-6 sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-coral/40 bg-coral/15 px-3.5 py-1 text-xs font-semibold text-navy">
            <span className="h-2 w-2 rounded-full bg-coral animate-pulse" />
            Campus Service Platform
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
              CampusFix
            </h1>
            <p className="text-navy/75 text-base leading-relaxed">
              Campus Issue Reporting System — report maintenance issues, track
              resolutions, and keep campus facilities running smoothly.
            </p>
          </div>

          {isAuthenticated ? (
            <div className="space-y-3 pt-2">
              <p className="text-sm text-navy/75">
                Signed in as{' '}
                <span className="font-semibold text-navy">{user?.name}</span>
              </p>
              <Link
                to={dashboardPath}
                className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl bg-coral px-6 py-2.5 text-sm font-semibold text-navy shadow-sm transition-colors hover:bg-coral-hover focus:outline-none focus:ring-2 focus:ring-coral/45"
              >
                Go to Dashboard
              </Link>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to="/login"
                className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl bg-coral px-6 py-2.5 text-sm font-semibold text-navy shadow-sm transition-colors hover:bg-coral-hover focus:outline-none focus:ring-2 focus:ring-coral/45"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl bg-navy px-6 py-2.5 text-sm font-semibold text-cream shadow-sm transition-colors hover:bg-navy-light focus:outline-none focus:ring-2 focus:ring-navy/40"
              >
                Create Account
              </Link>
            </div>
          )}

          <div className="pt-4 border-t border-navy/10 text-xs font-medium text-navy/60">
            CampusFix • Student &amp; Administration Issue Portal
          </div>
        </section>
      </main>

      <footer className="bg-navy text-cream/80 border-t border-navy-light">
        <div className="mx-auto max-w-5xl px-4 py-3.5 text-center text-xs sm:px-6">
          CampusFix • Campus Issue Reporting System
        </div>
      </footer>
    </div>
  );
}
