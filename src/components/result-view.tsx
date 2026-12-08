import type { CSSProperties, ReactNode } from "react";

import type {
  AnalyzeResponse,
  BreakdownItem,
  FrameScore,
  MetadataEvidence,
  Verdict,
} from "@/lib/types";

type MediaKind = "image" | "audio";

interface VerdictStyle {
  label: string;
  headline: string;
  summary: string;
  accent: string;
  tint: string;
  border: string;
}

const VERDICTS: Record<Verdict, VerdictStyle> = {
  REAL: {
    label: "Likely authentic",
    headline: "This looks authentic",
    summary:
      "The AI-image detector and your identity match both point to a genuine photo.",
    accent: "#10b981",
    tint: "rgba(16, 185, 129, 0.12)",
    border: "rgba(16, 185, 129, 0.35)",
  },
  LIKELY_FAKE: {
    label: "Likely AI-generated",
    headline: "This looks suspicious",
    summary:
      "Either synthetic artifacts were detected or the person does not match your enrolled references.",
    accent: "#f43f5e",
    tint: "rgba(244, 63, 94, 0.12)",
    border: "rgba(244, 63, 94, 0.35)",
  },
  UNCERTAIN: {
    label: "Inconclusive",
    headline: "We can't be certain",
    summary:
      "The evidence is mixed. Review the identity match and reasoning below.",
    accent: "#f59e0b",
    tint: "rgba(245, 158, 11, 0.12)",
    border: "rgba(245, 158, 11, 0.35)",
  },
};

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

function pct(value: number | null | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return clamp(Math.round(value));
}

function fractionPct(value: number | null | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  const scaled = value > 0 && value <= 1 ? value * 100 : value;
  return clamp(Math.round(scaled));
}

function formatLatency(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

function ScoreRing({
  value,
  color,
  label,
  size = 120,
  stroke = 10,
}: {
  value: number;
  color: string;
  label: string;
  size?: number;
  stroke?: number;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamp(value) / 100);

  const ringStyle = {
    strokeDasharray: circumference,
    strokeDashoffset: offset,
    "--ring-circumference": `${circumference}`,
  } as CSSProperties;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-black/10 dark:stroke-white/10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke={color}
          style={ringStyle}
          className="ring-draw"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-semibold tabular-nums">
          {Math.round(clamp(value))}
          <span className="text-sm font-medium text-neutral-500">%</span>
        </span>
        <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-500">
          {label}
        </span>
      </div>
    </div>
  );
}

