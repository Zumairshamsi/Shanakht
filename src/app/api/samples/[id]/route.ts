import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/supabase/auth";
import { getSamplesBucket, isSupabaseConfigured } from "@/lib/supabase/config";

export const maxDuration = 30;

function fail(code: string, error: string, status: number) {
  return NextResponse.json({ error, code }, { status });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return fail("NOT_CONFIGURED", "Supabase is not configured on the server.", 503);
  }

  const { supabase, userId } = await getAuthContext();
  if (!supabase || !userId) {
    return fail("UNAUTHORIZED", "Sign in to manage samples.", 401);
  }

  const { id } = await context.params;

  const { data: row, error: readError } = await supabase
    .from("samples")
    .select("id, storage_path")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (readError) {
    return fail("DB_ERROR", readError.message, 500);
  }
  if (!row) {
    return fail("NOT_FOUND", "Sample not found.", 404);
  }

  const { error: deleteError } = await supabase
    .from("samples")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (deleteError) {
    return fail("DB_ERROR", deleteError.message, 500);
  }

  await supabase.storage
    .from(getSamplesBucket())
    .remove([row.storage_path as string]);

  return NextResponse.json({ ok: true, id });
}
