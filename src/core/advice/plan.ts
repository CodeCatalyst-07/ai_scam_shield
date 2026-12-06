import type { ActionPlan, AdviceStep, RiskLevel, ScamType, UserAction } from "../types";
import { CHANNELS } from "./channels";
import { STEPS, type StepId } from "./steps";

export interface BuildActionPlanInput {
  readonly level: RiskLevel;
  readonly scamType: ScamType;
  readonly action: UserAction;
  readonly mode?: "standard" | "simple";
  readonly hasBankBrand?: boolean;
}

const ACTION_REASSURANCE: Readonly<Record<UserAction, string | undefined>> = {
  nothing_yet: undefined,
  clicked_link: undefined,
  replied: undefined,
  shared_otp:
    "Stay calm—acting fast helps protect your account. Follow these steps one by one right now.",
  shared_card_or_pin:
    "Stay calm—freezing your card or UPI right away is the most effective step you can take.",
  paid_money:
    "You are not alone—many people are targeted by these tactics. Focus on the immediate steps below to alert your bank and authorities.",
  installed_app:
    "Stay calm—disconnecting from the internet and removing the app stops remote access.",
  on_call_now:
    "You are in control—hang up right away. No legitimate caller can punish you for ending a call to verify.",
};

const BASE_STEPS_BY_ACTION = {
  nothing_yet: [
    "DONT_CLICK_OR_REPLY",
    "VERIFY_VIA_OFFICIAL_APP",
    "REPORT_CHAKSU",
    "SCREENSHOT_BEFORE_DELETING",
  ],
  clicked_link: [
    "STOP_ENGAGING",
    "VERIFY_VIA_OFFICIAL_APP",
    "CHANGE_PASSWORDS_NEW_DEVICE",
    "REPORT_PHISHING_SITE",
    "SCREENSHOT_BEFORE_DELETING",
  ],
  replied: [
    "STOP_ENGAGING",
    "SCREENSHOT_BEFORE_DELETING",
    "REPORT_CHAKSU",
    "VERIFY_VIA_OFFICIAL_APP",
  ],
  shared_otp: [
    "CALL_BANK_NOW",
    "BLOCK_CARD_AND_UPI",
    "CHANGE_PASSWORDS_NEW_DEVICE",
    "CALL_1930",
    "SCREENSHOT_BEFORE_DELETING",
    "FILE_CYBERCRIME_COMPLAINT",
  ],
  shared_card_or_pin: [
    "CALL_BANK_NOW",
    "BLOCK_CARD_AND_UPI",
    "CHANGE_PASSWORDS_NEW_DEVICE",
    "CALL_1930",
    "SCREENSHOT_BEFORE_DELETING",
    "FILE_CYBERCRIME_COMPLAINT",
  ],
  paid_money: [
    "CALL_BANK_NOW",
    "CALL_1930",
    "FILE_CYBERCRIME_COMPLAINT",
    "SCREENSHOT_BEFORE_DELETING",
    "BEWARE_RECOVERY_SCAMS",
    "STOP_ENGAGING",
  ],
  installed_app: [
    "UNINSTALL_APP_AND_REVOKE_PERMISSIONS",
    "CHANGE_PASSWORDS_NEW_DEVICE",
    "CALL_BANK_NOW",
    "BLOCK_CARD_AND_UPI",
    "CALL_1930",
    "SCREENSHOT_BEFORE_DELETING",
  ],
  on_call_now: [
    "HANG_UP_AND_CALLBACK_OFFICIAL",
    "STOP_ENGAGING",
    "WARN_FAMILY",
    "SCREENSHOT_BEFORE_DELETING",
    "REPORT_CHAKSU",
  ],
} as const satisfies Record<UserAction, readonly StepId[]>;

