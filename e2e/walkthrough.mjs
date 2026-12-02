import { chromium } from "playwright-core";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { unzipSync } from "fflate";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
let EXT = join(here, "..", "extension", "dist");
const CHROME = process.env.CHROME_PATH || chromium.executablePath();
const SHOTS = join(here, ".shots");
const PROFILE = join(tmpdir(), "sg-e2e-walkthrough");
rmSync(PROFILE, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });
// Hosted mode: SHADOWGUARD_URL=https://your-site ADMIN_TOKEN_VALUE=... node e2e/walkthrough.mjs
// Downloads the extension from that site (like a real user would), signs in as admin, and restores the default policy at the end.
const HOSTED = Boolean(process.env.SHADOWGUARD_URL);
const BASE = (process.env.SHADOWGUARD_URL || "http://localhost:3000").replace(/\/+$/, "");
const ADMIN = process.env.ADMIN_TOKEN_VALUE ? { "x-admin-token": process.env.ADMIN_TOKEN_VALUE } : {};
if (HOSTED) {
  const zip = new Uint8Array(await (await fetch(BASE + "/downloads/shadow-ai-guard-extension.zip")).arrayBuffer());
  const dir = join(tmpdir(), "sg-e2e-hosted-ext"); rmSync(dir, { recursive: true, force: true });
  for (const [name, data] of Object.entries(unzipSync(zip))) {
    if (!data.length) continue;
    const out = join(dir, name); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, data);
  }
  EXT = join(dir, "shadow-ai-guard-extension");
}
const healthCount = async () => (await (await fetch(BASE + "/api/health")).json()).events;
const eventsBefore = HOSTED ? await healthCount() : 0;
const EMAIL = "jane.doe@example.com";
const CARD = "4111 1111 1111 1111";
const AWS = "AKIAIOSFODNN7EXAMPLE";

const results = [];
const check = (name, ok, extra = "") => {
  results.push({ name, ok });
  console.log((ok ? "PASS  " : "FAIL  ") + name + (extra ? "  -> " + extra : ""));
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ctx = await chromium.launchPersistentContext(PROFILE, {
  executablePath: CHROME,
  headless: false,
  slowMo: Number(process.env.SLOWMO ?? 250),
  viewport: { width: 1100, height: 760 },
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, "--window-position=80,60"],
});

let [sw] = ctx.serviceWorkers();
if (!sw) sw = await ctx.waitForEvent("serviceworker", { timeout: 15000 }).catch(() => null);
check("extension loaded (service worker running)", !!sw, sw?.url());
const extId = sw ? new URL(sw.url()).host : null;

const page = await ctx.newPage();
const provider = () => page.$$eval("#received pre", (els) => els.map((e) => e.textContent));
const replies = () => page.$$eval(".assistant-msg", (els) => els.map((e) => e.textContent));
const bannerShown = () => page.evaluate(() => !!document.getElementById("shadowguard-banner-host"));
async function fresh() {
  await page.goto(BASE + "/demo");
  await sleep(1200); // content script + policy fetch
}
async function sendViaButton(text) { await page.fill("#prompt", text); await page.click("#send"); }

// 1. clean message passes untouched
await fresh();
await sendViaButton("Summarize our meeting notes please");
await sleep(500);
check("clean message is sent unchanged", (await provider()).at(-1) === "Summarize our meeting notes please");
check("no banner for clean message", !(await bannerShown()));

// 2. redact personal data; provider sees placeholders; reply restored
await fresh();
await sendViaButton(`Email ${EMAIL} about card ${CARD}`);
await sleep(3500);
const got = (await provider()).at(-1) ?? "";
check("provider received placeholders, not real values", got.includes("[EMAIL_1]") && got.includes("[CARD_1]") && !got.includes(EMAIL) && !got.includes("4111"), JSON.stringify(got));
const reply = (await replies()).at(-1) ?? "";
check("assistant reply restored to real values for the employee", reply.includes(EMAIL) && reply.includes("4111 1111 1111 1111") && !reply.includes("[EMAIL_1]"), reply.slice(0, 90));
check("redaction banner shown", await bannerShown());
await page.screenshot({ path: join(SHOTS, "1-redact.png") });

// 3. block secret via button
await fresh();
await sendViaButton(`my key is ${AWS}`);
await sleep(600);
check("secret is blocked (nothing reached provider)", (await provider()).length === 0);
check("blocked text stays in the box for the user to edit", (await page.inputValue("#prompt")).includes(AWS));
check("block banner shown", await bannerShown());
await page.screenshot({ path: join(SHOTS, "2-block.png") });

// 4. block via Enter key
await fresh();
await page.fill("#prompt", `key ${AWS}`);
await page.press("#prompt", "Enter");
await sleep(600);
check("Enter key is also blocked", (await provider()).length === 0);

