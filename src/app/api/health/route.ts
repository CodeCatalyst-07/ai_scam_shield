import { connection, NextResponse } from "next/server";
import {
  getServerEnv,
  type LlmFallbackProviderName,
  type LlmProviderName,
} from "@/config/env";
import packageJson from "../../../../package.json";

export interface HealthResponseBody {
  readonly status: "ok";
  readonly version: string;
  readonly llmProvider: LlmProviderName;
  readonly llmFallback: LlmFallbackProviderName;
  readonly services: {
    readonly jarvis: boolean;
    readonly safeBrowsing: boolean;
    readonly gemini: boolean;
  };
}

/**
 * Reports service liveness, active/fallback provider names, and non-sensitive configuration readiness.
 */
export async function GET(): Promise<NextResponse<HealthResponseBody>> {
  // Opt out of static prerendering under Cache Components so runtime env changes are reflected.
  await connection();

  const env = getServerEnv();

  return NextResponse.json(
    {
      status: "ok",
      version: packageJson.version,
      llmProvider: env.llmProvider,
      llmFallback: env.llmFallbackProvider,
      services: {
        jarvis: env.jarvis.credentials.status === "configured",
        safeBrowsing: env.safeBrowsing.credentials.status === "configured",
        gemini: env.gemini.credentials.status === "configured",
      },
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
