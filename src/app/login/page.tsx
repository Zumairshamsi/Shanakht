import AuthForm from "@/components/auth-form";
import { SetupNotice } from "@/components/setup-notice";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeNextPath } from "@/lib/supabase/url";

export const instant = false;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = (await searchParams) as Record<
    string,
    string | string[] | undefined
  >;
  const next = safeNextPath(first(params.next));
  const error = first(params.error);
  const configured = isSupabaseConfigured();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 text-sm text-neutral-500">
        Enroll trusted photos and voice samples so the detector can compare
        against the real you.
      </p>

      <div className="mt-8">
        {configured ? (
          <AuthForm next={next} initialError={error} />
        ) : (
          <SetupNotice title="Supabase is not configured">
            <p>
              Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
              <code>.env.local</code>, then restart the dev server.
            </p>
            <p>
              Run <code>supabase/schema.sql</code> in the Supabase SQL editor to
              create the tables, policies, and private storage bucket.
            </p>
          </SetupNotice>
        )}
      </div>
    </main>
  );
}
