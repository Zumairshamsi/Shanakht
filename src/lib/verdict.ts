import type { Verdict } from "./types";

export interface FuseInput {
  /** AI-generated probability from the independent detector, 0..1, or null if unavailable. */
  synthetic: number | null;
  /** Identity similarity to enrolled references, 0..100, or null if unavailable. */
  identity: number | null;
}

export interface FuseResult {
  verdict: Verdict;
  confidence: number;
  reasons: string[];
}

interface Thresholds {
  syntheticHigh: number;
  syntheticMid: number;
  identityLow: number;
  identityMid: number;
  syntheticRealMax: number;
  identityRealMin: number;
}

function readThreshold(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return Number.isFinite(n) ? n : fallback;
}

function thresholds(): Thresholds {
  return {
    syntheticHigh: readThreshold("FUSE_SYNTHETIC_HIGH", 0.65),
    syntheticMid: readThreshold("FUSE_SYNTHETIC_MID", 0.5),
    identityLow: readThreshold("FUSE_IDENTITY_LOW", 45),
    identityMid: readThreshold("FUSE_IDENTITY_MID", 65),
    syntheticRealMax: readThreshold("FUSE_SYNTHETIC_REAL_MAX", 0.3),
    identityRealMin: readThreshold("FUSE_IDENTITY_REAL_MIN", 65),
  };
}

function pct(value: number): string {
  return `${Math.round(value)}%`;
}

function probPct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

/**
 * Deterministic evidence fusion. The model / agent never picks the verdict;
 * this function does, from two independent, calibrated signals.
 *
 * FAKE wins if any strong synthetic/identity disagreement is present.
 * REAL requires both a low synthetic score AND a strong identity match.
 * Everything else is UNCERTAIN — and we never claim REAL without a detector.
 */
export function fuseVerdict(input: FuseInput): FuseResult {
  const { synthetic, identity } = input;
  const t = thresholds();
  const reasons: string[] = [];

  const hasSynthetic = typeof synthetic === "number" && Number.isFinite(synthetic);
  const hasIdentity = typeof identity === "number" && Number.isFinite(identity);

  if (hasSynthetic) {
    reasons.push(`AI-detector scored the image ${probPct(synthetic!)} AI-generated.`);
  } else {
    reasons.push("Independent AI-image detector was unavailable.");
  }
  if (hasIdentity) {
    reasons.push(`Identity similarity to enrolled references is ${pct(identity!)}.`);
  } else {
    reasons.push("No identity references were available.");
  }

  let verdict: Verdict = "UNCERTAIN";
  let confidence = 45;

  const strongSynthetic = hasSynthetic && synthetic! >= t.syntheticHigh;
  const identityMismatch = hasIdentity && identity! < t.identityLow;
  const mixed = hasSynthetic && hasIdentity && synthetic! >= t.syntheticMid && identity! < t.identityMid;

  if (strongSynthetic || identityMismatch || mixed) {
    verdict = "LIKELY_FAKE";
    let score = 55;
    if (strongSynthetic) score += (synthetic! - t.syntheticHigh) * 60 + 10;
    if (identityMismatch) score += (t.identityLow - identity!) * 0.4 + 8;
    if (mixed) score += 6;
    confidence = Math.round(Math.max(55, Math.min(96, score)));
  } else {
    const cleanSynthetic = hasSynthetic && synthetic! <= t.syntheticRealMax;
    const strongIdentity = hasIdentity && identity! >= t.identityRealMin;

    if (cleanSynthetic && strongIdentity) {
      verdict = "REAL";
      const syntheticMargin = (t.syntheticRealMax - synthetic!) / t.syntheticRealMax;
      const identityMargin = (identity! - t.identityRealMin) / (100 - t.identityRealMin);
      confidence = Math.round(
        Math.max(62, Math.min(94, 62 + syntheticMargin * 18 + identityMargin * 14)),
      );
    } else {
      verdict = "UNCERTAIN";
      const base = 50;
      const syntheticCloseness = hasSynthetic
        ? 1 - Math.min(1, Math.abs(synthetic! - 0.5) / 0.5)
        : 0;
      confidence = Math.round(Math.min(70, base + syntheticCloseness * 15));
      reasons.push("Signals are mixed or borderline, so the result is inconclusive.");
    }
  }

  return { verdict, confidence, reasons };
}
