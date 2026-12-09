/** Mirrors the response contract from `src/lib/types.ts` in the Next app. */

export type ApiMediaType = 'image' | 'video' | 'audio';

export type ApiVerdict = 'REAL' | 'LIKELY_FAKE' | 'UNCERTAIN';

export interface ApiModelEvidence {
  name: string;
  label: string;
  score: number;
}

export interface ApiIdentityEvidence {
  similarity: number;
  matched: boolean;
  referenceCount: number;
}

export interface ApiElaEvidence {
  heatmapDataUrl: string | null;
}

export interface ApiMetadataEvidence {
  hasExif: boolean;
  camera: string | null;
  software: string | null;
  flags: string[];
}

export interface ApiFrameScore {
  index: number;
  score: number;
}

export interface ApiBreakdownItem {
  label: string;
  value: number;
}

export interface ApiEvidence {
  model?: ApiModelEvidence | null;
  reasoning?: string | null;
  ela?: ApiElaEvidence | null;
  metadata?: ApiMetadataEvidence | null;
  frames?: ApiFrameScore[] | null;
  breakdown?: ApiBreakdownItem[] | null;
  cues?: string[] | null;
}

export interface AnalyzeResponse {
  type: ApiMediaType;
  verdict: ApiVerdict;
  confidence: number;
  identity: ApiIdentityEvidence;
  evidence: ApiEvidence;
  latencyMs: number;
}

export interface SampleVault {
  userId: string;
  images: { id: string; url: string; angle?: string }[];
  audio: { id: string; url: string; durationSec?: number }[];
}

export type SampleType = 'image' | 'audio';

export interface ApiErrorBody {
  error?: string;
  code?: string;
}
