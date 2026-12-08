export type MediaType = "image" | "video" | "audio";

export type Verdict = "REAL" | "LIKELY_FAKE" | "UNCERTAIN";

export interface ModelEvidence {
  name: string;
  label: string;
  score: number;
}

export interface IdentityEvidence {
  similarity: number;
  matched: boolean;
  referenceCount: number;
}

export interface ElaEvidence {
  heatmapDataUrl: string | null;
}

export interface MetadataEvidence {
  hasExif: boolean;
  camera: string | null;
  software: string | null;
  flags: string[];
}

export interface FrameScore {
  index: number;
  score: number;
}

export interface BreakdownItem {
  label: string;
  value: number;
}

export interface Evidence {
  model?: ModelEvidence | null;
  reasoning?: string | null;
  ela?: ElaEvidence | null;
  metadata?: MetadataEvidence | null;
  frames?: FrameScore[] | null;
  breakdown?: BreakdownItem[] | null;
}

export interface AnalyzeResponse {
  type: MediaType;
  verdict: Verdict;
  confidence: number;
  identity: IdentityEvidence;
  evidence: Evidence;
  latencyMs: number;
}

export type CoreResult = Omit<AnalyzeResponse, "latencyMs">;

export type AnalyzeErrorCode =
  | "RATE_LIMIT"
  | "TIMEOUT"
  | "BAD_INPUT"
  | "MODEL_ERROR"
  | "NOT_ENROLLED";

export interface AnalyzeError {
  error: string;
  code: AnalyzeErrorCode;
}

/** Person 2's sample vault contract consumed by Person 1. */
export interface SampleVault {
  userId: string;
  images: { id: string; url: string; angle?: string }[];
  audio: { id: string; url: string; durationSec?: number }[];
}
