import type { RuleDefinition } from "./types";
import { isDoorstepDeliveryOtp, isEducationalNegatedAsk } from "./guards";

export const PAYMENT_CREDENTIALS_RULES: readonly RuleDefinition[] = [
  {
    id: "PAY-ADVANCE-FEE",
    family: "PAY",
    patterns: [
      /\b(?:registration|processing|verification|clearance|security|refundable|training|onboarding|joining)\s+(?:fee|deposit|charge|charges)\b/i,
      /\b(?:unpaid\s+(?:duty|customs)|duty|clearance|booking|handling|redelivery)\s+fee\b/i,
      /\bpay\s+(?:a|an)\s+(?:₹|rs\.?|inr)\s*\d[\d,]{0,6}\s+(?:fee|deposit|charge|charges)\b/i,
      /\bpay\s+(?:gst|tax|processing)\s+(?:first|before|to\s+release)\b/i,
      /(?:रजिस्ट्रेशन फीस|रजिस्ट्रेशन शुल्क|प्रोसेसिंग फीस|प्रोसेसिंग शुल्क|सिक्योरिटी डिपॉजिट|नोंदणी शुल्क|क्लिअरन्स शुल्क|शुल्क जमा करें)/,
    ],
    weight: 25,
    label: "Asks for an upfront fee or refundable deposit",
    why: "Asking you to pay a processing fee, GST, or 'refundable deposit' before receiving a prize, loan, or job payout is a classic advance-fee scam.",
    examples: {
      positive: [
        "Pay a refundable security deposit of Rs 2,000 before prize release.",
        "Send processing fee first to unlock your loan.",
        "बक्षीस मिळवण्यासाठी आधी नोंदणी शुल्क भरा.",
      ],
      negative: [
        "Your invoice includes 18% GST on the purchased laptop.",
        "Annual card maintenance charge is listed in the schedule.",
        "पावसाळी शिबिराचे वेळापत्रक प्रसिद्ध झाले आहे.",
      ],
    },
  },
  {
    id: "PAY-GIFTCARD-CRYPTO",
    family: "PAY",
    patterns: [
      /\b(?:google play|apple|amazon|steam)\s+(?:gift card|voucher code|redeem code)\b.{0,35}\b(?:send|pay|share|buy)\b/i,
      /\b(?:pay|transfer|deposit funds|deposit money|deposit|send)\b.{0,25}\b(?:via|in|using)\s+(?:usdt|bitcoin|crypto|gift cards|gift card)\b/i,
      /\b(?:pay|transfer|send|deposit)\s+\d[\d.,]{0,10}\s*(?:btc|eth|usdt|ltc|xmr|sol|bitcoin)\b/i,
      /\b(?:paisa\s+double|profit)\b.{0,20}\bvia\s+(?:usdt|bitcoin|crypto)\b/i,
    ],
    weight: 28,
    label: "Requests payment via gift cards or cryptocurrency",
    why: "No government office, bank, or genuine business asks for payment in gift card codes or crypto.",
    examples: {
      positive: [
        "Buy a Google Play gift card and send the redeem code to pay fine.",
        "Deposit funds using USDT crypto to activate your task tier.",
      ],
      negative: [
        "I bought a birthday gift card for my sister.",
        "Read an article about cryptocurrency regulation.",
      ],
    },
  },
  {
    id: "PAY-PERSONAL-ACCOUNT",
    family: "PAY",
    patterns: [
      /\b(?:transfer|send)\s+(?:money|funds|amount)\s+to\s+(?:this personal|personal|this safe|safe|this rbi safe|rbi safe|this rbi|rbi|rbi escrow|escrow|verification)\s+account\b/i,
      /\b(?:send|transfer|deposit)\s+(?:money|funds|amount|(?:₹|rs\.?|inr)\s*\d[\d,]*)\s+(?:for|toward)\s+(?:verification|clearance|investigation|bail)\b/i,
    ],
    weight: 22,
    label: "Asks to transfer money to an unfamiliar or 'escrow' account",
    why: "Legitimate banks and officials never ask you to transfer your savings to another account for 'safety' or 'verification'.",
    examples: {
      positive: [
        "Transfer funds to this RBI safe account for verification.",
        "Send money to this personal account to verify your KYC.",
      ],
      negative: [
        "You can transfer funds between your own linked accounts.",
        "NEFT transfers settle within 30 minutes.",
      ],
    },
  },
  {
    id: "PAY-UPI-PIN-TO-RECEIVE",
    family: "PAY",
    patterns: [
      /\b(?:enter|type|put|input)\s+(?:your upi pin|upi pin|your mpin|mpin|your pin|pin)\s+to\s+(?:receive|get|claim|accept)\b/i,
      /\bapprove\s+(?:the upi collect|upi collect|the upi|upi|the collect|collect)\s+request\s+to\s+(?:receive|get)\b/i,
      /\bpaise\s+(?:receive|milne)\s+karne\s+ke\s+liye\b.{0,45}\bpin\b/i,
      /(?:पैसे पाने के लिए|(?:पैसे|रुपये)\s+मिळवण्यासाठी|कैशबैक लेने के लिए).{0,55}(?:पिन डालें|पिन टाका|upi pin)/i,
    ],
    weight: 35,
    hardFloor: "likely",
    label: "Asks for UPI PIN to receive money",
    why: "You never need to enter a UPI PIN or approve a collect request to receive money—doing so sends money out of your account.",
    examples: {
      positive: [
        "Enter your UPI PIN to receive Rs 3,000 refund in your account.",
        "Approve the UPI collect request to get your cashback.",
      ],
      negative: [
        "Enter your UPI PIN in your app when paying a merchant.",
        "You received Rs 500 from Priya via UPI.",
      ],
    },
  },
  {
    id: "PAY-QR-TO-RECEIVE",
    family: "PAY",
    patterns: [
      /\b(?:scan\s+this|scan\s+the|scan)\s+(?:qr\s+code|qr)\s+to\s+(?:receive|get|claim|accept)\b/i,
      /\b(?:receive|paise\s+receive)\b.{0,40}\bqr\s+code\s+scan\b/i,
      /(?:(?:पैसे|रुपये|कैशबैक|रिफंड)\s+(?:लेने|पाने|प्राप्त करने)\s+के\s+लिए).{0,40}(?:qr|क्यूआर कोड)/i,
    ],
    weight: 30,
    hardFloor: "likely",
    label: "Asks you to scan a QR code to receive money",
    why: "Scanning a QR code and entering your PIN pays money out; it is never used to receive money.",
    examples: {
      positive: [
        "Scan this QR code to receive the OLX advance payment.",
        "Scan the QR code to claim your cashback reward.",
      ],
      negative: [
        "Scan the merchant QR code at the counter to pay for groceries.",
        "Download your boarding pass QR code.",
      ],
    },
  },
  {
    id: "CRED-OTP-SHARE-REQUEST",
    family: "CRED",
    patterns: [
      /\b(?:share|send|tell|give|forward|provide|read out|reply with|confirm)\s+(?:me the|me your|us the|us your|the|your)\s+(?:otp|one time password|verification code)\b/i,
      /\b(?:share|send|tell|give|forward|provide|read out|reply with|confirm)\s+(?:otp|one time password|verification code)\b/i,
      /\b(?:otp|one time password|verification code|6[- ]digit ka code|6[- ]digit code|code)\b.{0,20}\b(?:jaldi bhejo|jaldi batao|jaldi bata do|bhejo|bhejiye|batao|batayein|bata do|share karein|share karo|dijiye|de do)\b/i,
      /(?:ओटीपी\s*(?:बताएं|बताओ|भेजें|भेजो|शेयर करें|सांगा|शेअर करा))/,
    ],
    // Guard rejects messages that are warning NOT to share OTPs or genuine doorstep delivery notices.
    guard: (text) => !isEducationalNegatedAsk(text) && !isDoorstepDeliveryOtp(text),
    weight: 35,
    hardFloor: "likely",
    label: "Asks you to share an OTP",
    why: "An OTP is the final lock on your account or payment. No legitimate bank, courier, or official ever asks you to share it.",
    examples: {
      positive: [
        "Please share the OTP sent to your mobile to cancel the order.",
        "Delivery boy needs verification: otp batao jaldi.",
        "कृपया अपना ओटीपी बताएं ताकि रिफंड मिल सके।",
        "पडताळणीसाठी कृपया ओटीपी सांगा किंवा ओटीपी शेअर करा.",
      ],
      negative: [
        "Your OTP is 482913, valid for 10 minutes. Do not share your OTP with anyone.",
        "Never share your OTP with bank staff. OTP 991204.",
        "Aapka OTP 123456 hai. Kisi ko na batayein.",
        "तुमचा ओटीपी 619204 आहे. कृपया कोणालाही सांगू नका.",
      ],
    },
  },
  {
    id: "CRED-PIN-CVV-PASSWORD",
    family: "CRED",
    patterns: [
      /\b(?:share|send|enter|tell|provide|confirm|verify)\s+(?:me your|us your|your|the)?\s*(?:atm pin|card cvv|cvv|card number|netbanking password|mpin|card expiry)\b/i,
      /\b(?:cvv|atm pin|netbanking password)\s+(?:batao|bhejo|dalein)\b/i,
      /(?:पिन\s+व\s+ओटीपी\s+बताएं|(?:एटीएम|कार्ड)\s*पिन.{0,15}बताएं)/,
    ],
    guard: (text) => !isEducationalNegatedAsk(text),
    weight: 35,
    hardFloor: "likely",
    label: "Asks for PIN, CVV, or banking password",
    why: "No genuine service will ever ask for your ATM PIN, card CVV, or banking password.",
    examples: {
      positive: [
        "Confirm your card number and CVV to reactivate your card.",
        "Share your ATM PIN and netbanking password for reset.",
      ],
      negative: [
        "Never share your CVV or ATM PIN with anyone.",
        "Set a strong password with letters and numbers.",
      ],
    },
  },
  {
    id: "CRED-AADHAAR-PAN",
    family: "CRED",
    patterns: [
      /\b(?:send|share|upload|whatsapp)\s+(?:your aadhaar|your aadhar|your pan card|your passport|aadhaar|aadhar|pan card|passport)\s+(?:photo|copy|number|front and back)\b/i,
    ],
    weight: 20,
    label: "Requests Aadhaar or PAN copy over chat or an unverified link",
    why: "Sending photos of your Aadhaar or PAN to strangers or unverified links exposes you to identity theft.",
    examples: {
      positive: [
        "WhatsApp your Aadhaar photo and PAN card front and back for verification.",
        "Send your PAN card number here to claim the prize.",
      ],
      negative: [
        "Keep your Aadhaar card safely in DigiLocker.",
        "PAN is mandatory for filing income tax returns.",
      ],
    },
  },
  {
    id: "CRED-REMOTE-ACCESS-APP",
    family: "CRED",
    patterns: [
      /\b(?:install|download|open|use)\s+(?:anydesk|teamviewer|quicksupport|rustdesk|airdroid|screenshare)\b/i,
      /\b(?:anydesk|teamviewer|quicksupport|rustdesk)\s+(?:code|id|number)\b/i,
      /\b(?:anydesk|teamviewer|quicksupport|rustdesk)\b.{0,20}(?:इन्स्टॉल करा|इंस्टॉल करें|डाउनलोड करा)/i,
    ],
    weight: 35,
    hardFloor: "likely",
    label: "Asks you to install a remote-access app",
    why: "Remote-access apps like AnyDesk or TeamViewer let a stranger see your screen, read OTPs, and control your phone.",
    examples: {
      positive: [
        "Install AnyDesk and share the 9-digit code so I can process your refund.",
        "Download TeamViewer QuickSupport for KYC support.",
      ],
      negative: [
        "IT helpdesk uses approved company tools on office laptops.",
        "Close unused apps to save battery.",
      ],
    },
  },
];
