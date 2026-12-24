export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetAtMs: number;
  retryAfterSeconds: number;
}

/**
 * Adapter interface for MCP rate limiting.
 * Swap implementations (e.g. distributed store) without changing route handlers.
 */
export interface McpRateLimiter {
  readonly name: string;
  check(key: string): Promise<RateLimitResult>;
}

export interface InMemoryRateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  maxKeys?: number;
}

/**
 * Lightweight per-isolate sliding-window rate limiter.
 *
 * LIMITATION: On Vercel serverless functions, memory is NOT shared across
 * concurrent isolates or cold starts. This limiter provides only a best-effort
 * in-isolate backstop and is NOT a reliable global rate limiter.
 * Pair it with Vercel Firewall rate-limiting rules at the edge for global enforcement.
 */
export function createInMemoryRateLimiter(
  options: InMemoryRateLimiterOptions
): McpRateLimiter {
  const maxKeys = options.maxKeys ?? 2000;
  const buckets = new Map<string, number[]>();

  function prune(now: number) {
    if (buckets.size <= maxKeys) return;
    const cutoff = now - options.windowMs;
    for (const [key, timestamps] of buckets) {
      const active = timestamps.filter((t) => t > cutoff);
      if (active.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, active);
      }
    }
  }

  return {
    name: "in-memory-best-effort",
    async check(key: string): Promise<RateLimitResult> {
      const now = Date.now();
      const cutoff = now - options.windowMs;
      prune(now);

      const existing = buckets.get(key) ?? [];
      const active = existing.filter((t) => t > cutoff);

      if (active.length >= options.maxRequests) {
        const oldestActive = active[0] ?? now;
        const resetAtMs = oldestActive + options.windowMs;
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((resetAtMs - now) / 1000)
        );
        buckets.set(key, active);
        return {
          allowed: false,
          remaining: 0,
          limit: options.maxRequests,
          resetAtMs,
          retryAfterSeconds,
        };
      }

      active.push(now);
      buckets.set(key, active);

      const oldestActive = active[0] ?? now;
      return {
        allowed: true,
        remaining: Math.max(0, options.maxRequests - active.length),
        limit: options.maxRequests,
        resetAtMs: oldestActive + options.windowMs,
        retryAfterSeconds: 0,
      };
    },
  };
}

/**
 * Extracts a best-effort client IP key from standard proxy headers.
 */
export function getRateLimitClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return `ip:${first}`;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return `ip:${realIp}`;
  }
  return "ip:unknown";
}

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 60;

let activeLimiter: McpRateLimiter = createInMemoryRateLimiter({
  windowMs: DEFAULT_WINDOW_MS,
  maxRequests: DEFAULT_MAX_REQUESTS,
});

export function getMcpRateLimiter(): McpRateLimiter {
  return activeLimiter;
}

/**
 * Allows substituting a different rate-limiter adapter (e.g. distributed store or test double).
 */
export function setMcpRateLimiter(limiter: McpRateLimiter): void {
  activeLimiter = limiter;
}

export function resetMcpRateLimiter(): void {
  activeLimiter = createInMemoryRateLimiter({
    windowMs: DEFAULT_WINDOW_MS,
    maxRequests: DEFAULT_MAX_REQUESTS,
  });
}
