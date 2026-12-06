function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenced?.[1] !== undefined) {
    return fenced[1].trim();
  }
  return trimmed;
}

/**
 * Tolerantly extracts and parses the first balanced JSON object `{...}` from model text,
 * respecting string literals and backslash escapes. Returns `null` when absent or malformed.
 */
export function extractFirstJsonObject(raw: string): unknown | null {
  if (raw.trim().length === 0) {
    return null;
  }

  const candidate = stripMarkdownFences(raw);
  const start = candidate.indexOf("{");
  if (start === -1) {
    return null;
  }

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < candidate.length; i += 1) {
    const ch = candidate[i];
    if (ch === undefined) continue;

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        const jsonSlice = candidate.slice(start, i + 1);
        try {
          return JSON.parse(jsonSlice) as unknown;
        } catch {
          return null;
        }
      }
    }
  }

  return null;
}
