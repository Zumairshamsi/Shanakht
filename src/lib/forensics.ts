import { parse } from "exifr";
import sharp from "sharp";

import type { ElaEvidence, MetadataEvidence } from "./types";

export interface ForensicsInput {
  buffer?: ArrayBuffer;
  mime?: string;
}

const MAX_ELA_DIMENSION = 900;
const ELA_QUALITY = 90;
const ELA_AMPLIFY = 14;

const AI_SOFTWARE =
  /midjourney|stable[\s-]?diffusion|sdxl|dall[\s-]?e|firefly|flux|comfyui|generative|imagen|runway|nano[\s-]?banana|ai[\s-]?generat/i;
const EDIT_SOFTWARE = /photoshop|affinity|gimp|lightroom|pixelmator|paint\.net|krita/i;

interface ExifTags {
  Make?: unknown;
  Model?: unknown;
  Software?: unknown;
  ProcessingSoftware?: unknown;
}

function str(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function metadataRisk(metadata: MetadataEvidence | null): number {
  if (!metadata) return 0;

  let risk = 0;
  for (const flag of metadata.flags) {
    const value = flag.toLowerCase();
    if (value.includes("no exif")) risk += 15;
    else if (value.includes("ai-generation")) risk += 60;
    else if (value.includes("edited with")) risk += 35;
    else if (value.includes("missing camera")) risk += 10;
    else if (value.includes("gps")) risk += 10;
  }

  return Math.min(100, risk);
}

/**
 * Error Level Analysis: re-save the image at a known JPEG quality and amplify
 * the per-pixel difference against the original. Edited/spliced regions often
 * show a different compression response. It is a supporting signal only.
 */
export async function computeEla(
  input: ForensicsInput,
): Promise<ElaEvidence | null> {
  if (!input.buffer) return null;
  if (input.mime && !input.mime.startsWith("image/")) return null;

  try {
    const source = Buffer.from(input.buffer);
    const resize = {
      width: MAX_ELA_DIMENSION,
      height: MAX_ELA_DIMENSION,
      fit: "inside" as const,
      withoutEnlargement: true,
    };

    const original = await sharp(source, { failOn: "none" })
      .rotate()
      .resize(resize)
      .removeAlpha()
      .toColourspace("srgb")
      .raw()
      .toBuffer({ resolveWithObject: true });

    const recompressedBuffer = await sharp(source, { failOn: "none" })
      .rotate()
      .resize(resize)
      .jpeg({ quality: ELA_QUALITY })
      .toBuffer();

    const recompressed = await sharp(recompressedBuffer, { failOn: "none" })
      .removeAlpha()
      .toColourspace("srgb")
      .raw()
      .toBuffer({ resolveWithObject: true });

    const { width, height, channels } = original.info;
    if (
      recompressed.info.width !== width ||
      recompressed.info.height !== height ||
      recompressed.info.channels !== channels
    ) {
      return null;
    }

    const length = Math.min(original.data.length, recompressed.data.length);
    const diff = Buffer.alloc(length);
    for (let i = 0; i < length; i++) {
      const delta = Math.abs(original.data[i] - recompressed.data[i]);
      diff[i] = Math.min(255, delta * ELA_AMPLIFY);
    }

    const heatmap = await sharp(diff, {
      raw: { width, height, channels },
    })
      .jpeg({ quality: 82 })
      .toBuffer();

    return {
      heatmapDataUrl: `data:image/jpeg;base64,${heatmap.toString("base64")}`,
    };
  } catch {
    return null;
  }
}

export async function collectForensics(
  input: ForensicsInput,
): Promise<MetadataEvidence | null> {
  if (!input.buffer) return null;
  if (input.mime && !input.mime.startsWith("image/")) return null;

  let tags: ExifTags | null = null;
  try {
    tags = (await parse(Buffer.from(input.buffer), {
      pick: ["Make", "Model", "Software", "ProcessingSoftware"],
      translateKeys: true,
      translateValues: true,
    })) as ExifTags | null;
  } catch {
    tags = null;
  }

  const hasExif = Boolean(tags && Object.keys(tags).length > 0);
  if (!hasExif) {
    return {
      hasExif: false,
      camera: null,
      software: null,
      flags: ["No EXIF metadata present"],
    };
  }

  const make = str(tags?.Make);
  const model = str(tags?.Model);
  const camera = [make, model].filter(Boolean).join(" ").trim() || null;
  const software = str(tags?.Software) ?? str(tags?.ProcessingSoftware);

  const flags: string[] = [];
  if (software) {
    if (AI_SOFTWARE.test(software)) {
      flags.push(`AI-generation software tag: ${software}`);
    } else if (EDIT_SOFTWARE.test(software)) {
      flags.push(`Edited with ${software}`);
    }
  }
  if (!camera) flags.push("Missing camera make/model");

  return { hasExif, camera, software, flags };
}
