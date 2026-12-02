# Threat model and known limits

## Assets
1. Sensitive text an employee might paste into a public AI tool (customer data, credentials, source code, internal documents).
2. Employee trust: the tool must not become a content or behaviour log.

## Actors
- **Careless employee:** pastes sensitive data by accident. This is the main target.
- **Curious admin:** might try to learn what a specific person typed. Mitigated by design.
- **Determined insider:** deliberately evades detection. **Not defended against.**
- **Malicious website / compromised AI site:** could try to read the extension's UI or state.
- **Network attacker on the event channel:** could observe or tamper with metadata.

## Mitigations implemented

| Risk | Mitigation |
|---|---|
| Admin learns content | Event schema has no content field; ingest validates exact keys and tight formats (`validateEvent`) and rejects the whole batch otherwise |
| Admin singles out a person | Per-install random ID (not an identity); aggregates only; any bucket with fewer than k distinct users is hidden; no per-user endpoint exists |
| Extension is itself a risk | Permission `storage` only; host permissions limited to the listed AI sites and the local dashboard; no `tabs`, `webRequest`, `<all_urls>`; no remote code; no content sent to any server |
| Redaction mapping leaks | Held in a page-memory `Redactor`, never serialised or logged |
| Banner spoofing by page CSS | Banner is rendered in a closed shadow root and never shows detected values |
| Backend down | Extension falls back to the last cached policy, then the safe default (secrets blocked, personal redacted); events queue locally and retry |
| Admin API abuse | Optional `ADMIN_TOKEN` protects policy writes and stats |

## Known weaknesses (be honest in the paper)

**Detection misses** (probed; regex-based tool, no ML/NER): obfuscated emails ("jane dot doe at example dot com"), SSNs without separators or with spaces, names and street addresses, lowercase SQL, very short code snippets, secrets split across lines, customer or financial figures in prose, and any non-English patterns. **False negatives are expected.**

**False positives:** long random-looking identifiers, UUID-like digit runs that happen to pass Luhn, and prose that resembles code can be flagged and may disrupt work.

**Evaluation caveat:** `eval/results.md` uses synthetic data written by the same authors as the detector, so its near-perfect numbers measure agreement with our own assumptions, not real-world accuracy. Use them to catch regressions, not to claim effectiveness.

**Bypass:** a user can disable or remove the extension, use another browser, a phone, or a desktop app, or retype data in an evaded form. The extension is user-visible and not tamper-proof by design (no covert enforcement).

**Aggregate inference:** k-anonymity does not stop all inference. If exactly one bucket in a dimension is hidden, it can be derived from the total minus the visible buckets. Mitigation to consider: complementary suppression or noise.

**Metadata still reveals behaviour** in small teams or with timing correlation. Retention limits and a minimum group size help but do not eliminate this.

**Transport:** the demo uses plain HTTP to localhost. A real deployment needs HTTPS, authentication of extension installs, and rate limiting on ingest.

**Site fragility:** third-party chat UIs change (ChatGPT moved its chat box while this was built). Adapters try last-known selectors, then find the chat box and nearest "Send" button semantically. Verified on live ChatGPT and Gemini pages while signed out, and by hand on a signed-in Claude page; other signed-in layouts are verified only against fixtures. If detection of the chat box fails, the guard silently does nothing, which is a fail-open risk. Treat a site as unprotected until `npm run e2e:live` passes for it.

**Restoration is page-wide:** placeholders are restored anywhere outside editable fields (so the employee sees their own values in the transcript). Elements marked `data-shadowguard-ignore` are exempt.
