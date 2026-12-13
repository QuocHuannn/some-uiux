import type { BetterAuthRateLimitStorage } from "@better-auth/core";
import { hashKey } from "./util";

/** Paths whose limits must hold exactly (sign-in): counted in D1. Everything else uses the native limiter binding. */
const SIGN_IN_PATH = /\|\/(sign-in\/|magic-link\/|callback\/)/;

/**
 * Better Auth rate-limit storage. Sign-in paths: one atomic D1 upsert per request counts the hit and resets an elapsed
 * window, so concurrent requests cannot slip past a stale read; keys (IP + path) are stored as salted hashes, never
 * raw, and rows older than a day are removed by the daily cron. Other paths: the Workers rate-limit binding
 * (AUTH_LIMITER, its own fixed limit), which costs no database write.
 */
export function authRateLimitStorage(env: Env): BetterAuthRateLimitStorage {
  return {
    async consume(key, rule) {
      const hashed = await hashKey(env.BETTER_AUTH_SECRET, `rl:${key}`);
      if (!SIGN_IN_PATH.test(key)) {
        const { success } = await env.AUTH_LIMITER.limit({ key: hashed });
        return success ? { allowed: true, retryAfter: null } : { allowed: false, retryAfter: 60 };
      }
      const now = Math.floor(Date.now() / 1000);
      const row = await env.DB.prepare(
        `INSERT INTO "rate_limit" ("key", "count", "windowStart") VALUES (?1, 1, ?2)
         ON CONFLICT ("key") DO UPDATE SET
           "count" = CASE WHEN ?2 - "windowStart" >= ?3 THEN 1 ELSE "count" + 1 END,
           "windowStart" = CASE WHEN ?2 - "windowStart" >= ?3 THEN ?2 ELSE "windowStart" END
         RETURNING "count", "windowStart"`,
      )
        .bind(hashed, now, rule.window)
        .first<{ count: number; windowStart: number }>();
      if (!row || row.count <= rule.max) return { allowed: true, retryAfter: null };
      return { allowed: false, retryAfter: Math.max(1, row.windowStart + rule.window - now) };
    },
  };
}

/**
 * Counts one more use of `key` today (UTC) and says whether it is still within `limit`. Used for the sign-in email
 * caps: per address (keyed by an HMAC of it) and for the whole service.
 */
export async function withinDailyCap(env: Env, key: string, limit: number): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  const row = await env.DB.prepare(
    `INSERT INTO "mail_quota" ("key", "day", "count") VALUES (?1, ?2, 1)
     ON CONFLICT ("key") DO UPDATE SET
       "count" = CASE WHEN "day" = ?2 THEN "count" + 1 ELSE 1 END,
       "day" = ?2
     RETURNING "count"`,
  )
    .bind(key, day)
    .first<{ count: number }>();
  return !!row && row.count <= limit;
}
