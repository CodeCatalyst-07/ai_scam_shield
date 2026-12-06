import type { RuleDefinition } from "./types";
import { isEducationalAwarenessNotice } from "./guards";

export const URGENCY_FEAR_RULES: readonly RuleDefinition[] = [
  {
    id: "URG-DEADLINE",
    family: "URG",
    patterns: [
      /\b(?:within|in)\s+(?:\d{1,3}\s+(?:minutes?|hours?|hrs?)|24\s*hrs)\b/i,
      /\b(?:urgent action required|act immediately|respond immediately|last warning|final notice|expires today|last chance|only today|limited stock for \d{1,3} minutes)\b/i,
      /\b(?:urgently|right now)\b.{0,25}\b(?:pay|transfer|send)\b|\b(?:pay|transfer|send)\b.{0,35}\b(?:urgently|right now)\b/i,
    ],
    weight: 15,
    label: "Short deadline pressure",
    why: "This message pushes you to act right away so you have less time to verify it.",
    examples: {
      positive: [
        "Urgent action required within 2 hours to keep access.",
        "Final notice: your request expires today, act immediately.",
      ],
      negative: [
        "Your monthly statement is ready to view in the app.",
        "Let us catch up next Tuesday for lunch.",
      ],
    },
  },
  {
    id: "URG-ACCOUNT-BLOCK-THREAT",
    family: "URG",
    patterns: [
      /\b(?:account|card|wallet|upi|kyc|service)\s+(?:will be|shall be|is going to be|has been|is)\s+(?:blocked|suspended|deactivated|closed|terminated)\b/i,
      /\bavoid\s+(?:account|card|service)\s+(?:block|suspension|deactivation)\b/i,
    ],
    weight: 20,
    label: "Threat to block your account",
    why: "Scammers often warn that your bank account or wallet will be blocked unless you comply immediately.",
    examples: {
      positive: [
        "Your bank account will be blocked today unless you update KYC.",
        "Update details now to avoid card suspension.",
      ],
      negative: [
        "You can update your address anytime in branch settings.",
        "Thank you for using mobile banking.",
      ],
    },
  },
  {
    id: "URG-HINGLISH",
    family: "URG",
    patterns: [
      /\b(?:turant|abhi ke abhi|aaj hi|fauran|jaldi karein|\d{1,2}\s+ghante\s+mein)\b/i,
      /\b(?:khata|account|sim|card)\s+band\s+ho\s+jayega\b/i,
      /(?:तुरंत|आज ही|फौरन|खाता बंद हो जाएगा|बंद हो जाएगा|लगेच|आजच|तात्काळ|तातडीने|खाते बंद होईल|खाते\s+आज\s+बंद\s+होईल)/,
    ],
    weight: 18,
    label: "Urgent pressure in Hindi, Marathi, or Hinglish",
    why: "This message uses urgent wording to rush you into taking action without checking.",
    examples: {
      positive: [
        "Aaj hi verify karein warna aapka khata band ho jayega.",
        "तुरंत लिंक पर क्लिक करें वरना आपका खाता बंद हो जाएगा।",
        "लगेच पडताळणी करा नाहीतर आजच तुमचे खाते बंद होईल.",
      ],
      negative: [
        "Aapka order kal subah deliver hoga.",
        "आज मौसम बहुत अच्छा है।",
        "तुमचे पार्सल उद्या सकाळी येईल.",
      ],
    },
  },
  {
    id: "FEAR-ARREST-LEGAL",
    family: "FEAR",
    patterns: [
      /\b(?:digital arrest|arrest warrant|non-bailable warrant|court summons|money laundering|narcotics|fir registered|legal action within)\b/i,
      /(?:डिजिटल अरेस्ट|गिरफ्तारी वारंट|मनी लॉन्ड्रिंग|कानूनी कार्रवाई|कायदेशीर कारवाई|अटक)/,
    ],
    guard: (text) => !isEducationalAwarenessNotice(text),
    weight: 30,
    label: "Threat of arrest or criminal case",
    why: "Real police and government agencies do not conduct a 'digital arrest' or settle criminal cases over chat or video calls.",
    examples: {
      positive: [
        "You are under digital arrest for money laundering.",
        "Non-bailable warrant issued; legal action within 2 hours.",
        "तुमच्यावर कायदेशीर कारवाई करून अटक केली जाईल.",
      ],
      negative: [
        "Our legal team updated the privacy policy.",
        "Parking ticket payment receipt #4412.",
        "पोलीस वाहतूक नियमांची सूचना पुस्तिका.",
      ],
    },
  },
  {
    id: "FEAR-SIM-DISCONNECT",
    family: "FEAR",
    patterns: [
      /\b(?:sim|mobile numbers?|phone numbers?)\s+(?:will be|shall be|being)\s+(?:disconnected|blocked|deactivated|suspended)\b/i,
      /\bdisconnected\s+within\s+\d{1,2}\s+hours\b/i,
      /(?:सिम कार्ड बंद|मोबाइल नंबर बंद|कनेक्शन काट दिया जाएगा)/,
    ],
    weight: 24,
    label: "Threat to disconnect your mobile number",
    why: "Claiming your SIM will be cut off in a few hours is a common trick to get you onto a phone call.",
    examples: {
      positive: [
        "Your mobile number will be disconnected within 2 hours by telecom.",
        "Your SIM will be blocked today unless you press 1.",
      ],
      negative: [
        "Your mobile recharge of Rs 299 was successful.",
        "New SIM activation takes up to 4 hours at the store.",
      ],
    },
  },
  {
    id: "FEAR-ACCOUNT-FREEZE",
    family: "FEAR",
    patterns: [
      /\b(?:account|funds|balance)\s+(?:will be|has been|is)\s+(?:frozen|seized|on hold|debit-freezed)\b/i,
      /\bfreeze\s+your\s+(?:bank\s+account|account)\b/i,
      /(?:खाता फ्रीज|बैंक खाता सीज)/,
    ],
    weight: 22,
    label: "Threat to freeze your funds",
    why: "Threatening to freeze your money is used to create panic so you follow instructions quickly.",
    examples: {
      positive: [
        "Your bank account has been frozen due to suspicious activity.",
        "Verify now or we will freeze your account.",
      ],
      negative: ["Keep frozen food at minus 18 degrees.", "Your fixed deposit matured today."],
    },
  },
  {
    id: "FEAR-PARCEL-ILLEGAL",
    family: "FEAR",
    patterns: [
      /\b(?:illegal parcel|drugs|mdma|contraband|fake passport)\b.{0,50}\b(?:seized|intercepted|customs|courier)\b/i,
      /\b(?:parcel|package)\s+(?:contains|containing|has|with)\s+(?:illegal|drugs|narcotics|contraband|fake\s+passports?|passports?)\b/i,
      /\b(?:parcel|package)\s+in\s+your\s+name\s+(?:contains|containing|has|with)\s+(?:illegal|drugs|narcotics|contraband|fake\s+passports?|passports?)\b/i,
      /(?:अवैध पार्सल|जप्त केले आहे|पार्सल जप्त)/,
    ],
    weight: 26,
    label: "Claim of an illegal parcel in your name",
    why: "Scammers falsely claim a courier in your name contains illegal items to scare you into paying or staying on a call.",
    examples: {
      positive: [
        "An illegal parcel with drugs in your name was seized by customs.",
        "Courier intercepted a package containing fake passports.",
      ],
      negative: [
        "Your parcel from BooksStore was delivered at the front desk.",
        "Track your courier delivery on the official site.",
      ],
    },
  },
  {
    id: "FEAR-INTIMATE-LEAK",
    family: "FEAR",
    patterns: [
      /\b(?:recorded your video|private video|intimate photos|leak to all contacts|send to your family|upload online)\b/i,
      /\brecorded\s+you\b.{0,30}\b(?:webcam|camera|video)\b/i,
      /\b(?:send|share|forward)\s+(?:the video|this video|video)\s+to\s+(?:all your contacts|your contacts|contacts)\b/i,
      /\bpay\s+.{0,25}\s+or\s+(?:i will|we will)\s+(?:share|leak|post)\b/i,
      /\b(?:video call\s+record|call\s+record)\b.{0,60}\b(?:leak|viral|contacts)\b/i,
    ],
    weight: 30,
    label: "Blackmail threat to share private media",
    why: "Threatening to share private photos or videos unless you pay is extortion; paying usually leads to more demands.",
    examples: {
      positive: [
        "I recorded your video and will leak to all contacts unless paid.",
        "Pay now or I will share your intimate photos online.",
      ],
      negative: [
        "Share the family trip video in our group album.",
        "Please do not share your password with anyone.",
      ],
    },
  },
  {
    id: "FEAR-UTILITY-DISCONNECT",
    family: "FEAR",
    patterns: [
      /\b(?:electricity|power|gas|water)\s+(?:supply|connection|meter)\s+(?:will be|shall be)\s+disconnected\s+(?:tonight|today)\b/i,
      /\b(?:pending\s+(?:e-?challan|traffic challan|electricity bill)|traffic\s+e-?challan\s+pending|e-?challan\s+pending)\b/i,
      /\b(?:bijli|electricity|paani|gas)\s+(?:connection|supply|line)\b.{0,35}\b(?:kat\s+jayega|band\s+ho\s+jayega|disconnect\s+ho\s+jayega)\b/i,
      /(?:बिजली कनेक्शन काट|बिजली बिल बकाया|बिजली काट दी जाएगी|वीज पुरवठा बंद केला जाईल)/,
    ],
    weight: 24,
    label: "Threat of immediate utility disconnection or challan",
    why: "Messages warning your electricity will be cut tonight or demanding instant e-challan payment often link to fake portals.",
    examples: {
      positive: [
        "Your electricity supply will be disconnected tonight at 9:30 PM.",
        "Pending traffic challan must be paid immediately.",
      ],
      negative: [
        "Electricity bill generated for May: Rs 1,240 due on the 25th.",
        "Scheduled maintenance in Sector 4 tomorrow morning.",
      ],
    },
  },
  {
    id: "FEAR-LOAN-HARASSMENT",
    family: "FEAR",
    patterns: [
      /\b(?:send to your contacts|morphed photos|call all your contacts|shame you)\b.{0,40}\b(?:loan|repay|overdue)\b/i,
      /\b(?:loan|repay)\b.{0,60}\b(?:morphed|contact list|all your contacts|defame)\b/i,
      /\b(?:contacts?\s+aur\s+gallery|contacts?\s+and\s+gallery)\s+(?:ka access|access|permission)\b/i,
    ],
    weight: 24,
    label: "Loan-app harassment or contact shaming threat",
    why: "Abusive loan apps threaten to message your contacts or misuse photos to force excessive payments.",
    examples: {
      positive: [
        "Repay loan in 1 hour or we will send morphed photos to your contact list.",
        "Overdue loan: we will call all your contacts today.",
      ],
      negative: [
        "Your home loan EMI is scheduled for auto-debit on the 5th.",
        "Contact your bank branch for loan restructuring options.",
      ],
    },
  },
];
