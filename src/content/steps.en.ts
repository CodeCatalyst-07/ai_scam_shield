import type { LocalizedSteps } from "./types";

export const enSteps: LocalizedSteps = {
  STOP_ENGAGING: {
    standard: "Stop replying to the sender and block the number or account.",
    simple: "Stop replying and block the sender.",
  },
  DONT_CLICK_OR_REPLY: {
    standard: "Do not click any links, scan any QR codes, or reply to this message.",
    simple: "Do not click links or reply.",
  },
  CALL_BANK_NOW: {
    standard:
      "Call your bank using the number on the back of your card or inside your official banking app.",
    simple: "Call your bank from the number on your card.",
  },
  BLOCK_CARD_AND_UPI: {
    standard:
      "Ask your bank to freeze or block the affected card, UPI ID, or netbanking access.",
    simple: "Ask your bank to block your card or UPI.",
  },
  CHANGE_PASSWORDS_NEW_DEVICE: {
    standard:
      "Change your banking, email, and UPI passwords from a separate trusted device.",
    simple: "Change your passwords from another device.",
  },
  CALL_1930: {
    standard: "Call the National Cyber Crime Helpline at 1930 to report the transaction.",
    simple: "Call 1930 to report the fraud.",
  },
  FILE_CYBERCRIME_COMPLAINT: {
    standard:
      "File a complaint on the National Cyber Crime Reporting Portal with transaction IDs.",
    simple: "File a report at cybercrime.gov.in.",
  },
  REPORT_CHAKSU: {
    standard:
      "Report the suspicious phone number, SMS, or WhatsApp message on Sanchar Saathi Chakshu.",
    simple: "Report the sender on Chakshu.",
  },
  SCREENSHOT_BEFORE_DELETING: {
    standard:
      "Take clear screenshots of the chat, caller number, and payment details before deleting anything.",
    simple: "Save screenshots before deleting the chat.",
  },
  UNINSTALL_APP_AND_REVOKE_PERMISSIONS: {
    standard:
      "Turn off mobile data or Wi-Fi, uninstall the unknown or remote-access app, and revoke extra permissions.",
    simple: "Turn off internet and uninstall the unknown app.",
  },
  HANG_UP_AND_CALLBACK_OFFICIAL: {
    standard:
      "Hang up the call now. If you want to check the claim, call the organisation's official number yourself.",
    simple: "Hang up right now and verify independently.",
  },
  REPORT_PHISHING_SITE: {
    standard: "Report the suspicious website link to Google Safe Browsing so others are warned.",
    simple: "Report the fake website link.",
  },
  WARN_FAMILY: {
    standard:
      "Let a trusted family member or friend know what happened so they do not respond to follow-up calls.",
    simple: "Tell a trusted family member.",
  },
  BEWARE_RECOVERY_SCAMS: {
    standard:
      "Ignore anyone online or on social media claiming they can recover lost money for a fee—that is a second scam.",
    simple: "Avoid anyone promising money recovery for a fee.",
  },
  VERIFY_VIA_OFFICIAL_APP: {
    standard:
      "It is a good idea to check your account status directly inside the official app or website, never via a pasted link.",
    simple: "Check your account only inside the official app.",
  },
  NO_AGENCY_ASKS_MONEY_ON_CALL: {
    standard:
      "Police, customs, CBI, and courts never settle cases over WhatsApp video calls or demand money on calls.",
    simple: "Real officials never demand money on calls.",
  },
  BANK_IN_DOMAIN_ADVISORY: {
    standard:
      "Banks in India have been moving their official websites to addresses ending in .bank.in (an RBI directive). A bank link that does not end this way deserves extra care, although older bank addresses may still redirect. A good check is to open your bank's official app yourself instead of using the link.",
    simple: "Official Indian bank sites are moving to .bank.in; use your official bank app.",
  },
};
