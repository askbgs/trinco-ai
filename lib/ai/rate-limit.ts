import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/api";
import type { SessionUser } from "@/lib/auth/session";

type Bucket = { hits: number[] };
const buckets = new Map<string, Bucket>();

function envInt(name: string, fallback: number) {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

export const limits = {
  /** Burst limit: requests per minute per client (all users). */
  perMinute: () => envInt("AI_RATE_LIMIT_PER_MINUTE", 8),
  /** Daily AI requests for guests (anonymous). */
  guestDaily: () => envInt("AI_GUEST_DAILY_LIMIT", 20),
  /** Daily AI requests for signed-in users. */
  userDaily: () => envInt("AI_USER_DAILY_LIMIT", 150),
};

/** Stable, privacy-preserving client identifier — raw IPs are never stored. */
export function getClientKey(req: Request, user: SessionUser | null) {
  if (user) return `user:${user.id}`;
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = fwd || req.headers.get("x-real-ip") || "unknown";
  const ua = req.headers.get("user-agent") ?? "";
  const salt = process.env.AUTH_SECRET ?? "trinco";
  return `guest:${createHash("sha256").update(`${salt}|${ip}|${ua}`).digest("hex").slice(0, 32)}`;
}

/** In-memory sliding-window burst limiter (per instance). */
export function checkBurst(key: string, limit = limits.perMinute(), windowMs = 60_000) {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= limit) {
    const retryAfter = Math.ceil((windowMs - (now - bucket.hits[0])) / 1000);
    throw new ApiError(429, "RATE_LIMITED", `Too many requests. Try again in ${retryAfter}s.`, { retryAfter });
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (!b.hits.some((t) => now - t < windowMs)) buckets.delete(k);
  }
}

/** Daily quota backed by the AiUsageLog table (survives restarts, shared across instances). */
export async function checkDailyQuota(key: string, isGuest: boolean) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const used = await db.aiUsageLog.count({ where: { clientKey: key, createdAt: { gte: since } } });
  const limit = isGuest ? limits.guestDaily() : limits.userDaily();
  if (used >= limit) {
    throw new ApiError(
      429,
      "DAILY_LIMIT",
      isGuest ? "Guest AI limit reached for today. Sign in for a higher limit." : "Daily AI limit reached. Please try again tomorrow.",
      { limit, used },
    );
  }
  return { limit, used, remaining: limit - used };
}

export async function enforceAiLimits(req: Request, user: SessionUser | null) {
  const key = getClientKey(req, user);
  checkBurst(key);
  const quota = await checkDailyQuota(key, !user);
  return { key, quota };
}
