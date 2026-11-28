// Best-effort in-memory rate limiting, keyed by IP.
//
// IMPORTANT: this only limits requests hitting the same warm serverless
// instance. On Vercel, instances are ephemeral and can scale to many
// concurrent ones, so a determined caller can exceed this by landing on
// different instances. It's enough to stop accidental abuse (a runaway
// client loop, a shared link getting hammered by one person) but is NOT a
// hard cap. For a real public-facing limit, swap this for Upstash Redis +
// @upstash/ratelimit (works correctly across all instances) — a few lines
// to change, same call site in app/api/chat/route.ts.

type Bucket = { count: number; resetAt: number };

const WINDOW_MS = 60_000; // 1 minute window
const MAX_REQUESTS = 15; // per IP per window

const buckets = new Map<string, Bucket>();

export function rateLimit(key: string): { ok: boolean; retryAfterMs: number } {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true, retryAfterMs: 0 };
  }

  if (bucket.count >= MAX_REQUESTS) {
    return { ok: false, retryAfterMs: bucket.resetAt - now };
  }

  bucket.count += 1;
  return { ok: true, retryAfterMs: 0 };
}

export function clientKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd ? fwd.split(",")[0].trim() : "unknown";
}
