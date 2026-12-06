import type { ReputationResult, UrlReputationPort } from "@/core";
import { fetchJson } from "./http";

export interface SafeBrowsingConfig {
  readonly apiKey: string;
  readonly timeoutMs: number;
  readonly maxUrls: number;
  readonly clientVersion?: string;
  readonly now?: () => Date;
  readonly fetchFn?: typeof fetch;
  readonly sleep?: (ms: number) => Promise<void>;
}

interface SafeBrowsingThreatMatch {
  readonly threatType?: string;
  readonly threat?: { readonly url?: string };
  readonly cacheDuration?: string;
}

interface SafeBrowsingFindResponse {
  readonly matches?: readonly SafeBrowsingThreatMatch[];
}

interface CacheEntry {
  readonly result: ReputationResult;
  readonly expiresAtMs: number;
}

const SAFE_BROWSING_ENDPOINT = "https://safebrowsing.googleapis.com/v4/threatMatches:find";
const MAX_CACHE_ENTRIES = 200;
const MAX_LISTED_TTL_MS = 30 * 60_000;
const NOT_LISTED_TTL_MS = 5 * 60_000;

const THREAT_TYPES = [
  "MALWARE",
  "SOCIAL_ENGINEERING",
  "UNWANTED_SOFTWARE",
  "POTENTIALLY_HARMFUL_APPLICATION",
] as const;

function parseCacheDurationMs(rawDuration: string | undefined): number {
  if (!rawDuration) return MAX_LISTED_TTL_MS;
  const match = /^(\d+(?:\.\d+)?)s$/i.exec(rawDuration.trim());
  if (!match) return MAX_LISTED_TTL_MS;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  return Math.min(MAX_LISTED_TTL_MS, Math.round(seconds * 1_000));
}

/**
 * Normalises a URL to `http(s)` without query string or fragment to avoid leaking
 * tokens/PII inside URL query parameters (accepting a small recall trade-off on query-keyed pages).
 */
export function stripUrlQueryAndFragment(rawUrl: string): string | null {
  const refanged = rawUrl
    .trim()
    .replace(/^hxxp(s?):\/\//i, "http$1://")
    .replace(/\[\.\]/g, ".")
    .replace(/\(\.\)/g, ".");
  const candidate = /^https?:\/\//i.test(refanged)
    ? refanged
    : /^[a-z0-9.-]+\.[a-z]{2,15}(?:\/|$)/i.test(refanged)
      ? `https://${refanged}`
      : null;

  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return null;
  }
}

/**
 * Google Safe Browsing Lookup API v4 adapter (`UrlReputationPort`).
 * Batches URLs into one POST request, honors cacheDuration (<= 30m), and degrades cleanly on error.
 */
export class SafeBrowsingUrlReputation implements UrlReputationPort {
  private readonly config: SafeBrowsingConfig;
  private readonly cache = new Map<string, CacheEntry>();
  private lastCheckFailed = false;

  public constructor(config: SafeBrowsingConfig) {
    this.config = config;
  }

  public didLastCheckFail(): boolean {
    return this.lastCheckFailed;
  }

  public async check(urls: readonly string[]): Promise<ReputationResult[]> {
    this.lastCheckFailed = false;
    const nowMs = (this.config.now ?? (() => new Date()))().getTime();

    const sanitizedPairs = urls
      .slice(0, Math.max(0, this.config.maxUrls))
      .map((original) => ({
        original,
        stripped: stripUrlQueryAndFragment(original),
      }));

    const uncachedUrls: string[] = [];
    const uncachedSeen = new Set<string>();
    const resultsByOriginal = new Map<string, ReputationResult>();

    for (const pair of sanitizedPairs) {
      if (pair.stripped === null) {
        resultsByOriginal.set(pair.original, { url: pair.original, verdict: "unknown" });
        continue;
      }

      const cached = this.cache.get(pair.stripped);
      if (cached && cached.expiresAtMs > nowMs) {
        resultsByOriginal.set(pair.original, {
          ...cached.result,
          url: pair.original,
        });
      } else {
        if (cached) {
          this.cache.delete(pair.stripped);
        }
        if (!uncachedSeen.has(pair.stripped)) {
          uncachedSeen.add(pair.stripped);
          uncachedUrls.push(pair.stripped);
        }
      }
    }

    if (uncachedUrls.length > 0) {
      try {
        const response = await fetchJson<SafeBrowsingFindResponse>(SAFE_BROWSING_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": this.config.apiKey,
          },
          body: {
            client: {
              clientId: "ai-scam-shield",
              clientVersion: this.config.clientVersion ?? "0.1.0",
            },
            threatInfo: {
              threatTypes: THREAT_TYPES,
              platformTypes: ["ANY_PLATFORM"],
              threatEntryTypes: ["URL"],
              threatEntries: uncachedUrls.map((url) => ({ url })),
            },
          },
          timeoutMs: this.config.timeoutMs,
          provider: "safe_browsing",
          ...(this.config.fetchFn !== undefined ? { fetchFn: this.config.fetchFn } : {}),
          ...(this.config.sleep !== undefined ? { sleep: this.config.sleep } : {}),
        });

        const matchesByStripped = new Map<
          string,
          { readonly threatTypes: Set<string>; readonly ttlMs: number }
        >();

        for (const match of response.matches ?? []) {
          const matchedUrl = match.threat?.url;
          if (!matchedUrl) continue;
          const existing = matchesByStripped.get(matchedUrl) ?? {
            threatTypes: new Set<string>(),
            ttlMs: MAX_LISTED_TTL_MS,
          };
          if (match.threatType) {
            existing.threatTypes.add(match.threatType);
          }
          const durationMs = parseCacheDurationMs(match.cacheDuration);
          matchesByStripped.set(matchedUrl, {
            threatTypes: existing.threatTypes,
            ttlMs: Math.min(existing.ttlMs, durationMs),
          });
        }

        for (const strippedUrl of uncachedUrls) {
          const matchInfo = matchesByStripped.get(strippedUrl);
          if (matchInfo) {
            const threatTypes = Array.from(matchInfo.threatTypes);
            this.setCache(strippedUrl, {
              result: { url: strippedUrl, verdict: "listed", threatTypes },
              expiresAtMs: nowMs + matchInfo.ttlMs,
            });
          } else {
            this.setCache(strippedUrl, {
              result: { url: strippedUrl, verdict: "not_listed" },
              expiresAtMs: nowMs + NOT_LISTED_TTL_MS,
            });
          }
        }
      } catch {
        this.lastCheckFailed = true;
        return sanitizedPairs.map((pair) => {
          const existing = resultsByOriginal.get(pair.original);
          return existing ?? { url: pair.original, verdict: "unknown" };
        });
      }
    }

    return sanitizedPairs.map((pair) => {
      const existing = resultsByOriginal.get(pair.original);
      if (existing) return existing;
      if (pair.stripped !== null) {
        const cached = this.cache.get(pair.stripped);
        if (cached) {
          return { ...cached.result, url: pair.original };
        }
      }
      return { url: pair.original, verdict: "unknown" };
    });
  }

  private setCache(key: string, entry: CacheEntry): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }
    this.cache.set(key, entry);
  }
}
