import type { NextRequest } from "next/server";

/** Prevent open redirects: only allow same-origin absolute paths. */
export function safeNextPath(
  value: string | null | undefined,
  fallback = "/vault",
): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

/** Resolve the public origin, honoring proxies such as Vercel. */
export function requestOrigin(request: NextRequest): string {
  const proto =
    request.headers.get("x-forwarded-proto") ??
    request.nextUrl.protocol.replace(":", "");
  const host =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.host;
  return `${proto}://${host}`;
}
