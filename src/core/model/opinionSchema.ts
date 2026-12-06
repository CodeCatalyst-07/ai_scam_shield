import { z } from "zod";
import { RiskLevelSchema, ScamTypeSchema, SignalFamilySchema } from "../types";

export const ModelEvidenceSchema = z.strictObject({
  quote: z.string().min(1).max(200),
  why: z.string().min(1).max(300),
});

/**
 * Strict schema for untrusted LLM responses. Unknown fields and oversized values are rejected.
 */
export const ModelOpinionSchema = z.strictObject({
  scamType: ScamTypeSchema,
  suggestedLevel: RiskLevelSchema,
  confidence: z.enum(["low", "medium", "high"]),
  tactics: z.array(SignalFamilySchema).max(13),
  evidence: z.array(ModelEvidenceSchema).max(6),
  plainSummary: z.string().min(1).max(600),
  missingInfo: z.array(z.string().min(1).max(150)).max(4),
});
