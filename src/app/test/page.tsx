"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { ResultView } from "@/components/result-view";
import { cn } from "@/lib/utils";
import type { AnalyzeResponse } from "@/lib/types";

type MediaKind = "image" | "audio";

interface Selection {
  file: File;
  url: string;
  kind: MediaKind;
}

interface ErrorState {
  message: string;
  code?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function kindForFile(file: File): MediaKind | null {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("audio/")) return "audio";
  return null;
}

export default function TestHarnessPage() {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [error, setError] = useState<ErrorState | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  function selectFile(file: File) {
    const kind = kindForFile(file);
    if (!kind) {
      setError({
        message: "Unsupported file. Upload an image (JPEG/PNG/WebP) or audio clip.",
      });
      return;
    }

    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(file);
    urlRef.current = url;

    setSelection({ file, url, kind });
    setResult(null);
    setError(null);
  }

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) selectFile(file);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) selectFile(file);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      inputRef.current?.click();
    }
  }

  function reset() {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setSelection(null);
    setResult(null);
    setError(null);
  }

  async function analyze() {
    if (!selection) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const form = new FormData();
      form.append("file", selection.file);
      form.append("type", selection.kind);

      const res = await fetch("/api/analyze", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) {
        setError({
          message: data.error ?? "Analysis failed.",
          code: data.code,
        });
        return;
      }

      setResult(data as AnalyzeResponse);
    } catch (err) {
      setError({
        message: err instanceof Error ? err.message : "Network error.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
            Analyzer
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            Check media for AI tampering
          </h1>
          <p className="mt-2 max-w-xl text-sm text-neutral-600 dark:text-neutral-400">
            Upload a photo or voice clip. It is compared against your enrolled
            references plus forensic signals to produce an explainable verdict.
          </p>
        </div>
        <Link
          href="/vault"
          className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium transition-colors hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
        >
          Manage samples
        </Link>
      </div>

      <section className="mt-8 rounded-2xl border border-black/10 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,audio/*"
          onChange={handleInput}
          className="sr-only"
        />

        {!selection ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={handleKeyDown}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition-colors",
              dragging
                ? "border-foreground/50 bg-black/5 dark:bg-white/10"
                : "border-black/15 hover:border-black/30 hover:bg-black/[0.03] dark:border-white/20 dark:hover:border-white/35 dark:hover:bg-white/[0.06]",
            )}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-9 w-9 text-neutral-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 16V4" />
              <path d="m7 9 5-5 5 5" />
              <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
            </svg>
            <p className="mt-4 text-sm font-medium">
              Drag &amp; drop, or click to browse
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Images up to 8 MB · Audio up to 8 MB
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              {selection.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selection.url}
                  alt={selection.file.name}
                  className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-black/10 dark:ring-white/10"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-black/5 ring-1 ring-black/10 dark:bg-white/5 dark:ring-white/10">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-6 w-6 text-neutral-400"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z" />
                    <path d="M19 11a7 7 0 0 1-14 0" />
                    <path d="M12 18v3" />
                  </svg>
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {selection.file.name}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {selection.kind} · {formatBytes(selection.file.size)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={reset}
                disabled={loading}
                className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium transition-colors hover:bg-black/5 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/10"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={analyze}
                disabled={loading}
                className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Analyzing…" : result ? "Re-analyze" : "Analyze"}
              </button>
            </div>
          </div>
        )}
      </section>

      {selection?.kind === "audio" && !result && !loading && (
        <div className="mt-4 rounded-xl border border-black/10 bg-white/60 p-3 dark:border-white/10 dark:bg-white/[0.03]">
          <audio controls src={selection.url} className="w-full" />
        </div>
      )}

      {error && (
        <div className="mt-4 flex flex-col gap-2 rounded-xl border border-red-300/60 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-200">
          <p className="font-medium">
            {error.code ? `${error.code}: ` : ""}
            {error.message}
          </p>
          {error.code === "NOT_ENROLLED" && (
            <Link href="/vault" className="text-xs font-semibold underline">
              Enroll reference samples first
            </Link>
          )}
          {error.code === "NOT_CONFIGURED" && (
            <p className="text-xs">
              Add your Supabase keys to <code>.env.local</code> and restart.
            </p>
          )}
        </div>
      )}

      {loading && (
        <div className="mt-6 space-y-4">
          <div className="h-36 animate-pulse rounded-2xl bg-black/5 dark:bg-white/10" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-28 animate-pulse rounded-2xl bg-black/5 dark:bg-white/10" />
            <div className="h-28 animate-pulse rounded-2xl bg-black/5 dark:bg-white/10" />
          </div>
          <p className="text-center text-xs text-neutral-500">
            Running identity comparison and forensic checks…
          </p>
        </div>
      )}

      {result && !loading && (
        <div className="mt-6">
          <ResultView
            result={result}
            fileName={selection?.file.name}
            previewUrl={selection?.url}
            mediaKind={selection?.kind ?? (result.type === "audio" ? "audio" : "image")}
          />
        </div>
      )}
    </main>
  );
}
