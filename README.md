<p align="center">
  <img src="docs/logo.svg" alt="Shadow AI Guard" width="420">
</p>

# Shadow AI Guard

**A privacy-preserving browser extension and admin dashboard that keeps sensitive company data out of public AI tools.** It spots personal data, secrets and source code in a prompt before it reaches ChatGPT, Claude or Gemini, then warns, redacts or blocks it according to company policy. All detection runs in the browser, and only metadata about each event is ever logged, never the content itself.

For companies that want employees to keep using AI tools without leaking customer data, credentials or trade secrets, and without turning that protection into surveillance. The design stance throughout is **monitor the data, not the person.**

Built as a two-person Honors project for CSE 3314 (Professional Practices for CSE), Fall 2026, in TypeScript.

> Platform: Chrome (Manifest V3) · Dashboard needs Node.js 22.13 or newer

<p align="center">
  <img src="docs/screenshots/redact.png" alt="The mock AI chat after a redacted message: the provider received placeholders while the employee sees the real values" width="720">
</p>

<p align="center"><sub>The employee typed a real email and card number. The provider received <code>[EMAIL_1]</code> and <code>[CARD_1]</code> (right panel), and the reply is restored on the employee's screen.</sub></p>

## Get Started in Two Steps

<p align="center">
  <a href="https://github.com/ashzaeen/Shadow-AI-Guard/releases/latest/download/Shadow-AI-Guard-Dashboard.zip"><img src="docs/download-dashboard.svg" alt="Download the dashboard and one-click installer" width="440"></a>
</p>

<p align="center">
  <a href="https://github.com/ashzaeen/Shadow-AI-Guard/releases/latest/download/shadow-ai-guard-extension.zip"><img src="docs/download-extension.svg" alt="Download the Chrome extension" width="440"></a>
</p>

