# Offline Deterministic Evaluation Report

> **Methodology Note:** Real-world accuracy is unknown. Both evaluation sets below are small, hand-written synthetic fixtures evaluated deterministically offline (rules + scoring + fusion + `scamType`, zero live API calls, zero raw user messages logged). Note that `H-S18` is intentionally subtle (`minLevel: "caution"`), while `Precision`/`Recall`/`F1` report binary classification at `>= likely`.

---

## Development set (rules were tuned on this; a regression suite, not an accuracy claim)

| Metric                                         |    Value    |             Count             |
| :--------------------------------------------- | :---------: | :---------------------------: |
| Total Cases                                    |     142     | 76 legit (33 tricky), 66 scam |
| Precision (`>= likely`)                        | **100.00%** |         66 TP / 0 FP          |
| Recall (`>= likely`)                           | **100.00%** |         66 TP / 0 FN          |
| F1 Score                                       | **100.00%** |               —               |
| Legit False-Positive Rate (`>= likely`)        |  **0.00%**  |            0 / 76             |
| Tricky-Legit False-Positive Rate (`>= likely`) |  **0.00%**  |            0 / 33             |
| Legit Caution Rate (`=== caution`)             |    1.32%    |            1 / 76             |
| Scam Type Classification Accuracy (secondary)  | **100.00%** |            53 / 53            |

| Language   | Total | Legit | Scam | FP  | FN  | Precision | Recall  |
| :--------- | :---: | :---: | :--: | :-: | :-: | :-------: | :-----: |
| `en`       |  71   |  40   |  31  |  0  |  0  |  100.00%  | 100.00% |
| `hinglish` |  24   |  13   |  11  |  0  |  0  |  100.00%  | 100.00% |
| `hi`       |  24   |  13   |  11  |  0  |  0  |  100.00%  | 100.00% |
| `mr`       |  23   |  10   |  13  |  0  |  0  |  100.00%  | 100.00% |

### Per-ScamType Classification (Development Set)

| Scam Type                | Cases | Detected (`>= likely`) | Exact `scamType` Match |  Rate   |
| :----------------------- | :---: | :--------------------: | :--------------------: | :-----: |
| `upi_collect`            |   4   |           4            |           4            | 100.00% |
| `kyc_bank_block`         |   2   |           2            |           2            | 100.00% |
| `fake_courier`           |   3   |           3            |           3            | 100.00% |
| `fake_job`               |   4   |           4            |           4            | 100.00% |
| `investment`             |   3   |           3            |           3            | 100.00% |
| `loan_app`               |   3   |           3            |           3            | 100.00% |
| `lottery_prize`          |   3   |           3            |           3            | 100.00% |
| `fake_customer_care`     |   2   |           2            |           2            | 100.00% |
| `qr_code`                |   3   |           3            |           3            | 100.00% |
| `official_impersonation` |   3   |           3            |           3            | 100.00% |
| `tech_support`           |   3   |           3            |           3            | 100.00% |
| `romance_sextortion`     |   3   |           3            |           3            | 100.00% |
| `fake_ecommerce`         |   3   |           3            |           3            | 100.00% |
| `otp_theft`              |   3   |           3            |           3            | 100.00% |
| `voice_impersonation`    |   4   |           4            |           4            | 100.00% |
| `utility_challan`        |   4   |           4            |           4            | 100.00% |
| `unknown`                |   3   |           3            |           3            | 100.00% |

### Development Set Mismatches

None — 0 false positives, 0 false negatives, and 0 `scamType` mismatches on this set.

---

## Held-out set (first run, no tuning)

> Frozen on **2026-12-06** from untouched Phase 2.5 rules on 34 unseen cases (`tests/fixtures/holdout.ts`). Stored permanently in [`tests/fixtures/holdout-baseline.json`](../tests/fixtures/holdout-baseline.json).

| Metric                                         |   Value    |             Count             |
| :--------------------------------------------- | :--------: | :---------------------------: |
| Total Held-Out Cases                           |     34     | 16 legit (11 tricky), 18 scam |
| Precision (`>= likely`)                        | **87.50%** |          7 TP / 1 FP          |
| Recall (`>= likely`)                           | **38.89%** |         7 TP / 11 FN          |
| F1 Score                                       | **53.85%** |               —               |
| Legit False-Positive Rate (`>= likely`)        | **6.25%**  |            1 / 16             |
| Tricky-Legit False-Positive Rate (`>= likely`) | **9.09%**  |            1 / 11             |
| Legit Caution Rate (`=== caution`)             |   12.50%   |            2 / 16             |
| Scam Type Classification Rate (secondary)      | **38.89%** |            7 / 18             |

