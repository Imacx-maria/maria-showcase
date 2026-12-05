// Film one take of a page whose scroll goes down and comes back, on the same virtual clock as
// scripts/capture-scroll.mjs (that script films one move from A to B; this chapter needs a hold,
// a move down and a move back up in a single take, so the page's own animations stay continuous).
//
// Usage:
//   node scripts/capture-flow-party-take.mjs --url <url> --out <dir> --path "0:0,20:0,62:520,108:0,161:0"
//        [--fps 30] [--settle <s>] [--transform <module>]
// --path is frame:scrollY keyframes; between two keyframes the scroll eases in and out.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { routeThrough } from "./demo/route.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const url = arg("url");
const out = arg("out");
const fps = Number(arg("fps", "30"));
const settle = Number(arg("settle", "2"));
const keys = arg("path", "0:0").split(",").map((k) => k.split(":").map(Number));
if (!url || !out) throw new Error("--url and --out are required");
mkdirSync(out, { recursive: true });

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const yAt = (f) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [f0, y0] = keys[i - 1];
    const [f1, y1] = keys[i];
    if (f <= f1) return y0 + (y1 - y0) * ease((f - f0) / (f1 - f0));
  }
  return keys.at(-1)[1];
};

const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, locale: "en-US" });
await routeThrough(context, arg("transform"));
const page = await context.newPage();
// the virtual clock, as in capture-scroll.mjs
await page.addInitScript(() => {
  const real = { raf: window.requestAnimationFrame.bind(window), now: performance.now.bind(performance), date: Date.now };
  let on = false;
  let now = 0;
  let epoch = 0;
  let seq = 0;
  const queue = new Map();
  window.__clock = {
    enable() {
      now = real.now();
      epoch = real.date() - now;
      on = true;
    },
    step(ms) {
      now += ms;
      const run = [...queue.values()];
      queue.clear();
      for (const cb of run) {
        try {
          cb(now);
        } catch (err) {
          console.error(err);
        }
      }
    },
  };
  performance.now = () => (on ? now : real.now());
  Date.now = () => (on ? Math.round(epoch + now) : real.date());
  window.requestAnimationFrame = (cb) => {
    if (!on) return real.raf(cb);
    queue.set(++seq, cb);
    return 1e9 + seq;
  };
  const cancel = window.cancelAnimationFrame.bind(window);
  window.cancelAnimationFrame = (id) => (id > 1e9 ? queue.delete(id - 1e9) : cancel(id));
});
await page.goto(url, { waitUntil: "networkidle", timeout: 120000 });
await page.waitForTimeout(5000);

const scrollTo = (y) => page.evaluate((v) => window.scrollTo(0, v), y);
await scrollTo(yAt(0));
await page.waitForTimeout(1200);
await page.evaluate(() => window.__clock.enable());
await page.waitForTimeout(200);

const half = 1000 / fps / 2;
const step = async () => {
  await page.evaluate((ms) => window.__clock.step(ms), half);
  await page.evaluate((ms) => window.__clock.step(ms), half);
};
for (let i = 0; i < Math.round(settle * fps); i++) await step();

const total = keys.at(-1)[0] + 1;
for (let f = 0; f < total; f++) {
  await scrollTo(yAt(f));
  await step();
  await page.screenshot({ path: `${out}/f${String(f).padStart(5, "0")}.jpg`, type: "jpeg", quality: 93 });
}
console.log(`frames ${total} at ${fps} fps`);
await browser.close();
