import type { LocalizedNotes } from "./types";

export const enNotes: LocalizedNotes = {
  whatWouldChangeThis: {
    WWCT_BANK_IN_ADVISORY:
      "Banks in India have been moving their official websites to addresses ending in .bank.in (an RBI directive). A bank link that does not end this way deserves extra care, although older bank addresses may still redirect. A good check is to open your bank's official app yourself instead of using the link.",
    WWCT_CHECK_LINKS_REPUTATION:
      "Checking links with Google Safe Browsing could raise or refine this assessment.",
    WWCT_REPUTATION_INCOMPLETE:
      "One or more link reputation lookups were unavailable, so link checks remain incomplete.",
    WWCT_RAW_EMAIL_HEADERS:
      "Full raw email headers from the original message could reveal sender spoofing.",
    WWCT_MORE_CONTEXT:
      "Additional context—such as how the sender contacted you or whether they asked for money or a code—could change this assessment.",
  },
  missingInfo: {
    MISSING_URLS_TRUNCATED: "Only the first {shown} of {total} links were checked.",
  },
  channelNames: {
    helpline_1930: "National Cyber Crime Helpline (1930)",
    cybercrime_portal: "National Cyber Crime Reporting Portal",
    chakshu: "Sanchar Saathi Chakshu",
    bank_helpline: "Your Bank's Official Card / App Helpline",
    google_report_phishing: "Google Safe Browsing Phishing Report",
  },
  familyShare: {
    introHigh:
      "Please be careful: someone sent a suspicious message showing warning signs of a scam.",
    introLow:
      "Quick heads-up: a message was checked for scam warning signs.",
    guidanceLine:
      "Do not click unexpected links, scan QR codes to receive money, or share OTPs, PINs, or card details with anyone.",
    scamTypeHintPrefix: "Pattern seen:",
    helplineLine:
      "If anyone sends money or shares a code by mistake, call your bank immediately, dial 1930, and report at cybercrime.gov.in or Chakshu.",
  },
};
