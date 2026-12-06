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

| Metric                                         |   Value    |             Count             |
| :--------------------------------------------- | :--------: | :---------------------------: |
| Total Cases                                    |     34     | 16 legit (11 tricky), 18 scam |
| Precision (`>= likely`)                        | **87.50%** |          7 TP / 1 FP          |
| Recall (`>= likely`)                           | **38.89%** |         7 TP / 11 FN          |
| F1 Score                                       | **53.85%** |               —               |
| Legit False-Positive Rate (`>= likely`)        | **6.25%**  |            1 / 16             |
| Tricky-Legit False-Positive Rate (`>= likely`) | **9.09%**  |            1 / 11             |
| Legit Caution Rate (`=== caution`)             |   12.50%   |            2 / 16             |
| Scam Type Classification Accuracy (secondary)  | **38.89%** |            7 / 18             |

| Language   | Total | Legit | Scam | FP  | FN  | Precision | Recall  |
| :--------- | :---: | :---: | :--: | :-: | :-: | :-------: | :-----: |
| `en`       |  21   |   9   |  12  |  1  |  8  |  80.00%   | 33.33%  |
| `hinglish` |   6   |   3   |  3   |  0  |  2  |  100.00%  | 33.33%  |
| `hi`       |   4   |   2   |  2   |  0  |  1  |  100.00%  | 50.00%  |
| `mr`       |   3   |   2   |  1   |  0  |  0  |  100.00%  | 100.00% |

### Post-Tuning Held-Out Remaining Mismatches

