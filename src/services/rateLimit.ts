import { createHash } from "node:crypto";

export interface RateLimitConfig {
  readonly maxPerMinute: number;
  readonly salt: string;
  readonly now?: () => Date;
  readonly maxEntries?: number;
}

export interface RateLimitDecision {
  readonly allowed: boolean;
  readonly retryAfterSeconds: number;
}

interface WindowBucket {
  readonly windowId: number;
  count: number;
}

const WINDOW_MS = 60_000;
export const DEFAULT_MAX_ENTRIES = 5_000;
const FALLBACK_CLIENT_IP = "unknown-client";

/**
 * Extracts the first client IP entry from `x-forwarded-for`, falling back to a constant.
 * Never persisted or logged.
 */
export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (!forwarded) return FALLBACK_CLIENT_IP;
  const first = forwarded.split(",")[0]?.trim();
  return first && first.length > 0 ? first : FALLBACK_CLIENT_IP;
}

/**
 * Best-effort per-instance fixed-window rate limiter keyed by salted SHA-256 of client IP.
 */
export class InMemoryRateLimiter {
  private readonly maxPerMinute: number;
  private readonly salt: string;
  private readonly now: () => Date;
  private readonly maxEntries: number;
  private readonly buckets = new Map<string, WindowBucket>();

  public constructor(config: RateLimitConfig) {
    this.maxPerMinute = Math.max(1, config.maxPerMinute);
    this.salt = config.salt;
    this.now = config.now ?? (() => new Date());
    this.maxEntries = Math.max(10, config.maxEntries ?? DEFAULT_MAX_ENTRIES);
  }

  public get size(): number {
    return this.buckets.size;
  }

  public check(clientIp: string): RateLimitDecision {
    const nowMs = this.now().getTime();
    const currentWindowId = Math.floor(nowMs / WINDOW_MS);
    const msIntoWindow = nowMs % WINDOW_MS;
    const retryAfterSeconds = Math.max(1, Math.ceil((WINDOW_MS - msIntoWindow) / 1_000));

    const key = createHash("sha256").update(`${clientIp}:${this.salt}`).digest("hex");
    const existing = this.buckets.get(key);

    if (existing && existing.windowId === currentWindowId) {
      if (existing.count >= this.maxPerMinute) {
        return { allowed: false, retryAfterSeconds };
      }
      existing.count += 1;
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (existing) {
      this.buckets.delete(key);
    }

    this.evictIfNeeded(currentWindowId);
    this.buckets.set(key, { windowId: currentWindowId, count: 1 });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  private evictIfNeeded(currentWindowId: number): void {
    if (this.buckets.size < this.maxEntries) return;

    for (const [k, bucket] of this.buckets.entries()) {
      if (bucket.windowId !== currentWindowId) {
        this.buckets.delete(k);
      }
      if (this.buckets.size < this.maxEntries) {
        return;
      }
    }

    const oldestKey = this.buckets.keys().next().value;
    if (oldestKey !== undefined) {
      this.buckets.delete(oldestKey);
    }
  }
}
