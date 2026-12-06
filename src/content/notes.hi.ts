import type { LocalizedNotes } from "./types";

export const hiNotes: LocalizedNotes = {
  whatWouldChangeThis: {
    WWCT_BANK_IN_ADVISORY:
      "भारत में बैंक RBI के निर्देश पर .bank.in डोमेन पर जा रहे हैं। इससे अलग लिंक पर सावधानी रखें, हालांकि पुराने पते अभी रीडायरेक्ट हो सकते हैं। सीधे आधिकारिक ऐप से जांचना बेहतर है।",
    WWCT_CHECK_LINKS_REPUTATION:
      "Google Safe Browsing से लिंक जांचने पर यह आकलन और स्पष्ट हो सकता है।",
    WWCT_REPUTATION_INCOMPLETE:
      "एक या अधिक लिंक की प्रतिष्ठा जांच उपलब्ध नहीं थी, इसलिए लिंक जांच अधूरी है।",
    WWCT_RAW_EMAIL_HEADERS:
      "मूल ईमेल के पूरे हेडर देखने से भेजने वाले की नकल का पता चल सकता है।",
    WWCT_MORE_CONTEXT:
      "अतिरिक्त जानकारी — जैसे संपर्क कैसे हुआ या क्या पैसे या कोड मांगे गए — इस आकलन को बदल सकती है।",
  },
  missingInfo: {
    MISSING_URLS_TRUNCATED: "कुल {total} में से केवल पहले {shown} लिंक जांचे गए।",
  },
  channelNames: {
    helpline_1930: "राष्ट्रीय साइबर क्राइम हेल्पलाइन (1930)",
    cybercrime_portal: "राष्ट्रीय साइबर क्राइम रिपोर्टिंग पोर्टल",
    chakshu: "Sanchar Saathi Chakshu",
    bank_helpline: "आपके बैंक का आधिकारिक कार्ड / ऐप हेल्पलाइन",
    google_report_phishing: "Google Safe Browsing फ़िशिंग रिपोर्ट",
  },
  familyShare: {
    introHigh:
      "कृपया सावधान रहें: एक संदिग्ध संदेश जांचा गया है जिसमें स्कैम जैसे चेतावनी संकेत दिखे हैं।",
    introLow:
      "छोटी सूचना: एक संदेश की संदिग्ध संकेतों के लिए जांच की गई है।",
    guidanceLine:
      "अनजान लिंक पर क्लिक न करें, पैसे लेने के लिए QR कोड स्कैन न करें, और किसी को भी OTP, PIN या कार्ड विवरण न बताएं।",
    scamTypeHintPrefix: "देखा गया पैटर्न:",
    helplineLine:
      "अगर गलती से पैसे चले जाएं या कोड साझा हो जाए, तो तुरंत बैंक को फोन करें, 1930 डायल करें और cybercrime.gov.in या Chakshu पर रिपोर्ट करें।",
  },
};
