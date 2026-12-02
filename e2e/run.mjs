// Runs the browser tests end to end: builds everything, starts the dashboard on a throwaway database,
// then runs the sandbox walkthrough, the new-user install journey and the no-extension demo check in a visible Chromium window.
// One-time browser install:  npx playwright-core install chromium     (or set CHROME_PATH to any Chrome/Chromium)
import { spawn, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const db = join(tmpdir(), "sg-e2e.db");
rmSync(db, { force: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const healthy = async () => { try { return (await fetch("http://localhost:3000/api/health", { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; } };

if (await healthy()) { console.error("Port 3000 is already in use. Stop the running dashboard first, then run this again."); process.exit(1); }

console.log("Building the extension and dashboard...");
if (spawnSync("npm run build -w @shadowguard/dashboard", { cwd: root, stdio: "inherit", shell: true }).status !== 0) process.exit(1);

const server = spawn("npm run start -w @shadowguard/dashboard", { cwd: root, stdio: "ignore", shell: true, env: { ...process.env, SHADOWGUARD_DB: db, ADMIN_TOKEN: "" } });
const stopServer = () => spawnSync(process.platform === "win32" ? `taskkill /PID ${server.pid} /T /F` : `kill -- -${server.pid}`, { shell: true, stdio: "ignore" });
let code = 0;
try {
  for (let i = 0; i < 40 && !(await healthy()); i++) await sleep(750);
  if (!(await healthy())) throw new Error("The dashboard did not start.");
  for (const test of ["walkthrough.mjs", "journey.mjs", "demo-guard.mjs"]) {
    console.log(`\n===== ${test} =====`);
    const r = spawnSync(process.execPath, [join(here, test)], { stdio: "inherit", env: { ...process.env, SHADOWGUARD_DB: db } });
    if (r.status !== 0) code = 1;
  }
} catch (e) { console.error(e.message); code = 1; }
finally { stopServer(); }
console.log(code ? "\nSome browser tests FAILED." : "\nAll browser tests passed.");
process.exit(code);
