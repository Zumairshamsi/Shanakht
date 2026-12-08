import { createHash } from "crypto";
import { cacheGet, cacheSet } from "./cache";
import { agentEnabled, runAnalysisAgent } from "./agent";
import { compareIdentityDirect, type ComparisonResult } from "./vision";
import { compareAudio } from "./audio";
import { MODELS } from "./models";
import type { CoreResult, Evidence, MediaType, Verdict } from "./types";

export interface AnalyzeMediaInput {
  type: MediaType;
  file: File;
  buffer: ArrayBuffer;
  referenceImages: string[];
  referenceAudio: File[];
}

function toDataUrl(buffer: ArrayBuffer, mime: string): string {
  return `data:${mime || "application/octet-stream"};base64,${Buffer.from(buffer).toString("base64")}`;
}

function hashKey(input: AnalyzeMediaInput): string {
  const hash = createHash("sha256");
  hash.update(Buffer.from(input.buffer));
  hash.update(
    `${input.type}:${input.referenceImages.length}:${input.referenceAudio.length}`,
  );
  return hash.digest("hex");
}

export async function analyzeMedia(
  input: AnalyzeMediaInput,
): Promise<CoreResult> {
  const key = hashKey(input);
  const cached = cacheGet(key);
  if (cached) return cached;

  let result: CoreResult;
  if (!process.env.GROQ_API_KEY) {
    result = offlineResult(input, key);
  } else if (input.type === "audio") {
    result = await analyzeAudio(input);
  } else {
    result = await analyzeImage(input);
  }

  cacheSet(key, result);
  return result;
}

async function analyzeImage(input: AnalyzeMediaInput): Promise<CoreResult> {
  const suspect = toDataUrl(input.buffer, input.file.type);

  let comparison: ComparisonResult | null = null;
  let agentReasoning: string | undefined;

  if (agentEnabled()) {
    try {
      const outcome = await runAnalysisAgent({
        suspectDataUrl: suspect,
        referenceDataUrls: input.referenceImages,
        forensicsBuffer: input.buffer,
        mime: input.file.type,
      });
      comparison = outcome.comparison;
      agentReasoning = outcome.reasoning;
    } catch {
      comparison = null;
    }
  }

  if (!comparison) {
    comparison = await compareIdentityDirect(suspect, input.referenceImages);
  }

  const evidence: Evidence = {
    ...comparison.evidence,
    reasoning: agentReasoning ?? comparison.evidence.reasoning ?? null,
  };

  return {
    type: "image",
    verdict: comparison.verdict,
    confidence: comparison.confidence,
    identity: comparison.identity,
    evidence,
  };
}

async function analyzeAudio(input: AnalyzeMediaInput): Promise<CoreResult> {
  const audio = await compareAudio(input.file, input.referenceAudio);

  const evidence: Evidence = {
    model: {
      name: MODELS.audio.whisper,
      label: audio.verdict,
      score: Math.round(((100 - audio.similarity) / 100) * 100) / 100,
    },
    reasoning: audio.reasoning,
    ela: null,
    metadata: null,
    frames: null,
    breakdown: [
      { label: "Transcript similarity", value: audio.similarity },
      { label: "Model confidence", value: audio.confidence },
    ],
  };

  return {
    type: "audio",
    verdict: audio.verdict,
    confidence: audio.confidence,
    identity: {
      similarity: audio.similarity,
      matched: audio.similarity >= 60,
      referenceCount: input.referenceAudio.length,
    },
    evidence,
  };
}

function offlineResult(input: AnalyzeMediaInput, seed: string): CoreResult {
  const n = parseInt(seed.slice(0, 6), 16);
  const similarity = 35 + (n % 55);
  const confidence = 55 + (n % 35);
  const verdict: Verdict =
    similarity >= 70 ? "REAL" : similarity <= 50 ? "LIKELY_FAKE" : "UNCERTAIN";

  const evidence: Evidence = {
    model: {
      name: "offline-demo (set GROQ_API_KEY for live Groq analysis)",
      label: verdict,
      score: Math.round(((100 - similarity) / 100) * 100) / 100,
    },
    reasoning:
      "DEMO MODE: GROQ_API_KEY is not configured, so this is a deterministic placeholder used to exercise the UI. Add your Groq key for real identity and deepfake analysis.",
    ela: null,
    metadata: null,
    frames: null,
    breakdown: [
      { label: "Identity match", value: similarity },
      { label: "Model confidence", value: confidence },
    ],
  };

  return {
    type: input.type,
    verdict,
    confidence,
    identity: {
      similarity,
      matched: similarity >= 70,
      referenceCount: input.referenceImages.length,
    },
    evidence,
  };
}
