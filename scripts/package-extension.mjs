// Builds the extension and zips it into dashboard/public/downloads so the dashboard's Setup Guide can offer it.
// Usage: node scripts/package-extension.mjs [--out path/to/file.zip]
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { zipSync } from "fflate";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const extDir = join(root, "extension");
const outArg = process.argv.indexOf("--out");
const out = outArg > -1 ? process.argv[outArg + 1] : join(root, "dashboard", "public", "downloads", "shadow-ai-guard-extension.zip");

// On Vercel, bake the production domain into the extension so the downloadable zip reports to the hosted dashboard.
const env = { ...process.env };
if (!env.DASHBOARD_URL && env.VERCEL_PROJECT_PRODUCTION_URL) env.DASHBOARD_URL = `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
execFileSync(process.execPath, ["build.mjs"], { cwd: extDir, stdio: "inherit", env });

const dist = join(extDir, "dist");
const folder = "shadow-ai-guard-extension"; // unzips into one folder, which is what "Load unpacked" needs
const files = {};
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else files[`${folder}/${relative(dist, p).replaceAll("\\", "/")}`] = new Uint8Array(readFileSync(p));
  }
})(dist);

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, zipSync(files, { level: 9 }));
console.log(`Packaged ${Object.keys(files).length} files -> ${out}`);
