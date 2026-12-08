"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { SampleType, SampleVault } from "@/lib/types";

interface Item {
  id: string;
  type: SampleType;
  url: string;
  angle?: string;
  durationSec?: number;
}

function toItems(vault: SampleVault): Item[] {
  return [
    ...vault.images.map((image) => ({
      id: image.id,
      type: "image" as const,
      url: image.url,
      angle: image.angle,
    })),
    ...vault.audio.map((clip) => ({
      id: clip.id,
      type: "audio" as const,
      url: clip.url,
      durationSec: clip.durationSec,
    })),
  ];
}

interface ApiError {
  error?: string;
  code?: string;
}

async function readError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as ApiError;
    return data.error ?? `${res.status} ${res.statusText}`;
  } catch {
    return `${res.status} ${res.statusText}`;
  }
}

function readAudioDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    const finish = (value: number | null) => {
      URL.revokeObjectURL(objectUrl);
      resolve(value);
    };
    audio.addEventListener("loadedmetadata", () =>
      finish(Number.isFinite(audio.duration) ? Math.round(audio.duration) : null),
    );
    audio.addEventListener("error", () => finish(null));
    audio.src = objectUrl;
  });
}

export function VaultManager() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [type, setType] = useState<SampleType>("image");
  const [angle, setAngle] = useState("front");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/samples", { cache: "no-store" });
      if (!res.ok) {
        setError(await readError(res));
        setItems([]);
        return;
      }
      const vault = (await res.json()) as SampleVault;
      setItems(toItems(vault));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch("/api/samples", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!active) return;
        if (!res.ok) {
          setError(await readError(res));
          setItems([]);
          return;
        }
        const vault = (await res.json()) as SampleVault;
        if (!active) return;
        setItems(toItems(vault));
        setError("");
      } catch (err) {
        if (!active || controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Network error");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Choose a file to upload.");
      return;
    }

    setBusy(true);
    setError("");

    const form = new FormData();
    form.append("file", file);
    form.append("type", type);
    if (type === "image" && angle.trim()) form.append("angle", angle.trim());
    if (type === "audio") {
      const duration = await readAudioDuration(file);
      if (duration) form.append("durationSec", String(duration));
    }

    try {
      const res = await fetch("/api/samples", { method: "POST", body: form });
      if (!res.ok) {
        setError(await readError(res));
        return;
      }
      if (fileRef.current) fileRef.current.value = "";
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/samples/${id}`, { method: "DELETE" });
      if (!res.ok) {
        setError(await readError(res));
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  const imageCount = items.filter((item) => item.type === "image").length;
  const audioCount = items.filter((item) => item.type === "audio").length;

  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
      <form
        onSubmit={handleUpload}
        className="h-fit space-y-4 rounded-xl border border-black/10 p-5 dark:border-white/10"
      >
        <h2 className="text-sm font-semibold">Add a sample</h2>

        <div className="flex gap-2">
          {(["image", "audio"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setType(option)}
              className={`flex-1 rounded-lg border px-3 py-2 text-xs font-medium capitalize transition-colors ${
                type === option
                  ? "border-transparent bg-foreground text-background"
                  : "border-black/15 hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept={type === "image" ? "image/jpeg,image/png,image/webp" : "audio/*"}
          className="block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-black/5 file:px-3 file:py-1.5 file:text-xs file:font-medium dark:file:bg-white/10"
        />

        {type === "image" && (
          <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Angle (optional)
            <input
              value={angle}
              onChange={(event) => setAngle(event.target.value)}
              placeholder="front, left, right…"
              className="mt-1 w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm text-foreground outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
            />
          </label>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-foreground px-4 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "Working…" : `Upload ${type}`}
        </button>

        <p className="text-[11px] leading-relaxed text-neutral-500">
          Images: JPEG/PNG/WebP up to 8&nbsp;MB. Audio: MP3/WAV/M4A/AAC/OGG/WebM
          up to 12&nbsp;MB. Samples are stored privately per account.
        </p>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
            {error}
          </p>
        )}
      </form>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            Enrolled — {imageCount} photo{imageCount === 1 ? "" : "s"}, {audioCount}{" "}
            voice clip{audioCount === 1 ? "" : "s"}
          </h2>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading || busy}
            className="rounded-full border border-black/15 px-3 py-1 text-xs font-medium hover:bg-black/5 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/10"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-neutral-500">Loading your samples…</p>
        ) : items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-black/15 p-8 text-center text-sm text-neutral-500 dark:border-white/20">
            No samples yet. Upload a few clear photos and a short voice clip to
            get started.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="overflow-hidden rounded-xl border border-black/10 dark:border-white/10"
              >
                {item.type === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.url}
                    alt={item.angle ? `Enrolled photo (${item.angle})` : "Enrolled photo"}
                    className="h-40 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-40 items-center justify-center bg-black/5 dark:bg-white/5">
                    <audio controls src={item.url} className="w-[90%]" />
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                  <span className="text-neutral-500">
                    {item.type === "image"
                      ? item.angle
                        ? `Photo · ${item.angle}`
                        : "Photo"
                      : item.durationSec
                        ? `Voice · ${formatDuration(item.durationSec)}`
                        : "Voice"}
                  </span>
                  <button
                    type="button"
                    onClick={() => void remove(item.id)}
                    disabled={busy}
                    className="rounded-full px-2 py-1 font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}
