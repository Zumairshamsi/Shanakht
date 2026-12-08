import { createHash } from "crypto";
import { cacheGet, cacheSet } from "./cache";
import { compareIdentity, assessAuthenticity } from "./vision";
import { detectSynthetic } from "./synthetic";
import { fuseVerdict } from "./verdict";
import { collectForensics, computeEla, metadataRisk } from "./forensics";
import { compareAudio } from "./audio";
import { MODELS } from "./models";
import type {
  BreakdownItem,
  CoreResult,
  Evidence,
  MediaType,
  Verdict,
} from "./types";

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

function pct(value: number): string {
  return `${Math.round(value)}%`;
}

function authenticityReviewEnabled(): boolean {
  return process.env.AUTHENTICITY_REVIEW === "on";
}

export async function analyzeMedia(
  input: AnalyzeMediaInput,
): Promise<CoreResult> {
  const key = hashKey(input);
  const cached = cacheGet(key);
  if (cached) return cached;

  let result: CoreResult;
  if (!process.env.GROQ_API_KEY) {
    result = await offlineResult(input, key);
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

  const [identityRes, detectionRes, forensicsRes, elaRes] =
    await Promise.allSettled([
      compareIdentity(suspect, input.referenceImages),
      detectSynthetic(suspect),
      collectForensics({ buffer: input.buffer, mime: input.file.type }),
      computeEla({ buffer: input.buffer, mime: input.file.type }),
    ]);

  if (identityRes.status === "rejected") {
    throw identityRes.reason;
  }

  const identity = identityRes.value;
  const detection = detectionRes.status === "fulfilled" ? detectionRes.value : null;
  const forensics = forensicsRes.status === "fulfilled" ? forensicsRes.value : null;
  const ela = elaRes.status === "fulfilled" ? elaRes.value : null;

  // Optional second Groq vision pass. Off by default to stay under the free-tier
  // output-tokens-per-minute limit — the HF detector is the real synthetic signal.
  const authenticity = authenticityReviewEnabled()
    ? await assessAuthenticity(suspect).catch(() => null)
    : null;

  const fusion = fuseVerdict({
    synthetic: detection?.synthetic ?? null,
    identity: identity.identity.similarity,
  });

  let verdict = fusion.verdict;
  let confidence = fusion.confidence;
  let vetoReason: string | null = null;

  if (
    verdict === "REAL" &&
    authenticity?.isSynthetic &&
    authenticity.confidence >= 75
  ) {
    verdict = "UNCERTAIN";
    confidence = Math.min(confidence, 55);
    vetoReason =
      "A visual forensic review flagged synthetic artifacts, so we withheld a confident authentic verdict.";
  }

  const breakdown: BreakdownItem[] = [
    { label: "Identity match", value: identity.identity.similarity },
  ];
  if (detection) {
    breakdown.push({
      label: "AI likelihood",
      value: Math.round(detection.synthetic * 100),
    });
    breakdown.push({
      label: "Detector confidence",
      value: Math.round(detection.scores.reduce((m, s) => Math.max(m, s.score), 0) * 100),
    });
  } else if (authenticity) {
    breakdown.push({
      label: "Visual forensic confidence",
      value: authenticity.confidence,
    });
  }
  if (forensics) {
    breakdown.push({ label: "Metadata risk", value: metadataRisk(forensics) });
  }
  breakdown.push({ label: "Overall confidence", value: confidence });

  const reasoningParts: string[] = [];
  if (detection) {
    reasoningParts.push(
      `Independent AI-image detector (${detection.model}) rated the image ${pct(
        detection.synthetic * 100,
      )} AI-generated.`,
    );
  } else {
    reasoningParts.push(
      "The independent AI-image detector was unavailable, so the verdict relies on identity and visual forensics.",
    );
  }
  reasoningParts.push(identity.reasoning);
  if (authenticity) reasoningParts.push(authenticity.reasoning);
  reasoningParts.push(...fusion.reasons);
  if (vetoReason) reasoningParts.push(vetoReason);

  const cues = Array.from(
    new Set([...identity.cues, ...(authenticity?.cues ?? [])]),
  ).slice(0, 8);

  const evidence: Evidence = {
    model: detection
      ? {
          name: detection.model,
          label: detection.label,
          score: Math.round(detection.synthetic * 100) / 100,
        }
      : null,
    reasoning: reasoningParts.filter(Boolean).join(" "),
    ela,
    metadata: forensics,
    frames: null,
    breakdown,
    cues,
  };

  return {
    type: "image",
    verdict,
    confidence,
    identity: identity.identity,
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
    cues: null,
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

async function offlineResult(
  input: AnalyzeMediaInput,
  seed: string,
): Promise<CoreResult> {
  const n = parseInt(seed.slice(0, 6), 16);
  const similarity = 35 + (n % 55);
  const confidence = 55 + (n % 35);
  const verdict: Verdict =
    similarity >= 70 ? "REAL" : similarity <= 50 ? "LIKELY_FAKE" : "UNCERTAIN";

  let forensics: Awaited<ReturnType<typeof collectForensics>> = null;
  let ela: Awaited<ReturnType<typeof computeEla>> = null;
  if (input.type !== "audio") {
    [forensics, ela] = await Promise.all([
      collectForensics({
        buffer: input.buffer,
        mime: input.file.type,
      }).catch(() => null),
      computeEla({ buffer: input.buffer, mime: input.file.type }).catch(
        () => null,
      ),
    ]);
  }

  const breakdown: BreakdownItem[] = [
    { label: "Identity match", value: similarity },
    { label: "Model confidence", value: confidence },
  ];
  if (forensics) {
    breakdown.push({ label: "Metadata risk", value: metadataRisk(forensics) });
  }

  const evidence: Evidence = {
    model: {
      name: "offline-demo (set GROQ_API_KEY for live Groq analysis)",
      label: verdict,
      score: Math.round(((100 - similarity) / 100) * 100) / 100,
    },
    reasoning:
      "DEMO MODE: GROQ_API_KEY is not configured, so this is a deterministic placeholder used to exercise the UI. Add your Groq key for real identity and deepfake analysis.",
    ela,
    metadata: forensics,
    frames: null,
    breakdown,
    cues: null,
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
