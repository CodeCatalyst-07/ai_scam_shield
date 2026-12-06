export const DESIGN_TOKENS = {
  bg: "#F7F8FA",
  surface: "#FFFFFF",
  surfaceMuted: "#EEF1F5",
  border: "#D5DBE3",
  controlBorder: "#767E89",
  text: "#1B1F24",
  textSecondary: "#444C57",
  primary: "#0B57D0",
  primaryHover: "#0A4DB8",
  primaryText: "#FFFFFF",
  focus: "#0B57D0",
  riskLowBg: "#E6F4EA",
  riskLowText: "#0F5132",
  riskCautionBg: "#FFF4DB",
  riskCautionText: "#7A4B00",
  riskLikelyBg: "#FDECEA",
  riskLikelyText: "#9F1D17",
  riskCriticalBg: "#FDECEA",
  riskCriticalText: "#8B1010",
  riskCriticalBadgeBg: "#8B1010",
  riskCriticalBadgeText: "#FFFFFF",
} as const;

function parseHexChannel(hexPair: string): number {
  const value = Number.parseInt(hexPair, 16);
  const srgb = value / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const normalized = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`Expected 6-digit hex color, got "${hex}"`);
  }
  const r = parseHexChannel(normalized.slice(0, 2));
  const g = parseHexChannel(normalized.slice(2, 4));
  const b = parseHexChannel(normalized.slice(4, 6));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export interface ContrastPairSpec {
  readonly name: string;
  readonly fg: string;
  readonly bg: string;
  readonly minRatio: number;
}

export const UI_CONTRAST_PAIRS: readonly ContrastPairSpec[] = [
  {
    name: "body text on page background",
    fg: DESIGN_TOKENS.text,
    bg: DESIGN_TOKENS.bg,
    minRatio: 4.5,
  },
  {
    name: "body text on white card",
    fg: DESIGN_TOKENS.text,
    bg: DESIGN_TOKENS.surface,
    minRatio: 4.5,
  },
  {
    name: "body text on muted surface",
    fg: DESIGN_TOKENS.text,
    bg: DESIGN_TOKENS.surfaceMuted,
    minRatio: 4.5,
  },
  {
    name: "secondary text on page background",
    fg: DESIGN_TOKENS.textSecondary,
    bg: DESIGN_TOKENS.bg,
    minRatio: 4.5,
  },
  {
    name: "secondary text on white card",
    fg: DESIGN_TOKENS.textSecondary,
    bg: DESIGN_TOKENS.surface,
    minRatio: 4.5,
  },
  {
    name: "secondary text on muted surface",
    fg: DESIGN_TOKENS.textSecondary,
    bg: DESIGN_TOKENS.surfaceMuted,
    minRatio: 4.5,
  },
  {
    name: "primary button label on primary",
    fg: DESIGN_TOKENS.primaryText,
    bg: DESIGN_TOKENS.primary,
    minRatio: 4.5,
  },
  {
    name: "primary button label on primary hover",
    fg: DESIGN_TOKENS.primaryText,
    bg: DESIGN_TOKENS.primaryHover,
    minRatio: 4.5,
  },
  {
    name: "primary text link on white card",
    fg: DESIGN_TOKENS.primary,
    bg: DESIGN_TOKENS.surface,
    minRatio: 4.5,
  },
  {
    name: "primary text link on page background",
    fg: DESIGN_TOKENS.primary,
    bg: DESIGN_TOKENS.bg,
    minRatio: 4.5,
  },
  {
    name: "low risk text on low risk tint",
    fg: DESIGN_TOKENS.riskLowText,
    bg: DESIGN_TOKENS.riskLowBg,
    minRatio: 4.5,
  },
  {
    name: "caution text on caution tint",
    fg: DESIGN_TOKENS.riskCautionText,
    bg: DESIGN_TOKENS.riskCautionBg,
    minRatio: 4.5,
  },
  {
    name: "likely scam text on likely tint",
    fg: DESIGN_TOKENS.riskLikelyText,
    bg: DESIGN_TOKENS.riskLikelyBg,
    minRatio: 4.5,
  },
  {
    name: "critical text on critical tint",
    fg: DESIGN_TOKENS.riskCriticalText,
    bg: DESIGN_TOKENS.riskCriticalBg,
    minRatio: 4.5,
  },
  {
    name: "critical badge text on solid crimson",
    fg: DESIGN_TOKENS.riskCriticalBadgeText,
    bg: DESIGN_TOKENS.riskCriticalBadgeBg,
    minRatio: 4.5,
  },
  {
    name: "interactive control border on white card",
    fg: DESIGN_TOKENS.controlBorder,
    bg: DESIGN_TOKENS.surface,
    minRatio: 3.0,
  },
  {
    name: "interactive control border on muted surface",
    fg: DESIGN_TOKENS.controlBorder,
    bg: DESIGN_TOKENS.surfaceMuted,
    minRatio: 3.0,
  },
  {
    name: "focus ring color on white card",
    fg: DESIGN_TOKENS.focus,
    bg: DESIGN_TOKENS.surface,
    minRatio: 3.0,
  },
];
