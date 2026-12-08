"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

let cached: SupabaseClient | null = null;

/** Cookie-backed Supabase client for Client Components. */
export function getBrowserSupabase(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;
  cached ??= createBrowserClient(config.url, config.anonKey);
  return cached;
}
