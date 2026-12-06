export interface BrandEntry {
  readonly id: string;
  readonly names: readonly string[];
  readonly officialDomains: readonly string[];
  readonly source: string;
  readonly lastVerified: string;
}

/**
 * Curated list of commonly impersonated Indian and global brands.
 * Entries marked "UNVERIFIED" require manual domain verification against official portals
 * before treating any domain match as authoritative.
 */
export const BRANDS: readonly BrandEntry[] = [
  {
    id: "sbi",
    names: ["sbi", "state bank of india", "yono sbi", "onlinesbi"],
    officialDomains: ["sbi.co.in", "onlinesbi.sbi"],
    source: "https://sbi.co.in",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "hdfc",
    names: ["hdfc", "hdfc bank"],
    officialDomains: ["hdfcbank.com"],
    source: "https://www.hdfcbank.com",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "icici",
    names: ["icici", "icici bank"],
    officialDomains: ["icicibank.com"],
    source: "https://www.icicibank.com",
    lastVerified: "UNVERIFIED",
  },
  {
    id: "axis",
    names: ["axis bank", "axisbank"],
    officialDomains: ["axisbank.com"],
    source: "https://www.axisbank.com",
    lastVerified: "UNVERIFIED",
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
