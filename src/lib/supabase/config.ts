export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

function clean(value: string | undefined | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^your[-_]/i.test(trimmed)) return null;
  if (trimmed.includes("your-project") || trimmed.includes("your_supabase")) return null;
  return trimmed;
}

/**
 * Resolve the public Supabase credentials. Returns null when the project has not
 * been configured yet (e.g. a fresh clone with an empty `.env.local`), so the UI
 * can show a friendly setup notice instead of crashing.
 */
export function getSupabaseConfig(): SupabaseConfig | null {
  const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey =
    clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ??
    clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  if (!url || !anonKey) return null;
  if (!/^https?:\/\/.+/i.test(url)) return null;

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function getServiceRoleKey(): string | null {
  return clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getSamplesBucket(): string {
  return clean(process.env.SUPABASE_SAMPLES_BUCKET) ?? "samples";
}
