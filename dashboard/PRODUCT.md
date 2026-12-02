# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: company IT and security leads who would roll this out to staff, and who must justify it to employees and legal. Situation: staff already paste customer data, keys and source code into ChatGPT, Claude and Gemini; the lead needs something that reduces that without turning into surveillance.

Also: employees whose Chrome carries the extension (they must be able to see what is and is not watched), and Honors project reviewers reading it as a finished product. Confirmed priority: IT and security leads first.

## Product Purpose

Shadow AI Guard is a Chrome extension plus an admin dashboard. The extension checks what an employee types or pastes into public AI chat tools, on the employee's own device, for personal data, secrets and source code, then applies the company's rule: warn, redact (swap for placeholders and restore them in the AI's reply) or block. Only metadata is ever logged: time, tool, kind of data, action, count and a random install ID. Never the text.

Success: sensitive data stops reaching AI providers, employees keep working, and admins can show exactly what is collected.

## Positioning

"Monitor the data, not the person." Redaction with restore means the AI never sees the real value but the employee still gets a useful answer. Admins see counts only, and any group smaller than a minimum size is hidden, so no individual can be singled out. A neighbouring DLP tool that logs prompts could not truthfully claim this.

## Operating Context

Runs inside Chrome on chatgpt.com, claude.ai and gemini.google.com (verified: ChatGPT and Gemini signed out, Claude signed in by hand, all three against fixtures). The dashboard is a Next.js app deployed on Vercel with Neon Postgres; locally it uses SQLite. Admin actions need an admin token. The hosted site has a built-in demo chat that runs the same guard in the page, so a visitor needs no extension to try it, and the demo follows whatever rules the dashboard sets.

## Capabilities and Constraints

- Detects: personal data (email, phone, card, SSN and similar), secrets (cloud keys, tokens, private keys, high-entropy strings), source code, and admin-defined company markers. Regex plus checksums and heuristics; no ML.
- Rules per kind: allow, warn, redact, block. Strictest rule wins.
- Event schema has exactly 7 fields; the server rejects anything else. k-anonymity: buckets under k distinct users are hidden (default k=5).
- Setup guide, extension zip download, transparency page inside the extension, mock AI chat for testing.
- Known limits (must stay visible, not hidden): detection misses obfuscated or unusual data and false positives happen; a user can disable the extension; the evaluation numbers come from synthetic data written by the authors; restoration of placeholders on real sites is cosmetic and sites can change their pages.
- Terminology: "Redact", "Block", "Warn", "Policy"/"Rules", "Transparency page", "Demo chat". Title Case for all design text (user's standing instruction).

## Brand Commitments

Name: Shadow AI Guard. Tagline: "Monitor the Data, Not the Person". Logo: green shield with a redacted line of text (branding/logo.svg), green #17392a family. Stage label on the page: **Public Beta**. Built by Ashzaeen Fatmi Khan and Mushtahir Kabir as an Honors project; no university name is stated. Every piece of design text is Title Case.

## Evidence on Hand

Real: screenshots of the guard working live on ChatGPT, Gemini and Claude (docs/screenshots), the working hosted demo, a 44-second trailer (trailer/out), unit tests (51), browser tests (51 checks), a synthetic-data evaluation (docs and eval/results.md, labelled as synthetic), a threat model with honest limits, an MIT license, and the GitHub repo ashzaeen/Shadow-AI-Guard.

Absent, and not to be invented: customers, testimonials, logos of companies, pricing, user counts, benchmarks on real data, compliance certifications, security audits.

## Product Principles

1. Show the product doing its job before describing it: the demo is the proof.
2. Say what is not collected as loudly as what is. The privacy stance is the product.
3. Be honest about limits and stage: a Public Beta that lists its misses earns more trust than one that claims perfection.
4. Never present synthetic or demo data as real usage.
5. The admin and the employee should be able to read the same plain-language truth.

## Accessibility & Inclusion

Keyboard operable and visibly focused throughout; readable contrast in every state; respects reduced motion; no information carried by color alone (block, redact and warn also differ in label and icon). Employees are a non-technical audience, so plain language over jargon.
