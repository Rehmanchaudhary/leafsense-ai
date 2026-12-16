/* Basic in-memory per-IP rate limiting for API routes.
 *
 * Honest scope: this is a per-instance guard against accidental
 * loops and casual abuse, not a distributed quota system — counters
 * reset on cold start and are not shared across serverless
 * instances. Limits are generous so normal farmer/demo use is never
 * affected; excess requests get an honest 429 with Retry-After. */

const buckets = new Map(); // key -> { count, resetAt }
const MAX_BUCKETS = 5000;

export function clientIp(request) {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

/** Returns { limited, retryAfterSec }. */
export function rateLimit(request, route, { limit, windowMs }) {
  const now = Date.now();
  const key = `${route}:${clientIp(request)}`;
  let bucket = buckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    if (buckets.size >= MAX_BUCKETS) {
      for (const [k, v] of buckets) if (now >= v.resetAt) buckets.delete(k);
    }
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return { limited: true, retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  return { limited: false, retryAfterSec: 0 };
}

export function tooManyRequests(retryAfterSec, message) {
  return new Response(
    JSON.stringify({ error: "rate_limited", message }),
    {
      status: 429,
      headers: { "Content-Type": "application/json", "Retry-After": String(retryAfterSec) },
    }
  );
}
