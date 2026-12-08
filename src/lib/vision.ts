import { chatVision, extractJson, ModelError } from "./groq";
import { MODELS } from "./models";
import type { IdentityEvidence, Verdict } from "./types";

interface RawIdentity {
  similarity?: number;
  is_same_person?: boolean;
  confidence?: number;
  reasoning?: string;
  cues?: string[];
}

interface RawAuthenticity {
  is_synthetic?: boolean;
  confidence?: number;
  reasoning?: string;
  cues?: string[];
}

export interface IdentityResult {
  identity: IdentityEvidence;
  confidence: number;
  reasoning: string;
  cues: string[];
  model: string;
}

export interface AuthenticityResult {
  isSynthetic: boolean;
  confidence: number;
  reasoning: string;
  cues: string[];
  model: string;
}

function clampPct(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function cleanCues(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((cue): cue is string => typeof cue === "string" && cue.trim().length > 0)
    .map((cue) => cue.trim())
    .slice(0, 6);
}

export function normalizeVerdict(value: unknown): Verdict {
  const s = String(value ?? "").toUpperCase();
  if (s === "REAL" || s === "AUTHENTIC") return "REAL";
  if (s === "LIKELY_FAKE" || s === "FAKE" || s === "DEEPFAKE") return "LIKELY_FAKE";
  return "UNCERTAIN";
}

function buildIdentityPrompt(referenceCount: number): string {
  return [
    "You are a biometric identity analyst.",
    `The FIRST ${referenceCount} image(s) are enrolled reference samples of the real account owner.`,
    "The LAST image is the suspect media that claims to be this person.",
    "",
    "Compare ONLY facial identity: bone structure, eyes, nose, ears, jawline, spacing, skin texture.",
    "Do not judge whether the image looks AI-generated. Focus purely on whether it is the same person.",
    "",
    "Return ONLY a JSON object, no prose and no markdown:",
    "{",
    '  "similarity": <0-100 integer identity match to the references>,',
    '  "is_same_person": <true|false>,',
    '  "confidence": <0-100 integer confidence in your identity judgment>,',
    '  "reasoning": "<2-3 sentences describing the identity evidence>",',
    '  "cues": ["<short facial cue>", "<short facial cue>"]',
    "}",
  ].join("\n");
}

function buildAuthenticityPrompt(): string {
  return [
    "You are a digital-image forensics analyst.",
    "Judge ONLY whether this image is an authentic photograph or was AI-generated/manipulated.",
    "Ignore who the person is; identity is assessed separately.",
    "",
    "Look for: blending seams, warped or asymmetric ears/jewelry, impossible hair strands,",
    "inconsistent lighting/shadows, unnaturally smooth skin, garbled text, malformed hands,",
    "background repetition, and diffusion/upscaling artifacts.",
    "",
    "Return ONLY a JSON object, no prose and no markdown:",
    "{",
    '  "is_synthetic": <true|false>,',
    '  "confidence": <0-100 integer confidence>,',
    '  "reasoning": "<2-3 sentences describing the forensic evidence>",',
    '  "cues": ["<short artifact cue>", "<short artifact cue>"]',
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

async function callVision(prompt: string, images: string[]): Promise<string> {
  try {
    return await chatVision(prompt, images, MODELS.vision.primary);
  } catch (err) {
    if (!isMissingModel(err)) throw err;
    return chatVision(prompt, images, MODELS.vision.fallback);
  }
}

export async function compareIdentity(
  suspectDataUrl: string,
  referenceDataUrls: string[],
): Promise<IdentityResult> {
  const refs = referenceDataUrls.slice(0, 4);
  if (refs.length === 0) {
    throw new ModelError(400, "No enrolled reference samples available.");
  }

  const text = await callVision(buildIdentityPrompt(refs.length), [...refs, suspectDataUrl]);
  const raw = extractJson<RawIdentity>(text) ?? {};

  const similarity = clampPct(raw.similarity, 50);
  const confidence = clampPct(raw.confidence, 60);
  const matched =
    typeof raw.is_same_person === "boolean" ? raw.is_same_person : similarity >= 65;

  return {
    identity: { similarity, matched, referenceCount: refs.length },
    confidence,
    reasoning: raw.reasoning?.trim() || "No identity reasoning returned by the model.",
    cues: cleanCues(raw.cues),
    model: MODELS.vision.primary,
  };
}

export async function assessAuthenticity(
  suspectDataUrl: string,
): Promise<AuthenticityResult | null> {
  let text: string;
  try {
    text = await callVision(buildAuthenticityPrompt(), [suspectDataUrl]);
  } catch {
    return null;
  }

  const raw = extractJson<RawAuthenticity>(text);
  if (!raw) return null;

  return {
    isSynthetic: raw.is_synthetic === true,
    confidence: clampPct(raw.confidence, 55),
    reasoning: raw.reasoning?.trim() || "No forensic reasoning returned by the model.",
    cues: cleanCues(raw.cues),
    model: MODELS.vision.primary,
  };
}
