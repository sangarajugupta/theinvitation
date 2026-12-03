import crypto from "crypto";

interface RateBucket {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __tiRateBuckets?: Map<string, RateBucket>;
};

function getBuckets(): Map<string, RateBucket> {
  if (!globalForRateLimit.__tiRateBuckets) {
    globalForRateLimit.__tiRateBuckets = new Map();
  }
  return globalForRateLimit.__tiRateBuckets;
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

export function hashClientIp(ip: string): string {
  const salt =
    process.env.IP_HASH_SALT ||
    process.env.JWT_SECRET ||
    "dev-only-ip-hash-salt";
  return crypto.createHmac("sha256", salt).update(ip).digest("hex");
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const buckets = getBuckets();
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}
