import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Named limit profiles so different surfaces get appropriate thresholds.
 * Keys are always hashed/opaque identifiers (user id, org id, token) — never a
 * raw IP — to stay consistent with the product's privacy-first stance.
 */
const PROFILES = {
  default: { limit: 30, window: "60 s" },
  createLink: { limit: 20, window: "60 s" },
  auth: { limit: 8, window: "60 s" },
  invite: { limit: 10, window: "60 s" },
  domain: { limit: 10, window: "300 s" },
  redirect: { limit: 120, window: "60 s" },
} as const;

export type RateLimitProfile = keyof typeof PROFILES;

type Limiter = Ratelimit | null;

const cache = new Map<string, Limiter>();
let redis: Redis | null | undefined;

function getRedis(): Redis | null {
  if (redis !== undefined) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  redis = url && token ? new Redis({ url, token }) : null;
  return redis;
}

function getLimiter(profile: RateLimitProfile): Limiter {
  const cached = cache.get(profile);
  if (cached !== undefined) return cached;
  const instance = getRedis();
  if (!instance) {
    cache.set(profile, null);
    return null;
  }
  const config = PROFILES[profile];
  const limiter = new Ratelimit({
    redis: instance,
    limiter: Ratelimit.slidingWindow(config.limit, config.window),
    prefix: `freelink:${profile}`,
  });
  cache.set(profile, limiter);
  return limiter;
}

/**
 * Fails open: if Upstash is not configured or unreachable, requests are allowed
 * so a missing optional dependency never takes the product down.
 */
export async function rateLimit(
  key: string,
  profile: RateLimitProfile = "default",
): Promise<{ success: boolean; remaining: number }> {
  const limiter = getLimiter(profile);
  if (!limiter) return { success: true, remaining: Number.POSITIVE_INFINITY };

  try {
    const { success, remaining } = await limiter.limit(key);
    return { success, remaining };
  } catch (error) {
    console.error("Rate limit check failed", error);
    return { success: true, remaining: Number.POSITIVE_INFINITY };
  }
}
