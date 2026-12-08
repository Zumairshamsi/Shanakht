import type { CoreResult } from "./types";

const TTL_MS = 30 * 60 * 1000;
const MAX_ENTRIES = 200;

interface Entry {
  value: CoreResult;
  expires: number;
}

const store = new Map<string, Entry>();

export function cacheGet(key: string): CoreResult | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

export function cacheSet(key: string, value: CoreResult): void {
  if (store.size >= MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }
  store.set(key, { value, expires: Date.now() + TTL_MS });
}
