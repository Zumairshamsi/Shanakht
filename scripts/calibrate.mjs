import { promises as fs, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const FIXTURES = path.join(ROOT, "scripts", "fixtures");
const CLASSES = ["real", "same-person-fake", "other-fake", "ai-art"];

const DEFAULT_MODELS = [
  "prithivMLmods/Deep-Fake-Detector-v2-Model",
  "dima806/deepfake_vs_real_image_detection",
  "Organika/sdxl-detector",
];

const MIME = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const SYNTHETIC_TOKEN =
  /\b(fake|deepfake|deep[\s-]?fake|artificial|synthetic|generated|ai|gan|spoof|diffusion|sdxl|midjourney|stable[\s-]?diffusion)\b/;
const REAL_TOKEN =
  /\b(real|realism|realistic|human|authentic|genuine|natural|photo|photograph)\b/;

function loadEnv() {
  const file = path.join(ROOT, ".env.local");
  try {
    const text = readFileSync(file, "utf8");
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim();
      if (key && process.env[key] === undefined) process.env[key] = value;
    }
  } catch {
    /* no .env.local */
  }
}

function models() {
  const explicit = process.env.HF_IMAGE_DETECTOR_MODELS ?? process.env.HF_IMAGE_DETECTOR_MODEL;
  if (explicit) {
    const list = explicit.split(",").map((m) => m.trim()).filter(Boolean);
    if (list.length) return list;
  }
  return DEFAULT_MODELS;
}

function inferenceBase() {
  return (process.env.HF_INFERENCE_BASE ?? "https://router.huggingface.co/hf-inference/models").replace(/\/+$/, "");
}

function syntheticProbability(scores) {
  if (!scores.length) return null;
  let syntheticMass = 0;
  let realMass = 0;
  for (const { label, score } of scores) {
    const n = label.toLowerCase();
    const isSynthetic = SYNTHETIC_TOKEN.test(n);
    const isReal = REAL_TOKEN.test(n);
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

async function classify(model, buffer, mime) {
  const token = process.env.HUGGINGFACE_API_KEY ?? process.env.HF_TOKEN;
  if (!token) throw new Error("HUGGINGFACE_API_KEY is not set.");
  try {
    const res = await fetch(`${inferenceBase()}/${model}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": mime,
        Accept: "application/json",
      },
      body: buffer,
      signal: AbortSignal.timeout(Number(process.env.HF_TIMEOUT_MS) || 20000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const list = Array.isArray(json) ? json : json && typeof json === "object" ? [json] : [];
    const scores = list
      .filter((e) => e && typeof e.label === "string" && Number.isFinite(Number(e.score)))
      .map((e) => ({ label: e.label, score: Number(e.score) }));
    const synthetic = syntheticProbability(scores);
    if (synthetic === null) return null;
    const top = scores.reduce((best, s) => (s.score > best.score ? s : best), scores[0]);
    return { synthetic, label: top.label, model };
  } catch {
    return null;
  }
}

async function detect(buffer, mime) {
  for (const model of models()) {
    const result = await classify(model, buffer, mime);
    if (result) return result;
  }
  return null;
}

function percentile(values, p) {
  if (!values.length) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))));
  return sorted[idx];
}

function stats(values) {
  if (!values.length) return { count: 0 };
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    count: values.length,
    min: Math.min(...values),
    mean: sum / values.length,
    max: Math.max(...values),
    p10: percentile(values, 10),
    p90: percentile(values, 90),
  };
}

function fmt(n) {
  return Number.isFinite(n) ? n.toFixed(3) : " - ";
}

async function main() {
  loadEnv();
  if (!(process.env.HUGGINGFACE_API_KEY ?? process.env.HF_TOKEN)) {
    console.error("Missing HUGGINGFACE_API_KEY (set it in .env.local).");
    process.exit(1);
  }

  const byClass = {};
  let total = 0;

  for (const cls of CLASSES) {
    const dir = path.join(FIXTURES, cls);
    let files = [];
    try {
      files = await fs.readdir(dir);
    } catch {
      console.log(`\n[${cls}] (no folder at scripts/fixtures/${cls})`);
      byClass[cls] = [];
      continue;
    }
    const images = files.filter((f) => MIME[path.extname(f).toLowerCase()]);
    console.log(`\n[${cls}] ${images.length} image(s)`);
    const values = [];
    for (const file of images) {
      const ext = path.extname(file).toLowerCase();
      const buffer = await fs.readFile(path.join(dir, file));
      const result = await detect(buffer, MIME[ext]);
      if (!result) {
        console.log(`  ${file}  -> detector unavailable`);
        continue;
      }
      values.push(result.synthetic);
      total += 1;
      console.log(
        `  ${file.padEnd(36)} synthetic=${fmt(result.synthetic)}  label=${result.label}  model=${result.model}`,
      );
    }
    byClass[cls] = values;
  }

  console.log("\n=== Summary (synthetic / AI-generated probability) ===");
  for (const cls of CLASSES) {
    const s = stats(byClass[cls] ?? []);
    if (!s.count) {
      console.log(`${cls.padEnd(18)} (no samples)`);
      continue;
    }
    console.log(
      `${cls.padEnd(18)} n=${String(s.count).padStart(2)}  min=${fmt(s.min)}  mean=${fmt(s.mean)}  max=${fmt(s.max)}  p10=${fmt(s.p10)}  p90=${fmt(s.p90)}`,
    );
  }

  const real = byClass["real"] ?? [];
  const fake = [...(byClass["same-person-fake"] ?? []), ...(byClass["other-fake"] ?? []), ...(byClass["ai-art"] ?? [])];
  if (real.length && fake.length) {
    const suggestedRealMax = Math.min(0.35, Math.max(0.2, percentile(real, 90) + 0.02));
    const suggestedHigh = Math.max(0.55, Math.min(0.8, percentile(fake, 10) - 0.02));
    console.log("\n=== Suggested thresholds ===");
    console.log(`FUSE_SYNTHETIC_REAL_MAX=${suggestedRealMax.toFixed(2)}`);
    console.log(`FUSE_SYNTHETIC_HIGH=${suggestedHigh.toFixed(2)}`);
    console.log(`FUSE_SYNTHETIC_MID=${((suggestedRealMax + suggestedHigh) / 2).toFixed(2)}`);
    const overlap = real.some((r) => r >= suggestedHigh) && fake.some((f) => f <= suggestedRealMax);
    if (overlap) {
      console.log("\nWarning: real and fake distributions overlap; consider more/better fixtures or a stronger detector.");
    }
  } else {
    console.log("\nAdd fixtures under scripts/fixtures/{real,same-person-fake,other-fake,ai-art} to get threshold suggestions.");
  }

  console.log(`\nProcessed ${total} image(s) total.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
