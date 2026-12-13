import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const ADMIN_NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Overview', end: true },
  { to: '/admin/issues', label: 'All Issues', end: false },
];

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-cream text-navy flex flex-col">
      <header className="bg-navy text-cream border-b-2 border-coral">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between py-3.5 gap-4">
            <div className="flex items-center gap-6">
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-cream transition-opacity hover:opacity-90"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-coral" />
                CampusFix
                <span className="rounded-md border border-coral/50 bg-coral/20 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-coral">
                  Admin
                </span>
              </Link>

              <nav aria-label="Admin navigation" className="hidden md:flex items-center gap-1.5">
                {ADMIN_NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-coral text-navy font-semibold shadow-xs'
                          : 'text-cream/85 hover:bg-navy-light hover:text-cream'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-3">
              {user && (
                <div className="hidden sm:flex items-center gap-2 rounded-lg border border-cream/15 bg-navy-light/70 px-3 py-1.5 text-xs">
                  <span className="font-semibold text-cream">{user.name}</span>
                  <span className="rounded bg-coral/20 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-coral">
                    {user.role}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-cream/25 bg-navy-light px-3.5 py-1.5 text-sm font-semibold text-cream transition-colors hover:border-coral hover:bg-coral hover:text-navy focus:outline-none focus:ring-2 focus:ring-coral/50"
              >
                Logout
              </button>
            </div>
          </div>

          <nav
            aria-label="Mobile admin navigation"
            className="flex md:hidden items-center gap-1.5 border-t border-cream/10 py-2.5 overflow-x-auto"
          >
            {ADMIN_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-coral text-navy font-semibold'
                      : 'text-cream/85 hover:bg-navy-light hover:text-cream'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="bg-navy text-cream/80 border-t border-navy-light">
        <div className="mx-auto max-w-6xl px-4 py-3.5 text-center text-xs sm:px-6">
          CampusFix Admin Console • Campus Issue Reporting System
        </div>
      </footer>
    </div>
  );
}
