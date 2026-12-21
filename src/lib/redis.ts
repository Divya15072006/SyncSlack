import { Redis } from "@upstash/redis";

// Reads UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN automatically
export const redis = Redis.fromEnv();

// Helper for consistent, namespaced cache keys
export function analyticsCacheKey(workspaceId: string) {
  return `syncslack:analytics:${workspaceId}`;
}

export async function invalidateAnalyticsCache(workspaceId: string) {
  try {
    await redis.del(analyticsCacheKey(workspaceId));
  } catch (err) {
    // Log but don't fail the user's write request if Redis is briefly unreachable
    console.error("Failed to invalidate analytics cache:", err);
  }
}