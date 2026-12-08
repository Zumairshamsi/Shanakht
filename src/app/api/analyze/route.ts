import { NextResponse } from "next/server";
import { analyzeMedia } from "@/lib/analyze";
import { ModelError } from "@/lib/groq";
import { loadSampleVault } from "@/lib/samples";
import type { MediaType } from "@/lib/types";

export const maxDuration = 60;

const MAX_BYTES = 8 * 1024 * 1024;

function fail(code: string, error: string, status: number) {
  return NextResponse.json({ error, code }, { status });
}

function resolveType(raw: unknown, file: File): MediaType | null {
  const value = String(raw ?? "").toLowerCase();
  if (value === "image" || value === "audio" || value === "video") return value;
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("image/")) return "image";
  return null;
}

export async function POST(req: Request) {
  const started = Date.now();

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("BAD_INPUT", "Expected multipart/form-data.", 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return fail("BAD_INPUT", "Missing 'file' upload.", 400);
  }
  if (file.size === 0) {
    return fail("BAD_INPUT", "Uploaded file is empty.", 400);
  }
  if (file.size > MAX_BYTES) {
    return fail("BAD_INPUT", "File exceeds the 8MB limit.", 413);
  }

  const type = resolveType(form.get("type"), file);
  if (!type) {
    return fail("BAD_INPUT", "Unsupported file type. Upload an image or audio file.", 400);
  }
  if (type === "video") {
    return fail(
      "BAD_INPUT",
      "Video analysis is a bonus feature and is not enabled in this build. Upload an image or audio file.",
      400,
    );
  }

  const vault = await loadSampleVault(req);

  if (type === "image" && vault.images.length === 0) {
    return fail(
      "NOT_ENROLLED",
      "No enrolled reference samples found. Enroll your face samples first.",
      400,
    );
  }

  const buffer = await file.arrayBuffer();

  try {
    const result = await analyzeMedia({
      type,
      file,
      buffer,
      referenceImages: vault.images,
      referenceAudio: vault.audio,
    });

    return NextResponse.json({
      ...result,
      latencyMs: Date.now() - started,
    });
  } catch (err) {
    if (err instanceof ModelError) {
      const status =
        err.code === "RATE_LIMIT" ? 429 : err.code === "TIMEOUT" ? 504 : 502;
      return fail(err.code, err.message, status);
    }
    return fail("MODEL_ERROR", "Unexpected analysis failure.", 500);
  }
}
