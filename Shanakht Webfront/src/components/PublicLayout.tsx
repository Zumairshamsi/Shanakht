import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Wordmark } from './Logo';

// The How it works page plus the landing page's own sections
const NAV = [
  { to: '/how-it-works', label: 'How it works' },
  { to: '/#inspects', label: 'What it inspects' },
  { to: '/#cases', label: 'Known cases' },
  { to: '/#privacy', label: 'Privacy' },
];

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { pathname, hash } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isHome = pathname === '/';

  useEffect(() => setMenuOpen(false), [pathname, hash]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Over the engraving the header fades from paper so links stay legible; solid paper once scrolled and on inner pages
  const solid = !isHome || scrolled || menuOpen;
  const isActive = (to: string) => (to.startsWith('/#') ? isHome && hash === to.slice(1) : pathname === to);

  return (
    <div className="min-h-screen flex flex-col bg-paper text-fg">
      <header
        className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-200 ease-[var(--ease)] ${
          solid ? 'bg-paper border-line' : 'bg-gradient-to-b bg-origin-border from-paper from-40% via-paper/80 to-transparent border-transparent'
        }`}
      >
        <div className="mx-auto max-w-[1216px] h-16 md:h-24 px-6 md:px-16 flex items-center gap-12">
          <Link to="/" aria-label="Shanakht home" className="rounded-md shrink-0">
            <Wordmark size="lg" />
          </Link>

          <nav className="hidden lg:flex items-center gap-9" aria-label="Primary">
            {NAV.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`text-[16px] text-accent-ink underline-offset-8 decoration-1 transition-colors hover:underline ${
                    active ? 'underline decoration-accent-ink/50' : 'decoration-accent-ink/30'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-5">
            {user ? (
              <Link to="/app" className="hidden sm:inline-flex btn btn-primary h-11 px-5 rounded-[22px] text-[15px]">
                Open workspace
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline text-[16px] text-accent-ink underline-offset-8 decoration-1 decoration-accent-ink/30 hover:underline"
                >
                  Sign in
                </Link>
                <Link to="/login?mode=register" className="hidden sm:inline-flex btn btn-primary h-11 px-5 rounded-[22px] text-[15px]">
                  Create account
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Menu"
              aria-expanded={menuOpen}
              className="lg:hidden w-10 h-10 -mr-2 rounded-[20px] inline-flex items-center justify-center text-accent-ink hover:bg-accent/10 transition-colors cursor-pointer"
            >
              {menuOpen ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-line px-6 md:px-16 pt-2 pb-6 flex flex-col">
            {NAV.map((item) => (
              <Link key={item.to} to={item.to} className="h-12 flex items-center text-[17px] text-accent-ink border-b border-line">
                {item.label}
              </Link>
            ))}
            {user ? (
              <Link to="/app" className="btn btn-lg btn-primary mt-6">
                Open workspace
              </Link>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:hidden">
                <Link to="/login" className="btn btn-lg btn-secondary">
                  Sign in
                </Link>
                <Link to="/login?mode=register" className="btn btn-lg btn-primary">
                  Create account
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main className={`flex-1 ${isHome ? '' : 'pt-16 md:pt-24'}`}>{children}</main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-[1216px] px-6 md:px-16 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6 text-[13px] text-fg-2">
          <div className="flex flex-col gap-2">
            <Wordmark />
            <p className="text-fg-3">Human or AI? Media verification for images, video and voice</p>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/how-it-works" className="hover:text-fg transition-colors">
              How it works
            </Link>
            <Link to="/login" className="hover:text-fg transition-colors">
              Sign in
            </Link>
            <span className="font-mono text-fg-3 tabular-nums">© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
