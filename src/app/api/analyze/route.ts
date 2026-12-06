import { createAnalyzeHttpHandler } from "@/services/analyzeHttp";

export const maxDuration = 30;

const handlePostAnalyze = createAnalyzeHttpHandler();

/**
 * Stateless analysis endpoint for inspecting suspicious messages, links, or pasted email headers.
 */
export async function POST(request: Request): Promise<Response> {
  return handlePostAnalyze(request);
}
