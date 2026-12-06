import { connection, NextResponse } from "next/server";
import { getServerEnv } from "@/config/env";
import packageJson from "../../../../package.json";

export interface HealthResponseBody {
  readonly status: "ok";
  readonly version: string;
  readonly services: {
    readonly jarvis: boolean;
    readonly safeBrowsing: boolean;
    readonly gemini: boolean;
  };
}

/**
 * Reports service liveness and non-sensitive configuration readiness without caching.
 */
export async function GET(): Promise<NextResponse<HealthResponseBody>> {
  // Opt out of static prerendering under Cache Components so runtime env changes are reflected.
  await connection();

  const env = getServerEnv();

  return NextResponse.json(
    {
      status: "ok",
      version: packageJson.version,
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
