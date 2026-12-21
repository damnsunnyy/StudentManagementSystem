/** Lightweight per-process rate limiter for authentication endpoints. */
export function createRateLimit({ limit = 10, windowMs = 15 * 60 * 1000, now = Date.now } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || !Number.isFinite(windowMs) || windowMs < 1) {
    throw new TypeError("Rate-limit limit and windowMs must be positive values.");
  }
  const buckets = new Map();
  return function rateLimitMiddleware(req, res, next) {
    const timestamp = now();
    const key = String(req.ip || req.socket?.remoteAddress || "unknown");
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= timestamp) {
      bucket = { count: 0, resetAt: timestamp + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    const remaining = Math.max(0, limit - bucket.count);
    const resetSeconds = Math.max(1, Math.ceil((bucket.resetAt - timestamp) / 1000));
    res.setHeader("RateLimit-Limit", String(limit));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(resetSeconds));
    if (bucket.count > limit) {
      res.setHeader("Retry-After", String(resetSeconds));
      return res.status(429).json({ message: "Too many authentication attempts. Try again later." });
    }
    if (buckets.size > 10_000) {
      for (const [address, entry] of buckets) {
        if (entry.resetAt <= timestamp) buckets.delete(address);
      }
    }
    return next();
  };
}