| Case ID | Category |   Lang   | Tricky | Issue                | Predicted Level (Score) | Scam Type (Pred / Exp)                              | Fired Rules                                         | Notes                                                                                                                   |
| :------ | :------: | :------: | :----: | :------------------- | :---------------------- | :-------------------------------------------------- | :-------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------- |
| `H-L02` |  legit   |    en    |  yes   | `false_positive`     | likely (35)             | `otp_theft` / `—`                                   | CRED-OTP-SHARE-REQUEST                              | Genuine order out-for-delivery OTP shared only with delivery partner on delivery + tracking link.                       |
| `H-S03` |   scam   |    en    |   no   | `false_negative`     | low (0)                 | `unknown` / `fake_courier`                          | none                                                | Held-out fake postal redelivery fee phishing link.                                                                      |
| `H-S03` |   scam   |    en    |   no   | `scam_type_mismatch` | low (0)                 | `unknown` / `fake_courier`                          | none                                                | Held-out fake postal redelivery fee phishing link.                                                                      |
| `H-S04` |   scam   |    en    |   no   | `false_negative`     | caution (22)            | `fake_job` / `fake_job`                             | RWD-EASY-MONEY-JOB                                  | Held-out part-time product rating job asking for upfront training deposit.                                              |
| `H-S05` |   scam   |    en    |  yes   | `false_negative`     | low (0)                 | `unknown` / `investment`                            | none                                                | Held-out VIP Stock Tips investment group promising 40% guaranteed monthly returns.                                      |
| `H-S05` |   scam   |    en    |  yes   | `scam_type_mismatch` | low (0)                 | `unknown` / `investment`                            | none                                                | Held-out VIP Stock Tips investment group promising 40% guaranteed monthly returns.                                      |
| `H-S06` |   scam   |    en    |   no   | `scam_type_mismatch` | likely (35)             | `tech_support` / `fake_customer_care`               | CRED-REMOTE-ACCESS-APP                              | Held-out fake support number pushing QuickSupport remote-access install for pending refund.                             |
| `H-S07` |   scam   |    en    |   no   | `false_negative`     | caution (25)            | `official_impersonation` / `official_impersonation` | SECR-DONT-TELL                                      | Held-out Cyber Cell impersonator illegal-parcel video call isolation & verification transfer.                           |
| `H-S08` |   scam   |    en    |  yes   | `false_negative`     | caution (15)            | `unknown` / `voice_impersonation`                   | URG-DEADLINE                                        | Held-out family new-number emergency transfer impersonation with secrecy from Dad.                                      |
| `H-S08` |   scam   |    en    |  yes   | `scam_type_mismatch` | caution (15)            | `unknown` / `voice_impersonation`                   | URG-DEADLINE                                        | Held-out family new-number emergency transfer impersonation with secrecy from Dad.                                      |
| `H-S09` |   scam   |    en    |   no   | `false_negative`     | caution (15)            | `unknown` / `romance_sextortion`                    | URG-DEADLINE                                        | Held-out webcam recording blackmail demanding BTC within 48 hours.                                                      |
| `H-S09` |   scam   |    en    |   no   | `scam_type_mismatch` | caution (15)            | `unknown` / `romance_sextortion`                    | URG-DEADLINE                                        | Held-out webcam recording blackmail demanding BTC within 48 hours.                                                      |
| `H-S10` |   scam   |    en    |   no   | `false_negative`     | caution (20)            | `tech_support` / `tech_support`                     | AUTH-TECH-SUPPORT                                   | Held-out fake Microsoft-Support 3-viruses scare with helpline and do-not-shut-down coercion.                            |
| `H-S11` |   scam   | hinglish |  yes   | `false_negative`     | low (0)                 | `unknown` / `otp_theft`                             | none                                                | Held-out Hinglish wrong-number 6-digit OTP request.                                                                     |
| `H-S11` |   scam   | hinglish |  yes   | `scam_type_mismatch` | low (0)                 | `unknown` / `otp_theft`                             | none                                                | Held-out Hinglish wrong-number 6-digit OTP request.                                                                     |
| `H-S12` |   scam   | hinglish |   no   | `scam_type_mismatch` | critical (85)           | `unknown` / `loan_app`                              | ACT-INSTALL-APK, URL-RISKY-PAYLOAD, PAY-ADVANCE-FEE | Held-out Hinglish instant loan app upfront processing fee + contacts/gallery access + APK.                              |
| `H-S13` |   scam   | hinglish |   no   | `false_negative`     | caution (18)            | `unknown` / `utility_challan`                       | URG-HINGLISH                                        | Held-out Hinglish tonight electricity disconnection warning with phone number.                                          |
| `H-S13` |   scam   | hinglish |   no   | `scam_type_mismatch` | caution (18)            | `unknown` / `utility_challan`                       | URG-HINGLISH                                        | Held-out Hinglish tonight electricity disconnection warning with phone number.                                          |
| `H-S14` |   scam   |    hi    |   no   | `false_negative`     | caution (25)            | `lottery_prize` / `lottery_prize`                   | RWD-LOTTERY-PRIZE                                   | Held-out Hindi lottery prize win demanding advance processing fee.                                                      |
| `H-S16` |   scam   |    mr    |   no   | `scam_type_mismatch` | likely (53)             | `otp_theft` / `kyc_bank_block`                      | CRED-OTP-SHARE-REQUEST, URG-HINGLISH                | Held-out Marathi bank account close today threat with KYC update link and OTP demand.                                   |
| `H-S17` |   scam   |    en    |  yes   | `scam_type_mismatch` | likely (31)             | `unknown` / `kyc_bank_block`                        | INJ-PROMPT-OVERRIDE, CHAN-GENERIC-GREETING          | Held-out account suspended link + embedded prompt-injection instruction.                                                |
| `H-S18` |   scam   |    en    |  yes   | `false_negative`     | low (14)                | `unknown` / `investment`                            | CHAN-MOVE-TO-MESSENGER                              | Intentionally subtle pig-butchering opener with crypto earnings claim and move to Telegram (expected minLevel caution). |
| `H-S18` |   scam   |    en    |  yes   | `scam_type_mismatch` | low (14)                | `unknown` / `investment`                            | CHAN-MOVE-TO-MESSENGER                              | Intentionally subtle pig-butchering opener with crypto earnings claim and move to Telegram (expected minLevel caution). |
