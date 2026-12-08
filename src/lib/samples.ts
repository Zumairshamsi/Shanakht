import { promises as fs } from "fs";
import path from "path";

const IMAGE_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export interface Reference {
  id: string;
  dataUrl: string;
}

export async function loadStubReferences(limit = 3): Promise<Reference[]> {
  const dir = path.join(process.cwd(), "public", "samples", "me");
  try {
    const files = await fs.readdir(dir);
    const picked = files
      .filter((f) => IMAGE_EXT[path.extname(f).toLowerCase()])
      .slice(0, limit);

    const refs: Reference[] = [];
    for (const f of picked) {
      const buf = await fs.readFile(path.join(dir, f));
      refs.push({
        id: f,
        dataUrl: `data:${IMAGE_EXT[path.extname(f).toLowerCase()]};base64,${buf.toString("base64")}`,
      });
    }
    return refs;
  } catch {
    return [];
  }
}

export function fileToDataUrlMime(mime: string): string {
  return mime || "application/octet-stream";
}
