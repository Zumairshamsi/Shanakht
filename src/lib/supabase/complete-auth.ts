import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "./config";
import { getServerSupabase } from "./server";
import { requestOrigin, safeNextPath } from "./url";

export interface CompleteAuthParams {
  code?: string | null;
  tokenHash?: string | null;
  type?: string | null;
  next?: string | null;
}

/**
 * Shared auth redirect handler for OAuth (PKCE `code`) and email confirmation
 * (`token_hash` + `type`) flows. Writes the session cookies via the server
 * client, then redirects to the requested in-app path.
 */
export async function completeAuth(
  request: NextRequest,
  params: CompleteAuthParams,
): Promise<NextResponse> {
  const origin = requestOrigin(request);
  const next = safeNextPath(params.next);

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Supabase is not configured.")}`,
    );
  }

  const supabase = await getServerSupabase();
  if (!supabase) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Supabase is not configured.")}`,
    );
  }

  let message: string | null = null;

  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    message = error?.message ?? null;
  } else if (params.tokenHash && params.type) {
    const { error } = await supabase.auth.verifyOtp({
      type: params.type as EmailOtpType,
      token_hash: params.tokenHash,
    });
    message = error?.message ?? null;
  } else {
    message = "Missing authentication code.";
  }

  if (message) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(message)}`,
    );
  }

  return NextResponse.redirect(`${origin}${next}`);
}
