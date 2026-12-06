# Offline Deterministic Evaluation Report

> Generated deterministically from `tests/fixtures/golden.ts` via `npm run eval` (rules + scoring + fusion + scamType classification, zero live API calls, no raw user messages logged).

## Headline Metrics

| Metric                                         |    Value    |             Count             |
| :--------------------------------------------- | :---------: | :---------------------------: |
| Total Golden Cases                             |     142     | 76 legit (33 tricky), 66 scam |
| Precision (`>= likely`)                        | **100.00%** |         66 TP / 0 FP          |
| Recall (`>= likely`)                           | **100.00%** |         66 TP / 0 FN          |
| F1 Score                                       | **100.00%** |               —               |
| Legit False-Positive Rate (`>= likely`)        |  **0.00%**  |            0 / 76             |
| Tricky-Legit False-Positive Rate (`>= likely`) |  **0.00%**  |            0 / 33             |
| Legit Caution Rate (`=== caution`)             |    1.32%    |            1 / 76             |
| Scam Type Classification Accuracy              | **100.00%** |            53 / 53            |

## Per-Language Breakdown

| Language   | Total | Legit | Scam | FP  | FN  | Precision | Recall  |
| :--------- | :---: | :---: | :--: | :-: | :-: | :-------: | :-----: |
| `en`       |  71   |  40   |  31  |  0  |  0  |  100.00%  | 100.00% |
| `hinglish` |  24   |  13   |  11  |  0  |  0  |  100.00%  | 100.00% |
| `hi`       |  24   |  13   |  11  |  0  |  0  |  100.00%  | 100.00% |
| `mr`       |  23   |  10   |  13  |  0  |  0  |  100.00%  | 100.00% |

## Per-ScamType Accuracy (Expected `scamType` Cases)

| Scam Type                | Cases | Detected (`>= likely`) | Exact `scamType` Match | Accuracy |
| :----------------------- | :---: | :--------------------: | :--------------------: | :------: |
| `upi_collect`            |   4   |           4            |           4            | 100.00%  |
| `kyc_bank_block`         |   2   |           2            |           2            | 100.00%  |
| `fake_courier`           |   3   |           3            |           3            | 100.00%  |
| `fake_job`               |   4   |           4            |           4            | 100.00%  |
| `investment`             |   3   |           3            |           3            | 100.00%  |
| `loan_app`               |   3   |           3            |           3            | 100.00%  |
| `lottery_prize`          |   3   |           3            |           3            | 100.00%  |
| `fake_customer_care`     |   2   |           2            |           2            | 100.00%  |
| `qr_code`                |   3   |           3            |           3            | 100.00%  |
| `official_impersonation` |   3   |           3            |           3            | 100.00%  |
| `tech_support`           |   3   |           3            |           3            | 100.00%  |
| `romance_sextortion`     |   3   |           3            |           3            | 100.00%  |
| `fake_ecommerce`         |   3   |           3            |           3            | 100.00%  |
| `otp_theft`              |   3   |           3            |           3            | 100.00%  |
| `voice_impersonation`    |   4   |           4            |           4            | 100.00%  |
| `utility_challan`        |   4   |           4            |           4            | 100.00%  |
| `unknown`                |   3   |           3            |           3            | 100.00%  |

## Errors and False Positives

None — 0 false positives, 0 false negatives, and 0 `scamType` mismatches across all cases.
