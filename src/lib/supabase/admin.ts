import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServiceRoleKey, getSupabaseConfig } from "./config";

/**
 * Server-only client that bypasses Row Level Security. Never import this from a
 * Client Component or expose the service-role key to the browser.
 */
export function getAdminSupabase(): SupabaseClient | null {
  const config = getSupabaseConfig();
  const serviceRoleKey = getServiceRoleKey();
  if (!config || !serviceRoleKey) return null;

  return createClient(config.url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
