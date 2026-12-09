import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

function readEnv(value: string | undefined): string {
  return (value ?? '').trim();
}

function looksConfigured(value: string): boolean {
  if (!value) return false;
  if (/^your[-_]/i.test(value)) return false;
  if (value.includes('your-project') || value.includes('your_supabase')) return false;
  return true;
}

const url = readEnv(import.meta.env.VITE_SUPABASE_URL);
const anonKey =
  readEnv(import.meta.env.VITE_SUPABASE_ANON_KEY) ||
  readEnv(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);

/**
 * True when the Vite build has public Supabase credentials. When false the app
 * falls back to its local demo mode so the marketing site still works.
 */
export function isSupabaseConfigured(): boolean {
  return looksConfigured(url) && looksConfigured(anonKey) && /^https?:\/\/.+/i.test(url);
}

export const demoCredentials = {
  email: readEnv(import.meta.env.VITE_DEMO_EMAIL),
  password: readEnv(import.meta.env.VITE_DEMO_PASSWORD),
};

export function isDemoLoginAvailable(): boolean {
  return !isSupabaseConfigured() || Boolean(demoCredentials.email && demoCredentials.password);
}

let cached: SupabaseClient | null = null;

/**
 * Cookie-backed Supabase client. The same auth cookies are read by the Next.js
 * API routes (`/api/*`, `/auth/*`) on the same origin, so a session created
 * here is visible to the server without any extra token plumbing.
 */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  cached ??= createBrowserClient(url, anonKey);
  return cached;
}
