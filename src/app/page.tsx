import type { Metadata, Viewport } from "next";
import { Analyzer } from "@/components/analyzer/Analyzer";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getCopy } from "@/content/en";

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
  const copy = getCopy();

  return (
    <div className="min-h-screen flex flex-col">
      <Header copy={copy} />
      <main
        id="main"
        tabIndex={-1}
        className="flex-1 mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 sm:py-10 focus:outline-none"
      >
        <Analyzer maxInputChars={5000} />
      </main>
      <Footer copy={copy} />
    </div>
  );
}
