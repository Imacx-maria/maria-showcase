// Film a scroll through a live page, frame by frame, on a virtual clock.
//
// A real-time screen recording drops frames and cannot be re-timed. Here the page's clock
// (requestAnimationFrame, performance.now, Date.now) is replaced once the page has settled,
// then advanced exactly 1/fps per frame; each frame is scrolled to its position and
// screenshotted. GSAP, Lenis and WebGL all run off that clock, so the footage is exact at any
// frame rate. CSS transitions and <video> stay on real time and are not captured faithfully.
//
// Usage:
//   node scripts/capture-scroll.mjs --url <url> --out <dir> --from <y> --to <y> --seconds <s>
//        [--fps 60] [--ease inout|linear|out] [--settle <s>] [--hold <s>] [--transform <module>]
//        [--format png|jpeg]
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { routeThrough } from "./demo/route.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const url = arg("url");
const out = arg("out");
const from = Number(arg("from", "0"));
const to = Number(arg("to", "0"));
const seconds = Number(arg("seconds", "4"));
const fps = Number(arg("fps", "60"));
const settle = Number(arg("settle", "1.5")); // virtual seconds run at `from` before filming
const hold = Number(arg("hold", "0.5")); // virtual seconds filmed at `to` after the move
const ease = { linear: (t) => t, inout: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), out: (t) => 1 - (1 - t) ** 3 }[arg("ease", "inout")];
const format = arg("format", "png");
if (!url || !out) throw new Error("--url and --out are required");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, locale: arg("locale", "en-US") });
await routeThrough(context, arg("transform"));
const page = await context.newPage();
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
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const skip = page.getByRole("button", { name: /skip|saltar/i });
if (await skip.count()) await skip.first().click().catch(() => {});
await page.waitForTimeout(2500);

const scrollTo = (y) =>
  page.evaluate((v) => (window.__imxLenis ? window.__imxLenis.scrollTo(v, { immediate: true, force: true }) : window.scrollTo(0, v)), y);
await scrollTo(from);
await page.waitForTimeout(1200);
await page.evaluate(() => window.__clock.enable());
// the frames queued before the switch arrive on the real clock once, then re-queue on ours
await page.waitForTimeout(200);

// two half-steps per frame: the first lets scroll-driven work react, the second draws it
const half = 1000 / fps / 2;
const step = async () => {
  await page.evaluate((ms) => window.__clock.step(ms), half);
  await page.evaluate((ms) => window.__clock.step(ms), half);
};
for (let i = 0; i < Math.round(settle * fps); i++) await step();

const moving = Math.round(seconds * fps);
const total = moving + Math.round(hold * fps);
const started = Date.now();
for (let f = 0; f < total; f++) {
  const t = Math.min(1, f / Math.max(1, moving - 1));
  await scrollTo(from + (to - from) * ease(t));
  await step();
  await page.screenshot(format === "jpeg" ? { path: `${out}/f${String(f).padStart(5, "0")}.jpg`, type: "jpeg", quality: 93 } : { path: `${out}/f${String(f).padStart(5, "0")}.png` });
}
console.log(`frames ${total} at ${fps} fps, ${((Date.now() - started) / total).toFixed(0)} ms per frame`);
await browser.close();
