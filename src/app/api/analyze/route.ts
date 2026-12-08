import { NextResponse } from "next/server";
import { compareIdentity } from "@/lib/identity";
import { ModelError } from "@/lib/groq";
import { loadStubReferences } from "@/lib/samples";
import type { AnalyzeResponse, MediaType } from "@/lib/types";

export const maxDuration = 60;

const MAX_BYTES = 8 * 1024 * 1024;

function fail(code: string, error: string, status: number) {
  return NextResponse.json({ error, code }, { status });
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
    return fail("BAD_INPUT", "File exceeds 8MB limit.", 413);
  }

  const type = (String(form.get("type") ?? "") ||
    (file.type.startsWith("audio/")
      ? "audio"
      : file.type.startsWith("video/")
        ? "video"
        : "image")) as MediaType;

  if (type !== "image") {
    return fail(
      "BAD_INPUT",
      `'${type}' analysis is a bonus and not enabled yet. Upload an image.`,
      400,
    );
  }

  const references = await loadStubReferences();
  if (references.length === 0) {
    return fail(
      "NOT_ENROLLED",
      "No enrolled reference samples found. Enroll your samples first.",
      400,
    );
  }

  const suspect = `data:${file.type || "image/jpeg"};base64,${Buffer.from(
    await file.arrayBuffer(),
  ).toString("base64")}`;

  try {
    const result = await compareIdentity(
      suspect,
      references.map((r) => r.dataUrl),
    );

    const body: AnalyzeResponse = {
      type,
      verdict: result.verdict,
      confidence: result.confidence,
      identity: result.identity,
      evidence: result.evidence,
      latencyMs: Date.now() - started,
    };
    return NextResponse.json(body);
  } catch (err) {
    if (err instanceof ModelError) {
      const status =
        err.code === "RATE_LIMIT" ? 429 : err.code === "TIMEOUT" ? 504 : 502;
      return fail(err.code, err.message, status);
    }
    return fail("MODEL_ERROR", "Unexpected analysis failure.", 500);
  }
}
