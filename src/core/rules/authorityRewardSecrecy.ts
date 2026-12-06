import type { RuleDefinition } from "./types";
import { isEducationalAwarenessNotice } from "./guards";

export const AUTHORITY_REWARD_SECRECY_RULES: readonly RuleDefinition[] = [
  {
    id: "AUTH-GOV-AGENCY",
    family: "AUTH",
    patterns: [
      /\b(?:cbi|ed|ncb|cyber crime cell|cyber cell|cyber police|mumbai police|delhi police|trai|income tax department|enforcement directorate|ministry of home)\b/i,
      /(?:सीबीआई|प्रवर्तन निदेशालय|साइबर क्राइम|साइबर सेल|ट्राई अधिकारी)/,
    ],
    guard: (text) => !isEducationalAwarenessNotice(text),
    weight: 20,
    label: "Claims to be a government or police agency",
    why: "Scammers frequently impersonate police, CBI, TRAI, or tax officers to sound official and intimidating.",
    examples: {
      positive: [
        "This is an official notice from Mumbai Police Cyber Crime Cell.",
        "TRAI has flagged your ID; contact CBI desk.",
      ],
      negative: [
        "You can report cyber fraud at cybercrime.gov.in.",
        "Read traffic guidelines on the city portal.",
      ],
    },
  },
  {
    id: "AUTH-BANK-RBI",
    family: "AUTH",
    patterns: [
      /\b(?:reserve bank|rbi|npci)\s+(?:compliance|verification|escrow|safety|fraud|notice)\b/i,
      /\b(?:bank\s+kyc\s+department|central\s+kyc\s+team|fraud\s+prevention\s+desk)\b/i,
      /(?:आरबीआई|रिजर्व बैंक|केवाईसी विभाग)/,
    ],
    guard: (text) => !isEducationalAwarenessNotice(text),
    weight: 18,
    label: "Claims to be RBI, NPCI, or a bank compliance desk",
    why: "The RBI and legitimate banks do not ask you to move money to a 'safe account' or verify KYC via personal links.",
    examples: {
      positive: [
        "RBI compliance notice: transfer funds to escrow for verification.",
        "Urgent call from bank KYC department regarding your card.",
      ],
      negative: [
        "RBI announced the bi-monthly monetary policy rate today.",
        "Visit your nearest bank branch for in-person KYC.",
      ],
    },
  },
  {
    id: "AUTH-COURIER-CUSTOMS",
    family: "AUTH",
    patterns: [
      /\b(?:customs\s+(?:officer|department|clearance|notice|warehouse)|india\s+post|fedex|dhl|bluedart)\b.{0,55}\b(?:parcel|shipment|duty|clearance|seized)\b/i,
      /\b(?:package|parcel|shipment|consignment)\s+(?:could not be delivered|is on hold|on hold|held at warehouse)\b.{0,65}\b(?:update the address|update your address|update address|redelivery|fee|pay)\b/i,
      /(?:कस्टम विभाग|पार्सल जब्त|कस्टम ड्यूटी|क्लिअरन्स शुल्क)/,
    ],
    weight: 18,
    label: "Claims to be customs or a courier company",
    why: "Impersonating customs or courier staff is a common tactic to demand fake clearance fees or escalate to fake police calls.",
    examples: {
      positive: [
        "FedEx customs clearance: pay duty to release your shipment.",
        "Customs officer calling about your seized parcel.",
      ],
      negative: [
        "Your courier package arrived at the local hub.",
        "International shipping takes 5 to 7 business days.",
      ],
    },
  },
  {
    id: "AUTH-TECH-SUPPORT",
    family: "AUTH",
    patterns: [
      /\b(?:microsoft|apple|windows)\s+(?:support|security|defender|firewall)\b.{0,45}\b(?:infected|virus|blocked|hacker|call)\b/i,
      /\byour\s+(?:computer|device|pc)\s+is\s+(?:infected|hacked|compromised)\b/i,
      /(?:सुरक्षा इशारा|सिक्योरिटी अलर्ट).{0,50}(?:हॅक झाला|इन्फेक्टेड)/,
    ],
    weight: 20,
    label: "Fake tech-support or virus warning",
    why: "Software companies do not pop up phone numbers telling you your device is hacked.",
    examples: {
      positive: [
        "Microsoft security alert: your computer is infected, call support.",
        "Windows Defender blocked your PC; call helpline.",
      ],
      negative: [
        "Check for system updates in your operating system settings.",
        "Software release notes for version 2.1.",
      ],
    },
  },
  {
    id: "RWD-LOTTERY-PRIZE",
    family: "RWD",
    patterns: [
      /\b(?:won a|won|winner of a|winner of our|winner of)\s+(?:lottery|kbc|lucky draw|bumper prize|jackpot)\b/i,
      /\bcongratulations!?\s+you\s+(?:have won|won)\b/i,
      /(?:लॉटरी जीती|इनाम जीता|केबीसी लॉटरी|बक्षीस लागले|लॉटरी)/,
    ],
    weight: 25,
    label: "Unexpected lottery or prize claim",
    why: "You cannot win a lottery or prize draw you never entered, and real prizes do not ask for advance fees.",
    examples: {
      positive: [
        "Congratulations! You won Rs 25 lakh in KBC lucky draw.",
        "You are the winner of our bumper prize lottery.",
        "अभिनंदन! तुम्हाला मोठे बक्षीस लागले आहे, लॉटरी जिंकली आहे.",
      ],
      negative: [
        "Congratulations on completing the marathon!",
        "Your team won the friendly weekend match.",
        "शाळेतील वार्षिक क्रीडा स्पर्धा उद्या आहे.",
      ],
    },
  },
  {
    id: "RWD-GUARANTEED-RETURNS",
    family: "RWD",
    patterns: [
      /\b(?:guaranteed daily|assured daily|guaranteed|assured)\s+(?:profit|returns|income)\b/i,
      /\b\d{1,3}%\s+(?:daily|weekly|monthly)\s+(?:profit|returns|roi)\b/i,
      /\b(?:profit|returns|income)\b.{0,30}\b(?:guaranteed|assured|risk-free)\b/i,
      /\b(?:double your money|100%\s+profit|200%\s+return|risk-free profit|risk-free trading)\b/i,
      /(?:पक्का मुनाफा|दोगुना पैसा|गारंटीड रिटर्न)/,
    ],
    guard: (text) => !/\b(?:not|never|no)\s+(?:guaranteed|assured)\b/i.test(text),
    weight: 25,
    label: "Promise of assured or doubled investment returns",
    why: "No legitimate investment can promise risk-free or doubled returns in days.",
    examples: {
      positive: [
        "Join our group for guaranteed daily profit and risk-free trading.",
        "Double your money in 7 days with assured returns.",
      ],
      negative: [
        "Mutual fund investments are subject to market risks.",
        "Fixed deposit interest rates depend on tenure.",
      ],
    },
  },
  {
    id: "RWD-CASHBACK-REFUND",
    family: "RWD",
    patterns: [
      /\b(?:unclaimed|pending)\s+(?:cashback|refund|reward|tax refund|subsidy)\b/i,
      /\b(?:your|a)\s+(?:cashback|refund|tax refund)\b.{0,28}\bis\s+(?:pending|ready to claim|waiting to be claimed)\b/i,
      /\bclaim\s+your\s+(?:cashback|refund|reward points)\s+(?:now|today|before)\b/i,
      /\b(?:flash\s+mega\s+sale|mega\s+sale)\b.{0,45}\b(?:rs\.?\s*\d{2,4}\s+only|claim)\b/i,
      /\b(?:shopping|festive)\s+cashback\s+voucher\b/i,
      /(?:कैशबैक क्लेम|रिफंड प्राप्त करें|(?:कैशबैक|रिफंड).{0,15}(?:पाने|प्राप्त करने)\s+के\s+लिए|कॅशबॅक वाउचर|महाधमाका ऑफर)/,
    ],
    weight: 18,
    label: "Bait of an unclaimed cashback or refund",
    why: "Scammers dangle a sudden cashback or tax refund to trick you into clicking links or approving a payment.",
    examples: {
      positive: [
        "Claim your unclaimed cashback of Rs 4,999 today before it expires.",
        "Pending tax refund waiting to be claimed.",
      ],
      negative: [
        "Your cancelled train ticket refund was credited to your source account.",
        "Earn 1% cashback automatically on utility bills.",
      ],
    },
  },
  {
    id: "RWD-EASY-MONEY-JOB",
    family: "RWD",
    patterns: [
      /\bearn\s+(?:₹|rs\.?|inr)\s*\d[\d,]*\s*(?:per day|daily|per task|per hour)\b/i,
      /\bearn\s+\d[\d,]*\s*(?:per day|daily|per task|per hour)\b/i,
      /\b(?:like youtube videos|google maps review|rating tasks?|prepaid tasks?)\b.{0,40}\b(?:earn|income|salary|paid)\b/i,
      /\b(?:paid|earn|income)\b.{0,30}\b(?:like youtube videos|google maps review|rating tasks?|prepaid tasks?)\b/i,
      /\bghar\s+baithe\s+(?:roz kamao|roz kamayein|kamao|kamayein)\b/i,
      /(?:घर बैठे.{0,30}कमाएं|रोज़ कमाएं|रोज\s+[\u0966-\u096F\d,]+\s+रुपये\s+कमाएं|घरबसल्या.{0,55}कमवा)/,
    ],
    weight: 22,
    label: "Too-good-to-be-true task or part-time job offer",
    why: "Task scams offer easy money for liking videos or rating places, then demand 'prepaid deposits' to unlock earnings.",
    examples: {
      positive: [
        "Earn Rs 5,000 daily from home by liking YouTube videos.",
        "Part-time job: paid Google Maps review tasks.",
      ],
      negative: [
        "Apply for the software engineer opening on our careers page.",
        "Interview scheduled for Thursday at 11 AM.",
      ],
    },
  },
  {
    id: "SECR-DONT-TELL",
    family: "SECR",
    patterns: [
      /\b(?:do not|don't|never)\s+tell\s+(?:anyone|your family|family|friends|mom|dad|mum|parents|wife|husband|partner|the police|the bank)\b/i,
      /\b(?:keep this strictly confidential|secret investigation|confidentiality agreement)\b/i,
      /(?:किसी को मत बताना|परिवार को न बताएं)/,
    ],
    // Do not flag genuine bank warnings telling users not to share their OTP/PIN/CVV.
    guard: (text) =>
      !/\b(?:do not|don't|never)\s+tell\s+anyone\s+(?:your\s+)?(?:atm\s+pin|otp|pin|cvv|password)\b/i.test(
        text,
      ),
    weight: 25,
    label: "Instructs you to hide this from family or police",
    why: "Demanding secrecy keeps you isolated so no one around you can point out the scam.",
    examples: {
      positive: [
        "This is a secret investigation; do not tell your family or anyone.",
        "Keep this strictly confidential or face penalties.",
      ],
      negative: [
        "Do not tell anyone your ATM PIN or OTP.",
        "Please keep your luggage attended at the station.",
      ],
    },
  },
  {
    id: "SECR-STAY-ON-CALL",
    family: "SECR",
    patterns: [
      /\b(?:do not|don't)\s+(?:hang up|disconnect|cut the call|leave the call)\b/i,
      /\bstay\s+on\s+(?:the\s+video\s+call|video\s+call|the\s+skype|skype|the\s+whatsapp\s+call|whatsapp\s+call|the\s+camera|camera|the\s+call|call)\b/i,
      /(?:कॉल मत काटना|वीडियो कॉल पर बने रहें)/,
    ],
    weight: 25,
    label: "Orders you not to disconnect the call",
    why: "Keeping you on a continuous voice or video call stops you from calling your real bank or family.",
    examples: {
      positive: [
        "Do not disconnect the call and stay on Skype video call until cleared.",
        "Don't hang up while we verify your account.",
      ],
      negative: [
        "Call customer care during office hours if you need help.",
        "Our video call starts at 4 PM.",
      ],
    },
  },
];
