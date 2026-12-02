import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
await build({
  entryPoints: { background: "src/background.ts", content: "src/content.ts", transparency: "src/transparency.ts" },
  bundle: true,
  format: "iife",
  target: "chrome120",
  outdir: "dist",
  minify: false,
  logLevel: "info",
});
cpSync("public", "dist", { recursive: true });
console.log("Built extension into extension/dist. Load it via chrome://extensions → Load unpacked.");
