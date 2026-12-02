# Evaluation results (synthetic data)

1000 samples (600 positive, 400 benign), seeded and reproducible.

| Category | Recall | Precision | TP | FN | FP |
|---|---|---|---|---|---|
| personal | 100.0% | 100.0% | 400 | 0 | 0 |
| secret | 100.0% | 100.0% | 100 | 0 | 0 |
| code | 100.0% | 100.0% | 100 | 0 | 0 |

Benign samples flagged: 0/400 (false positive rate 0.0%).

## Recall by kind

| Kind | Detected |
|---|---|
| email | 100/100 (100.0%) |
| phone | 100/100 (100.0%) |
| ssn | 100/100 (100.0%) |
| credit_card | 100/100 (100.0%) |
| private_key | 15/15 (100.0%) |
| openai_key | 10/10 (100.0%) |
| aws_key | 8/8 (100.0%) |
| high_entropy | 19/19 (100.0%) |
| github_token | 12/12 (100.0%) |
| credential_assignment | 19/19 (100.0%) |
| anthropic_key | 7/7 (100.0%) |
| stripe_key | 10/10 (100.0%) |
| source_code | 60/60 (100.0%) |
| marker | 40/40 (100.0%) |

Mean detection time: 0.013 ms per message.
