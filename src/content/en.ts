import type { Copy } from "./types";

export type { Copy, ExamplePrompt, KindChoice, UiLanguage, ViewMode } from "./types";

export const enCopy: Copy = {
  header: {
    wordmark: "AI Scam Shield",
    tagline: "Calm scam checks and clear next steps",
    howItWorksLink: "How it works",
    privacyLink: "Privacy",
    languageLabel: "Language",
    simpleViewLabel: "Simple view",
    languageNames: {
      en: "English",
      hi: "हिन्दी",
      mr: "मराठी",
    },
  },
  hero: {
    heading: "Got a suspicious message, link or email?",
    lead: "Paste it below. We check for common scam patterns and show practical steps you can take right now.",
  },
  form: {
    textLabel: "Paste the message, link or email",
    textHint: "You can paste an SMS, WhatsApp text, email or website address.",
    textPlaceholder: "Example: Your bank account will be closed today unless you update KYC at...",
    clearButton: "Clear",
    counterFormat: "{count} / {max} characters",
    nearLimitNote: "Almost at the character limit.",
    overLimitError: "This text is over the {max}-character limit. Shorten it before checking.",
    emptyError: "Paste a message, link or email first before checking.",
    kindLabel: "What kind of item is this?",
    detectedLabel: "Detected format:",
    kindOptions: [
      { value: "auto", label: "Auto-detect" },
      { value: "message", label: "Text / SMS" },
      { value: "url", label: "Website link" },
      { value: "email", label: "Email" },
    ],
    senderLabel: "Who does it claim to be from? (optional)",
    senderPlaceholder: "For example: SBI Bank, India Post, HR team",
    senderHint: "Adding the claimed sender helps spot lookalike links and fake contacts.",
    submitButton: "Check this",
    submittingButton: "Checking...",
  },
  examples: {
    heading: "Try an example",
    intro: "Click any sample below to fill the box and test how the check works.",
    items: [
      {
        id: "kyc-sms",
        label: "Bank KYC SMS",
        kind: "message",
        senderHint: "SBI Bank",
        text: "Dear customer, your SBI YONO account will be suspended within 2 hours due to pending PAN KYC. Update immediately at https://sbi-kyc-update.example/verify or call 98000-00001.",
      },
      {
        id: "upi-refund",
        label: "UPI refund link",
        kind: "message",
        text: "Your order refund of Rs 2,499 is approved. Open this link and enter your UPI PIN to receive payment: upi://pay?pa=refund-desk@okaxis&am=2499&tn=Refund within 10 minutes.",
      },
      {
        id: "parcel-email",
        label: "Parcel customs email",
        kind: "email",
        senderHint: "India Post",
        text: "From: India Post Support <dispatch@indiapost-customs.example>\nAuthentication-Results: spf=fail dkim=none dmarc=fail\nSubject: Parcel held at customs\n\nYour package is on hold because address details are incomplete. Pay the Rs 49 redelivery fee now at https://bit.ly/3example-parcel to avoid return.",
      },
      {
        id: "legit-bank",
        label: "Legitimate bank notice",
        kind: "message",
        senderHint: "SBI Bank",
        text: "Security reminder from State Bank of India: never share your OTP, PIN or card CVV on any call or link. For official banking services visit https://sbi.bank.in or your home branch.",
      },
    ],
  },
  howItWorks: {
    heading: "How it works",
    steps: [
      {
        title: "1. Checks common scam patterns",
        body: "Reviews urgency tactics, OTP requests, payment traps and lookalike domains in plain rules.",
      },
      {
        title: "2. Checks links without opening them",
        body: "Keeps every website link unclickable and checks Google Safe Browsing where available.",
      },
      {
        title: "3. Gives calm next steps",
        body: "Adapts your checklist to what has happened so far, with India helplines and a masked summary.",
      },
    ],
  },
  loading: {
    heading: "Checking this message",
    body: "Looking for scam tactics, verifying any links and preparing clear next steps.",
    cancelButton: "Cancel check",
  },
  verdict: {
    regionLabel: "Check result",
    criticalPill: "High risk alert",
    levelTitles: {
      low: "Low concern",
      caution: "Be careful",
      likely: "Likely a scam",
      critical: "Almost certainly a scam",
    },
    levelSubtitles: {
      low: "We did not see major scam indicators here, though staying careful is always wise.",
      caution:
        "Some details look unusual or rushed. Verify independently before replying or clicking.",
      likely:
        "Several strong scam patterns appeared here. Pause and check using official channels.",
      critical:
        "Critical warning signs found. Do not pay, share codes or tap links in this message.",
    },
    confidenceLabel: "Signal clarity",
    confidenceNames: {
      low: "Limited signals",
      medium: "Moderate clarity",
      high: "Clear signals",
    },
    scamTypeLabels: {
      kyc_bank_block: "Fake bank KYC or account block",
      upi_collect: "UPI payment or collect trap",
      fake_courier: "Fake delivery or customs fee",
      fake_job: "Fake job or task fee",
      investment: "Suspicious investment promise",
      loan_app: "Suspicious loan app offer",
      lottery_prize: "Fake prize or lottery win",
      fake_customer_care: "Fake customer care number",
      qr_code: "Suspicious QR payment request",
      official_impersonation: "Fake police, customs or government notice",
      tech_support: "Fake tech support or remote access",
      romance_sextortion: "Romance or blackmail threat message",
      fake_ecommerce: "Fake online store or order offer",
      otp_theft: "One-time passcode (OTP) theft attempt",
      voice_impersonation: "Suspicious voice or relative emergency",
      utility_challan: "Fake electricity, challan or bill disconnect",
      unknown: "General message pattern",
    },
    familyNames: {
      URG: "Time pressure",
      FEAR: "Fear or threat",
      AUTH: "Claimed authority",
      RWD: "Prize or gain",
      SECR: "Secrecy",
      PAY: "Payment request",
      CRED: "Code or ID request",
      ACT: "Urgent action",
      CHAN: "Unusual channel",
      INJ: "Prompt manipulation",
      NEG: "Calming indicator",
      URL: "Link check",
      EMAIL: "Email header check",
    },
    categoryPrefix: "Pattern type:",
    degradedBannerTitle: "Checking with offline rules only for part of this request",
    degradedMessages: {
      model_unavailable:
        "The AI explanation helper could not be reached right now, so this check relies on deterministic rules.",
      reputation_unavailable:
        "Link reputation lookup could not be reached right now. Treat any unexpected link carefully.",
      translation_unavailable:
        "Translation is temporarily unavailable. Results are shown in English.",
    },
    readAloudButton: "Read aloud",
    stopAloudButton: "Stop",
  },
  actions: {
    heading: "What to do right now",
    headlineByLevel: {
      low: "No strong warning signs found—here is how to stay cautious",
      caution: "Pause and verify before taking action",
      likely: "Pause and do not share details or money",
      critical: "Strong scam indicators detected—act carefully using these steps",
    },
    headlineSimpleByLevel: {
      low: "Be careful",
      caution: "Stop and check first",
      likely: "Pause before acting",
      critical: "Do this right away",
    },
    startHereBadge: "Start here",
    simpleFirstBadge: "Do this first",
    situationLegend: "Have you already done any of these?",
    situationOptions: [
      { value: "nothing_yet", label: "Nothing yet" },
      { value: "clicked_link", label: "Opened link" },
      { value: "shared_otp", label: "Shared OTP" },
      { value: "shared_card_or_pin", label: "Shared card or PIN" },
      { value: "paid_money", label: "Sent money" },
      { value: "installed_app", label: "Installed app" },
      { value: "replied", label: "Replied" },
      { value: "on_call_now", label: "On a call now" },
    ],
    liveUpdatedAnnouncement: "Action steps updated for your current situation.",
    reassuranceByAction: {
      shared_otp:
        "Stay calm—acting fast helps protect your account. Follow these steps one by one right now.",
      shared_card_or_pin:
        "Stay calm—freezing your card or UPI right away is the most effective step you can take.",
      paid_money:
        "You are not alone—many people are targeted by these tactics. Focus on the steps below to alert your bank and authorities.",
      installed_app:
        "Stay calm—disconnecting from the internet and removing the app stops remote access.",
      on_call_now:
        "You are in control—hang up right away. No legitimate caller can punish you for ending a call to verify.",
    },
    callLabelPrefix: "Call",
    openLabelPrefix: "Open official site",
    officialWarningNote:
      "Only use official websites or phone numbers from the back of your bank card.",
  },
  yourMessage: {
    heading: "What we checked",
    simpleToggleSummary: "Show the message with warning signs marked",
    legend: "Highlighted phrases match the warning cards shown alongside.",
    noHighlightsNote: "No specific phrases were highlighted inside this message text.",
    flagPrefix: "Warning {n}:",
    editAgainButton: "Edit and check again",
    checkAnotherButton: "Check another message",
  },
  why: {
    heading: "Why we flagged this",
    aiHeading: "Plain-language explanation",
    machineTranslatedBadge: "Machine-translated",
    showOriginalEnglishLabel: "Show original English",
    translatingNotice: "Translating the explanation...",
    translationErrorNotice:
      "Translation could not be loaded. Showing the original English explanation.",
    aiUnavailableNote: "Built-in rules completed the check cleanly without the AI summary.",
    noFindingsNote: "Our deterministic rules did not spot known scam warning signs in this text.",
    showAllLabel: "Show all ({count})",
    hideAllLabel: "Show fewer",
    quotedLabel: "Matched text",
    showQuotesLabel: "Show matched phrase",
    calmingHeading: "Signs that point the other way",
    whatWouldChangeHeading: "What could change this assessment",
    missingInfoHeading: "Details that could not be checked from text alone",
  },
  tacticMeter: {
    heading: "Tactics used in this message",
    intro: "Scammers repeat pressure tactics to stop you from pausing and double-checking.",
    labels: {
      urgency: "Time pressure",
      fear: "Fear or threats",
      authority: "Claimed authority",
      reward: "Prize or easy money",
      secrecy: "Secrecy or isolation",
      payment: "Money or code request",
    },
    descriptions: {
      urgency: "Deadlines like today or 2 hours try to make you act before thinking.",
      fear: "Warnings about account freeze, police or legal trouble trigger panic.",
      authority: "Names a bank, courier or official agency to sound trustworthy.",
      reward: "Promises refunds, prizes or high returns with little effort.",
      secrecy: "Tells you not to discuss the call or keep the step private.",
      payment: "Asks for an OTP, UPI approval, fee, gift card or remote app.",
    },
    levels: {
      none: "Not seen",
      some: "Some signs",
      strong: "Strong signs",
    },
  },
  linksChecked: {
    heading: "Links checked",
    simpleToggleSummary: "Show links checked ({count})",
    subtitle: "Web addresses below are locked so they cannot open by mistake.",
    emptyNote: "No web links were found inside what you pasted.",
    googleAttribution: "Advisory provided by Google",
    listedBadge: "Possible phishing or harmful site",
    notListedBadge: "Not on Google's lists right now",
    notListedCaveat:
      "Not on Google's lists right now. That does not mean it is trustworthy; new scam sites are often not listed yet.",
    unknownBadge: "Could not verify link right now",
    disclaimer:
      "Google Safe Browsing protection is not perfect, and some new or targeted scam sites may not be detected yet. Avoid entering OTPs or banking details on unfamiliar links.",
  },
  shareReport: {
    heading: "Report or warn someone",
    intro:
      "Create a complaint summary with OTPs, UPI IDs and phone numbers masked, or copy a calm note for a relative.",
    englishSummaryNote:
      "The complaint summary stays in English so it works on cybercrime.gov.in and bank forms.",
    copySummaryButton: "Copy report summary",
    copyFamilyButton: "Copy message for family",
    copiedSummaryConfirmation: "Masked report summary copied to clipboard.",
    copiedFamilyConfirmation: "Family warning message copied to clipboard.",
    fallbackIntro:
      "Clipboard access was blocked by your browser. Copy the text manually from the box below.",
    fallbackLabel: "Masked text ready to copy",
    hideFallbackButton: "Hide text box",
  },
  errorState: {
    heading: "We could not complete this check",
    retryButton: "Try again",
    editButton: "Back to message",
    messages: {
      validation: "Check your input and make sure the message box is not empty.",
      tooLong: "This message is longer than the allowed limit. Trim a little text and try again.",
      rateLimit: "Too many checks right now. Wait {seconds} seconds and try again.",
      forbidden: "The request was blocked by browser origin rules. Reload this page and try again.",
      server: "Our checking service had a temporary issue. Your message is still intact below.",
      network: "Could not reach the server. Check your internet connection and try again.",
      aborted: "The check took too long or was cancelled. Your text is still here.",
    },
  },
  footer: {
    guidanceLine: "This is guidance, not a guarantee.",
    privacyLine:
      "Phone numbers, OTPs, account numbers and UPI handles are masked before external model checks and never stored on our servers.",
    devicePrefsNote: "Only your language and display choices are remembered on your device.",
    aboutSummary: "About how your data is handled",
    aboutPoints: [
      "What you paste stays only in your browser tab memory and is cleared when you leave or clear the box.",
      "Only your language and display choices are remembered on your device.",
      "Deterministic scam rules and OTP or phone redaction run locally before any AI explanation call.",
      "Only redacted text and extracted website links are checked through external APIs; AI explanations are translated via Gemini without raw user input.",
      "Server logs keep only rule IDs, status codes and timings, never your raw message text.",
    ],
    sourceCodeLabel: "Source code on GitHub",
    translationReviewNote:
      "Hindi and Marathi translations are machine-drafted and awaiting native review.",
  },
};

export function getCopy(): Copy {
  return enCopy;
}
