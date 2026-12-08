export interface HfClassification {
  label: string;
  score: number;
}

export class HfError extends Error {
  status: number;
  code: "RATE_LIMIT" | "TIMEOUT" | "MODEL_ERROR";

  constructor(status: number, message: string) {
    super(message);
    this.name = "HfError";
    this.status = status;
    this.code =
      status === 429
        ? "RATE_LIMIT"
        : status === 408 || status === 504
          ? "TIMEOUT"
          : "MODEL_ERROR";
  }
}

function baseUrl() {
  return (
    process.env.HF_BASE_URL ?? "https://api-inference.huggingface.co/models"
  );
}

export async function classifyBinary(
  model: string,
  body: ArrayBuffer | Blob,
): Promise<HfClassification[]> {
  const token = process.env.HF_TOKEN;
  if (!token) {
    throw new HfError(500, "HF_TOKEN is not configured on the server");
  }

  const res = await fetch(`${baseUrl()}/${model}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/octet-stream",
    },
    body,
    cache: "no-store",
  });

  if (!res.ok) {
    throw new HfError(res.status, await res.text());
  }

  const data = (await res.json()) as HfClassification[] | { error?: string };
  if (!Array.isArray(data)) {
    throw new HfError(502, data?.error ?? "Unexpected model response");
  }
  return data;
}

const FAKE_HINTS = ["fake", "deepfake", "ai", "synthetic", "artificial", "generated"];
const REAL_HINTS = ["real", "authentic", "human", "genuine", "natural"];

export interface NormalizedScore {
  isFake: boolean;
  fakeScore: number;
  label: string;
}

/**
 * Normalizes arbitrary model labels (FAKE/REAL, LABEL_0/LABEL_1, etc.)
 * into a single "probability this is fake" number in [0, 1].
 */
export function normalizeFakeProbability(
  results: HfClassification[],
): NormalizedScore {
  const lower = (s: string) => s.toLowerCase();

  const fake = results.filter((r) =>
    FAKE_HINTS.some((h) => lower(r.label).includes(h)),
  );
  const real = results.filter((r) =>
    REAL_HINTS.some((h) => lower(r.label).includes(h)),
  );

  if (fake.length && real.length) {
    const fakeScore = fake.reduce((a, r) => a + r.score, 0);
    return {
      isFake: fakeScore >= 0.5,
      fakeScore,
      label: fakeScore >= 0.5 ? "FAKE" : "REAL",
    };
  }

  const best = [...results].sort((a, b) => b.score - a.score)[0];
  if (!best) {
    return { isFake: false, fakeScore: 0, label: "UNKNOWN" };
  }

  const looksFake = FAKE_HINTS.some((h) => lower(best.label).includes(h));
  return {
    isFake: looksFake,
    fakeScore: looksFake ? best.score : 1 - best.score,
    label: best.label,
  };
}

export function verdictFromFakeScore(fakeScore: number): {
  verdict: "REAL" | "LIKELY_FAKE" | "UNCERTAIN";
  confidence: number;
} {
  const confidence = Math.round(fakeScore * 100);
  let verdict: "REAL" | "LIKELY_FAKE" | "UNCERTAIN";
  if (fakeScore >= 0.6) verdict = "LIKELY_FAKE";
  else if (fakeScore <= 0.4) verdict = "REAL";
  else verdict = "UNCERTAIN";
  return { verdict, confidence };
}
