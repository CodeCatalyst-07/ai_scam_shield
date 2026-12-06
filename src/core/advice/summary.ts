import { redact } from "../redact/redact";
import { ALL_RULES, runRules } from "../rules";
import { extractEntities } from "../text/extract";
import { normalizeText } from "../text/normalize";
import type { FinalAnalysis, UserAction } from "../types";
import { defangUrl } from "../url/parse";

const USER_ACTION_TEXT: Readonly<Record<UserAction, string>> = {
  nothing_yet: "Have not clicked, replied, or shared anything yet",
  clicked_link: "Clicked a link in the message",
  replied: "Replied to the sender",
  shared_otp: "Shared an OTP",
  shared_card_or_pin: "Shared card details or PIN",
  paid_money: "Sent or paid money",
  installed_app: "Installed an app requested by the sender",
  on_call_now: "Currently on a phone or video call with the sender",
};

/**
 * Generates a plain-text complaint summary from already-redacted input and final analysis.
 * Re-applies redaction defensively and extracts key phrases directly from the redacted text
 * so raw sensitive values are never included and offsets never drift.
 */
export function buildReportSummary(
  finalAnalysis: FinalAnalysis,
  redactedInput: string,
  action: UserAction,
  now: () => Date,
): string {
  const safeRedacted = redact(redactedInput).redactedText;
  const normalised = normalizeText(safeRedacted);
  const entities = extractEntities(normalised, safeRedacted, 10);

  const defangedLinks = [
    ...entities.urls.map((u) => defangUrl(u.value)),
    ...entities.upiLinks.map((u) => defangUrl(u.value)),
  ];

  const redactedFindings = runRules(normalised, safeRedacted, ALL_RULES);
  const keyPhrases: string[] = [];
  for (const finding of redactedFindings) {
    if (finding.family === "NEG") continue;
    for (const span of finding.spans) {
      if (span.end > span.start && span.end <= safeRedacted.length) {
        const snippet = safeRedacted.slice(span.start, span.end).trim();
        if (snippet.length > 0 && !keyPhrases.includes(snippet)) {
          keyPhrases.push(snippet);
        }
      }
    }
    if (keyPhrases.length >= 5) break;
  }

  const lines: string[] = [
    "AI Scam Shield — Incident Summary",
    `Timestamp: ${now().toISOString()}`,
    `Risk Assessment: ${finalAnalysis.levelLabel} (${finalAnalysis.level})`,
    `Suspected Category: ${finalAnalysis.scamType}`,
    `User Action Reported: ${USER_ACTION_TEXT[action]}`,
    `Key Phrases (Redacted): ${keyPhrases.length > 0 ? keyPhrases.map((p) => `"${p}"`).join(", ") : "None highlighted"}`,
    `Links Found (Defanged): ${defangedLinks.length > 0 ? defangedLinks.join(", ") : "None"}`,
    "Keep the original screenshots and transaction IDs.",
  ];

  return lines.join("\n");
}
