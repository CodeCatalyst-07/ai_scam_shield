import type { SignalFamily } from "../types";

export interface RuleExamples {
  readonly positive: readonly string[];
  readonly negative: readonly string[];
}

export interface RuleDefinition {
  readonly id: string;
  readonly family: SignalFamily;
  readonly patterns: readonly RegExp[];
  readonly guard?: (normalisedText: string) => boolean;
  readonly weight: number;
  readonly hardFloor?: "likely" | "critical";
  readonly label: string;
  readonly why: string;
  readonly examples: RuleExamples;
}
