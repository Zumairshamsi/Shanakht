import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ShanakhtMark } from '../components/Logo';

export function LoginPage() {
  const { login, register, loginDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const from = (location.state as { from?: string } | null)?.from ?? '/app';

  const [mode, setMode] = useState<'signin' | 'register'>(params.get('mode') === 'register' ? 'register' : 'signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchMode = (next: 'signin' | 'register') => {
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError('Enter your email and password');
      return;
    }
    if (mode === 'register' && !fullName.trim()) {
      setError('Enter your full name');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'signin') await login(email.trim(), password);
      else await register(fullName.trim(), email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1216px] min-h-[calc(100svh-96px)] px-6 md:px-16 py-12 grid gap-12 md:grid-cols-[minmax(0,400px)_minmax(0,1fr)] items-center">
      <div className="w-full max-w-[400px] mx-auto md:mx-0 flex flex-col gap-8">
        <div className="flex flex-col items-start gap-4">
          <span className="w-12 h-12 rounded-full bg-surface border border-line flex items-center justify-center text-accent-ink">
            <ShanakhtMark size={22} />
          </span>
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-[44px] leading-[1.0] text-accent-ink">
              {mode === 'signin' ? 'Sign in to Shanakht' : 'Create your account'}
            </h1>
            <p className="text-[15px] text-fg-2">Keep your references, checks and profile in one place</p>
          </div>
        </div>

        <div className="panel p-6 flex flex-col gap-6">
          <div className="segmented w-full" role="group" aria-label="Account mode">
            <button type="button" className="flex-1" aria-pressed={mode === 'signin'} onClick={() => switchMode('signin')}>
              Sign in
            </button>
            <button type="button" className="flex-1" aria-pressed={mode === 'register'} onClick={() => switchMode('register')}>
              Create account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {mode === 'register' && (
              <div className="flex flex-col gap-2">
                <label htmlFor="fullName" className="text-[13px] text-fg-2">
                  Full name
                </label>
                <input id="fullName" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Amina Tariq" autoComplete="name" />
              </div>
            )}
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-[13px] text-fg-2">
                Email
              </label>
              <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@organization.com" autoComplete="email" />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-[13px] text-fg-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              />
            </div>

            {error && (
              <p role="alert" className="text-[13px] text-bad">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary w-full mt-2">
              {loading ? <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <div className="flex items-center gap-3 text-[12px] text-fg-3">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>

          <button
            type="button"
            onClick={() => {
              loginDemo();
              navigate(from, { replace: true });
            }}
            className="btn btn-secondary w-full"
          >
            Continue with demo account
          </button>
        </div>

        <p className="text-[13px] text-fg-3">
          Accounts are stored in this browser only ·{' '}
          <Link to="/how-it-works" className="text-fg-2 hover:text-fg underline underline-offset-4 decoration-line-strong">
            How it works
          </Link>
        </p>
      </div>

      <figure className="hidden md:block relative h-full min-h-[600px] rounded-[20px] overflow-hidden border border-line bg-paper">
        <img
          src="/images/hero-mirror.webp"
          alt="Engraving of a woman at a mirror whose reflection is subtly different from her"
          className="absolute inset-0 w-full h-full object-cover object-[72%_45%]"
        />
      </figure>
    </div>
  );
}
