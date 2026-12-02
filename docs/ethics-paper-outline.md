# Ethics paper outline: "Monitor the data, not the person"

Thesis: a company can protect trade secrets and customer data without turning protection into surveillance, if the design minimises what is collected, keeps detection on the user's device, and tells employees the truth about what happens.

## 1. Introduction
Shadow AI use, the two bad defaults (ban it, or ignore it), and the tension the project addresses.

## 2. Privacy (Ch. 2)
- Data minimisation: the event schema (`packages/policy/src/event.ts`) has seven fields and no content.
- Local processing: raw text never leaves the browser.
- What a company should and should not see: aggregates yes, prompts no.
- Discuss: metadata is not harmless (timing, small groups); k-anonymity and its limit (see threat model).

## 3. Intellectual property (Ch. 4)
Trade secrets lose protection when disclosed without safeguards; third-party AI providers' terms for retaining or training on inputs; what is lost when proprietary code enters an external system. The "marker" feature as a company-defined line.

## 4. Crime and security (Ch. 5)
Insider risk (accidental vs. malicious), credential leakage, and the extension's own attack surface (minimal permissions, no remote code).

## 5. Work (Ch. 6)
Employee monitoring, consent, and trust. Compare with covert monitoring. Design responses: transparency page, own-events view, no per-person reporting, user-visible warnings rather than silent logging. Discuss when the stance would break (e.g. an employer who changes the code to add identities).

## 6. Evaluating and controlling technology (Ch. 7)
Limits of the tool and false confidence. Present it as one layer. Discuss the evaluation honestly: synthetic data, same authors as detector, regression guard not proof; list the probed misses.

## 7. Errors, failures and risks (Ch. 8)
False positives that disrupt work (cost of blocks vs. warns, why the default code action is "warn") and false negatives that give a false sense of safety. Fail-safe defaults when the backend is down.

## 8. ACM Code of Ethics mapping
Candidates: 1.6 (respect privacy), 1.2 (avoid harm), 1.3 (honesty), 2.9 / 3.x (design and risk), 1.7 (confidentiality). Map each feature to the clause it serves.

## 9. Feature-to-principle table
| Feature | Principle |
|---|---|
| Local detection | Minimisation |
| Content-free schema + server rejection of extras | Purpose limitation |
| Small-group suppression | Protect individuals in aggregates |
| Transparency page + own events | Honesty, consent |
| Redact + restore (not just block) | Respect for work; reduces incentive to bypass |
| Warn mode | Autonomy, proportionality |
| Minimal permissions | The tool must not become the risk |

## 10. Scope limits and conclusion
State: not full DLP; no desktop, mobile, or API coverage; regex limits.

## Generative AI disclosure (required)
State that Claude Code was used to draft parts of the code, tests, and documentation, and which parts the authors wrote or reviewed. Also disclose any AI help on the paper itself.
