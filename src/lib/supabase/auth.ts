import { getServerSupabase } from "./server";

export interface AuthContext {
  supabase: Awaited<ReturnType<typeof getServerSupabase>>;
  userId: string | null;
  email: string | null;
}

/**
 * Verified identity for Server Components / Route Handlers. Uses `getClaims()`
 * which validates the JWT signature — never trust a raw session cookie.
 */
export async function getAuthContext(): Promise<AuthContext> {
  const supabase = await getServerSupabase();
  if (!supabase) {
    return { supabase: null, userId: null, email: null };
  }

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  return {
    supabase,
    userId: claims?.sub ?? null,
    email: typeof claims?.email === "string" ? claims.email : null,
  };
}
