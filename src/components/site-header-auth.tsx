"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export function SiteHeaderAuth() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(!configured);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!configured) return;
    const supabase = getBrowserSupabase();
    if (!supabase) return;

    let active = true;
    void supabase.auth.getClaims().then(({ data }) => {
      if (!active) return;
      const claimEmail = data?.claims?.email;
      setEmail(typeof claimEmail === "string" ? claimEmail : null);
      setReady(true);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setEmail(session?.user?.email ?? null);
        setReady(true);
      },
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [configured]);

  async function handleSignOut() {
    setBusy(true);
    const supabase = getBrowserSupabase();
    if (supabase) await supabase.auth.signOut();
    setEmail(null);
    setBusy(false);
    router.refresh();
    router.push("/");
  }

  if (!configured) {
    return <span className="text-xs text-amber-600">Supabase not configured</span>;
  }

  if (!ready) {
    return (
      <span className="inline-block h-7 w-20 animate-pulse rounded-full bg-black/5 dark:bg-white/10" />
    );
  }

  if (!email) {
    return (
      <Link
        href="/login"
        className="rounded-full bg-foreground px-4 py-1.5 text-background transition-opacity hover:opacity-90"
      >
        Sign in
      </Link>
    );
  }

  return (
    <span className="flex items-center gap-3">
      <span className="hidden max-w-[14rem] truncate text-neutral-500 sm:inline">
        {email}
      </span>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={busy}
        className="rounded-full border border-black/15 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-black/5 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/10"
      >
        {busy ? "Signing out…" : "Sign out"}
      </button>
    </span>
  );
}
