import { redact } from "../redact/redact";
import { extractEntities } from "../text/extract";
import { normalizeText } from "../text/normalize";
import {
  RISK_LEVEL_LABELS,
  type RiskLevel,
  type ScamType,
  type SignalFamily,
  type Span,
  type UserAction,
} from "../types";
import { defangUrl } from "../url/parse";

export interface SummarySource {
  readonly level: RiskLevel;
  readonly label?: string;
  readonly levelLabel?: string;
  readonly scamType: ScamType;
  readonly findings: ReadonlyArray<{
    readonly family: SignalFamily;
    readonly label: string;
    readonly spans: readonly Span[];
  }>;
}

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
 * Generates a plain-text complaint summary from `SummarySource` (satisfied by both
 * `FinalAnalysis` and client `AnalyzeResponse["analysis"]`) and user text.
 * Runs purely on the client or server without importing rule regex catalogues.
 */
export function buildReportSummary(
  source: SummarySource,
  inputOrRedactedText: string,
  action: UserAction,
  now: () => Date,
): string {
  const safeRedacted = redact(inputOrRedactedText).redactedText;
  const normalised = normalizeText(safeRedacted);
  const entities = extractEntities(normalised, safeRedacted, 10);

  const defangedLinks = [
    ...entities.urls.map((u) => defangUrl(u.value)),
    ...entities.upiLinks.map((u) => defangUrl(u.value)),
  ];

  const keyPhrases: string[] = [];
  for (const finding of source.findings) {
    if (finding.family === "NEG") continue;
    for (const span of finding.spans) {
      if (span.end > span.start && span.end <= inputOrRedactedText.length) {
        const rawSnippet = inputOrRedactedText.slice(span.start, span.end).trim();
        const safeSnippet = redact(rawSnippet).redactedText.trim();
        if (safeSnippet.length > 0 && !keyPhrases.includes(safeSnippet)) {
          keyPhrases.push(safeSnippet);
        }
      }
    }
    if (keyPhrases.length === 0 && finding.label.trim().length > 0) {
      keyPhrases.push(finding.label.trim());
    }
    if (keyPhrases.length >= 5) break;
  }

  const levelLabel = source.levelLabel ?? source.label ?? RISK_LEVEL_LABELS[source.level];

  const lines: string[] = [
    "AI Scam Shield — Incident Summary",
    `Timestamp: ${now().toISOString()}`,
    `Risk Assessment: ${levelLabel} (${source.level})`,
    `Suspected Category: ${source.scamType}`,
    `User Action Reported: ${USER_ACTION_TEXT[action]}`,
    `Key Phrases (Redacted): ${keyPhrases.length > 0 ? keyPhrases.map((p) => `"${p}"`).join(", ") : "None highlighted"}`,
    `Links Found (Defanged): ${defangedLinks.length > 0 ? defangedLinks.join(", ") : "None"}`,
    "Keep the original screenshots and transaction IDs.",
  ];

  return lines.join("\n");
}
