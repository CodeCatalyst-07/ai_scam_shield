/**
 * Numeric thresholds and caps for deterministic scoring and floor/cap fusion.
 * Kept in one module so calibration changes are transparent and auditable.
 */

/** Maximum positive score any single signal family can contribute, preventing noisy repetition from dominating. */
export const PER_FAMILY_CAP = 45;

/** Maximum negative reduction allowed from NEG rules (such as standard OTP notices). */
export const NEG_TOTAL_CAP = -30;

/** Any URL finding at or above this weight disables negative-evidence reductions. */
export const URL_NEG_OVERRIDE_WEIGHT = 15;

/** Minimum score thresholds for deterministic risk bands. */
export const SCORE_BANDS = {
  cautionMin: 15,
  likelyMin: 35,
  criticalMin: 60,
} as const;

/** Tiny reduction when all checked URLs return `not_listed`; never overrides floors. */
export const REPUTATION_NOT_LISTED_DELTA = -3;

/** Inputs shorter than this character count default to low confidence unless a strong floor exists. */
export const SHORT_INPUT_CONFIDENCE_CHARS = 30;
