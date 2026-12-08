const DEFAULT_MODELS = [
  "prithivMLmods/Deep-Fake-Detector-v2-Model",
  "dima806/deepfake_vs_real_image_detection",
  "Organika/sdxl-detector",
];

const DEFAULT_BASE = "https://router.huggingface.co/hf-inference/models";
const DEFAULT_TIMEOUT_MS = 20_000;

const SYNTHETIC_TOKEN =
  /\b(fake|deepfake|deep[\s-]?fake|artificial|synthetic|generated|ai|gan|spoof|diffusion|sdxl|midjourney|stable[\s-]?diffusion)\b/;
const REAL_TOKEN =
  /\b(real|realism|realistic|human|authentic|genuine|natural|photo|photograph)\b/;

export interface SyntheticScore {
  label: string;
  score: number;
}

export interface SyntheticDetection {
  /** Probability that the image is AI-generated, 0..1. */
  synthetic: number;
  /** Human-readable label for the winning prediction. */
  label: string;
  /** Hugging Face model id that produced this result. */
  model: string;
  /** Raw per-label scores for transparency/debugging. */
  scores: SyntheticScore[];
}

type RawPrediction = { label?: unknown; score?: unknown };

export function detectorToken(): string | null {
  const token = process.env.HUGGINGFACE_API_KEY || process.env.HF_TOKEN;
  return token && token.trim().length > 0 ? token.trim() : null;
}

export function detectorConfigured(): boolean {
  return Boolean(detectorToken());
}

export function detectorModels(): string[] {
  const explicit = process.env.HF_IMAGE_DETECTOR_MODELS ?? process.env.HF_IMAGE_DETECTOR_MODEL;
  if (explicit) {
    const list = explicit
      .split(",")
      .map((model) => model.trim())
      .filter(Boolean);
    if (list.length > 0) return list;
  }
  return DEFAULT_MODELS;
}

function inferenceBase(): string {
  return (process.env.HF_INFERENCE_BASE ?? DEFAULT_BASE).replace(/\/+$/, "");
}

function timeoutMs(): number {
  const n = Number(process.env.HF_TIMEOUT_MS);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_TIMEOUT_MS;
}

function dataUrlToBuffer(dataUrl: string): { buffer: Buffer; mime: string } | null {
  const match = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/.exec(dataUrl);
  if (!match) return null;
  const mime = match[1] || "application/octet-stream";
  const payload = match[3];
  try {
    const buffer = match[2]
      ? Buffer.from(payload, "base64")
      : Buffer.from(decodeURIComponent(payload), "utf8");
    return { buffer, mime };
  } catch {
    return null;
  }
}

function toScores(raw: unknown): SyntheticScore[] {
  const list: RawPrediction[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object"
      ? [raw as RawPrediction]
      : [];

  const scores: SyntheticScore[] = [];
  for (const entry of list) {
    const label = typeof entry.label === "string" ? entry.label : "";
    const score = typeof entry.score === "number" ? entry.score : Number(entry.score);
    if (!label || !Number.isFinite(score)) continue;
    scores.push({ label, score });
  }
  return scores;
}

/**
 * Convert an arbitrary label set into a single "AI-generated" probability.
 * Supports Real/Fake, Realism/Deepfake, artificial/human, etc.
 * Returns null when no label can be classified (unsupported model output).
 */
export function syntheticProbability(scores: SyntheticScore[]): number | null {
  if (scores.length === 0) return null;

  let syntheticMass = 0;
  let realMass = 0;
  for (const { label, score } of scores) {
    const normalized = label.toLowerCase();
    const isSynthetic = SYNTHETIC_TOKEN.test(normalized);
    const isReal = REAL_TOKEN.test(normalized);
    if (isSynthetic && !isReal) syntheticMass += score;
    else if (isReal && !isSynthetic) realMass += score;
  }

  const known = syntheticMass + realMass;
  if (known <= 0) {
    const top = scores.reduce((best, s) => (s.score > best.score ? s : best), scores[0]);
    if (SYNTHETIC_TOKEN.test(top.label.toLowerCase())) return top.score;
    if (REAL_TOKEN.test(top.label.toLowerCase())) return 1 - top.score;
    return null;
  }

  return Math.max(0, Math.min(1, syntheticMass / known));
}

async function classifyModel(
  model: string,
  image: { buffer: Buffer; mime: string },
): Promise<SyntheticDetection | null> {
  const token = detectorToken();
  if (!token) return null;

  const url = `${inferenceBase()}/${model}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": image.mime,
        Accept: "application/json",
      },
      body: new Uint8Array(image.buffer),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs()),
    });

    if (!res.ok) return null;

    const json = (await res.json()) as unknown;
    const scores = toScores(json);
    const synthetic = syntheticProbability(scores);
    if (synthetic === null) return null;

    const top = scores.reduce((best, s) => (s.score > best.score ? s : best), scores[0]);

    return {
      synthetic,
      label: top.label,
      model,
      scores,
    };
  } catch {
    return null;
  }
}

/**
 * Run the suspect image through the configured detector chain.
 * Tries each model in order and returns the first usable classification.
 * Returns null when no detector is configured or every model fails.
 */
export async function detectSynthetic(dataUrl: string): Promise<SyntheticDetection | null> {
  if (!detectorConfigured()) return null;

  const image = dataUrlToBuffer(dataUrl);
  if (!image) return null;

  for (const model of detectorModels()) {
    const detection = await classifyModel(model, image);
    if (detection) return detection;
  }

  return null;
}