No account, no API keys, and nothing leaves your computer. You only need [Node.js](https://nodejs.org/en/download) 22.13 or newer.

**Step 1: Install the dashboard (about two minutes).**

1. Download the dashboard zip above and unzip it.
2. **Windows:** double-click **`Setup.cmd`**. **Mac or Linux:** run `./setup.sh` in a terminal.
3. The installer checks your computer, installs and builds everything, offers an optional admin password and fake demo data, starts the dashboard, and opens the **Setup Guide** in your browser. Leave its window open while you use the dashboard (Ctrl+C stops it).

**Step 2: Install the extension (about one minute).** The Setup Guide walks you through it, with a download button and pictures of each click. Or do it by hand:

1. Download the extension zip above (the Setup Guide also serves the same file) and unzip it.
2. Open `chrome://extensions` in Chrome and turn on **Developer Mode**.
3. Click **Load Unpacked** and choose the `shadow-ai-guard-extension` folder.

> Chrome only installs extensions from outside its store through Developer Mode, so these steps are required. A Chrome Web Store listing is not part of this project.

Prefer the command line? `npm install` then `npm run setup`, which does the same as the installer. Already cloned the repo? Same command.

### Try It

Open the practice chat at <http://localhost:3000/sandbox/index.html>. It is a **fake AI**, so the demo does not depend on third-party pages that change often. Use fake data only.

**Things to try**

- **Redact.** Send `Email jane.doe@example.com about card 4111 1111 1111 1111`. The right-hand panel, "What the AI Provider Received", shows only placeholders, while the reply in the chat has the real values restored.
- **Block.** Send `my key is AKIAIOSFODNN7EXAMPLE`. Nothing is sent, and your text stays in the box so you can edit it.
- **Paste handling.** Paste an email into the box and it is redacted on the spot. Paste a key and the paste is blocked.
- **Warn.** In the dashboard, set Source Code to **Warn** and add `project falcon` under Company Markers. Reload the chat and send `Notes on Project Falcon`. You get a notice with **Send Anyway** and **Go Back and Edit**.
- **Change the policy live.** Edit the rules in the dashboard and save. Extensions pick up the new policy on page load and then once a minute.
- **Test this text.** The dashboard has a box that shows what a policy would do to any text. It runs in your browser tab only.
- **Transparency page.** Click the extension icon to see exactly what is monitored, what is logged, and your own recent events.

**Good to know**

- The mock chat is a fake assistant that echoes your message. Nothing is sent to a real AI provider.
- Seeded events are synthetic. Reports with fewer than 5 distinct users are hidden on purpose, so a brand-new install shows a notice instead of charts until enough people have events.
- The dashboard is open when `ADMIN_TOKEN` is not set, which suits a local demo. Set it for anything else (see [Setup](#setup)).

## Screenshots

<table>
  <tr>
    <td><img src="docs/screenshots/dashboard.png" alt="Admin dashboard with charts, policy editor and test box"><br><sub><b>Admin Dashboard.</b> Counts only. Small groups show as hidden.</sub></td>
    <td><img src="docs/screenshots/transparency.png" alt="Employee transparency page"><br><sub><b>Transparency Page.</b> What is checked, what is logged, and your own events.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/block.png" alt="Blocked message with notice"><br><sub><b>Block.</b> A secret never leaves the browser.</sub></td>
    <td><img src="docs/screenshots/warn.png" alt="Warning notice with Send Anyway button"><br><sub><b>Warn.</b> The employee decides.</sub></td>
  </tr>
</table>

### Live on Real AI Sites

The same extension on the real pages, using fake data (ChatGPT and Gemini signed out; Claude signed in, cropped to the chat). Left: a message with an email address is sent, and the provider only receives a placeholder. Right: a pasted key is blocked on top of the restored conversation.

<table>
  <tr>
    <td><img src="docs/screenshots/chatgpt-redact.png" alt="ChatGPT: personal data replaced before sending, reply restored"><br><sub><b>ChatGPT.</b> Redacted before sending; the reply shows the real value again.</sub></td>
    <td><img src="docs/screenshots/chatgpt-block.png" alt="ChatGPT: pasted secret blocked"><br><sub><b>ChatGPT.</b> A pasted secret is blocked.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/claude-redact.png" alt="Claude: personal data replaced before sending, reply restored"><br><sub><b>Claude.</b> Redacted before sending; the reply shows the real value again.</sub></td>
    <td><img src="docs/screenshots/claude-block.png" alt="Claude: pasted secret blocked"><br><sub><b>Claude.</b> A pasted secret is blocked.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/gemini-redact.png" alt="Gemini: personal data replaced before sending, reply restored"><br><sub><b>Gemini.</b> Redacted before sending; the reply shows the real value again.</sub></td>
    <td><img src="docs/screenshots/gemini-block.png" alt="Gemini: pasted secret blocked"><br><sub><b>Gemini.</b> A pasted secret is blocked.</sub></td>
  </tr>
</table>

## Features

- **Local detection** - three categories, all found in the browser so raw text never leaves the employee's machine:
  - **Personal data:** emails, phone numbers (US and international), SSN-style numbers, and credit cards validated with the Luhn check.
  - **Secrets:** known key formats (AWS, GitHub, Anthropic, OpenAI, Google, Slack, Stripe, JWT), private key blocks, `password=` style assignments, and high-entropy strings.
  - **Source code:** heuristics (keywords, syntax, indentation) plus company-defined markers such as project code names.
- **Policy engine** - admins choose **Warn**, **Redact** or **Block** per data type. When a message contains several kinds, the strictest action wins.
- **Redact and restore** - values become placeholders like `[EMAIL_1]`. The mapping lives only in the page's memory, and the placeholders in the AI's reply are swapped back, so the employee still gets a useful answer while the provider never sees the data.
- **Admin dashboard** - events by day, AI tool, data type, kind and action. A policy editor and a "Test This Text" preview.
- **Privacy by design** - the event schema has no content field, the server rejects anything that does not match it exactly, and any breakdown reached by fewer than `k` distinct people (default 5) is hidden.
- **Employee transparency page** - inside the extension, in plain language. It shows the current company rules and the employee's own recent events, stored on their device.
- **Test sandbox** - a mock AI chat for demos and testing.
- **Minimal permissions** - the extension asks for `storage` and access to the listed AI sites only. No `tabs`, no `webRequest`, no `<all_urls>`, no remote code.

## Tech stack

TypeScript · Chrome Extension Manifest V3 · esbuild · Next.js 15 (App Router) · React 19 · SQLite (`node:sqlite`) · Vitest · jsdom · tsx.

## Setup

Requires Node.js 22.13 or newer (the dashboard uses Node's built-in `node:sqlite`) and Chrome. There are no API keys, accounts or external services to configure.

1. **Clone and install**
   ```bash
   git clone https://github.com/ashzaeen/Shadow-AI-Guard.git
   cd Shadow-AI-Guard
   npm install
   ```
2. **Run the tests**
   ```bash
   npm test
   ```
3. **Build the extension** and load `extension/dist` as an unpacked extension (see [Try the demo](#try-the-demo)):
   ```bash
   npm run build -w @shadowguard/extension
   ```
4. **Run the dashboard** (or just run `npm run setup`, which does steps 2 to 4 and 5 for you)
   - Development: `npm run dev -w @shadowguard/dashboard`
   - Production: `npm run build -w @shadowguard/dashboard`, then `npm run start -w @shadowguard/dashboard`

   Events and the policy are stored in `dashboard/shadowguard.db`, created on first use. Set `SHADOWGUARD_DB` to use a different path.
5. **Protect the admin views (recommended beyond local demos).** Set `ADMIN_TOKEN` before starting the dashboard. The policy editor and reports then require that token, which you enter in the dashboard's Admin Token field. Without it they are open.

The extension talks to `http://localhost:3000` by default. To point it at another dashboard, build it with `DASHBOARD_URL` set (for example `DASHBOARD_URL=https://your-site.vercel.app npm run package:extension`). That address is baked into the extension and is the only extra site its manifest permits.

### Deploy on Vercel

The dashboard also runs on Vercel, backed by a hosted Postgres database (the local SQLite file does not persist on serverless).

1. Import the repo in Vercel and set **Root Directory** to `dashboard` (this folder's `vercel.json` installs from the repo root).
2. Add a Postgres database, for example **Neon** from the Vercel Marketplace. Setting `DATABASE_URL` switches storage from SQLite to Postgres automatically.
3. Set `ADMIN_TOKEN` (required on a public site; without it the policy and reports are open).
4. Deploy. On Vercel the build bakes the production domain into the downloadable extension zip, so the Setup Guide's download reports to your site.

Note that the event intake endpoint is public by design (extensions post to it) and only accepts the strict metadata schema. The built-in rate limit is best effort; add a Vercel Firewall rate-limit rule for real use. See the [threat model](docs/threat-model.md).

## Costs and data

- **Cost:** none. Everything runs locally and uses no paid services.
- **What leaves the browser:** per event, only a timestamp, the AI tool name, the data type and kind (for example `personal / email`), the action taken, a count, and a random per-install ID. That ID is not a name or an email, and it is used only so small groups can be hidden in reports.
- **What never leaves the browser:** what you typed or pasted, the matched values, the AI's replies, page URLs, chat titles, keystrokes, and your identity.
- **Who sees what:** admins see aggregates only. There is no per-person view.

## Notes and known limits

- **One layer of protection, not a guarantee.** Detection is rule-based (patterns, checksums, entropy, heuristics), so it will miss some things and occasionally flag harmless text. Known misses include obfuscated emails, SSNs written without separators, names and street addresses, lowercase SQL, very short code snippets, and sensitive figures written in plain prose. See [`docs/threat-model.md`](docs/threat-model.md).
- **Scope:** browser use only. Desktop apps, mobile devices and API usage are not covered, and a user can turn the extension off. It is deliberately visible and not tamper-proof.
- **Site adapters:** AI sites change their pages (ChatGPT's box already moved once while this was built). So the extension does not depend on exact selectors: it tries the last known ones, then finds the chat box and its nearest "Send" button by meaning ([`extension/src/adapters.ts`](extension/src/adapters.ts)). Verified on the live ChatGPT and Gemini pages while signed out (`npm run e2e:live`), and checked by hand on a signed-in Claude page (redaction on send, restore in the reply, and a blocked paste). **Other signed-in layouts have only been checked against test fixtures**, so run `npm run e2e:live` after signing in if you rely on them. Restoration of redacted values on a real site is cosmetic: if a site redraws its replies, you may see the placeholder instead.
- **Evaluation numbers are a regression guard, not proof.** [`eval/results.md`](eval/results.md) measures the detector on synthetic data written by the same authors, so it shows agreement with our own assumptions rather than real-world accuracy.
- **Aggregates can still reveal something.** Hiding small groups does not stop every inference, for example when exactly one bucket is hidden and the total is shown. Details are in the threat model.
- **The demo uses plain HTTP to localhost.** A real deployment needs HTTPS, authentication of extension installs and rate limiting on ingest.
- **Reloading a chat** shows the placeholders again, because the AI provider's saved copy only ever had placeholders. The mapping lives in memory and is gone after a reload.

## Testing

```bash
npm test          # unit tests + evaluation floor (fast, no browser)
npm run e2e       # real-browser tests: sandbox walkthrough + new-user install journey
npm run e2e:live  # real ChatGPT, Gemini and Claude pages with fake data (sign in to Claude in the window that opens)
```

`npm run e2e` needs a Chromium once: `npx playwright-core install chromium` (or set `CHROME_PATH`). It builds everything, starts the dashboard on a throwaway database, then drives a visible browser. The install journey downloads the extension zip from the dashboard, unzips it, loads that copy, and follows the Setup Guide. `npm run e2e:live` proves what each AI site actually received, by reading outgoing requests and what the page rendered. It sends only fake data, and it keeps your sign-in in a temporary browser profile.

Runs the unit tests (detector, policy and redaction, event validation and k-anonymity, and the extension's paste/submit/restore logic against a simulated page) and the evaluation, which fails if recall drops below 90% or the false positive rate rises above 5%. The evaluation alone: `npm run eval -w @shadowguard/eval`.

## Project layout

```
packages/
  detector/    Local detection library (personal data, secrets, source code), unit-tested
  policy/      Policy engine, redactor with restore, content-free event schema, k-anonymity, display labels
extension/
  src/         content script, guard (paste/submit/restore), adapters, banner, background worker, transparency page
  public/      manifest.json, transparency.html
dashboard/
  app/         Next.js pages and API routes (events, policy, stats)
  components/  Dashboard, policy editor, test-this-text preview
  lib/         SQLite access and admin check
  app/setup/   Setup Guide (download the extension, pick rules, check it works)
  public/sandbox/   Mock AI chat used for demos and testing
  scripts/     Synthetic data seeder
eval/          Synthetic evaluation and results
scripts/       Install wizard (setup.mjs) and extension packager
e2e/           Real-browser tests (sandbox walkthrough, install journey, live AI sites)
Setup.cmd      Double-click installer for Windows (setup.sh for Mac and Linux)
docs/          Threat model, screenshots, download buttons
```

## License

[MIT](LICENSE), copyright the Shadow AI Guard authors.

## Team

Ashzaeen Fatmi Khan and Mushtahir Kabir.

Course: CSE 3314, Professional Practices for CSE, Fall 2026 (Honors contract).

## Generative AI use

Parts of the code, tests and documentation were drafted with Claude Code (Anthropic) and reviewed by the authors.
