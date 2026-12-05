// Photograph the page in site/ at desktop and phone widths, light and dark, to check its layout.
// Usage: node scripts/shoot-site.mjs [url, default: the local file]  -> work/site/*.jpg
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const url = process.argv[2] ?? pathToFileURL("../site/index.html").href;
mkdirSync("work/site", { recursive: true });
const browser = await chromium.launch();
for (const [name, width, height, scheme] of [["desktop-light", 1920, 1080, "light"], ["desktop-dark", 1920, 1080, "dark"], ["laptop-light", 1366, 768, "light"], ["phone-light", 390, 844, "light"]]) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `work/site/${name}.jpg`, type: "jpeg", quality: 88, fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log(name, "horizontal overflow:", overflow);
  await context.close();
}
await browser.close();
