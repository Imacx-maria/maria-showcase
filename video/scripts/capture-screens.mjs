// Photograph app screens for the film: one still per screen, at a multiple of 1920x1080.
//
// Usage:
//   node scripts/capture-screens.mjs --base <url> --out <dir> [--scale 2] [--rename <map.json>]
//        [--wait <ms>] name=path [name=path ...]
//
// --rename takes a JSON object of { "text as served": "text to show" }. It is applied to every
// script the page loads, before it runs, so demo data can be shown without naming real companies
// or people. The app's own files are never changed.
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";

const flags = {};
const screens = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith("--")) flags[argv[i].slice(2)] = argv[++i];
  else screens.push(argv[i].split("="));
}
const { base, out } = flags;
if (!base || !out || !screens.length) throw new Error("--base, --out and at least one name=path are required");
const scale = Number(flags.scale ?? 2);
const wait = Number(flags.wait ?? 1200);
const rename = flags.rename ? Object.entries(JSON.parse(readFileSync(flags.rename, "utf8"))) : [];
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: scale, locale: "pt-PT" });
if (rename.length) {
  await context.route(/\.(js|jsx)(\?.*)?$/, async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    for (const [from, to] of rename) body = body.split(from).join(to);
    await route.fulfill({ response, body });
  });
}
for (const [name, path] of screens) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto(new URL(path, base).href, { waitUntil: "networkidle" });
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/${name}.png` });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  console.log(`${name}: page height ${height}${errors.length ? `, errors: ${errors.join(" | ")}` : ""}`);
  await page.close();
}
await browser.close();
