import { NextResponse, type NextRequest } from "next/server";

const STATIC_CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
] as const;

const SECURITY_HEADERS: ReadonlyArray<readonly [string, string]> = [
  ["X-Content-Type-Options", "nosniff"],
  ["Referrer-Policy", "no-referrer"],
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=()"],
  ["Cross-Origin-Opener-Policy", "same-origin"],
  ["Cross-Origin-Resource-Policy", "same-origin"],
  ["Strict-Transport-Security", "max-age=63072000; includeSubDomains"],
];

/**
 * Attaches strict static CSP (plus `upgrade-insecure-requests` on non-localhost origins)
 * and defense-in-depth HTTP security headers to all matched responses.
 *
 * Note: Per-request nonces conflict with Next.js 16 `cacheComponents: true` PPR static shells,
 * which emit framework chunks at build time without runtime nonces; trade-offs are documented in `docs/SECURITY.md`.
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? request.nextUrl.hostname;
  const isLocalPlainHttp =
    request.nextUrl.protocol === "http:" &&
    (host.startsWith("127.0.0.1") || host.startsWith("localhost"));

  const directives = isLocalPlainHttp
    ? STATIC_CSP_DIRECTIVES
    : [...STATIC_CSP_DIRECTIVES, "upgrade-insecure-requests"];

  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", directives.join("; "));
  for (const [key, value] of SECURITY_HEADERS) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
