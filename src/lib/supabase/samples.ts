import type { SupabaseClient } from "@supabase/supabase-js";
import { getSamplesBucket } from "./config";
import type { SampleRow, SampleType, SampleVault } from "../types";

const SIGNED_URL_TTL_SECONDS = 60 * 60;

export async function listSampleRows(
  client: SupabaseClient,
  userId: string,
  type?: SampleType,
): Promise<SampleRow[]> {
  let query = client
    .from("samples")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (type) {
    query = query.eq("type", type);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as SampleRow[];
}

export async function createSignedUrlMap(
  client: SupabaseClient,
  paths: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = [...new Set(paths.filter(Boolean))];
  if (unique.length === 0) return map;

  const { data, error } = await client.storage
    .from(getSamplesBucket())
    .createSignedUrls(unique, SIGNED_URL_TTL_SECONDS);

  if (error) return map;

  for (const item of data ?? []) {
    if (item.path && item.signedUrl) {
      map.set(item.path, item.signedUrl);
    }
  }
  return map;
}

/** Build the frozen Person 2 → Person 1 contract: GET /api/samples. */
export async function buildSampleVault(
  client: SupabaseClient,
  userId: string,
  type?: SampleType,
): Promise<SampleVault> {
  const rows = await listSampleRows(client, userId, type);
  const urlMap = await createSignedUrlMap(
    client,
    rows.map((row) => row.storage_path),
  );

  const images: SampleVault["images"] = [];
  const audio: SampleVault["audio"] = [];

  for (const row of rows) {
    const url = urlMap.get(row.storage_path);
    if (!url) continue;

    if (row.type === "image") {
      images.push({ id: row.id, url, angle: row.angle ?? undefined });
    } else {
      audio.push({
        id: row.id,
        url,
        durationSec: row.duration_sec ?? undefined,
      });
    }
  }

  return { userId, images, audio };
}
