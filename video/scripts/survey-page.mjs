// Take evenly spaced viewport screenshots down a page, to choose what to film.
// Usage: node scripts/survey-page.mjs <url> <outDir> [count]
import { chromium } from "playwright";

const [url, outDir, count = "24"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const skip = page.getByRole("button", { name: /skip|saltar/i });
if (await skip.count()) await skip.first().click().catch(() => {});
await page.waitForTimeout(2500);
const height = await page.evaluate(() => document.documentElement.scrollHeight);
console.log("scrollHeight", height);
const n = Number(count);
for (let i = 0; i < n; i++) {
  const y = Math.round(((height - 1080) * i) / (n - 1));
  await page.evaluate((v) => (window.__imxLenis ? window.__imxLenis.scrollTo(v, { immediate: true }) : window.scrollTo(0, v)), y);
  await page.waitForTimeout(1100);
  await page.screenshot({ path: `${outDir}/s${String(i).padStart(2, "0")}-y${y}.jpg`, type: "jpeg", quality: 70 });
}
await browser.close();
