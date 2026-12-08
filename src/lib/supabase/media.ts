import type { SampleType } from "../types";

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_AUDIO_BYTES = 12 * 1024 * 1024;

export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const AUDIO_MIME_TYPES = [
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
] as const;

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/webm": "webm",
};

export function maxBytesFor(type: SampleType): number {
  return type === "image" ? MAX_IMAGE_BYTES : MAX_AUDIO_BYTES;
}

export function isAllowedMime(type: SampleType, mime: string): boolean {
  if (type === "image") {
    return (IMAGE_MIME_TYPES as readonly string[]).includes(mime);
  }
  return (AUDIO_MIME_TYPES as readonly string[]).includes(mime);
}

export function extensionForMime(mime: string): string {
  return EXTENSION_BY_MIME[mime] ?? "bin";
}

export function resolveSampleType(value: unknown): SampleType | null {
  const normalized = String(value ?? "").toLowerCase();
  if (normalized === "image" || normalized === "audio") return normalized;
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
