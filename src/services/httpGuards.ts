function resolveRequestHost(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = request.headers.get("host")?.trim();
  const rawHost = (forwardedHost || hostHeader || "").toLowerCase();
  if (rawHost.length > 0) {
    return rawHost;
  }

  try {
    return new URL(request.url).host.toLowerCase();
  } catch {
    return "";
  }
}

/**
 * Validates same-origin CSRF defenses using `Origin`, falling back to `Referer`
 * when `Origin` is absent; non-browser callers omitting both headers are allowed.
 */
export function isOriginAllowed(request: Request): boolean {
  const requestHost = resolveRequestHost(request);
  if (requestHost.length === 0) {
    return false;
  }

  const originHeader = request.headers.get("origin");
  if (originHeader !== null) {
    try {
      const originHost = new URL(originHeader).host.toLowerCase();
      return originHost.length > 0 && originHost === requestHost;
    } catch {
      return false;
    }
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader !== null) {
    try {
      const refererHost = new URL(refererHeader).host.toLowerCase();
      return refererHost.length > 0 && refererHost === requestHost;
    } catch {
      return false;
    }
  }

  return true;
}

/**
 * Streams request body bytes up to `maxBytes`, aborting early if either
 * `Content-Length` or the streamed byte total exceeds the limit.
 */
export async function readBoundedBody(
  request: Request,
  maxBytes: number,
): Promise<{ readonly ok: true; readonly text: string } | { readonly ok: false }> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return { ok: false };
    }
  }

  const body = request.body;
  if (!body) {
    return { ok: true, text: "" };
  }

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      try {
        await reader.cancel();
      } catch {
        // Ignore stream cancellation error on early abort.
      }
      return { ok: false };
    }
    chunks.push(value);
  }

  const combined = Buffer.concat(chunks.map((c) => Buffer.from(c)));
  return { ok: true, text: combined.toString("utf8") };
}
