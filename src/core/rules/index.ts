import { ACTION_CHANNEL_INJECTION_NEG_RULES } from "./actionChannelInjectionNeg";
import { AUTHORITY_REWARD_SECRECY_RULES } from "./authorityRewardSecrecy";
import { PAYMENT_CREDENTIALS_RULES } from "./paymentCredentials";
import type { RuleDefinition } from "./types";
import { URGENCY_FEAR_RULES } from "./urgencyFear";

export type { RuleDefinition, RuleExamples } from "./types";
export { runRules } from "./engine";

/**
 * Complete catalogue of deterministic scam-detection and negative-evidence rules.
 */
export const ALL_RULES: readonly RuleDefinition[] = [
  ...URGENCY_FEAR_RULES,
  ...AUTHORITY_REWARD_SECRECY_RULES,
  ...PAYMENT_CREDENTIALS_RULES,
  ...ACTION_CHANNEL_INJECTION_NEG_RULES,
];
