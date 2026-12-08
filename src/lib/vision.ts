import { chatVision, extractJson, ModelError } from "./groq";
import { MODELS } from "./models";
import type { Evidence, IdentityEvidence, Verdict } from "./types";

interface RawVisionResult {
  similarity?: number;
  is_same_person?: boolean;
  verdict?: string;
  confidence?: number;
  reasoning?: string;
  cues?: string[];
}

export interface ComparisonResult {
  identity: IdentityEvidence;
  verdict: Verdict;
  confidence: number;
  evidence: Evidence;
}

function clampPct(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function normalizeVerdict(value: unknown): Verdict {
  const s = String(value ?? "").toUpperCase();
  if (s === "REAL" || s === "AUTHENTIC") return "REAL";
  if (s === "LIKELY_FAKE" || s === "FAKE" || s === "DEEPFAKE") return "LIKELY_FAKE";
  return "UNCERTAIN";
}

function buildPrompt(referenceCount: number): string {
  return [
    "You are a forensic identity and deepfake analyst.",
    `The FIRST ${referenceCount} image(s) are enrolled reference samples of the real account owner.`,
    "The LAST image is the suspect media that claims to be this person.",
    "",
    "Compare the suspect against the references and assess:",
    "1. Facial identity match (bone structure, eyes, nose, ears, jawline, skin texture).",
    "2. Signs of deepfake/AI manipulation (blending seams, warped edges, mismatched ears or",
    "   jewelry, inconsistent lighting, unnatural skin, blurring, impossible geometry).",
    "",
    "Return ONLY a JSON object, no prose and no markdown:",
    "{",
    '  "similarity": <0-100 integer match to the references>,',
    '  "is_same_person": <true|false>,',
    '  "verdict": <"REAL" | "LIKELY_FAKE" | "UNCERTAIN">,',
    '  "confidence": <0-100 integer>,',
    '  "reasoning": "<2-3 sentences explaining the key visual evidence>",',
    '  "cues": ["<short cue>", "<short cue>"]',
    "}",
  ].join("\n");
}

function isMissingModel(err: unknown): boolean {
  const message = err instanceof Error ? err.message.toLowerCase() : "";
  if (err instanceof ModelError && err.status === 404) return true;
  return (
    message.includes("model_not_found") ||
    message.includes("does not exist") ||
    message.includes("decommission") ||
    message.includes("no such model") ||
    (message.includes("model") && message.includes("not found"))
  );
}

export async function compareIdentityDirect(
  suspectDataUrl: string,
  referenceDataUrls: string[],
): Promise<ComparisonResult> {
  const refs = referenceDataUrls.slice(0, 4);
  if (refs.length === 0) {
    throw new ModelError(400, "No enrolled reference samples available.");
  }

  const prompt = buildPrompt(refs.length);
  const images = [...refs, suspectDataUrl];

  let text: string;
  try {
    text = await chatVision(prompt, images, MODELS.vision.primary);
  } catch (err) {
    if (!isMissingModel(err)) throw err;
    text = await chatVision(prompt, images, MODELS.vision.fallback);
  }

  const raw = extractJson<RawVisionResult>(text) ?? {};
  const similarity = clampPct(raw.similarity, 50);
  const confidence = clampPct(raw.confidence, 60);
  const verdict = normalizeVerdict(raw.verdict);
  const matched =
    typeof raw.is_same_person === "boolean"
      ? raw.is_same_person
      : similarity >= 65;

  const evidence: Evidence = {
    model: {
      name: MODELS.vision.primary,
      label: verdict,
      score: Math.round((1 - similarity / 100) * 100) / 100,
    },
    reasoning: raw.reasoning ?? "No reasoning returned by the model.",
    ela: null,
    metadata: null,
    frames: null,
    breakdown: [
      { label: "Identity match", value: similarity },
      { label: "Model confidence", value: confidence },
    ],
  };

  return {
    identity: { similarity, matched, referenceCount: refs.length },
    verdict,
    confidence,
    evidence,
  };
}
