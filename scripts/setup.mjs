#!/usr/bin/env node
// Shadow AI Guard install wizard. Run: npm run setup   (or double-click Setup.cmd on Windows, ./setup.sh on Mac/Linux)
// Flags: --yes (accept defaults, no questions)  --rebuild (force a fresh dashboard build)  --demo-data (add fake demo events)
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import net from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = new Set(process.argv.slice(2));
const interactive = process.stdin.isTTY && !args.has("--yes");
const PORT = 3000; // the extension is built to talk to localhost:3000
const URL_BASE = `http://localhost:${PORT}`;
const c = (n, s) => (process.stdout.isTTY ? `\x1b[${n}m${s}\x1b[0m` : s);
const bold = (s) => c(1, s), green = (s) => c(32, s), red = (s) => c(31, s), dim = (s) => c(2, s), cyan = (s) => c(36, s);
const step = (n, t) => console.log(`\n${cyan(`[${n}/5]`)} ${bold(t)}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const rl = interactive ? createInterface({ input: process.stdin, output: process.stdout }) : null;
async function ask(q, def = "") {
  if (!rl) return def;
  const a = (await rl.question(`${q} ${dim(def ? `[${def}]` : "")} `)).trim();
  return a || def;
}
const yes = async (q, def = false) => /^y/i.test(await ask(`${q} (y/n)`, def ? "y" : "n"));

function run(cmd, cmdArgs, opts = {}) {
  const r = spawnSync([cmd, ...cmdArgs].join(" "), { cwd: root, stdio: "inherit", shell: true, ...opts });
  return r.status === 0;
}
const fail = (msg) => { console.error(`\n${red("✗")} ${msg}`); rl?.close(); process.exit(1); };

async function isHealthy() {
  try { return (await fetch(`${URL_BASE}/api/health`, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; }
}
const portFree = () => new Promise((res) => {
  const s = net.createServer().once("error", () => res(false)).once("listening", () => s.close(() => res(true)));
  s.listen(PORT, "127.0.0.1");
});
function openBrowser(url) {
  const [cmd, a] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  try { spawn(cmd, a, { detached: true, stdio: "ignore" }).unref(); } catch { /* user can open it by hand */ }
}

console.log(`\n${bold("Shadow AI Guard: Setup")}\n${dim("Takes about two minutes. Press Enter to accept the suggested answer.")}`);

// 1. Requirements
step(1, "Checking Your Computer");
const [maj, min] = process.versions.node.split(".").map(Number);
if (maj < 22 || (maj === 22 && min < 13)) fail(`Node.js 22.13 or newer is required (you have ${process.versions.node}). Get it from https://nodejs.org and run this again.`);
console.log(`${green("✓")} Node.js ${process.versions.node}`);

if (await isHealthy()) {
  console.log(`${green("✓")} The dashboard is already running at ${URL_BASE}`);
  openBrowser(`${URL_BASE}/setup`);
  console.log(`Opened the Setup Guide in your browser. ${dim("Nothing else to do.")}`);
  rl?.close();
  process.exit(0);
}
if (!(await portFree())) fail(`Port ${PORT} is in use by another program. Close it and run setup again (the extension expects port ${PORT}).`);
console.log(`${green("✓")} Port ${PORT} is free`);

// 2. Dependencies
step(2, "Installing Dependencies");
if (!existsSync(join(root, "node_modules", "next")) || args.has("--rebuild")) {
  if (!run("npm", ["install", "--no-audit", "--no-fund"])) fail("npm install failed. Check your internet connection and try again.");
} else console.log(`${green("✓")} Already installed`);

// 3. Admin password
step(3, "Admin Password");
const envFile = join(root, "dashboard", ".env.local");
let env = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
const hasToken = /^ADMIN_TOKEN=.+/m.test(env);
let tokenShown = "";
if (hasToken) {
  console.log(`${green("✓")} A password is already set (dashboard/.env.local)`);
} else if (await yes("Protect the dashboard's admin pages with a password?", false)) {
  const typed = await ask("Choose a password, or press Enter to generate one:", "");
  const token = typed || randomBytes(9).toString("base64url");
  env = env.replace(/^ADMIN_TOKEN=.*\n?/m, "") + `ADMIN_TOKEN=${token}\n`;
  writeFileSync(envFile, env);
  tokenShown = token;
  console.log(`${green("✓")} Password saved in dashboard/.env.local`);
} else console.log(`${dim("Skipped. The dashboard stays open, which is fine on your own computer.")}`);

// 4. Build
step(4, "Building the Extension and Dashboard");
const built = existsSync(join(root, "dashboard", ".next", "BUILD_ID"));
if (!built || args.has("--rebuild")) {
  if (!run("npm", ["run", "build", "-w", "@shadowguard/dashboard"])) fail("The build failed. Scroll up for the error.");
} else {
  console.log(`${dim("Already built. Refreshing the extension download...")}`);
  if (!run(process.execPath.includes(" ") ? `"${process.execPath}"` : process.execPath, ["scripts/package-extension.mjs"])) fail("Packaging the extension failed.");
}
console.log(`${green("✓")} Extension packaged: dashboard/public/downloads/shadow-ai-guard-extension.zip`);

// 5. Start
step(5, "Starting the Dashboard");
const wantDemo = args.has("--demo-data") || (await yes("Add fake demo data so the charts aren't empty? (Fake users only)", false));
rl?.close();
const server = spawn("npm run start -w @shadowguard/dashboard", { cwd: root, stdio: ["ignore", "inherit", "inherit"], shell: true });
server.on("exit", (code) => { console.log(`\nDashboard stopped${code ? ` (code ${code})` : ""}.`); process.exit(code ?? 0); });
for (let i = 0; i < 40 && !(await isHealthy()); i++) await sleep(750);
if (!(await isHealthy())) { server.kill(); fail("The dashboard did not start. Scroll up for the error."); }
if (wantDemo) run(process.execPath.includes(" ") ? `"${process.execPath}"` : process.execPath, ["dashboard/scripts/seed.mjs"]);

console.log(`
${green("✓ Shadow AI Guard is running.")}

  Dashboard:   ${bold(URL_BASE)}
  Setup Guide: ${bold(URL_BASE + "/setup")}   ${dim("(opening now: it walks you through installing the extension)")}
  Test Chat:   ${bold(URL_BASE + "/sandbox/index.html")}
${tokenShown ? `\n  Admin password: ${bold(tokenShown)}   ${dim("(also saved in dashboard/.env.local)")}\n` : ""}
Leave this window open while you use it. Press ${bold("Ctrl+C")} to stop.
`);
openBrowser(`${URL_BASE}/setup`);
process.on("SIGINT", () => { server.kill(); process.exit(0); });