function StatBar({
  item,
  color,
}: {
  item: BreakdownItem;
  color: string;
}) {
  const value = pct(item.value);
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-neutral-600 dark:text-neutral-300">
          {item.label}
        </span>
        <span className="tabular-nums text-neutral-500">{value}%</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
        <div
          className="bar-grow h-full rounded-full"
          style={{ width: `${value}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function MetadataCard({ metadata }: { metadata: MetadataEvidence }) {
  const rows: { label: string; value: string }[] = [];
  if (metadata.camera) rows.push({ label: "Camera", value: metadata.camera });
  if (metadata.software) rows.push({ label: "Software", value: metadata.software });

  return (
    <div className="rounded-2xl border border-black/10 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Metadata</h3>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
            metadata.hasExif
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "bg-neutral-500/10 text-neutral-500"
          }`}
        >
          {metadata.hasExif ? "EXIF present" : "No EXIF"}
        </span>
      </div>
      {rows.length > 0 && (
        <dl className="mt-3 space-y-1.5 text-xs">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4">
              <dt className="text-neutral-500">{row.label}</dt>
              <dd className="truncate font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {metadata.flags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {metadata.flags.map((flag) => (
            <span
              key={flag}
              className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400"
            >
              {flag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function FramesCard({ frames, color }: { frames: FrameScore[]; color: string }) {
  const points = frames.slice(0, 32);
  const max = Math.max(1, ...points.map((frame) => fractionPct(frame.score)));

  return (
    <div className="rounded-2xl border border-black/10 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Per-frame risk</h3>
        <span className="text-[11px] text-neutral-500">{frames.length} frames</span>
      </div>
      <div className="mt-4 flex h-20 items-end gap-1">
        {points.map((frame) => {
          const height = Math.max(4, (fractionPct(frame.score) / max) * 100);
          return (
            <div
              key={frame.index}
              className="flex-1 rounded-t-sm"
              style={{ height: `${height}%`, backgroundColor: color, opacity: 0.75 }}
              title={`Frame ${frame.index}: ${fractionPct(frame.score)}%`}
            />
          );
        })}
      </div>
    </div>
  );
}

function MediaPreview({
  url,
  kind,
  fileName,
}: {
  url?: string;
  kind: MediaKind;
  fileName?: string;
}) {
  if (url && kind === "image") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={fileName ?? "Analyzed media"}
        className="h-24 w-24 shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-black/10 dark:ring-white/10"
      />
    );
  }

  if (url && kind === "audio") {
    return (
      <div className="flex h-24 w-40 shrink-0 items-center justify-center rounded-xl bg-black/5 p-2 ring-1 ring-black/10 dark:bg-white/5 dark:ring-white/10">
        <audio controls src={url} className="w-full" />
      </div>
    );
  }

  return (
    <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-neutral-200 to-neutral-100 ring-1 ring-black/10 dark:from-neutral-800 dark:to-neutral-900 dark:ring-white/10">
      <MediaGlyph kind={kind} />
    </div>
  );
}

function MediaGlyph({ kind }: { kind: MediaKind }) {
  if (kind === "audio") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-8 w-8 text-neutral-400"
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
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-8 w-8 text-neutral-400"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m21 16-5-5L5 20" />
    </svg>
  );
}

export function ResultView({
  result,
  fileName,
  previewUrl,
  mediaKind = "image",
}: {
  result: AnalyzeResponse;
  fileName?: string;
  previewUrl?: string;
  mediaKind?: MediaKind;
}) {
  const theme = VERDICTS[result.verdict];
  const confidence = pct(result.confidence);
  const identity = pct(result.identity.similarity);
  const evidence = result.evidence;
  const modelScore = fractionPct(evidence.model?.score);
  const modelLabel = mediaKind === "audio" ? "Voice mismatch" : "AI likelihood";
  const breakdown = evidence.breakdown ?? [];

  return (
    <div className="space-y-4">
      <section
        className="rounded-2xl border p-5 shadow-sm backdrop-blur sm:p-6"
        style={{ borderColor: theme.border, backgroundColor: theme.tint }}
      >
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <MediaPreview url={previewUrl} kind={mediaKind} fileName={fileName} />
            <div className="min-w-0">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
                style={{ backgroundColor: theme.border, color: theme.accent }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: theme.accent }}
                />
                {theme.label}
              </span>
              <h2 className="mt-2 truncate text-xl font-semibold tracking-tight sm:text-2xl">
                {theme.headline}
              </h2>
              <p className="mt-1 max-w-md text-sm text-neutral-600 dark:text-neutral-400">
                {theme.summary}
              </p>
              {fileName && (
                <p className="mt-2 truncate font-mono text-[11px] text-neutral-500">
                  {fileName}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-4 sm:flex-col sm:gap-2">
            <ScoreRing
              value={confidence}
              color={theme.accent}
              label="Confidence"
              size={124}
            />
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex items-center gap-5 rounded-2xl border border-black/10 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
          <ScoreRing
            value={identity}
            color={result.identity.matched ? "#10b981" : "#f43f5e"}
            label="Identity"
            size={104}
            stroke={9}
          />
          <div>
            <h3 className="text-sm font-semibold">Identity match</h3>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              {result.identity.matched
                ? "Matches your enrolled references."
                : "Does not look like your enrolled references."}
            </p>
            <p className="mt-2 text-xs text-neutral-500">
              {result.identity.referenceCount} reference
              {result.identity.referenceCount === 1 ? "" : "s"} compared
            </p>
          </div>
        </div>

        <div className="flex items-center gap-5 rounded-2xl border border-black/10 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
          {evidence.model ? (
            <ScoreRing
              value={modelScore}
              color={theme.accent}
              label={modelLabel}
              size={104}
              stroke={9}
            />
          ) : (
            <div className="flex h-[104px] w-[104px] shrink-0 flex-col items-center justify-center gap-1 rounded-full border-2 border-dashed border-neutral-300 text-center dark:border-white/20">
              <span className="px-2 text-[10px] font-medium uppercase leading-tight tracking-[0.12em] text-neutral-500">
                Detector
                <br />
                unavailable
              </span>
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">Model evidence</h3>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              {evidence.model?.label ?? "No independent AI detector configured."}
            </p>
            <p className="mt-2 truncate font-mono text-[11px] text-neutral-500">
              {evidence.model?.name ?? "Set HUGGINGFACE_API_KEY to enable"}
            </p>
          </div>
        </div>
      </div>

      {breakdown.length > 0 && (
        <div className="rounded-2xl border border-black/10 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
          <h3 className="text-sm font-semibold">Evidence breakdown</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {breakdown.map((item) => (
              <StatBar key={item.label} item={item} color={theme.accent} />
            ))}
          </div>
        </div>
      )}

      {evidence.reasoning && (
        <div className="rounded-2xl border border-black/10 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
          <h3 className="text-sm font-semibold">Why this verdict</h3>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            {evidence.reasoning}
          </p>
        </div>
      )}

      {evidence.cues && evidence.cues.length > 0 && (
        <div className="rounded-2xl border border-black/10 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
          <h3 className="text-sm font-semibold">Signals observed</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {evidence.cues.map((cue) => (
              <span
                key={cue}
                className="rounded-full border border-black/10 bg-black/[0.03] px-2.5 py-1 text-[11px] font-medium text-neutral-600 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300"
              >
                {cue}
              </span>
            ))}
          </div>
        </div>
      )}

      {(evidence.ela?.heatmapDataUrl || evidence.metadata || evidence.frames) && (
        <div className="grid gap-4 md:grid-cols-2">
          {evidence.ela?.heatmapDataUrl && (
            <div className="rounded-2xl border border-black/10 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
              <h3 className="text-sm font-semibold">Error level analysis</h3>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={evidence.ela.heatmapDataUrl}
                alt="Error level analysis heatmap"
                className="mt-3 w-full rounded-xl ring-1 ring-black/10 dark:ring-white/10"
              />
            </div>
          )}
          {evidence.metadata && <MetadataCard metadata={evidence.metadata} />}
          {evidence.frames && evidence.frames.length > 0 && (
            <FramesCard frames={evidence.frames} color={theme.accent} />
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-500">
        <Chip>{result.type}</Chip>
        <Chip>{formatLatency(result.latencyMs)}</Chip>
        <Chip>{confidence}% confidence</Chip>
        <Chip>{identity}% identity</Chip>
      </div>

      <details className="group rounded-2xl border border-black/10 bg-white/50 p-4 text-xs dark:border-white/10 dark:bg-white/[0.02]">
        <summary className="cursor-pointer select-none font-medium text-neutral-500 transition-colors hover:text-foreground">
          Raw response
        </summary>
        <pre className="mt-3 max-h-80 overflow-auto rounded-xl bg-neutral-950 p-4 font-mono text-[11px] leading-relaxed text-neutral-100">
          {JSON.stringify(result, null, 2)}
        </pre>
      </details>
    </div>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-black/10 px-2.5 py-1 dark:border-white/15">
      {children}
    </span>
  );
}
