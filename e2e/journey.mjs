// New-user journey: download the extension zip from the dashboard, unzip it, load THAT copy, follow the Setup Guide.
import { chromium } from "playwright-core";
import { execSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const exe = process.env.CHROME_PATH || chromium.executablePath();
const BASE = "http://localhost:3000";
const results = [];
const check = (n, ok, x = "") => { results.push(ok); console.log((ok ? "PASS  " : "FAIL  ") + n + (x ? "  -> " + x : "")); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1. download + unzip exactly like a user would
const res = await fetch(BASE + "/downloads/shadow-ai-guard-extension.zip");
check("extension zip downloads from the dashboard", res.ok && res.headers.get("content-type")?.includes("zip") || res.ok, `${res.status} ${res.headers.get("content-type")}`);
const dl = join(tmpdir(), "sg-e2e-download"); rmSync(dl, { recursive: true, force: true }); mkdirSync(dl, { recursive: true });
mkdirSync(join(here, ".shots"), { recursive: true });
writeFileSync(join(dl, "ext.zip"), Buffer.from(await res.arrayBuffer()));
execSync(`powershell -NoProfile -Command "Expand-Archive -Path '${join(dl, "ext.zip")}' -DestinationPath '${dl}'"`);
const extDir = join(dl, "shadow-ai-guard-extension");
check("unzips into one folder named shadow-ai-guard-extension", existsSync(join(extDir, "manifest.json")));
const files = ["manifest.json", "background.js", "content.js", "transparency.html", "transparency.js"];
check("folder has every extension file", files.every((f) => existsSync(join(extDir, f))));

// 2. load the unzipped copy
const profile = join(tmpdir(), "sg-e2e-journey"); rmSync(profile, { recursive: true, force: true });
const ctx = await chromium.launchPersistentContext(profile, {
  executablePath: exe, headless: false, slowMo: Number(process.env.SLOWMO ?? 150), viewport: { width: 1100, height: 800 },
  args: [`--disable-extensions-except=${extDir}`, `--load-extension=${extDir}`, "--window-position=120,80"],
});
let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent("serviceworker", { timeout: 15000 }).catch(() => null);
check("the downloaded extension loads in Chrome", !!sw);

// 3. setup guide
const page = await ctx.newPage();
await page.goto(BASE + "/setup"); await sleep(1500);
check("setup guide opens", (await page.innerText("body")).includes("Setup Guide"));
const dlHref = await page.getAttribute('a[href="/downloads/shadow-ai-guard-extension.zip"]', "href");
check("step 1 has the download button", !!dlHref);
await page.screenshot({ path: join(here, ".shots", "setup-1.png") });
await page.click("text=Next"); await sleep(500);
await page.click("button.preset:has-text('Strict')"); await sleep(800);
let pol = await (await fetch(BASE + "/api/policy")).json();
check("step 2: 'Strict' preset saves block/block/block", pol.actions.personal === "block" && pol.actions.secret === "block" && pol.actions.code === "block", JSON.stringify(pol.actions));
await page.screenshot({ path: join(here, ".shots", "setup-2.png") });
await page.click("button.preset:has-text('Balanced')"); await sleep(800);
pol = await (await fetch(BASE + "/api/policy")).json();
check("step 2: 'Balanced' preset restores redact/block/warn", pol.actions.personal === "redact" && pol.actions.secret === "block" && pol.actions.code === "warn");
await page.click("text=Next"); await sleep(500);
check("step 3 reports admin protection status", /password protected|open to anyone/.test(await page.innerText("body")));
await page.click("text=Next"); await sleep(500);
check("step 4 waits for the first event", (await page.innerText("body")).includes("Waiting for the First Event"));
await page.screenshot({ path: join(here, ".shots", "setup-4-waiting.png") });

// 4. use the practice chat in another tab; the guide should notice
const chat = await ctx.newPage();
await chat.goto(BASE + "/sandbox/index.html"); await sleep(1500);
await chat.fill("#prompt", "Email jane.doe@example.com about card 4111 1111 1111 1111");
await chat.click("#send"); await sleep(2500);
const sent = await chat.$$eval("#received pre", (e) => e.map((x) => x.textContent));
check("downloaded extension redacts in the practice chat", sent.at(-1)?.includes("[EMAIL_1]") && !sent.at(-1).includes("jane.doe"), JSON.stringify(sent.at(-1)));
await page.bringToFront(); await sleep(4500);
check("setup guide detects the first event and shows connected", (await page.innerText("body")).includes("Event Received"));
await page.screenshot({ path: join(here, ".shots", "setup-4-connected.png") });

const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} journey checks passed`);
await sleep(2500); await ctx.close(); process.exit(failed ? 1 : 0);
