import { HttpError } from "./http";

const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  if (buckets.size > 1000) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
    }
  }
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (entry.count >= limit) {
    const retryAfterS = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    throw new HttpError(429, "rate_limited", "too many requests. Try again soon.", { retryAfterS });
  }
  entry.count += 1;
}
