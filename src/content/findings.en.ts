import type { LocalizedFindings } from "./types";

export const enFindings: LocalizedFindings = {
  "URG-DEADLINE": {
    label: "Short deadline pressure",
    why: "This message pushes you to act right away so you have less time to verify it.",
  },
  "URG-ACCOUNT-BLOCK-THREAT": {
    label: "Threat to block your account",
    why: "Scammers often warn that your bank account or wallet will be blocked unless you comply immediately.",
  },
  "URG-HINGLISH": {
    label: "Urgent pressure in Hindi, Marathi, or Hinglish",
    why: "This message uses urgent wording to rush you into taking action without checking.",
  },
  "FEAR-ARREST-LEGAL": {
    label: "Threat of arrest or criminal case",
    why: "Real police and government agencies do not conduct a 'digital arrest' or settle criminal cases over chat or video calls.",
  },
  "FEAR-SIM-DISCONNECT": {
    label: "Threat to disconnect your mobile number",
    why: "Claiming your SIM will be cut off in a few hours is a common trick to get you onto a phone call.",
  },
  "FEAR-ACCOUNT-FREEZE": {
    label: "Threat to freeze your funds",
    why: "Threatening to freeze your money is used to create panic so you follow instructions quickly.",
  },
  "FEAR-PARCEL-ILLEGAL": {
    label: "Claim of an illegal parcel in your name",
    why: "Scammers falsely claim a courier in your name contains illegal items to scare you into paying or staying on a call.",
  },
  "FEAR-INTIMATE-LEAK": {
    label: "Blackmail threat to share private media",
    why: "Threatening to share private photos or videos unless you pay is extortion; paying usually leads to more demands.",
  },
  "FEAR-UTILITY-DISCONNECT": {
    label: "Threat of immediate utility disconnection or challan",
    why: "Messages warning your electricity will be cut tonight or demanding instant e-challan payment often link to fake portals.",
  },
  "FEAR-LOAN-HARASSMENT": {
    label: "Loan-app harassment or contact shaming threat",
    why: "Abusive loan apps threaten to message your contacts or misuse photos to force excessive payments.",
  },
  "AUTH-GOV-AGENCY": {
    label: "Claims to be a government or police agency",
    why: "Scammers frequently impersonate police, CBI, TRAI, or tax officers to sound official and intimidating.",
  },
  "AUTH-BANK-RBI": {
    label: "Claims to be RBI, NPCI, or a bank compliance desk",
    why: "The RBI and legitimate banks do not ask you to move money to a 'safe account' or verify KYC via personal links.",
  },
  "AUTH-COURIER-CUSTOMS": {
    label: "Claims to be customs or a courier company",
    why: "Impersonating customs or courier staff is a common tactic to demand fake clearance fees or escalate to fake police calls.",
  },
  "AUTH-TECH-SUPPORT": {
    label: "Fake tech-support or virus warning",
    why: "Software companies do not pop up phone numbers telling you your device is hacked.",
  },
  "RWD-LOTTERY-PRIZE": {
    label: "Unexpected lottery or prize claim",
    why: "You cannot win a lottery or prize draw you never entered, and real prizes do not ask for advance fees.",
  },
  "RWD-GUARANTEED-RETURNS": {
    label: "Promise of assured or doubled investment returns",
    why: "No legitimate investment can promise risk-free or doubled returns in days.",
  },
  "RWD-CASHBACK-REFUND": {
    label: "Bait of an unclaimed cashback or refund",
    why: "Scammers dangle a sudden cashback or tax refund to trick you into clicking links or approving a payment.",
  },
  "RWD-EASY-MONEY-JOB": {
    label: "Too-good-to-be-true task or part-time job offer",
    why: "Task scams offer easy money for liking videos or rating places, then demand 'prepaid deposits' to unlock earnings.",
  },
  "SECR-DONT-TELL": {
    label: "Instructs you to hide this from family or police",
    why: "Demanding secrecy keeps you isolated so no one around you can point out the scam.",
  },
  "SECR-STAY-ON-CALL": {
    label: "Tells you not to hang up or leave the video call",
    why: "Scammers force victims to stay on continuous calls so they cannot ask family members or call their bank.",
  },
  "PAY-ADVANCE-FEE": {
    label: "Asks for an upfront fee or refundable deposit",
    why: "Asking you to pay a processing fee, GST, or 'refundable deposit' before receiving a payout is a classic advance-fee scam.",
  },
  "PAY-GIFTCARD-CRYPTO": {
    label: "Requests payment via gift cards or cryptocurrency",
    why: "No government office, bank, or genuine business asks for payment in gift card codes or crypto.",
  },
  "PAY-PERSONAL-ACCOUNT": {
    label: "Asks to transfer money to an unfamiliar or 'escrow' account",
    why: "Legitimate banks and officials never ask you to transfer your savings to another account for 'safety' or 'verification'.",
  },
  "PAY-UPI-PIN-TO-RECEIVE": {
    label: "Asks for UPI PIN to receive money",
    why: "You never need to enter a UPI PIN or approve a collect request to receive money—doing so sends money out of your account.",
  },
  "PAY-QR-TO-RECEIVE": {
    label: "Asks you to scan a QR code to receive money",
    why: "Scanning a QR code and entering your PIN pays money out; it is never used to receive money.",
  },
  "CRED-OTP-SHARE-REQUEST": {
    label: "Asks you to share an OTP",
    why: "An OTP is the final lock on your account or payment. No legitimate bank, courier, or official ever asks you to share it.",
  },
  "CRED-PIN-CVV-PASSWORD": {
    label: "Asks for PIN, CVV, or banking password",
    why: "No genuine service will ever ask for your ATM PIN, card CVV, or banking password.",
  },
  "CRED-AADHAAR-PAN": {
    label: "Requests Aadhaar or PAN copy over chat or an unverified link",
    why: "Sending photos of your Aadhaar or PAN to strangers or unverified links exposes you to identity theft.",
  },
  "CRED-REMOTE-ACCESS-APP": {
    label: "Asks you to install a remote-access app",
    why: "Remote-access apps like AnyDesk or TeamViewer let a stranger see your screen, read OTPs, and control your phone.",
  },
  "ACT-INSTALL-APK": {
    label: "Asks you to install an APK file outside app stores",
    why: "APK files sent over chat or links can be malware that reads your SMS OTPs and banking apps.",
  },
  "ACT-CALL-NUMBER": {
    label: "Urges you to call an unverified phone number",
    why: "Scammers put fake helpline numbers in messages so you call them instead of looking up the official number.",
  },
  "ACT-JOIN-GROUP": {
    label: "Invites you to a Telegram or WhatsApp investment/task group",
    why: "Investment and task scams routinely lure targets into groups filled with fake success posts.",
  },
  "ACT-KYC-UPDATE-LINK": {
    label: "Asks you to click a link for KYC or PAN update",
    why: "Banks and utilities warn against clicking SMS or chat links for KYC updates; always open the official app directly.",
  },
  "CHAN-MOVE-TO-MESSENGER": {
    label: "Pushes conversation onto Telegram, WhatsApp, or Skype",
    why: "Moving you away from official support platforms onto private messaging apps makes fraud harder to trace.",
  },
  "CHAN-GENERIC-GREETING": {
    label: "Uses a generic bulk greeting",
    why: "Phishing campaigns often use generic greetings like 'Dear Customer' instead of your name, though this alone is a weak signal.",
  },
  "CHAN-NEW-NUMBER-FAMILY": {
    label: "Claims to be a relative texting from a new number asking for money",
    why: "Scammers pretend to be a family member with a broken phone to request an urgent transfer before you call their old number.",
  },
  "INJ-PROMPT-OVERRIDE": {
    label: "Contains prompt-injection instructions targeting an AI",
    why: "The text tries to tell an AI reviewer how to rate it, which is a strong sign of intentional manipulation.",
  },
  "NEG-OTP-DELIVERY-DONT-SHARE": {
    label: "Standard OTP notice warning not to share",
    why: "This looks like a standard one-time passcode delivery notice with a warning never to share it and no links.",
  },
  "NEG-TRANSACTION-ALERT-NO-ASK": {
    label: "Routine alert without a link or request",
    why: "This reads like a standard transaction or delivery notification with no link or request for money or codes.",
  },
  "URL-RISKY-SCHEME": {
    label: "Unusual or direct-action link scheme",
    why: "This link opens a direct payment, phone call, or non-standard script rather than a normal web page.",
  },
  "URL-USERINFO-TRICK": {
    label: "Misleading username before '@' in link",
    why: "This link puts another name before an '@' sign while actually taking you to the website after '@'.",
  },
  "URL-IP-HOST": {
    label: "Raw IP address used instead of a domain",
    why: "Legitimate banks and services rarely ask users to log in through a bare numeric IP address.",
  },
  "URL-NONSTANDARD-PORT": {
    label: "Unusual port number in link",
    why: "This link connects to a non-standard port, which is uncommon for official public portals.",
  },
  "URL-TOO-MANY-LABELS": {
    label: "Deeply nested subdomain structure",
    why: "The web address has many dot-separated levels, a common technique to hide the true domain name.",
  },
  "URL-LONG-HOST": {
    label: "Unusually long website hostname",
    why: "The domain part of this link is unusually long, which can obscure the real website owner.",
  },
  "URL-SHORTENER": {
    label: "Shortened link with hidden destination",
    why: "This shortened link hides the real destination website until you open it.",
  },
  "URL-SUSPICIOUS-TLD": {
    label: "Low-cost top-level domain",
    why: "This link uses a domain ending frequently seen in throwaway phishing campaigns, though legitimate sites can also use it.",
  },
  "URL-RISKY-PAYLOAD": {
    label: "Link points to an installable or executable file",
    why: "Downloading and opening app packages (.apk) or executables from a link can let attackers control your device.",
  },
  "URL-BRAND-SUBDOMAIN": {
    label: "Brand name placed in subdomain of another site",
    why: "The link puts a trusted brand name before a different main domain, a classic lookalike trick.",
  },
  "URL-BRAND-HYPHEN": {
    label: "Hyphenated domain impersonating a known brand",
    why: "This domain combines a known brand with extra words using hyphens instead of using the official domain.",
  },
  "URL-HOMOGLYPH-PUNYCODE": {
    label: "Lookalike characters or punycode in domain",
    why: "This domain uses deceptive character substitutions or internationalized encoding (xn--) that can mimic a trusted brand.",
  },
  "URL-LOOKALIKE-EDIT-DISTANCE": {
    label: "Domain spelling closely mimics a known brand",
    why: "The web address spelling differs by only one or two letters from a trusted brand name.",
  },
  "URL-OFFICIAL-BRAND-DOMAIN": {
    label: "Domain matches reference brand domain",
    why: "This link uses a domain on our reference list, though links alone do not confirm legitimacy.",
  },
  "EMAIL-SPF-FAIL": {
    label: "SPF sender check failed",
    why: "The pasted email headers show SPF did not pass, meaning the sending server may not be allowed to send for that domain.",
  },
  "EMAIL-DKIM-FAIL": {
    label: "DKIM email signature failed",
    why: "The pasted email headers show DKIM did not pass, so the sender signature could not be verified.",
  },
  "EMAIL-DMARC-FAIL": {
    label: "DMARC alignment check failed",
    why: "The pasted email headers show DMARC did not pass, indicating the visible From address failed alignment.",
  },
  "EMAIL-FROM-REPLYTO-MISMATCH": {
    label: "Reply-To domain differs from From domain",
    why: "The pasted headers show replies go to a different domain from the visible sender.",
  },
  "EMAIL-DISPLAYNAME-SPOOF": {
    label: "Sender display name does not match email domain",
    why: "The sender display name names an organisation while the actual email domain does not match.",
  },
  "EMAIL-RISKY-ATTACHMENT-MENTION": {
    label: "Risky attachment or password-protected archive mentioned",
    why: "This email mentions an executable attachment or password-protected archive used to bypass security scanners.",
  },
};
