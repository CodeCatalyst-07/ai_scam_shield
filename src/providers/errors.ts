export type ProviderErrorKind =
  | "not_configured"
  | "timeout"
  | "rate_limited"
  | "upstream"
  | "invalid_response"
  | "truncated";

/**
 * Safe provider error whose message never contains API keys, URLs with secrets, or raw bodies.
 */
export class ProviderError extends Error {
  public readonly kind: ProviderErrorKind;
  public readonly provider: string;
  public readonly statusCode?: number;

  public constructor(
    kind: ProviderErrorKind,
    provider: string,
    message: string,
    statusCode?: number,
  ) {
    super(message);
    this.name = "ProviderError";
    this.kind = kind;
    this.provider = provider;
    if (statusCode !== undefined) {
      this.statusCode = statusCode;
    }
  }
}
