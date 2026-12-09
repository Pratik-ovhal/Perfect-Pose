const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;

const ipBuckets = new Map<string, number[]>();

/**
 * Simple in-memory sliding-window per-IP rate limiter to protect free-tier quota.
 */
export function checkIpRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  const timestamps = (ipBuckets.get(ip) || []).filter((t) => t > cutoff);

  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    ipBuckets.set(ip, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  ipBuckets.set(ip, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}
