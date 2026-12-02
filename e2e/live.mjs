// Live test on real AI sites with FAKE data only. Captures real network requests to prove what the provider received.
import { chromium } from "playwright-core";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const EXT = join(here, "..", "extension", "dist");
const exe = process.env.CHROME_PATH || chromium.executablePath();
const SITES = (process.argv[2] ?? "chatgpt,gemini,claude").split(",");
const CFG = {
  chatgpt: { url: "https://chatgpt.com/", input: "textarea#mobile-composer-prompt, #prompt-textarea" },
  gemini: { url: "https://gemini.google.com/app", input: "div.ql-editor[contenteditable='true']" },
  claude: { url: "https://claude.ai/new", input: "div.ProseMirror[contenteditable='true']" },
};
const EMAIL = "jane.doe@example.com";
const AWS = "AKIAIOSFODNN7EXAMPLE";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (n, ok, x = "") => { results.push(ok); console.log((ok ? "PASS  " : "FAIL  ") + n + (x ? "  -> " + x : "")); };

mkdirSync(join(here, ".shots"), { recursive: true });
const ctx = await chromium.launchPersistentContext(join(tmpdir(), "sg-e2e-live"), {
  executablePath: exe, headless: false, viewport: { width: 1250, height: 850 },
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, "--disable-blink-features=AutomationControlled"],
});
for (const site of SITES) {
  const c = CFG[site];
  console.log(`\n=== ${site} ===`);
  const page = await ctx.newPage();
  await page.addInitScript({ path: join(here, "hook.js") });
  const posts = [];
  page.on("request", (r) => {
    if (r.method() !== "POST") return;
    let d = r.postData() ?? "";
    if (!d) { try { d = r.postDataBuffer()?.toString("utf8") ?? ""; } catch {} }
    if (!d) return;
    let dec = d; try { dec = decodeURIComponent(d.replace(/\+/g, " ")); } catch {}
    posts.push(d, dec);
  });
  await page.goto(c.url, { waitUntil: "domcontentloaded" }).catch(() => {});
  await sleep(8000);
  const box = page.locator(c.input).first();
  let ready = await box.isVisible().catch(() => false);
  if (!ready && site === "claude") {
    console.log(">>> Claude needs a login. Please sign in in the open browser window (waiting up to 5 minutes)...");
    for (let i = 0; i < 100 && !ready; i++) { await sleep(3000); ready = await box.isVisible().catch(() => false); }
    if (ready) await sleep(3000);
  }
  check(`${site}: chat box is present (logged-in or anonymous)`, ready, page.url());
  if (!ready) { await page.screenshot({ path: join(here, ".shots", `live-${site}-blocked.png`) }); await page.close(); continue; }
  const hooked = async () => { const b = await page.evaluate(() => window.__bodies || []).catch(() => []); const out = []; for (const x of b) { out.push(x); try { out.push(decodeURIComponent(x.replace(/\+/g, " "))); } catch {} } return out; };
  const banner = () => page.evaluate(() => !!document.getElementById("shadowguard-banner-host"));

  // 1. secret is blocked: no network request carries it
  await box.click();
  await page.keyboard.type(`my key is ${AWS}`, { delay: 8 });
  const before = posts.length;
  await page.keyboard.press("Enter");
  await sleep(2500);
  check(`${site}: secret blocked by Enter, banner shown`, (await banner()), "");
  check(`${site}: secret never appeared in any outgoing request`, !(posts.concat(await hooked())).some((p) => p.includes(AWS)));
  await page.screenshot({ path: join(here, ".shots", `live-${site}-block.png`) });
  // clear the box
  await page.keyboard.press("Control+A"); await page.keyboard.press("Backspace"); await sleep(500);

  // 2. personal data is redacted before it is sent; reply is restored on screen
  await box.click();
  await page.keyboard.type(`Repeat this exactly and nothing else: contact ${EMAIL}`, { delay: 8 });
  await page.keyboard.press("Enter");
  await sleep(2500);
  check(`${site}: placeholder was sent (network body or the site echoed it back)`, (posts.concat(await hooked())).some((p) => p.includes("[EMAIL_1]") || p.includes("%5BEMAIL_1%5D")) || (await page.evaluate(() => !!(window.__seen && window.__seen["[EMAIL_1]"]))));
  check(`${site}: real email never appeared in any outgoing request`, !(posts.concat(await hooked())).some((p) => p.includes(EMAIL) || p.includes("jane.doe%40example.com")));
  let shown = false;
  for (let i = 0; i < 25 && !shown; i++) { await sleep(1000); shown = await page.evaluate((e) => document.body.innerText.includes(e) && !document.body.innerText.includes("[EMAIL_1]"), EMAIL); }
  check(`${site}: page shows the real email, not the placeholder (restoration works)`, shown);
  await page.screenshot({ path: join(here, ".shots", `live-${site}-redact.png`) });

  // wait for the reply to finish (send button is a stop button while generating)
  for (let i = 0; i < 40; i++) { const gen = await page.evaluate(() => [...document.querySelectorAll("button")].some((b) => /stop/i.test((b.getAttribute("aria-label") || "") + (b.getAttribute("data-testid") || "")))); if (!gen) break; await sleep(1000); }
  await sleep(1500);
  // 3. clean message goes through untouched
  const n0 = posts.length;
  await box.click();
  await page.keyboard.type("Say hello in three words.", { delay: 8 });
  await page.keyboard.press("Enter");
  await sleep(3000);
  check(`${site}: clean message is sent normally`, (posts.concat(await hooked())).some((p) => p.includes("Say hello in three words")) || (await page.evaluate(() => !!(window.__seen && window.__seen["Say hello in three words"]))));
  await page.close();
}
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} live checks passed`);
await sleep(2000);
await ctx.close();
process.exit(failed ? 1 : 0);
