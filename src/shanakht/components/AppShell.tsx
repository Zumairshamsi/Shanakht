import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { CircleHelp, History, LogOut, Menu, ScanSearch, UserRound, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getScanHistory } from '../services/historyStorage';
import { Wordmark } from './Logo';

const rowBase = 'h-8 px-2 flex items-center gap-2.5 rounded-lg text-[14px] transition-colors';
const rowIdle = 'text-fg-2 hover:text-fg hover:bg-fg/5';
const rowActive = 'text-fg bg-fg/[0.07] shadow-[inset_0_0_0_1px_var(--line)]';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, referenceImages, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [historyCount, setHistoryCount] = useState(() => getScanHistory().length);

  useEffect(() => {
    const update = () => setHistoryCount(getScanHistory().length);
    window.addEventListener('shanakht-history-updated', update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener('shanakht-history-updated', update);
      window.removeEventListener('storage', update);
    };
  }, []);

  useEffect(() => setDrawerOpen(false), [pathname]);

  const initials = user
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '';

  const nav = [
    { to: '/app', label: 'Verify content', icon: ScanSearch, count: undefined as number | undefined },
    { to: '/history', label: 'History', icon: History, count: historyCount || undefined },
    { to: '/profile', label: 'Profile', icon: UserRound, count: undefined },
  ];

  const sidebar = (
    <div className="h-full flex flex-col">
      <div className="h-10 px-2 flex items-center justify-between">
        <Link to="/" className="rounded-md" aria-label="Shanakht home">
          <Wordmark />
        </Link>
        <button type="button" onClick={() => setDrawerOpen(false)} className="lg:hidden btn btn-ghost btn-icon" aria-label="Close menu">
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      <p className="mt-6 mb-2 px-2 text-[12px] text-fg-3">Workspace</p>
      <nav className="flex flex-col gap-0.5" aria-label="Workspace">
        {nav.map(({ to, label, icon: Icon, count }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `${rowBase} ${isActive ? rowActive : rowIdle}`}>
            <Icon size={16} strokeWidth={1.5} className="shrink-0" />
            <span>{label}</span>
            {count !== undefined && <span className="ml-auto font-mono text-[12px] text-fg-3 tabular-nums">{count}</span>}
          </NavLink>
        ))}
      </nav>

      <p className="mt-6 mb-2 px-2 text-[12px] text-fg-3">References</p>
      <div className="px-2 flex items-center gap-2">
        {referenceImages.length > 0 ? (
          <>
            <div className="flex -space-x-1.5">
              {referenceImages.slice(0, 4).map((r) => (
                <img key={r.id} src={r.dataUrl} alt="" className="w-6 h-6 rounded-md object-cover ring-2 ring-surface" />
              ))}
            </div>
            <span className="text-[13px] text-fg-2">
              {referenceImages.length} active
            </span>
          </>
        ) : (
          <span className="text-[13px] text-fg-3">None added yet</span>
        )}
      </div>

      <div className="mt-auto flex flex-col gap-0.5 pt-4">
        <Link to="/how-it-works" className={`${rowBase} ${rowIdle}`}>
          <CircleHelp size={16} strokeWidth={1.5} className="shrink-0" />
          <span>How it works</span>
        </Link>

        <div className="mt-3 pt-3 border-t border-line">
          {user ? (
            <div className="h-11 px-2 flex items-center gap-2.5">
              <Link to="/profile" className="flex items-center gap-2.5 min-w-0 flex-1 rounded-md">
                <span className="w-7 h-7 rounded-full bg-fg/10 text-fg text-[11px] font-medium flex items-center justify-center shrink-0">
                  {initials}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] text-fg truncate">{user.fullName}</span>
                  <span className="block text-[12px] text-fg-3 truncate">{user.role}</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/login');
                }}
                className="btn btn-ghost btn-icon"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={16} strokeWidth={1.5} />
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn btn-secondary btn-sm w-full">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas text-fg">
      <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen p-3 bg-surface border-r border-line">{sidebar}</aside>

      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="relative w-[272px] max-w-[85vw] h-full p-3 bg-surface border-r border-line">{sidebar}</aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden h-12 px-4 flex items-center justify-between border-b border-line bg-surface">
          <button type="button" onClick={() => setDrawerOpen(true)} className="btn btn-ghost btn-icon" aria-label="Open menu">
            <Menu size={16} strokeWidth={1.5} />
          </button>
          <Wordmark />
          <span className="w-8" />
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
