import { promises as fs } from "fs";
import path from "path";
import { isSupabaseConfigured } from "./supabase/config";
import type { SampleVault } from "./types";

const IMAGE_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const AUDIO_MIME: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".webm": "audio/webm",
};

export interface LoadedVault {
  images: string[];
  audio: File[];
  source: "api" | "stub";
}

async function urlToDataUrl(url: string): Promise<string | null> {
  if (url.startsWith("data:")) return url;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const mime = res.headers.get("content-type") ?? "image/jpeg";
    const buffer = Buffer.from(await res.arrayBuffer());
    return `data:${mime};base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

async function urlToFile(url: string, name: string): Promise<File | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const blob = await res.blob();
    return new File([blob], name, { type: blob.type || "audio/mpeg" });
  } catch {
    return null;
  }
}

async function loadFromApi(req: Request): Promise<LoadedVault | null> {
  try {
    const url = new URL("/api/samples", req.url);
    const res = await fetch(url, {
      headers: { cookie: req.headers.get("cookie") ?? "" },
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as SampleVault;
    if (!data || !Array.isArray(data.images)) return null;

    const images = (
      await Promise.all(data.images.slice(0, 4).map((i) => urlToDataUrl(i.url)))
    ).filter((u): u is string => Boolean(u));

    const audio = (
      await Promise.all(
        (data.audio ?? []).slice(0, 2).map((a) => urlToFile(a.url, `${a.id}.audio`)),
      )
    ).filter((f): f is File => Boolean(f));

    // Voice-only enrollments are valid, so accept a vault with either media type.
    if (images.length === 0 && audio.length === 0) return null;

    return { images, audio, source: "api" };
  } catch {
    return null;
  }
}

async function loadFromStub(): Promise<LoadedVault> {
  const dir = path.join(process.cwd(), "public", "samples", "me");
  let files: string[];
  try {
    files = await fs.readdir(dir);
  } catch {
    return { images: [], audio: [], source: "stub" };
  }

  const images: string[] = [];
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const mime = IMAGE_MIME[ext];
    if (!mime) continue;
    const buffer = await fs.readFile(path.join(dir, file));
    images.push(`data:${mime};base64,${buffer.toString("base64")}`);
    if (images.length >= 4) break;
  }

  const audio: File[] = [];
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const mime = AUDIO_MIME[ext];
    if (!mime) continue;
    const buffer = await fs.readFile(path.join(dir, file));
    audio.push(new File([buffer], file, { type: mime }));
    if (audio.length >= 2) break;
  }

  return { images, audio, source: "stub" };
}

export async function loadSampleVault(req: Request): Promise<LoadedVault> {
  // When Supabase is configured, the authenticated vault is the source of truth.
  // Never fall back to the local stub in that case — an unauthenticated request
  // must be treated as "not enrolled", not as the demo user.
  if (isSupabaseConfigured()) {
    const fromApi = await loadFromApi(req);
    return fromApi ?? { images: [], audio: [], source: "api" };
  }

  const fromApi = await loadFromApi(req);
  if (fromApi) return fromApi;
  return loadFromStub();
}
