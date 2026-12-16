export interface RateLimitOptions {
  key: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSeconds: number;
}

const RATE_LIMIT_STORE = new Map<string, number[]>();

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "127.0.0.1";
}

function pruneStaleEntries(now: number, windowMs: number) {
  if (RATE_LIMIT_STORE.size <= 500) return;
  const cutoff = now - windowMs;
  for (const [entryKey, timestamps] of RATE_LIMIT_STORE.entries()) {
    const active = timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      RATE_LIMIT_STORE.delete(entryKey);
    } else {
      RATE_LIMIT_STORE.set(entryKey, active);
    }
  }
}

/**
 * Sliding-window in-memory IP rate limiter for protecting serverless AI routes
 * against burst traffic.
 */
export function checkRateLimit(
  request: Request,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - options.windowMs;
  const clientIp = extractClientIp(request);
  const bucketKey = `${options.key}:${clientIp}`;

  pruneStaleEntries(now, options.windowMs);

  const existing = RATE_LIMIT_STORE.get(bucketKey) ?? [];
  const active = existing.filter((ts) => ts > cutoff);

  if (active.length >= options.limit) {
    RATE_LIMIT_STORE.set(bucketKey, active);
    const oldest = active[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + options.windowMs - now) / 1000)
    );
    return {
      allowed: false,
      remaining: 0,
      limit: options.limit,
      retryAfterSeconds,
    };
  }

  active.push(now);
  RATE_LIMIT_STORE.set(bucketKey, active);

  return {
    allowed: true,
    remaining: Math.max(0, options.limit - active.length),
    limit: options.limit,
    retryAfterSeconds: 0,
  };
}
