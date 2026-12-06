import type { RiskLevel, ScamType } from "../types";

export interface BuildFamilyShareInput {
  readonly level: RiskLevel;
  readonly scamType: ScamType;
}

const SCAM_TYPE_PLAIN_DESCRIPTION = {
  upi_collect:
    "a trick where someone sends a UPI payment request or asks for a UPI PIN to 'receive' money",
  kyc_bank_block: "a fake bank KYC or account-block warning with an unfamiliar link",
  fake_courier: "a fake courier or customs message claiming a parcel is stuck or illegal",
  fake_job: "a fake work-from-home or task job offer that asks for upfront deposits",
  investment: "an investment or trading message promising quick or risk-free profits",
  loan_app: "an abusive loan-app threat or unsolicited instant-loan offer",
  lottery_prize: "a fake lottery or prize message asking for fees first",
  fake_customer_care: "a fake customer-care number or refund message",
  qr_code: "a trick asking someone to scan a QR code to receive money",
  official_impersonation:
    "someone pretending to be police, CBI, TRAI, or court officials on a call or message",
  tech_support: "a fake tech-support warning asking to install remote-access apps",
  romance_sextortion: "an online blackmail or extortion message threatening to share media",
  fake_ecommerce: "a suspicious shopping deal or fake order refund message",
  otp_theft: "someone trying to get an OTP, PIN, or password",
  voice_impersonation:
    "a message claiming to be a family member or known person asking urgently for money",
  utility_challan: "a fake electricity-bill disconnection or pending traffic challan warning",
  unknown: "a suspicious message, link, or call",
} as const satisfies Record<ScamType, string>;

/**
 * Builds a calm, non-sensitive warning message for sharing with a relative.
 * Never includes user-submitted text.
 */
export function buildFamilyShareText(input: BuildFamilyShareInput): string {
  const description = SCAM_TYPE_PLAIN_DESCRIPTION[input.scamType];
  const tonePrefix =
    input.level === "low"
      ? "Heads up: I just checked a message and wanted to share a quick reminder."
      : `Heads up: this looks like ${description}.`;

  return [
    tonePrefix,
    "Please don't click links, scan QR codes, or share OTPs, PINs, or card details from unexpected messages.",
    "Always verify inside the official app or call a known number directly.",
    "If money or banking details are involved, call your bank and 1930 right away, or report at cybercrime.gov.in.",
  ].join(" ");
}
