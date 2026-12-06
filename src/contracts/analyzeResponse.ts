import "./zodCsp";
import { z } from "zod";
import { InputKindSchema, RiskLevelSchema, ScamTypeSchema, SignalFamilySchema } from "@/core/types";

export const TRANSLATION_LANGUAGES = [
  "hi",
  "mr",
  "bn",
  "ta",
  "te",
  "gu",
  "kn",
  "ml",
  "pa",
] as const;

export type TranslationLanguage = (typeof TRANSLATION_LANGUAGES)[number];
export type SupportedRequestLanguage = "en" | TranslationLanguage;

export const AnalyzeRequestSchema = z.strictObject({
  kind: InputKindSchema,
  text: z.string(),
  senderHint: z.string().optional(),
  language: z.enum(["en", ...TRANSLATION_LANGUAGES]).optional(),
});

export type AnalyzeRequestBody = z.infer<typeof AnalyzeRequestSchema>;

export const DegradedReasonSchema = z.enum([
  "model_unavailable",
  "reputation_unavailable",
  "translation_unavailable",
]);
export type DegradedReason = z.infer<typeof DegradedReasonSchema>;

const SpanSchema = z.strictObject({
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
});

const TacticScoreSchema = z.strictObject({
  score: z.number(),
  level: z.enum(["none", "some", "strong"]),
});

const StatedNoteSchema = z.strictObject({
  id: z.string(),
  text: z.string(),
});

export const AnalyzeResponseSchema = z.strictObject({
  schemaVersion: z.literal(1),
  analysis: z.strictObject({
    level: RiskLevelSchema,
    label: z.string(),
    confidence: z.enum(["low", "medium", "high"]),
    scamType: ScamTypeSchema,
    findings: z.array(
      z.strictObject({
        ruleId: z.string(),
        family: SignalFamilySchema,
        weight: z.number(),
        label: z.string(),
        why: z.string(),
        spans: z.array(SpanSchema),
      }),
    ),
    tacticMeter: z.strictObject({
      urgency: TacticScoreSchema,
      fear: TacticScoreSchema,
      authority: TacticScoreSchema,
      reward: TacticScoreSchema,
      secrecy: TacticScoreSchema,
      payment: TacticScoreSchema,
    }),
    whatWouldChangeThis: z.array(StatedNoteSchema),
    missingInfo: z.array(StatedNoteSchema),
  }),
  evidence: z.array(
    z.strictObject({
      quote: z.string(),
      spans: z.array(SpanSchema),
      why: z.string(),
    }),
  ),
  modelSummary: z.string().nullable(),
  linksChecked: z.array(
    z.strictObject({
      display: z.string(),
      verdict: z.enum(["listed", "not_listed", "unknown"]),
      threatTypes: z.array(z.string()).optional(),
      googleDerived: z.boolean(),
    }),
  ),
  translation: z.strictObject({
    language: z.enum(["en", ...TRANSLATION_LANGUAGES]),
    translated: z.boolean(),
  }),
  translated: z
    .strictObject({
      language: z.enum(TRANSLATION_LANGUAGES),
      summary: z.string(),
      evidenceWhys: z.array(z.string()),
    })
    .nullable(),
  meta: z.strictObject({
    usedModel: z.boolean(),
    modelProvider: z.enum(["jarvis", "gemini"]).nullable(),
    reputationChecked: z.boolean(),
    degraded: z.array(DegradedReasonSchema),
    durationMs: z.number().nonnegative(),
    requestId: z.string(),
  }),
});

export type AnalyzeResponse = z.infer<typeof AnalyzeResponseSchema>;