const SCAM_TYPE_EXTRAS = {
  upi_collect: ["BLOCK_CARD_AND_UPI", "VERIFY_VIA_OFFICIAL_APP"],
  kyc_bank_block: ["VERIFY_VIA_OFFICIAL_APP", "BANK_IN_DOMAIN_ADVISORY", "REPORT_PHISHING_SITE"],
  fake_courier: ["VERIFY_VIA_OFFICIAL_APP", "REPORT_CHAKSU"],
  fake_job: ["STOP_ENGAGING", "BEWARE_RECOVERY_SCAMS"],
  investment: ["STOP_ENGAGING", "BEWARE_RECOVERY_SCAMS"],
  loan_app: ["UNINSTALL_APP_AND_REVOKE_PERMISSIONS", "SCREENSHOT_BEFORE_DELETING", "WARN_FAMILY"],
  lottery_prize: ["STOP_ENGAGING", "REPORT_CHAKSU"],
  fake_customer_care: ["VERIFY_VIA_OFFICIAL_APP", "REPORT_CHAKSU"],
  qr_code: ["BLOCK_CARD_AND_UPI", "STOP_ENGAGING"],
  official_impersonation: ["NO_AGENCY_ASKS_MONEY_ON_CALL", "WARN_FAMILY"],
  tech_support: ["UNINSTALL_APP_AND_REVOKE_PERMISSIONS", "CHANGE_PASSWORDS_NEW_DEVICE"],
  romance_sextortion: ["STOP_ENGAGING", "SCREENSHOT_BEFORE_DELETING", "FILE_CYBERCRIME_COMPLAINT"],
  fake_ecommerce: ["VERIFY_VIA_OFFICIAL_APP", "REPORT_PHISHING_SITE"],
  otp_theft: ["CALL_BANK_NOW", "CHANGE_PASSWORDS_NEW_DEVICE"],
  voice_impersonation: ["WARN_FAMILY", "STOP_ENGAGING"],
  utility_challan: ["VERIFY_VIA_OFFICIAL_APP", "REPORT_PHISHING_SITE"],
  unknown: ["VERIFY_VIA_OFFICIAL_APP"],
} as const satisfies Record<ScamType, readonly StepId[]>;

const HEADLINES: Readonly<Record<RiskLevel, string>> = {
  low: "No obvious warning signs found—here is how to stay cautious",
  caution: "Be careful—take a moment to verify before acting",
  likely: "This looks like a scam—recommended next steps",
  critical: "Strong scam indicators detected—act carefully using these steps",
};

function toAdviceStep(order: number, stepId: StepId, mode: "standard" | "simple"): AdviceStep {
  const def = STEPS[stepId];
  const text = mode === "simple" ? def.simpleText : def.text;
  if (def.channelId !== undefined) {
    const ch = CHANNELS[def.channelId];
    return {
      order,
      stepId,
      text,
      channel: {
        id: ch.id,
        name: ch.name,
        whenToUse: ch.whenToUse,
        ...(ch.url !== undefined ? { url: ch.url } : {}),
        ...(ch.phone !== undefined ? { phone: ch.phone } : {}),
      },
    };
  }
  return { order, stepId, text };
}

/**
 * Builds an ordered, deduplicated, India-first action plan tailored to risk level,
 * scam type, and what the user has already done.
 */
export function buildActionPlan(input: BuildActionPlanInput): ActionPlan {
  const mode = input.mode ?? "standard";
  const baseIds = BASE_STEPS_BY_ACTION[input.action];
  const extraIds = SCAM_TYPE_EXTRAS[input.scamType];

  const orderedUnique: StepId[] = [];
  const seen = new Set<StepId>();

  const pushUnique = (id: StepId) => {
    if (!seen.has(id)) {
      seen.add(id);
      orderedUnique.push(id);
    }
  };

  for (const id of baseIds) {
    pushUnique(id);
  }
  for (const id of extraIds) {
    pushUnique(id);
  }
  if (input.hasBankBrand) {
    pushUnique("BANK_IN_DOMAIN_ADVISORY");
  }

  const finalIds = mode === "simple" ? orderedUnique.slice(0, 3) : orderedUnique;
  const steps = finalIds.map((id, idx) => toAdviceStep(idx + 1, id, mode));
  const reassurance = ACTION_REASSURANCE[input.action];

  return {
    headline: HEADLINES[input.level],
    ...(reassurance !== undefined ? { reassurance } : {}),
    steps,
  };
}
