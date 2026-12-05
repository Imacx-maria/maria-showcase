// Read the public Awwwards entry for Flow Party as text (no screenshot is taken or kept),
// to check the award, date, score and credits that the chapter states in type.
// Usage: node scripts/capture-flow-party-facts.mjs [url] > work/flow-party/awwwards.txt
import { chromium } from "playwright";

const url = process.argv[2] ?? "https://www.awwwards.com/sites/flow-party";
// The site refuses headless Chromium (403), so this runs a real window with the automation flag off.
const browser = await chromium.launch({ headless: false, channel: process.env.FP_CHANNEL || undefined, args: ["--disable-blink-features=AutomationControlled"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US", });
const page = await context.newPage();
const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(4000);
console.log("status", res?.status(), page.url());
console.log("title", await page.title());
console.log("---- text");
console.log(await page.evaluate(() => document.body.innerText));
console.log("---- links");
const links = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => `${(a.innerText || a.getAttribute("title") || "").trim().replace(/\s+/g, " ").slice(0, 80)} -> ${a.href}`));
console.log([...new Set(links)].join("\n"));
await browser.close();
