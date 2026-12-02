import { build } from "esbuild";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

// Where the dashboard lives. Default is the local one; a hosted deployment sets DASHBOARD_URL at build time.
const dashboardUrl = (process.env.DASHBOARD_URL || "http://localhost:3000").replace(/\/+$/, "");
const origin = new URL(dashboardUrl).origin;

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
await build({
  entryPoints: { background: "src/background.ts", content: "src/content.ts", transparency: "src/transparency.ts" },
  bundle: true,
  format: "iife",
  target: "chrome120",
  outdir: "dist",
  minify: false,
  define: { __DASHBOARD_URL__: JSON.stringify(origin) },
  logLevel: "info",
});
// The hosted test sandbox loads a built-in copy of the guard (see src/demo.ts) so the demo works without the extension.
await build({
  entryPoints: ["src/demo.ts"],
  bundle: true,
  format: "iife",
  target: "es2020",
  outfile: "../dashboard/public/sandbox/demo-guard.js",
  minify: true,
  logLevel: "info",
});
cpSync("public", "dist", { recursive: true });

// Point the manifest at the same dashboard (only that one origin is ever added).
if (origin !== "http://localhost:3000") {
  const m = readFileSync("dist/manifest.json", "utf8").replaceAll("http://localhost:3000", origin);
  writeFileSync("dist/manifest.json", m);
}
console.log(`Dashboard address baked in: ${origin}`);
console.log("Built extension into extension/dist. Load it via chrome://extensions → Load unpacked.");