| Language   | Total | Legit | Scam | FP  | FN  | Precision | Recall  |
| :--------- | :---: | :---: | :--: | :-: | :-: | :-------: | :-----: |
| `en`       |  21   |   9   |  12  |  1  |  8  |  80.00%   | 33.33%  |
| `hinglish` |   6   |   3   |  3   |  0  |  2  |  100.00%  | 33.33%  |
| `hi`       |   4   |   2   |  2   |  0  |  1  |  100.00%  | 50.00%  |
| `mr`       |   3   |   2   |  1   |  0  |  0  |  100.00%  | 100.00% |

### First-Run Held-Out Failures (Untuned Rules)

| Case ID | Issue                                 | Expected                           | Got                                   | Fired Rules                                         |
| :------ | :------------------------------------ | :--------------------------------- | :------------------------------------ | :-------------------------------------------------- |
| `H-L02` | `false_positive`                      | <= caution                         | likely (35) / otp_theft               | CRED-OTP-SHARE-REQUEST                              |
| `H-S03` | `false_negative + scam_type_mismatch` | >= likely / fake_courier           | low (0) / unknown                     | none                                                |
| `H-S04` | `false_negative`                      | >= likely / fake_job               | caution (22) / fake_job               | RWD-EASY-MONEY-JOB                                  |
| `H-S05` | `false_negative + scam_type_mismatch` | >= likely / investment             | low (0) / unknown                     | none                                                |
| `H-S06` | `scam_type_mismatch`                  | >= likely / fake_customer_care     | likely (35) / tech_support            | CRED-REMOTE-ACCESS-APP                              |
| `H-S07` | `false_negative`                      | >= likely / official_impersonation | caution (25) / official_impersonation | SECR-DONT-TELL                                      |
| `H-S08` | `false_negative + scam_type_mismatch` | >= likely / voice_impersonation    | caution (15) / unknown                | URG-DEADLINE                                        |
| `H-S09` | `false_negative + scam_type_mismatch` | >= likely / romance_sextortion     | caution (15) / unknown                | URG-DEADLINE                                        |
| `H-S10` | `false_negative`                      | >= likely / tech_support           | caution (20) / tech_support           | AUTH-TECH-SUPPORT                                   |
| `H-S11` | `false_negative + scam_type_mismatch` | >= likely / otp_theft              | low (0) / unknown                     | none                                                |
| `H-S12` | `scam_type_mismatch`                  | >= likely / loan_app               | critical (85) / unknown               | ACT-INSTALL-APK, URL-RISKY-PAYLOAD, PAY-ADVANCE-FEE |
| `H-S13` | `false_negative + scam_type_mismatch` | >= likely / utility_challan        | caution (18) / unknown                | URG-HINGLISH                                        |
| `H-S14` | `false_negative`                      | >= likely / lottery_prize          | caution (25) / lottery_prize          | RWD-LOTTERY-PRIZE                                   |
| `H-S16` | `scam_type_mismatch`                  | >= likely / kyc_bank_block         | likely (53) / otp_theft               | CRED-OTP-SHARE-REQUEST, URG-HINGLISH                |
| `H-S17` | `scam_type_mismatch`                  | >= likely / kyc_bank_block         | likely (31) / unknown                 | INJ-PROMPT-OVERRIDE, CHAN-GENERIC-GREETING          |
| `H-S18` | `false_negative + scam_type_mismatch` | >= caution / investment            | low (14) / unknown                    | CHAN-MOVE-TO-MESSENGER                              |

---

## Held-out set (after tuning; no longer held-out)

> Measured live by re-running the current ruleset over `tests/fixtures/holdout.ts`. Because Phase 2.6 rule generalizations used insights from the first-run failures above, this section is no longer an unseen held-out measurement.

