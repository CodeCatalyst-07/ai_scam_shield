export type ChannelId =
  | "bank_helpline"
  | "helpline_1930"
  | "cybercrime_portal"
  | "chakshu"
  | "google_report_phishing";

export interface ReportingChannel {
  readonly id: ChannelId;
  readonly name: string;
  readonly url?: string;
  readonly phone?: string;
  readonly whenToUse: string;
  readonly source: string;
  readonly lastVerified: string;
}

export const CHANNELS: Readonly<Record<ChannelId, ReportingChannel>> = {
  bank_helpline: {
    id: "bank_helpline",
    name: "Your bank's official helpline",
    whenToUse:
      "Call the phone number printed on the back of your bank card or inside your bank's official app to freeze your card, UPI, or account.",
    source: "Standard banking safety guidance (use the official card or app contact only)",
    lastVerified: "2026-12-06",
  },
  helpline_1930: {
    id: "helpline_1930",
    name: "National Cyber Crime Helpline",
    phone: "1930",
    whenToUse:
      "Call 1930 right away if you have lost money or shared banking details so authorities can flag suspicious transfers.",
    source: "Indian Cyber Crime Coordination Centre (I4C), Ministry of Home Affairs",
    lastVerified: "2026-12-06",
  },
  cybercrime_portal: {
    id: "cybercrime_portal",
    name: "National Cyber Crime Reporting Portal",
    url: "https://cybercrime.gov.in",
    whenToUse: "Submit a formal written cybercrime complaint with screenshots and transaction IDs.",
    source: "Ministry of Home Affairs, Government of India",
    lastVerified: "2026-12-06",
  },
  chakshu: {
    id: "chakshu",
    name: "Sanchar Saathi Chakshu",
    url: "https://sancharsaathi.gov.in/sfc/",
    whenToUse:
      "Report suspected scam calls, SMS messages, or WhatsApp numbers used for fraud attempts.",
    source: "Department of Telecommunications, Government of India",
    lastVerified: "2026-12-06",
  },
  google_report_phishing: {
    id: "google_report_phishing",
    name: "Google Safe Browsing Phishing Report",
    url: "https://safebrowsing.google.com/safebrowsing/report_phish/",
    whenToUse: "Report a suspected phishing website URL so browsers can warn other users.",
    source: "Google Safe Browsing",
    lastVerified: "2026-12-06",
  },
};
