import { Link, NavLink } from 'react-router-dom';

export default function AuthLayout({
  title,
  subtitle,
  footerText,
  footerLinkText,
  footerTo,
  children,
}) {
  return (
    <div className="min-h-screen bg-cream text-navy flex flex-col">
      <header className="bg-navy text-cream border-b-2 border-coral">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-cream transition-opacity hover:opacity-90"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-coral" />
            CampusFix
          </Link>

          <nav aria-label="Authentication navigation" className="flex items-center gap-2">
            <NavLink
              to="/login"
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-coral text-navy font-semibold'
                    : 'text-cream/85 hover:bg-navy-light hover:text-cream'
                }`
              }
            >
              Sign In
            </NavLink>
            <NavLink
              to="/register"
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-coral text-navy font-semibold'
                    : 'text-cream/85 hover:bg-navy-light hover:text-cream'
                }`
              }
            >
              Register
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-navy/15 bg-cream-card px-3.5 py-1 text-xs font-semibold tracking-wide text-navy shadow-xs">
              <span className="h-2 w-2 rounded-full bg-coral" />
              Campus Service Portal
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              {title}
            </h1>
            <p className="text-sm text-navy/75">{subtitle}</p>
          </div>

          <section className="rounded-2xl border border-navy/15 bg-cream-card p-6 shadow-lg sm:p-8">
            {children}
          </section>

          <p className="text-center text-sm text-navy/75">
            {footerText}{' '}
            <Link
              to={footerTo}
              className="font-semibold text-navy underline decoration-coral decoration-2 underline-offset-4 transition-colors hover:text-navy-light"
            >
              {footerLinkText}
            </Link>
          </p>
        </div>
      </main>

      <footer className="bg-navy text-cream/80 border-t border-navy-light">
        <div className="mx-auto max-w-5xl px-4 py-3.5 text-center text-xs sm:px-6">
          CampusFix • Campus Issue Reporting System
        </div>
      </footer>
    </div>
  );
}
