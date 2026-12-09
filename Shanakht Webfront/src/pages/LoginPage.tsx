import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ShanakhtMark } from '../components/Logo';

export function LoginPage() {
  const {
    login,
    register,
    loginDemo,
    signInWithGoogle,
    isConfigured,
    demoAvailable,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const from = (location.state as { from?: string } | null)?.from ?? '/app';

  const [mode, setMode] = useState<'signin' | 'register'>(params.get('mode') === 'register' ? 'register' : 'signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(params.get('error'));
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: 'signin' | 'register') => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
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
      if (mode === 'signin') {
        await login(email.trim(), password);
        navigate(from, { replace: true });
      } else {
        const result = await register(fullName.trim(), email.trim(), password);
        if (result.needsConfirmation) {
          setNotice(`Check ${email.trim()} for a confirmation link, then sign in.`);
          setMode('signin');
        } else {
          navigate(from, { replace: true });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      // The browser redirects to Google; keep the spinner until it does.
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await loginDemo();
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed');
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
          <button
            type="button"
            onClick={() => void handleGoogle()}
            disabled={loading || !isConfigured}
            className="btn btn-secondary w-full gap-3"
            title={isConfigured ? undefined : 'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable Google sign-in'}
          >
            <GoogleMark />
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-[12px] text-fg-3">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>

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
            {notice && (
              <p role="status" className="text-[13px] text-ok">
                {notice}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary w-full mt-2">
              {loading ? <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          {demoAvailable && (
            <>
              <div className="flex items-center gap-3 text-[12px] text-fg-3">
                <span className="h-px flex-1 bg-line" />
                or
                <span className="h-px flex-1 bg-line" />
              </div>

              <button type="button" onClick={() => void handleDemo()} disabled={loading} className="btn btn-secondary w-full">
                Continue with demo account
              </button>
            </>
          )}
        </div>

        <p className="text-[13px] text-fg-3">
          {isConfigured ? 'Secured by Supabase' : 'Demo mode · accounts are stored in this browser only'} ·{' '}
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

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.07-1.57-.2-2.3H12v4.35h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.86c2.26-2.08 3.58-5.15 3.58-8.67Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.86-3c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}
