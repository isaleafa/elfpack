import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** 32 bytes of entropy → 43-char base64url token (dual-credential safe). */
export const TOKEN_BYTES = 32;

export function generateToken(byteLength: number = TOKEN_BYTES): string {
  return randomBytes(byteLength).toString("base64url");
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

const HEX_PATTERN = /^[0-9a-f]+$/i;

/** Constant-time comparison for hex digests. Length / alphabet mismatch fails closed. */
export function timingSafeEqualHex(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length === 0 || a.length !== b.length) return false;
  if (!HEX_PATTERN.test(a) || !HEX_PATTERN.test(b)) return false;
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export interface RateLimitOptions {
  /** Max hits allowed inside the sliding window. Default: 10. */
  limit?: number;
  /** Sliding window size in ms. Default: 1 hour. */
  windowMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Timestamp (ms) when the oldest hit leaves the window. */
  resetAt: number;
  retryAfterMs: number;
}

const DEFAULT_LIMIT = 10;
const DEFAULT_WINDOW_MS = 60 * 60 * 1000;
const MAX_BUCKETS = 10_000;

interface RateLimitBucket {
  hits: number[];
  windowMs: number;
}

const buckets = new Map<string, RateLimitBucket>();
let lastSweep = 0;

function sweep(now: number, windowMs: number): void {
  if (now - lastSweep < Math.min(windowMs, 60_000) && buckets.size <= MAX_BUCKETS) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    const cutoff = now - bucket.windowMs;
    const live = bucket.hits.filter((timestamp) => timestamp > cutoff);
    if (live.length === 0) buckets.delete(key);
    else bucket.hits = live;
  }
  // Under a flood of unique keys, fail closed on memory rather than OOM.
  if (buckets.size > MAX_BUCKETS) buckets.clear();
}

/**
 * In-process sliding-window limiter (per IP / per action key).
 * Good enough for a single-region 48h MVP; no external Redis dependency.
 */
export function checkRateLimit(key: string, options: RateLimitOptions = {}): RateLimitResult {
  const limit = options.limit ?? DEFAULT_LIMIT;
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const now = Date.now();

  sweep(now, windowMs);

  const cutoff = now - windowMs;
  const existing = buckets.get(key);
  const hits = (existing?.hits ?? []).filter((timestamp) => timestamp > cutoff);
  const allowed = hits.length < limit;
  if (allowed) hits.push(now);
  buckets.set(key, { hits, windowMs });

  const oldest = hits.length > 0 ? hits[0]! : now;
  const resetAt = oldest + windowMs;

  return {
    allowed,
    limit,
    remaining: Math.max(0, limit - hits.length),
    resetAt,
    retryAfterMs: allowed ? 0 : Math.max(0, resetAt - now),
  };
}

/** Test / local-dev helper: drop all limiter state. */
export function clearRateLimits(): void {
  buckets.clear();
  lastSweep = 0;
}

/** Hard privacy headers for the sender's private result page + its API. */
export const PRIVATE_RESULT_HEADERS: Readonly<Record<string, string>> = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};
