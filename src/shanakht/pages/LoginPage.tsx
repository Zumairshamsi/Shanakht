import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ShanakhtMark } from '../components/Logo';
import { isSupabaseConfigured } from '@/lib/supabase/config';

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.07-1.57-.2-2.3H12v4.35h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.86c2.26-2.08 3.58-5.15 3.58-8.67Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.86-3c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09Z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z" />
    </svg>
  );
}

export function LoginPage() {
  const { login, register, loginWithGoogle, isAuthenticated, authReady } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const from = (location.state as { from?: string } | null)?.from ?? '/app';
  const configured = isSupabaseConfigured();

  const [mode, setMode] = useState<'signin' | 'register'>(params.get('mode') === 'register' ? 'register' : 'signin');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(params.get('error'));
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && isAuthenticated) navigate(from, { replace: true });
  }, [authReady, isAuthenticated, navigate, from]);

  const switchMode = (next: 'signin' | 'register') => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!password.trim()) {
      setError('Enter your password');
      return;
    }
    if (mode === 'signin') {
      if (!identifier.trim()) {
        setError('Enter your email or username');
        return;
      }
    } else {
      if (!fullName.trim()) { setError('Enter your full name'); return; }
      if (!username.trim()) { setError('Choose a username'); return; }
      if (!email.trim()) { setError('Enter your email'); return; }
    }
    setLoading(true);
    try {
      if (mode === 'signin') {
        await login(identifier.trim(), password);
        navigate(from, { replace: true });
      } else {
        await register(fullName.trim(), username.trim(), email.trim(), password);
        navigate(from, { replace: true });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign in failed';
      // Supabase returns this when email confirmation is required; show as notice.
      if (msg.toLowerCase().includes('check your email')) {
        setNotice(msg);
      } else {
        setError(msg);
      }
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

          <button type="button" onClick={handleGoogle} disabled={!configured || googleLoading || loading} className="btn btn-secondary w-full gap-3">
            {googleLoading ? <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> : <GoogleMark />}
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-[12px] text-fg-3">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {mode === 'register' && (
              <div className="flex flex-col gap-2">
                <label htmlFor="fullName" className="text-[13px] text-fg-2">Full name</label>
                <input id="fullName" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Amina Tariq" autoComplete="name" />
              </div>
            )}
            {mode === 'register' && (
              <div className="flex flex-col gap-2">
                <label htmlFor="username" className="text-[13px] text-fg-2">Username</label>
                <input id="username" className="input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="amina_t" autoComplete="username" autoCapitalize="none" spellCheck={false} />
              </div>
            )}
            {mode === 'signin' ? (
              <div className="flex flex-col gap-2">
                <label htmlFor="identifier" className="text-[13px] text-fg-2">Email or username</label>
                <input id="identifier" className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="name@org.com or username" autoComplete="username" autoCapitalize="none" spellCheck={false} />
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <label htmlFor="email" className="text-[13px] text-fg-2">Email</label>
                <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@organization.com" autoComplete="email" />
              </div>
            )}
            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-[13px] text-fg-2">Password</label>
              <input
                id="password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              />
            </div>

            {error && <p role="alert" className="text-[13px] text-bad">{error}</p>}
            {notice && <p role="status" className="text-[13px] text-fg-2">{notice}</p>}
            {!configured && <p className="text-[13px] text-fg-3">Supabase is not configured.</p>}

            <button type="submit" disabled={loading || googleLoading || !configured} className="btn btn-primary w-full mt-2">
              {loading ? <Loader2 size={16} strokeWidth={1.5} className="animate-spin" /> : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        </div>

        <p className="text-[13px] text-fg-3">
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
