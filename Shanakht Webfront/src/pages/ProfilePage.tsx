import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-9 h-5 rounded-full shrink-0 cursor-pointer transition-colors ${checked ? 'bg-accent-ink' : 'bg-fg/15'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-raised shadow-sm transition-transform duration-200 ease-[var(--ease)] ${
          checked ? 'translate-x-4' : ''
        }`}
      />
    </button>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="px-5 py-3 grid gap-2 sm:grid-cols-[160px_minmax(0,1fr)] sm:items-center border-b border-line last:border-0">
      <label htmlFor={id} className="text-[14px] text-fg-2">
        {label}
      </label>
      {children}
    </div>
  );
}

export function ProfilePage() {
  const { user, referenceImages, updateProfile, logout, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    role: '',
    organization: '',
    bio: '',
    strictThreshold: true,
    emailAlerts: true,
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setForm({
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      organization: user.organization,
      bio: user.bio,
      strictThreshold: user.strictThreshold,
      emailAlerts: user.emailAlerts,
    });
  }, [user]);

  if (!user) return null;

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await updateProfile({
        fullName: form.fullName.trim() || user.fullName,
        role: form.role.trim(),
        organization: form.organization.trim(),
        bio: form.bio.trim(),
        strictThreshold: form.strictThreshold,
        emailAlerts: form.emailAlerts,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.');
    }
  };

  const memberSince = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(user.createdAt));

  return (
    <div className="mx-auto max-w-[760px] px-6 md:px-8 py-8 flex flex-col gap-8">
      <header className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[36px] leading-[1.05]">Profile</h1>
          <p className="text-[14px] text-fg-2">Member since {memberSince}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            void logout();
            navigate('/login');
          }}
          className="btn btn-sm btn-ghost"
        >
          Sign out
        </button>
      </header>

      <form onSubmit={handleSave} className="flex flex-col gap-8">
        <section className="flex flex-col gap-3">
          <h2 className="text-[13px] text-fg-2 px-1">Personal information</h2>
          <div className="panel">
            <Field id="p-name" label="Full name">
              <input id="p-name" className="input" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} autoComplete="name" />
            </Field>
            <Field id="p-email" label="Email">
              <input
                id="p-email"
                type="email"
                className="input disabled:opacity-60"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                autoComplete="email"
                disabled={isConfigured}
                title={isConfigured ? 'Your sign-in provider manages this address.' : undefined}
              />
            </Field>
            <Field id="p-role" label="Role">
              <input id="p-role" className="input" value={form.role} onChange={(e) => set('role', e.target.value)} />
            </Field>
            <Field id="p-org" label="Organization">
              <input id="p-org" className="input" value={form.organization} onChange={(e) => set('organization', e.target.value)} />
            </Field>
            <div className="px-5 py-3 grid gap-2 sm:grid-cols-[160px_minmax(0,1fr)]">
              <label htmlFor="p-bio" className="text-[14px] text-fg-2 sm:pt-2">
                Bio
              </label>
              <textarea id="p-bio" rows={3} className="input" value={form.bio} onChange={(e) => set('bio', e.target.value)} />
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-[13px] text-fg-2 px-1">Verification</h2>
          <div className="panel">
            <div className="px-5 py-4 flex items-center justify-between gap-6 border-b border-line">
              <div className="flex flex-col gap-1">
                <p className="text-[14px] text-fg">Strict calibration</p>
                <p className="text-[13px] text-fg-2">Treat scores from 33% to 64% as inconclusive rather than authentic</p>
              </div>
              <Switch checked={form.strictThreshold} onChange={(v) => set('strictThreshold', v)} label="Strict calibration" />
            </div>
            <div className="px-5 py-4 flex items-center justify-between gap-6">
              <div className="flex flex-col gap-1">
                <p className="text-[14px] text-fg">High-risk alerts</p>
                <p className="text-[13px] text-fg-2">
                  Highlight files that diverge from your {referenceImages.length === 1 ? 'reference image' : `${referenceImages.length} reference images`}
                </p>
              </div>
              <Switch checked={form.emailAlerts} onChange={(v) => set('emailAlerts', v)} label="High-risk alerts" />
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          {error && (
            <span role="alert" className="text-[13px] text-bad mr-auto">
              {error}
            </span>
          )}
          {saved && (
            <span className="flex items-center gap-2 text-[13px] text-fg-2" role="status">
              <Check size={16} strokeWidth={1.5} />
              Saved
            </span>
          )}
          <button type="submit" className="btn btn-primary">
            Save changes
          </button>
        </div>
      </form>
    </div>
  );
}
