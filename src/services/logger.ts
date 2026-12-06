export interface StructuredLogFields {
  readonly requestId: string;
  readonly route: string;
  readonly status: number;
  readonly inputLength: number;
  readonly level?: string;
  readonly ruleIds?: readonly string[];
  readonly providerStatuses?: Readonly<Record<string, string>>;
  readonly latencyMs: number;
  readonly degraded?: readonly string[];
}

export interface StructuredLogger {
  log(entry: Record<string, unknown>): void;
}

const ALLOWED_LOG_KEYS = new Set<string>([
  "requestId",
  "route",
  "status",
  "inputLength",
  "level",
  "ruleIds",
  "providerStatuses",
  "latencyMs",
  "degraded",
]);

function defaultWriteLine(line: string): void {
  process.stdout.write(`${line}\n`);
}

/**
 * Allowlist-only JSON logger that silently drops any non-allowlisted key
 * (such as `text`, `input`, `body`, `url`, or `key`) so raw user text or secrets are never logged.
 */
export function createLogger(sink: (line: string) => void = defaultWriteLine): StructuredLogger {
  return {
    log(entry: Record<string, unknown>): void {
      const safeRecord: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(entry)) {
        if (ALLOWED_LOG_KEYS.has(key) && value !== undefined) {
          safeRecord[key] = value;
        }
      }
      sink(JSON.stringify(safeRecord));
    },
  };
}
