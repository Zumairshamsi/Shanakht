import { parse } from "exifr";
import type { MetadataEvidence } from "./types";

export interface ForensicsInput {
  buffer?: ArrayBuffer;
  mime?: string;
}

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
