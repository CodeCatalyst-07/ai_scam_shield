import { BANK_IN_ADVISORY_TEXT } from "../url/data/brands";
import type { ChannelId } from "./channels";

export const STEP_IDS = [
  "STOP_ENGAGING",
  "DONT_CLICK_OR_REPLY",
  "CALL_BANK_NOW",
  "BLOCK_CARD_AND_UPI",
  "CHANGE_PASSWORDS_NEW_DEVICE",
  "CALL_1930",
  "FILE_CYBERCRIME_COMPLAINT",
  "REPORT_CHAKSU",
  "SCREENSHOT_BEFORE_DELETING",
  "UNINSTALL_APP_AND_REVOKE_PERMISSIONS",
  "HANG_UP_AND_CALLBACK_OFFICIAL",
  "REPORT_PHISHING_SITE",
  "WARN_FAMILY",
  "BEWARE_RECOVERY_SCAMS",
  "VERIFY_VIA_OFFICIAL_APP",
  "NO_AGENCY_ASKS_MONEY_ON_CALL",
  "BANK_IN_DOMAIN_ADVISORY",
] as const;

export type StepId = (typeof STEP_IDS)[number];

export interface StepDefinition {
  readonly id: StepId;
  readonly text: string;
  readonly simpleText: string;
  readonly channelId?: ChannelId;
}

export const STEPS: Readonly<Record<StepId, StepDefinition>> = {
  STOP_ENGAGING: {
    id: "STOP_ENGAGING",
    text: "Stop replying to the sender and block the number or account.",
    simpleText: "Stop replying and block the sender.",
  },
  DONT_CLICK_OR_REPLY: {
    id: "DONT_CLICK_OR_REPLY",
    text: "Do not click any links, scan any QR codes, or reply to this message.",
    simpleText: "Do not click links or reply.",
  },
  CALL_BANK_NOW: {
    id: "CALL_BANK_NOW",
    text: "Call your bank using the number on the back of your card or inside your official banking app.",
    simpleText: "Call your bank from the number on your card.",
    channelId: "bank_helpline",
  },
  BLOCK_CARD_AND_UPI: {
    id: "BLOCK_CARD_AND_UPI",
    text: "Ask your bank to freeze or block the affected card, UPI ID, or netbanking access.",
    simpleText: "Ask your bank to block your card or UPI.",
    channelId: "bank_helpline",
  },
  CHANGE_PASSWORDS_NEW_DEVICE: {
    id: "CHANGE_PASSWORDS_NEW_DEVICE",
    text: "Change your banking, email, and UPI passwords from a separate trusted device.",
    simpleText: "Change your passwords from another device.",
  },
  CALL_1930: {
    id: "CALL_1930",
    text: "Call the National Cyber Crime Helpline at 1930 to report the transaction.",
    simpleText: "Call 1930 to report the fraud.",
    channelId: "helpline_1930",
  },
  FILE_CYBERCRIME_COMPLAINT: {
    id: "FILE_CYBERCRIME_COMPLAINT",
    text: "File a complaint on the National Cyber Crime Reporting Portal with transaction IDs.",
    simpleText: "File a report at cybercrime.gov.in.",
    channelId: "cybercrime_portal",
  },
  REPORT_CHAKSU: {
    id: "REPORT_CHAKSU",
    text: "Report the suspicious phone number, SMS, or WhatsApp message on Sanchar Saathi Chakshu.",
    simpleText: "Report the sender on Chakshu.",
    channelId: "chakshu",
  },
  SCREENSHOT_BEFORE_DELETING: {
    id: "SCREENSHOT_BEFORE_DELETING",
    text: "Take clear screenshots of the chat, caller number, and payment details before deleting anything.",
    simpleText: "Save screenshots before deleting the chat.",
  },
  UNINSTALL_APP_AND_REVOKE_PERMISSIONS: {
    id: "UNINSTALL_APP_AND_REVOKE_PERMISSIONS",
    text: "Turn off mobile data or Wi-Fi, uninstall the unknown or remote-access app, and revoke extra permissions.",
    simpleText: "Turn off internet and uninstall the unknown app.",
  },
  HANG_UP_AND_CALLBACK_OFFICIAL: {
    id: "HANG_UP_AND_CALLBACK_OFFICIAL",
    text: "Hang up the call now. If you want to check the claim, call the organisation's official number yourself.",
    simpleText: "Hang up right now and verify independently.",
  },
  REPORT_PHISHING_SITE: {
    id: "REPORT_PHISHING_SITE",
    text: "Report the suspicious website link to Google Safe Browsing so others are warned.",
    simpleText: "Report the fake website link.",
    channelId: "google_report_phishing",
  },
  WARN_FAMILY: {
    id: "WARN_FAMILY",
    text: "Let a trusted family member or friend know what happened so they do not respond to follow-up calls.",
    simpleText: "Tell a trusted family member.",
  },
  BEWARE_RECOVERY_SCAMS: {
    id: "BEWARE_RECOVERY_SCAMS",
    text: "Ignore anyone online or on social media claiming they can recover lost money for a fee—that is a second scam.",
    simpleText: "Avoid paid 'money recovery' agents.",
  },
  VERIFY_VIA_OFFICIAL_APP: {
    id: "VERIFY_VIA_OFFICIAL_APP",
    text: "It is a good idea to check your account status directly inside the official app or website, never via a pasted link.",
    simpleText: "Check directly inside the official app.",
  },
  NO_AGENCY_ASKS_MONEY_ON_CALL: {
    id: "NO_AGENCY_ASKS_MONEY_ON_CALL",
    text: "Remember that no police, CBI, TRAI, or court agency asks for money or conducts a 'digital arrest' over a phone or video call.",
    simpleText: "No police or agency asks for money on a call.",
  },
  BANK_IN_DOMAIN_ADVISORY: {
    id: "BANK_IN_DOMAIN_ADVISORY",
    text: BANK_IN_ADVISORY_TEXT,
    simpleText:
      "Indian banks are moving official sites to .bank.in; open your bank's official app yourself instead of using the link.",
  },
};
