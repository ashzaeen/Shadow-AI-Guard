// Renders the logo to PNG. Small sizes use a simplified mark (bolder shapes) so they stay crisp. Run: npm run icons
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(root, "branding", f), "utf8");
const full = read("logo.svg"), small = read("logo-small.svg"), pixel = read("logo-pixel.svg");
const out = join(root, "extension", "public", "icons");
mkdirSync(out, { recursive: true });
mkdirSync(join(root, "docs"), { recursive: true });

const jobs = [
  // 16 px is what the toolbar draws (32 on high-DPI, 48 in menus): use the pixel-grid icon, whose geometry scales in whole multiples.
  ...[16, 32, 48].map((s) => [s, pixel, join(out, `icon-${s}.png`)]),
  ...[24, 36, 64, 72].map((s) => [s, small, join(out, `icon-${s}.png`)]),
  ...[96, 128, 144, 192, 256].map((s) => [s, full, join(out, `icon-${s}.png`)]),
  [512, full, join(root, "docs", "logo-512.png")],
];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || chromium.executablePath() });
for (const [size, svg, file] of jobs) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: file, omitBackground: true });
  await page.close();
  console.log(file.replace(root, "").replaceAll("\\", "/"));
}
await browser.close();
