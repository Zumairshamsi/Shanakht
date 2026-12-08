"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const FFT_SIZE = 256;
const HOP = 128;
const TARGET_RATE = 8000;
const MAX_COLUMNS = 700;

type SpectrogramState = "loading" | "ready" | "error";

function colorFor(t: number): [number, number, number] {
  const red = Math.round(255 * Math.min(1, Math.max(0, t * 2.2)));
  const green = Math.round(255 * Math.min(1, Math.max(0, t * 1.7 - 0.55)));
  const blue = Math.round(
    255 *
      Math.min(
        1,
        Math.max(0, 0.35 + t * 0.9 - Math.max(0, t - 0.72) * 2.4),
      ),
  );
  return [red, green, blue];
}

async function renderSpectrogram(
  file: File,
  canvas: HTMLCanvasElement,
): Promise<void> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtor) throw new Error("Web Audio API is unavailable.");

  const context = new AudioCtor();
  let audio: AudioBuffer;
  try {
    audio = await context.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    await context.close();
  }

  const raw = audio.getChannelData(0);
  const factor = Math.max(1, Math.round(audio.sampleRate / TARGET_RATE));
  const length = Math.floor(raw.length / factor);
  if (length < FFT_SIZE) throw new Error("Audio clip is too short.");

  const samples = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    let sum = 0;
    for (let j = 0; j < factor; j++) sum += raw[i * factor + j] ?? 0;
    samples[i] = sum / factor;
  }

  const frames = Math.floor((length - FFT_SIZE) / HOP) + 1;
  const columns = Math.min(frames, MAX_COLUMNS);
  const bins = FFT_SIZE / 2;

  canvas.width = columns;
  canvas.height = bins;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is unavailable.");

  const cos = new Float32Array(FFT_SIZE);
  const sin = new Float32Array(FFT_SIZE);
  for (let t = 0; t < FFT_SIZE; t++) {
    cos[t] = Math.cos((2 * Math.PI * t) / FFT_SIZE);
    sin[t] = Math.sin((2 * Math.PI * t) / FFT_SIZE);
  }
  const hann = new Float32Array(FFT_SIZE);
  for (let n = 0; n < FFT_SIZE; n++) {
    hann[n] = 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / (FFT_SIZE - 1));
  }

  const image = ctx.createImageData(columns, bins);
  for (let x = 0; x < columns; x++) {
    const frame = Math.floor((x * frames) / columns);
    const start = frame * HOP;
    for (let k = 0; k < bins; k++) {
      let re = 0;
      let im = 0;
      for (let n = 0; n < FFT_SIZE; n++) {
        const sample = (samples[start + n] ?? 0) * hann[n];
        const index = (k * n) & (FFT_SIZE - 1);
        re += sample * cos[index];
        im -= sample * sin[index];
      }
      const magnitude = Math.sqrt(re * re + im * im);
      const db = 20 * Math.log10(magnitude + 1e-6);
      const t = Math.max(0, Math.min(1, (db + 80) / 80));
      const [r, g, b] = colorFor(t);
      const y = bins - 1 - k;
      const offset = (y * columns + x) * 4;
      image.data[offset] = r;
      image.data[offset + 1] = g;
      image.data[offset + 2] = b;
      image.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

export function AudioSpectrogram({
  file,
  className,
}: {
  file: File;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<SpectrogramState>("loading");

  useEffect(() => {
    let cancelled = false;

    const canvas = canvasRef.current;
    if (!canvas) return;

    renderSpectrogram(file, canvas)
      .then(() => {
        if (!cancelled) setState("ready");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [file]);

  return (
    <div
      className={cn(
        "rounded-2xl border border-black/10 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">Audio spectrogram</h3>
        <span className="text-[11px] text-neutral-500">
          Visualization only — not proof of synthesis
        </span>
      </div>
      <canvas
        ref={canvasRef}
        aria-label="Audio spectrogram"
        className="mt-3 h-36 w-full rounded-xl bg-black"
        style={{ imageRendering: "pixelated" }}
      />
      {state === "loading" && (
        <p className="mt-2 text-xs text-neutral-500">Rendering spectrogram…</p>
      )}
      {state === "error" && (
        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
          Could not render a spectrogram for this clip.
        </p>
      )}
    </div>
  );
}
