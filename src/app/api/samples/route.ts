import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/supabase/auth";
import { getSamplesBucket, isSupabaseConfigured } from "@/lib/supabase/config";
import { buildSampleVault } from "@/lib/supabase/samples";
import {
  extensionForMime,
  isAllowedMime,
  maxBytesFor,
  resolveSampleType,
} from "@/lib/supabase/media";
import type { SampleType } from "@/lib/types";

export const maxDuration = 30;

function fail(code: string, error: string, status: number) {
  return NextResponse.json({ error, code }, { status });
}

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return fail("NOT_CONFIGURED", "Supabase is not configured on the server.", 503);
  }

  const { supabase, userId } = await getAuthContext();
  if (!supabase || !userId) {
    return fail("UNAUTHORIZED", "Sign in to read your sample vault.", 401);
  }

  const rawType = request.nextUrl.searchParams.get("type");
  const type: SampleType | undefined =
    rawType === "image" || rawType === "audio" ? rawType : undefined;

  try {
    const vault = await buildSampleVault(supabase, userId, type);
    return NextResponse.json(vault);
  } catch {
    return fail("DB_ERROR", "Could not load your samples.", 500);
  }
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return fail("NOT_CONFIGURED", "Supabase is not configured on the server.", 503);
  }

  const { supabase, userId } = await getAuthContext();
  if (!supabase || !userId) {
    return fail("UNAUTHORIZED", "Sign in to enroll samples.", 401);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("BAD_INPUT", "Expected multipart/form-data.", 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return fail("BAD_INPUT", "Missing 'file' upload.", 400);
  }

  const type = resolveSampleType(form.get("type"));
  if (!type) {
    return fail("BAD_INPUT", "Field 'type' must be 'image' or 'audio'.", 400);
  }

  if (file.size === 0) {
    return fail("BAD_INPUT", "Uploaded file is empty.", 400);
  }
  if (file.size > maxBytesFor(type)) {
    return fail("FILE_TOO_LARGE", "File exceeds the allowed size.", 413);
  }
  if (!isAllowedMime(type, file.type)) {
    return fail(
      "UNSUPPORTED_FILE",
      type === "image"
        ? "Supported image types: JPEG, PNG, WebP."
        : "Supported audio types: MP3, WAV, M4A, AAC, OGG, WebM.",
      415,
    );
  }

  const bucket = getSamplesBucket();
  const extension = extensionForMime(file.type);
  const storagePath = `${userId}/${type}/${crypto.randomUUID()}.${extension}`;
  const angleRaw = String(form.get("angle") ?? "").trim().slice(0, 40);
  const durationRaw = Number(form.get("durationSec"));

  const buffer = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return fail("STORAGE_ERROR", uploadError.message, 502);
  }

  const { data: row, error: insertError } = await supabase
    .from("samples")
    .insert({
      user_id: userId,
      type,
      storage_path: storagePath,
      file_name: file.name ? file.name.slice(0, 200) : null,
      mime_type: file.type,
      size_bytes: file.size,
      angle: type === "image" && angleRaw ? angleRaw : null,
      duration_sec:
        type === "audio" && Number.isFinite(durationRaw) && durationRaw > 0
          ? Math.round(durationRaw)
          : null,
    })
    .select("*")
    .single();

  if (insertError || !row) {
    // Roll back the orphaned object so the bucket stays consistent.
    await supabase.storage.from(bucket).remove([storagePath]);
    return fail("DB_ERROR", insertError?.message ?? "Could not save the sample.", 500);
  }

  const { data: signed } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, 60 * 60);

  return NextResponse.json(
    { sample: { ...row, url: signed?.signedUrl ?? null } },
    { status: 201 },
  );
}
