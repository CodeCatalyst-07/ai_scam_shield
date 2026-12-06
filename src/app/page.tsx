import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "AI Scam Shield: check a suspicious message, link or email",
  description:
    "Check a suspicious message, link or email for common scam tactics and get clear next steps tailored to what happened.",
  openGraph: {
    title: "AI Scam Shield: check a suspicious message, link or email",
    description:
      "Calm scam check for SMS, WhatsApp, UPI and email threats with plain-language explanations and India helplines.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B57D0",
};

export default function HomePage() {
  return <AppShell maxInputChars={5000} />;
}
