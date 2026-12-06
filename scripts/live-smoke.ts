import fs from "node:fs";
import path from "node:path";

function loadDotEnvLocal(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined || process.env[key] === "") {
      process.env[key] = value;
    }
  }
}

async function timedProbe(
  name: string,
  fn: () => Promise<number>,
): Promise<{ readonly name: string; readonly status: string; readonly latencyMs: number }> {
  const start = performance.now();
  try {
    const httpStatus = await fn();
    return {
      name,
      status: `http_${httpStatus}`,
      latencyMs: Math.round(performance.now() - start),
    };
  } catch (err) {
    const label = err instanceof Error ? err.name : "error";
    return {
      name,
      status: `failed_${label}`,
      latencyMs: Math.round(performance.now() - start),
    };
  }
}

async function main(): Promise<void> {
  loadDotEnvLocal();
  const safeBrowsingTestUrl =
    process.argv[2] ?? "http://testsafebrowsing.appspot.com/s/phishing.html";

  const results: Array<{ name: string; status: string; latencyMs: number }> = [];

  const jarvisKey = process.env.JARVISLABS_API_KEY?.trim();
  if (jarvisKey) {
    const baseUrl = (process.env.JARVISLABS_BASE_URL || "https://models.jarvislabs.net/v1").replace(
      /\/+$/,
      "",
    );
    const model = process.env.JARVISLABS_MODEL || "gemma-4-31b-it";
    results.push(
      await timedProbe("jarvis", async () => {
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${jarvisKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [{ role: "user", content: 'Reply with {"ok":true}' }],
            temperature: 0,
            max_tokens: 32,
            chat_template_kwargs: { enable_thinking: false },
          }),
          signal: AbortSignal.timeout(15_000),
        });
        await res.text();
        return res.status;
      }),
    );
  } else {
    results.push({ name: "jarvis", status: "not_configured", latencyMs: 0 });
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    results.push(
      await timedProbe("gemini", async () => {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": geminiKey,
            },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: "Say ok." }] }],
              generationConfig: { temperature: 0, maxOutputTokens: 16 },
            }),
            signal: AbortSignal.timeout(10_000),
          },
        );
        await res.text();
        return res.status;
      }),
    );
  } else {
    results.push({ name: "gemini", status: "not_configured", latencyMs: 0 });
  }

  const sbKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim();
  if (sbKey) {
    results.push(
      await timedProbe("safe_browsing", async () => {
        const res = await fetch("https://safebrowsing.googleapis.com/v4/threatMatches:find", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": sbKey,
          },
          body: JSON.stringify({
            client: { clientId: "ai-scam-shield", clientVersion: "0.1.0" },
            threatInfo: {
              threatTypes: ["SOCIAL_ENGINEERING"],
              platformTypes: ["ANY_PLATFORM"],
              threatEntryTypes: ["URL"],
              threatEntries: [{ url: safeBrowsingTestUrl }],
            },
          }),
          signal: AbortSignal.timeout(6_000),
        });
        await res.text();
        return res.status;
      }),
    );
  } else {
    results.push({ name: "safe_browsing", status: "not_configured", latencyMs: 0 });
  }

  process.stdout.write(`${JSON.stringify({ smoke: results }, null, 2)}\n`);
}

void main();
