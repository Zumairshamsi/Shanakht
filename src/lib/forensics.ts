import type { MetadataEvidence } from "./types";

export interface ForensicsInput {
  buffer?: ArrayBuffer;
  mime?: string;
}

/**
 * Forensics hook owned by Person 3.
 * Replace this stub with EXIF/metadata analysis and an ELA heatmap.
 */
export async function collectForensics(
  input: ForensicsInput,
): Promise<MetadataEvidence | null> {
  void input;
  return null;
}