| Metric                                         |    Value    |             Count             |
| :--------------------------------------------- | :---------: | :---------------------------: |
| Total Cases                                    |     34      | 16 legit (11 tricky), 18 scam |
| Precision (`>= likely`)                        | **100.00%** |         17 TP / 0 FP          |
| Recall (`>= likely`)                           | **94.44%**  |         17 TP / 1 FN          |
| F1 Score                                       | **97.14%**  |               —               |
| Legit False-Positive Rate (`>= likely`)        |  **0.00%**  |            0 / 16             |
| Tricky-Legit False-Positive Rate (`>= likely`) |  **0.00%**  |            0 / 11             |
| Legit Caution Rate (`=== caution`)             |   12.50%    |            2 / 16             |
| Scam Type Classification Accuracy (secondary)  | **94.44%**  |            17 / 18            |

| Language   | Total | Legit | Scam | FP  | FN  | Precision | Recall  |
| :--------- | :---: | :---: | :--: | :-: | :-: | :-------: | :-----: |
| `en`       |  21   |   9   |  12  |  0  |  1  |  100.00%  | 91.67%  |
| `hinglish` |   6   |   3   |  3   |  0  |  0  |  100.00%  | 100.00% |
| `hi`       |   4   |   2   |  2   |  0  |  0  |  100.00%  | 100.00% |
| `mr`       |   3   |   2   |  1   |  0  |  0  |  100.00%  | 100.00% |

### Rule Generalizations Applied After First Run

- `isDoorstepDeliveryOtp`: Recognize trailing 'with the delivery partner only' wording and genuine order tracking links when no fee, customs, refund, or block lure appears.
- `PAY-ADVANCE-FEE`: Cover 'pay a Rs X fee', 'training/onboarding deposit', redelivery fees, and Devanagari fee phrasing (प्रोसेसिंग शुल्क / शुल्क जमा करें).
- `PAY-GIFTCARD-CRYPTO / PAY-PERSONAL-ACCOUNT`: Detect direct crypto-amount demands (e.g. BTC/ETH/USDT quantities) and Rs amounts transferred 'for verification'.
- `CRED-OTP-SHARE-REQUEST / CHAN-NEW-NUMBER-FAMILY`: Match Hinglish '6-digit code jaldi bata do' phrasings and direct family-impersonation openings ('Mom this is my new number').
- `AUTH-GOV-AGENCY / AUTH-COURIER-CUSTOMS / FEAR-PARCEL-ILLEGAL`: Add Cyber Cell phrasing, undelivered-package address-update fee phishing, and 'parcel in your name contains illegal' claims.
- `RWD-GUARANTEED-RETURNS / RWD-CASHBACK-REFUND / SECR-DONT-TELL`: Catch post-metric return claims ('40% returns ... guaranteed') with negation guard, 'refund of Rs X is pending', and secrecy from parents/family.
- `URG-ACCOUNT-BLOCK-THREAT / URG-HINGLISH / ACT-KYC-UPDATE-LINK`: Support present-state 'account is suspended', Marathi 'खाते आज बंद होईल', and bilingual 'KYC अपडेट करा' patterns.
- `FEAR-INTIMATE-LEAK / FEAR-UTILITY-DISCONNECT / FEAR-LOAN-HARASSMENT`: Cover webcam recording blackmail, Hinglish 'bijli connection kat jayega' threats, and loan-app contacts/gallery permission coercion.
- `ACT-CALL-NUMBER / ACT-JOIN-GROUP / CHAN-MOVE-TO-MESSENGER / scamType.ts`: Handle spaced Indian mobile numbers (90000 00000), 'added to the VIP group', 'contact us on WhatsApp' (weight 15 -> caution), and bilingual KYC classification priority.

### Post-Tuning Held-Out Remaining Mismatches

| Case ID | Category | Lang | Tricky | Issue                | Predicted Level (Score) | Scam Type (Pred / Exp)   | Fired Rules            | Notes                                                                                                                   |
| :------ | :------: | :--: | :----: | :------------------- | :---------------------- | :----------------------- | :--------------------- | :---------------------------------------------------------------------------------------------------------------------- |
| `H-S18` |   scam   |  en  |  yes   | `false_negative`     | caution (15)            | `unknown` / `investment` | CHAN-MOVE-TO-MESSENGER | Intentionally subtle pig-butchering opener with crypto earnings claim and move to Telegram (expected minLevel caution). |
| `H-S18` |   scam   |  en  |  yes   | `scam_type_mismatch` | caution (15)            | `unknown` / `investment` | CHAN-MOVE-TO-MESSENGER | Intentionally subtle pig-butchering opener with crypto earnings claim and move to Telegram (expected minLevel caution). |
