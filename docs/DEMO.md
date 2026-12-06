# 60–90 Second Judge Walkthrough Script (`docs/DEMO.md`)

> Designed for both **offline local runs** (no API keys required) and **live Vercel / local runs with keys configured**. Never submit personal messages or real phone numbers.

## 1. Idle View & Accessibility Controls (~10s)

- Open `/` (`npm run dev` or production URL). Point out the clean light-mode UI (`18px` hyperlegible font, `Skip to main content` skip link on `Tab`, `0` heavy result bundles loaded yet — root first-load JS is `187.3 KiB` gzip).
- Show the top bar controls: **Language (`en` / `हिन्दी` / `मराठी`)** selector and **Simple view** toggle.

## 2. Paste or Click the "Bank KYC SMS" Example (~15s)

- Click the **`Bank KYC SMS`** example chip (or paste verbatim from [`src/content/en.ts`](../src/content/en.ts)):
  > `Dear customer, your SBI YONO account will be suspended within 2 hours due to pending PAN KYC. Update immediately at https://sbi-kyc-update.example/verify or call 98000-00001.`
- Click **Check now**. Point out `Checking message...` status announcement without page navigation.

## 3. Verdict, Situation Chips, Hindi Switch & Simple Mode (~25s)

- Show the **`Likely scam` / `Critical risk`** Verdict Card followed immediately by **Action Panel** situation chips (`Already clicked or shared?`, `Not sure`, `Hasn't happened`) — switch one chip to show steps adapting instantly.
- Scroll briefly to highlighted evidence spans inside **Your message** (`#flag-1`, `#flag-2`), the 6-row **Tactic meter**, **Links checked** (`not_listed` caveat: _"Not on Google's lists right now. That does not mean it is trustworthy; new scam sites are often not listed yet."_ + _"Google Safe Browsing protection is not perfect"_ notice), and **Share report**.
- Switch **Language** to **हिन्दी (`hi`)** or **मराठी (`mr`)**, toggle **Simple view** (`760px` column, `20px` text, max 3 **"Do this first"** steps), and mention **Read aloud** (`SpeechSynthesis` reading verdict + top steps).

## 4. Contrast With Legitimate Notice (~10s)

- Click **Check another message**, then click **`Legitimate bank notice`**:
  > `Security reminder from State Bank of India: never share your OTP, PIN or card CVV on any call or link. For official banking services visit https://sbi.bank.in or your home branch.`
- Show the **`Low concern`** card uses an **info-circle icon** (`InfoCircleIcon`) — never a green checkmark — and explicitly hedges uncertainty.

## 5. Optional: Demonstrating a Live Google Safe Browsing Flag (~10s)

- With `GOOGLE_SAFE_BROWSING_API_KEY` set, avoid live scam sites; paste Google's **documented Safe Browsing test URL** instead:
  - Phishing test page: `https://testsafebrowsing.appspot.com/s/phishing.html`
  - Malware test page: `https://testsafebrowsing.appspot.com/s/malware.html`
- Show the hedged `"Possible phishing or harmful site"` card displaying the literal **`Advisory provided by Google`** (`lang="en"`) attribution. _(All `.example` fixtures return `"not_listed"` live, as expected.)_

## 6. Reference Examples & Closing Security Note (~10s)

All 4 built-in example chips live in [`src/content/en.ts`](../src/content/en.ts):

| Chip Name                  | Verbatim Text                                                                                                                                                                                                                                                                                                  |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Bank KYC SMS**           | `Dear customer, your SBI YONO account will be suspended within 2 hours due to pending PAN KYC. Update immediately at https://sbi-kyc-update.example/verify or call 98000-00001.`                                                                                                                               |
| **UPI refund link**        | `Your order refund of Rs 2,499 is approved. Open this link and enter your UPI PIN to receive payment: upi://pay?pa=refund-desk@okaxis&am=2499&tn=Refund within 10 minutes.`                                                                                                                                    |
| **Parcel customs email**   | `From: India Post Support <dispatch@indiapost-customs.example>\nAuthentication-Results: spf=fail dkim=none dmarc=fail\nSubject: Parcel held at customs\n\nYour package is on hold because address details are incomplete. Pay the Rs 49 redelivery fee now at https://bit.ly/3example-parcel to avoid return.` |
| **Legitimate bank notice** | `Security reminder from State Bank of India: never share your OTP, PIN or card CVV on any call or link. For official banking services visit https://sbi.bank.in or your home branch.`                                                                                                                          |

Close by highlighting stateless privacy (PII redacted before LLM calls, URL query strings stripped, zero raw message logs) and offline verification (`npm run check`, `npm run test:coverage`, `npm run test:e2e`, `npm run eval`).
