import { chatVision, extractJson } from "./groq";
import { MODELS } from "./models";
import type { Evidence, IdentityEvidence, Verdict } from "./types";

interface RawResult {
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

function clampPct(n: unknown, fallback: number): number {
  const v = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(v)) return fallback;
  return Math.max(0, Math.min(100, Math.round(v)));
}

function normalizeVerdict(v: unknown): Verdict {
  const s = String(v ?? "").toUpperCase();
  if (s === "REAL" || s === "AUTHENTIC") return "REAL";
  if (s === "LIKELY_FAKE" || s === "FAKE" || s === "DEEPFAKE") return "LIKELY_FAKE";
  return "UNCERTAIN";
}

function buildPrompt(referenceCount: number): string {
  return [
    `You are a forensic identity analyst.`,
    `The FIRST ${referenceCount} image(s) are enrolled reference samples of the real account owner.`,
    `The LAST image is the suspect media that claims to be this person.`,
    ``,
    `Compare the suspect against the references and assess:`,
    `1. Facial identity match (bone structure, eyes, nose, ears, jawline, skin texture).`,
    `2. Signs of deepfake/AI manipulation (seams, warped edges, mismatched ears/jewelry,`,
    `   inconsistent lighting, unnatural skin, blurring).`,
    ``,
    `Return ONLY a JSON object, no prose:`,
    `{`,
    `  "similarity": <0-100 integer match to the references>,`,
    `  "is_same_person": <true|false>,`,
    `  "verdict": <"REAL" | "LIKELY_FAKE" | "UNCERTAIN">,`,
    `  "confidence": <0-100 integer>,`,
    `  "reasoning": "<2-3 sentences explaining the key visual evidence>",`,
    `  "cues": ["<short cue>", "<short cue>"]`,
    `}`,
  ].join("\n");
}

export async function compareIdentity(
  suspectDataUrl: string,
  referenceDataUrls: string[],
): Promise<ComparisonResult> {
  const refs = referenceDataUrls.slice(0, 4);
  const text = await chatVision(buildPrompt(refs.length), [
    ...refs,
    suspectDataUrl,
  ]);

  const raw = extractJson<RawResult>(text) ?? {};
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
