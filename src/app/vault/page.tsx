import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/setup-notice";
import { VaultManager } from "@/components/vault-manager";
import { getAuthContext } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const instant = false;

export default async function VaultPage() {
  if (!isSupabaseConfigured()) {
    return (
      <main className="mx-auto w-full max-w-md flex-1 px-6 py-16">
        <h1 className="text-2xl font-semibold tracking-tight">Sample vault</h1>
        <div className="mt-8">
          <SetupNotice title="Supabase is not configured">
            <p>
              Configure <code>.env.local</code> and run{" "}
              <code>supabase/schema.sql</code> to enable enrollment.
            </p>
          </SetupNotice>
        </div>
      </main>
    );
  }

  const { userId, email } = await getAuthContext();
  if (!userId) redirect("/login?next=/vault");

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Sample vault</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {email ?? "Signed in"} — enroll a few clear photos and a short voice
            clip. Analysis compares media against these references.
          </p>
        </div>
      </div>

      <div className="mt-8">
        <VaultManager />
      </div>
    </main>
  );
}