// 5. paste handling
await fresh();
await page.focus("#prompt");
await page.evaluate((t) => {
  const el = document.getElementById("prompt");
  const dt = new DataTransfer(); dt.setData("text/plain", t);
  el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
}, `contact ${EMAIL}`);
await sleep(300);
const pasted = await page.inputValue("#prompt");
check("paste of personal data is redacted in the box", pasted.includes("[EMAIL_1]") && !pasted.includes(EMAIL), pasted);
await page.evaluate((t) => {
  const el = document.getElementById("prompt");
  const dt = new DataTransfer(); dt.setData("text/plain", t);
  el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
}, AWS);
await sleep(300);
check("paste of a secret is blocked", !(await page.inputValue("#prompt")).includes(AWS));

// 6. admin changes policy -> extension follows after reload
const put = async (actions, markers = []) => (await fetch(BASE + "/api/policy", {
  method: "PUT", headers: { "content-type": "application/json", ...ADMIN },
  body: JSON.stringify({ version: 1, actions, markers, minGroupSize: 5 }),
})).status;
check("admin policy update accepted", (await put({ personal: "block", secret: "block", code: "warn" }, ["project falcon"])) === 200);
await fresh();
await sendViaButton(`Email ${EMAIL}`);
await sleep(600);
check("new policy applied: personal data now blocked", (await provider()).length === 0);
await fresh();
await sendViaButton("Notes on Project Falcon launch");
await sleep(600);
check("company marker triggers warn (message held)", (await provider()).length === 0 && (await bannerShown()));
await page.screenshot({ path: join(SHOTS, "3-warn.png") });
// keyboard: Tab to "Send anyway" inside the (closed) banner, press Enter
await page.focus("footer li:last-child a >> nth=-1"); // the banner is appended after the page, so it is next in Tab order
await page.keyboard.press("Tab"); // banner: Send anyway
await page.keyboard.press("Enter");
await sleep(800);
check("warn: user can choose 'Send anyway' and it is sent", (await provider()).at(-1) === "Notes on Project Falcon launch", JSON.stringify(await provider()));

// 7. events: local copy, backend, and privacy properties
await sleep(1000);
const local = sw ? await sw.evaluate(async () => (await chrome.storage.local.get(["recent", "userId"]))) : null;
const recent = local?.recent ?? [];
check("events recorded locally for the transparency page", recent.length >= 5, `${recent.length} events`);
check("every local event has exactly the 7 metadata fields", recent.every((e) => Object.keys(e).sort().join() === "action,category,count,site,subtype,ts,userId"));
const blob = JSON.stringify(recent);
check("no event contains the email, card or key", !blob.includes("jane") && !blob.includes("4111") && !blob.includes("AKIA") && !blob.toLowerCase().includes("falcon"));
const stats = await (await fetch(BASE + "/api/stats?days=1", { headers: ADMIN })).json();
check("backend suppresses reports when fewer than k users (1 user here)", stats.totalEvents === null && stats.byDay.length === 0, JSON.stringify(stats).slice(0, 80));
if (HOSTED) {
  const after = await healthCount();
  check("hosted database stored the extension's events", after - eventsBefore >= 5, `${eventsBefore} -> ${after}`);
  const h = await (await fetch(BASE + "/api/health")).json();
  check("hosted storage is Postgres and admin is protected", h.storage === "postgres" && h.adminProtected === true, JSON.stringify(h));
  check("admin reports reject a missing token", (await fetch(BASE + "/api/stats")).status === 401);
} else {
  const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
  const db = new DatabaseSync(process.env.SHADOWGUARD_DB);
  const cols = db.prepare("pragma table_info(events)").all().map((c) => c.name).join(",");
  const n = db.prepare("select count(*) c from events").get().c;
  check("backend stored events", n >= 5, `${n} rows`);
  check("backend table has no content column", cols === "id,ts,site,category,subtype,action,count,user_id", cols);
  db.close();
}

// 8. transparency page
if (extId) {
  const t = await ctx.newPage();
  await t.goto(`chrome-extension://${extId}/transparency.html`);
  await sleep(800);
  const txt = await t.innerText("body");
  check("transparency page explains monitoring + shows current policy", txt.includes("What Is Checked") && txt.includes("Block the Message"));
  check("transparency page lists employee's own recent events", (await t.$$("#recent tr")).length > 2);
  await t.screenshot({ path: join(SHOTS, "4-transparency.png"), fullPage: true });
}

// 9. dashboard view
const d = await ctx.newPage();
if (process.env.ADMIN_TOKEN_VALUE) await d.addInitScript((t) => sessionStorage.setItem("sg-token", t), process.env.ADMIN_TOKEN_VALUE);
await d.goto(BASE + "/admin");
await sleep(1500);
await d.screenshot({ path: join(SHOTS, "5-dashboard.png"), fullPage: true });
check("dashboard shows small-group notice for a single user", (await d.innerText("body")).includes("Fewer than 5 people"));

if (HOSTED) {
  const st = await put({ personal: "redact", secret: "block", code: "warn" }, []);
  check("default policy restored after the test", st === 200);
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
await sleep(4000);
await ctx.close();
process.exit(failed.length ? 1 : 0);
