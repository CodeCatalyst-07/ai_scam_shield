export interface BrandEntry {
  readonly id: string;
  readonly isBank?: boolean;
  readonly names: readonly string[];
  readonly officialDomains: readonly string[];
  readonly source: string;
  readonly lastVerified: string;
  readonly verificationNote?: string;
}

const RBI_BANK_IN_SOURCE = "https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12837";

/**
 * Curated list of commonly impersonated Indian and global brands.
 * `.bank.in` entries are verified against RBI circular RBI/2025-26/28 (April 2025)
 * with live domains confirmed via secondary news reports; legacy domains remain listed.
 */
export const BRANDS: readonly BrandEntry[] = [
  {
    id: "sbi",
    isBank: true,
    names: ["sbi", "state bank of india", "yono sbi", "onlinesbi"],
    officialDomains: ["sbi.bank.in", "sbi.co.in", "onlinesbi.sbi"],
    source: RBI_BANK_IN_SOURCE,
    lastVerified: "2026-12-06",
    verificationNote: ".bank.in domain confirmed via secondary news reports; legacy domains kept.",
  },
  {
    id: "hdfc",
    isBank: true,
    names: ["hdfc", "hdfc bank"],
    officialDomains: ["hdfc.bank.in", "hdfcbank.com"],
    source: RBI_BANK_IN_SOURCE,
    lastVerified: "2026-12-06",
    verificationNote: ".bank.in domain confirmed via secondary news reports; legacy domain kept.",
  },
  {
    id: "icici",
    isBank: true,
    names: ["icici", "icici bank"],
    officialDomains: ["icici.bank.in", "icicibank.com"],
    source: RBI_BANK_IN_SOURCE,
    lastVerified: "2026-12-06",
    verificationNote: ".bank.in domain confirmed via secondary news reports; legacy domain kept.",
  },
  {
    id: "axis",
    isBank: true,
    names: ["axis bank", "axisbank"],
    officialDomains: ["axis.bank.in", "axisbank.com"],
    source: RBI_BANK_IN_SOURCE,
    lastVerified: "2026-12-06",
    verificationNote: ".bank.in domain confirmed via secondary news reports; legacy domain kept.",
  },
  {
    id: "kotak",
    isBank: true,
    names: ["kotak", "kotak bank", "kotak mahindra"],
    officialDomains: ["kotak.bank.in"],
    source: RBI_BANK_IN_SOURCE,
    lastVerified: "2026-12-06",
    verificationNote: ".bank.in domain confirmed via secondary news reports.",
  },
  {
    id: "pnb",
    isBank: true,
    names: ["pnb", "punjab national bank"],
    officialDomains: ["pnb.bank.in"],
    source: RBI_BANK_IN_SOURCE,
    lastVerified: "2026-12-06",
    verificationNote: ".bank.in domain confirmed via secondary news reports.",
  },
  {
    id: "paytm",
    names: ["paytm"],
    officialDomains: ["paytm.com"],
    source: "https://paytm.com",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "phonepe",
    names: ["phonepe", "phone pe"],
    officialDomains: ["phonepe.com"],
    source: "https://www.phonepe.com",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "gpay",
    names: ["google pay", "gpay"],
    officialDomains: ["pay.google.com"],
    source: "https://pay.google.com",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "indiapost",
    names: ["india post", "indiapost"],
    officialDomains: ["indiapost.gov.in"],
    source: "https://www.indiapost.gov.in",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "epfo",
    names: ["epfo", "employees provident fund"],
    officialDomains: ["epfindia.gov.in"],
    source: "https://www.epfindia.gov.in",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "incometax",
    names: ["income tax", "incometax india", "e-filing"],
    officialDomains: ["incometax.gov.in"],
    source: "https://www.incometax.gov.in",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "rbi",
    isBank: true,
    names: ["rbi", "reserve bank of india"],
    officialDomains: ["rbi.org.in"],
    source: "https://www.rbi.org.in",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "trai",
    names: ["trai", "telecom regulatory authority"],
    officialDomains: ["trai.gov.in"],
    source: "https://www.trai.gov.in",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "amazon",
    names: ["amazon", "amazon india"],
    officialDomains: ["amazon.in", "amazon.com"],
    source: "https://www.amazon.in",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "flipkart",
    names: ["flipkart"],
    officialDomains: ["flipkart.com"],
    source: "https://www.flipkart.com",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "whatsapp",
    names: ["whatsapp"],
    officialDomains: ["whatsapp.com"],
    source: "https://www.whatsapp.com",
    lastVerified: "UNVERIFIED",
  },
];

export const BANK_IN_ADVISORY_TEXT =
  "Banks in India have been moving their official websites to addresses ending in .bank.in (an RBI directive). A bank link that does not end this way deserves extra care, although older bank addresses may still redirect. A good check is to open your bank's official app yourself instead of using the link.";

export const BANK_BRAND_IDS: ReadonlySet<string> = new Set(
  BRANDS.filter((b) => b.isBank === true).map((b) => b.id),
);
