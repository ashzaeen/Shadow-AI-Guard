// The demo must work with NO extension installed, and follow the dashboard's rules.
// Local: run via `npm run e2e`. Hosted: SHADOWGUARD_URL=https://your-site ADMIN_TOKEN_VALUE=... node e2e/demo-guard.mjs
import { chromium } from "playwright-core";

const BASE = (process.env.SHADOWGUARD_URL || "http://localhost:3000").replace(/\/+$/, "");
const TOKEN = process.env.ADMIN_TOKEN_VALUE || "";
const ADMIN = TOKEN ? { "x-admin-token": TOKEN } : {};
const EMAIL = "jane.doe@example.com";
const AWS = "AKIAIOSFODNN7EXAMPLE";
const CODE = "function add(a, b) {\n  const total = a + b;\n  return total;\n}\nclass Invoice { constructor(id) { this.id = id; } }";
const results = [];
const check = (n, ok, x = "") => { results.push(ok); console.log((ok ? "PASS  " : "FAIL  ") + n + (x ? "  -> " + x : "")); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const setPolicy = async (actions, markers = []) => (await fetch(BASE + "/api/policy", {
  method: "PUT", headers: { "content-type": "application/json", ...ADMIN },
  body: JSON.stringify({ version: 1, actions, markers, minGroupSize: 5 }),
})).status;
const eventCount = async () => (await (await fetch(BASE + "/api/health")).json()).events;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || chromium.executablePath(), headless: true });
const ctx = await browser.newContext({ viewport: { width: 1100, height: 800 } }); // a plain browser: no extension
const chat = await ctx.newPage();
const provider = () => chat.$$eval("#received pre", (els) => els.map((e) => e.textContent));
const replies = () => chat.$$eval(".assistant-msg", (els) => els.map((e) => e.textContent));
const status = () => chat.textContent("#guard-status");
async function openChat() { await chat.goto(BASE + "/demo"); await chat.waitForFunction(() => /Demo Guard Active/.test(document.getElementById("guard-status")?.textContent || ""), null, { timeout: 15000 }); }
async function send(text) { await chat.fill("#prompt", text); await chat.click("#send"); }

check("default rules applied before the test", (await setPolicy({ personal: "redact", secret: "block", code: "warn" }, [])) === 200);
const before = await eventCount();
await openChat();
check("sandbox says the built-in demo guard is active", (await status()).includes("Demo Guard Active"), await status());
check("sandbox shows the current rules", /Personal Data: Redact.*Secrets: Block.*Source Code: Warn/.test(await status()));

// 1. defaults, no extension
await send(`Email ${EMAIL} please`); await sleep(3500);
const got = (await provider()).at(-1) ?? "";
check("email is redacted before reaching the provider", got.includes("[EMAIL_1]") && !got.includes(EMAIL), JSON.stringify(got));
check("reply is restored for the user", ((await replies()).at(-1) ?? "").includes(EMAIL));
const n1 = (await provider()).length;
await send(`my key is ${AWS}`); await sleep(700);
check("secret is blocked, nothing reaches the provider", (await provider()).length === n1);
check("blocked text stays in the box for editing", (await chat.inputValue("#prompt")).includes(AWS));
await chat.fill("#prompt", "");

// 2. admin changes the rule in the dashboard UI -> the open demo follows
const dash = await ctx.newPage();
if (TOKEN) await dash.addInitScript((t) => sessionStorage.setItem("sg-token", t), TOKEN);
await dash.goto(BASE + "/admin"); await dash.waitForSelector("tr:has-text('Personal Data') select", { timeout: 15000 });
await dash.selectOption("tr:has-text('Personal Data') select", "block");
await dash.click("button:has-text('Save Policy')"); await sleep(1500);
check("dashboard saved the new rule", (await (await fetch(BASE + "/api/policy")).json()).actions.personal === "block");
await chat.bringToFront(); await sleep(6500); // the open page re-reads rules every few seconds
check("sandbox status shows the new rule without a reload", /Personal Data: Block/.test(await status()), await status());
const n2 = (await provider()).length;
await send(`Email ${EMAIL} again`); await sleep(800);
check("Personal Data set to Block: email is now blocked in the demo", (await provider()).length === n2);
await chat.fill("#prompt", "");

// 3. another rule: block source code
await dash.bringToFront();
await dash.selectOption("tr:has-text('Source Code') select", "block");
await dash.click("button:has-text('Save Policy')"); await sleep(1500);
await chat.bringToFront(); await sleep(6500);
const n3 = (await provider()).length;
await send(CODE); await sleep(800);
check("Source Code set to Block: code is blocked in the demo", (await provider()).length === n3);
await chat.fill("#prompt", "");

// 4. back to redact: it works again, and the dashboard can undo everything
await dash.bringToFront();
await dash.selectOption("tr:has-text('Personal Data') select", "redact");
await dash.selectOption("tr:has-text('Source Code') select", "warn");
await dash.click("button:has-text('Save Policy')"); await sleep(1500);
await chat.bringToFront(); await sleep(6500);
await send(`Email ${EMAIL} once more`); await sleep(3500);
check("Personal Data back to Redact: email is redacted again", ((await provider()).at(-1) ?? "").includes("[EMAIL_1]"));

// 5. the demo's activity reaches the dashboard as metadata only
await sleep(1000);
const after = await eventCount();
check("the demo's events were logged (counts only)", after - before >= 3, `${before} -> ${after}`);
check("default rules restored", (await setPolicy({ personal: "redact", secret: "block", code: "warn" }, [])) === 200);

// Sample console edits (no token) carry over to the demo chat, in this browser only.
const con = await ctx.newPage();
await con.goto(BASE + "/admin?sample=1");
await con.selectOption('select[aria-label="Action for Personal Data"]', "block");
await con.click("text=Save Policy");
await con.waitForSelector("text=Sample Rules Saved");
check("sample console saves without a token", true);
await openChat();
check("demo chat follows the sample rules", /Personal Data: Block/.test(await status()) && /Your Sample Rules/.test(await status()), await status());
await send("Email " + EMAIL);
await sleep(800);
check("personal data is now blocked in the demo", ((await provider()).join(" ")).includes(EMAIL) === false && !(await provider()).some((t) => t.includes("[EMAIL_1]")));
await con.click("text=Reset to Company Rules");
await sleep(1200);
await openChat();
check("reset returns the demo to the company rules", /Personal Data: Redact/.test(await status()) && !/Your Sample Rules/.test(await status()), await status());

const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} demo-guard checks passed`);
await browser.close();
process.exit(failed ? 1 : 0);
