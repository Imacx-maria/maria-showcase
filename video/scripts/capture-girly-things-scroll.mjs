// Film a scroll through a public page of girly-things.com at a phone viewport, frame by frame.
//
// A copy of capture-scroll.mjs (the virtual clock is the same) with what this chapter needs:
// a phone viewport at a device scale factor, the cookie notice answered "Só o essencial" as a
// visitor would (the answer is stored in the browser only), a pass down the range first so
// deferred images are loaded, and a check before every frame that the images in view are
// complete. The scroll easing is baked into the take, so the film plays it one frame per frame.
//
// Usage:
//   node scripts/capture-girly-things-scroll.mjs --path <path> --out <dir> --from <y> --to <y>
//        --frames <n> [--ease inout|out|linear] [--vw 390] [--vh 682] [--dsf 2]
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const path = arg("path", "");
const url = `https://girly-things.com/${path}`;
const out = arg("out");
const from = Number(arg("from", "0"));
const to = Number(arg("to", "0"));
const frames = Number(arg("frames", "90"));
const vw = Number(arg("vw", "390"));
const vh = Number(arg("vh", "682"));
const dsf = Number(arg("dsf", "2"));
const fps = 30;
const ease = {
  linear: (t) => t,
  inout: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  out: (t) => 1 - (1 - t) ** 2,
}[arg("ease", "inout")];
if (!out) throw new Error("--out is required");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const context = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dsf, isMobile: true, hasTouch: true, locale: "pt-PT" });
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
await page.waitForTimeout(1200);
const essential = page.getByRole("button", { name: /s[oó] o essencial/i });
// a tap, not a click: a mouse pointer left on the page puts whatever scrolls under it into its hover state
if (await essential.count()) await essential.first().tap();
await page.waitForTimeout(800);

const scrollTo = (y) => page.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y);
/** Every image that touches the viewport has finished loading. */
const imagesReady = () =>
  page.evaluate(() =>
    [...document.images].every((img) => {
      const r = img.getBoundingClientRect();
      // slides waiting off to the side of a gallery are not in view and may never load
      if (r.bottom < -200 || r.top > innerHeight + 200 || r.right < 0 || r.left > innerWidth || r.width === 0) return true;
      return img.complete && img.naturalWidth > 0;
    }),
  );
const waitImages = async (limit = 4000) => {
  const t0 = Date.now();
  while (!(await imagesReady())) {
    if (Date.now() - t0 > limit) return false;
    await page.waitForTimeout(60);
  }
  return true;
};

// a pass down the range, so deferred images are in before filming
const lo = Math.min(from, to);
const hi = Math.max(from, to);
for (let y = Math.max(0, lo - vh); y <= hi + vh; y += Math.round(vh / 3)) {
  await scrollTo(y);
  await page.waitForTimeout(160);
  await waitImages();
}
await page.waitForLoadState("networkidle").catch(() => {});
await scrollTo(from);
await page.waitForTimeout(1500);
await waitImages();
await page.evaluate(() => window.__clock.enable());
await page.waitForTimeout(200);

const half = 1000 / fps / 2;
const step = async () => {
  await page.evaluate((ms) => window.__clock.step(ms), half);
  await page.evaluate((ms) => window.__clock.step(ms), half);
};
for (let i = 0; i < 30; i++) await step();

let late = 0;
const started = Date.now();
for (let f = 0; f < frames; f++) {
  const t = frames > 1 ? f / (frames - 1) : 1;
  await scrollTo(Math.round((from + (to - from) * ease(t)) * dsf) / dsf);
  await step();
  if (!(await waitImages(3000))) late++;
  await page.screenshot({ path: `${out}/f${String(f).padStart(5, "0")}.jpg`, type: "jpeg", quality: 93 });
}
console.log(`/${path}: ${frames} frames, ${((Date.now() - started) / frames).toFixed(0)} ms per frame, ${late} frames with images still loading`);
await browser.close();
