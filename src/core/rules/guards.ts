/**
 * Shared pure text-context guards used by rule definitions to prevent false
 * positives on legitimate delivery OTPs and public cybercrime advisories.
 */

const EDUCATIONAL_ADVISORY_HEADER =
  /\b(?:public\s+(?:awareness|advisory)|safety\s+advisory|awareness\s+(?:alert|notice|message)|cyber\s+awareness(?:\s+message)?)\b/i;

const EDUCATIONAL_NEVER_DIGITAL_ARREST =
  /\b(?:police|cbi|rbi|law\s+enforcement|officials?)\s+(?:never|do\s+not|does\s+not|will\s+never)\s+(?:conduct|do|make)\b.{0,40}\bdigital\s+arrest\b/i;

const EDUCATIONAL_INDIC_DIGITAL_ARREST =
  /(?:koi\s+bhi\s+(?:police|cbi|rbi).{0,35}digital\s+arrest\s+nahi\s+kart|सावधानी सूचना|जनजागृती सूचना|डिजिटल अरेस्ट नहीं करते|डिजिटल अरेस्ट करत नाहीत)/i;

const ACTIONABLE_COERCION_OVERRIDE =
  /(?:\b(?:kindly|please|must|immediately|urgently|turant|abhi)\s+(?:transfer|pay|send|deposit|share|enter|install)\b|\.apk\b|\banydesk\b|\bteamviewer\b)/i;

/**
 * Returns true when the text is clearly an educational public safety advisory
 * warning readers that agencies never conduct "digital arrest" or ask for money/OTPs.
 */
export function isEducationalAwarenessNotice(text: string): boolean {
  if (ACTIONABLE_COERCION_OVERRIDE.test(text)) {
    return false;
  }

  return (
    EDUCATIONAL_ADVISORY_HEADER.test(text) ||
    EDUCATIONAL_NEVER_DIGITAL_ARREST.test(text) ||
    EDUCATIONAL_INDIC_DIGITAL_ARREST.test(text)
  );
}

/**
 * Returns true when text explicitly warns readers that officials/notices never ask
 * them to share or hand over credentials (OTP/PIN/CVV/password).
 */
export function isEducationalNegatedAsk(text: string): boolean {
  return (
    /\b(?:do\s+not|don't|never)\s+share\b/i.test(text) ||
    /\b(?:never|do\s+not|does\s+not|won't)\s+ask(?:\s+you)?\s+to\s+(?:share|give|enter|provide|tell)\b/i.test(
      text,
    ) ||
    /\bkisi\s+(?:ko|ke\s+saath)\s+(?:share\s+na|na\s+batay)/i.test(text) ||
    /(?:किसी को न बताएं|शेयर न करें|कोणालाही सांगू नका|कोणालाही शेअर करू नका)/.test(text) ||
    /(?:नहीं मांगते|विचारत नाहीत|kabhi\s+(?:otp|pin)\s+mat\s+batana)/i.test(text)
  );
}

/**
 * Returns true for genuine doorstep delivery OTP messages instructing users to share
 * the delivery code strictly with the courier rider/delivery partner on arrival,
 * provided no suspicious cancellation/refund/fee/link lures appear.
 */
export function isDoorstepDeliveryOtp(text: string): boolean {
  if (
    /(?:refund|cancel|fee|customs|duty|redelivery|update\s+address|kyc|blocked|suspended)/i.test(
      text,
    )
  ) {
    return false;
  }

  return (
    /\b(?:only\s+with|exclusively\s+with)\s+(?:the\s+|your\s+)?(?:delivery\s+(?:partner|executive|agent|person)|rider)\b/i.test(
      text,
    ) ||
    /\bwith\s+(?:the\s+|your\s+)?(?:delivery\s+(?:partner|executive|agent|person)|rider)\s+only\b/i.test(
      text,
    ) ||
    /\b(?:sirf|keval)\s+(?:delivery\s+(?:partner|executive)|rider)\s+ko\b/i.test(text) ||
    /\b(?:delivery\s+(?:partner|executive|rider))\s+ko\s+sirf\b/i.test(text) ||
    /(?:केवल|फक्त)\s+.{0,35}(?:डिलीवरी पार्टनर|डिलिव्हरी पार्टनर)/.test(text)
  );
}
