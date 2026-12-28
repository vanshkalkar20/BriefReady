/**
 * Basic MVP in-memory rate limiter for the /api/analyze serverless function.
 *
 * IMPORTANT LIMITATION:
 * Serverless platforms like Vercel may run multiple independent instances and
 * restart idle instances at any time. Because this Map lives only in the memory
 * of a single instance, it provides best-effort protection against accidental
 * spam on a warm instance — NOT reliable distributed rate limiting across all
 * Vercel instances. For production scale, use a shared store (e.g., Upstash Redis).
 */

const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 10;

const requestLog = new Map();

/**
 * Extracts a best-effort client identifier from the incoming request headers.
 */
export function getClientKey(req) {
  const forwarded = req?.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req?.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim().length > 0) {
    return realIp.trim();
  }
  return req?.socket?.remoteAddress || 'unknown';
}

/**
 * Checks whether the client is allowed to make another request.
 * Returns { allowed: boolean, remaining: number, retryAfterSeconds: number }.
 */
export function checkRateLimit(clientKey, now = Date.now()) {
  const windowStart = now - WINDOW_MS;

  // Periodic lightweight cleanup so the Map stays small on long-lived warm instances
  if (requestLog.size > 500) {
    for (const [key, timestamps] of requestLog.entries()) {
      const fresh = timestamps.filter((ts) => ts > windowStart);
      if (fresh.length === 0) {
        requestLog.delete(key);
      } else {
        requestLog.set(key, fresh);
      }
    }
  }

  const existing = requestLog.get(clientKey) || [];
  const recent = existing.filter((ts) => ts > windowStart);

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    requestLog.set(clientKey, recent);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  requestLog.set(clientKey, recent);

  return {
    allowed: true,
    remaining: Math.max(0, MAX_REQUESTS_PER_WINDOW - recent.length),
    retryAfterSeconds: 0,
  };
}
