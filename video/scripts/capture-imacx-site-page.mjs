// Film the IMACX page from the printed car to the production matrix: one take, 30 fps, on a
// virtual clock, with the scroll and the drag written below as a score.
//
// The take starts on the picture the car take ends on (the same moment of the car's scrubbed
// timeline, passed as --match), so the clip can cut from one to the other inside a move. Then:
// the car is dragged round and back (the site's own drag-to-rotate, real pointer events), the
// scroll runs through the site's exit (the card lifts away, the sentence rises line by line),
// rests on the sentence, and runs on past the process slab and the portfolio to the production
// matrix. Positions are written against landmarks read from the page (the car's timeline, a
// section's top), not as pixels, so the score survives a change of layout.
//
// The clock: requestAnimationFrame, performance.now and Date.now are replaced and stepped 1/fps
// per frame (GSAP, Lenis, WebGL and the count-ups follow). CSS transitions and animations are
// paused as they appear and stepped by the same amount, so the reveals keep their real length.
//
// Usage:
//   node scripts/capture-imacx-site-page.mjs --url <url> --out <frames dir> --data <json> --match <seconds>
//        [--width 1366] [--height 671] [--scale 1.45] [--probe <dir>]
// The window is as wide as a small laptop's and shaped like the plate; the scale is what the clip's
// widest showing of a frame needs (its first, laid over the car take's last).
// --probe writes a still at every key of the score instead of filming (to choose positions).
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const url = arg("url");
const out = arg("out");
const dataPath = arg("data");
const match = Number(arg("match"));
const width = Number(arg("width", "1366"));
const height = Number(arg("height", "671"));
const scale = Number(arg("scale", "1.45"));
const probe = arg("probe");
if (!url || !(probe || (out && dataPath)) || !Number.isFinite(match)) throw new Error("--url, --match and either --probe or --out and --data are required");
const FPS = 30;

// ---- the score, in frames of the take
// [frame, where, easing into this key]; where: { car: seconds of the car's timeline } or { top: selector, dy }
// The clip starts this take on its beat 7, so frames 18, 36, 54... of the take are beats of the film.
const KEYS = [
  [0, { car: match }],
  [20, { car: 10 }, "out"], // into the stretch where the site lets the car be turned
  [36, { car: 10 }],
  [48, { car: 13.2 }, "in"], // the rest of that stretch
  [72, { car: 17.1 }, "linear"], // the exit: the card lifts away and the sentence rises line by line
  [82, { car: 17.1 }],
  [108, { top: "#portefolio", dy: -50 }, "inout"], // the sentence flies into the process slab; the portfolio
  [114, { top: "#portefolio", dy: -50 }],
  [144, { top: "#atividade", dy: 2 }, "inout"], // the production matrix
];
const FRAMES = 177;
// the drag: there and back, as a hand would; the car follows the pointer (0.0075 rad per pixel)
const DRAG = { from: 8, to: 44, radians: 1.7 };
const yawAt = (k) => DRAG.radians * Math.sin((Math.PI * (k - DRAG.from)) / (DRAG.to - DRAG.from)) ** 2;
const EASE = { linear: (t) => t, in: (t) => t ** 3, out: (t) => 1 - (1 - t) ** 3, inout: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2) };

const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: "en-US" });
const page = await context.newPage();
await page.addInitScript(() => {
  const real = { raf: window.requestAnimationFrame.bind(window), now: performance.now.bind(performance), date: Date.now };
  let on = false, now = 0, epoch = 0, seq = 0;
  const queue = new Map();
  const held = new WeakSet();
  window.__clock = {
    enable() { now = real.now(); epoch = real.date() - now; on = true; },
    step(ms) {
      now += ms;
      const run = [...queue.values()];
      queue.clear();
      for (const cb of run) { try { cb(now); } catch (err) { console.error(err); } }
      // CSS transitions and animations: hold each one as it appears and move it by the same step
      for (const a of document.getAnimations()) {
        if (!held.has(a)) { held.add(a); a.pause(); }
        a.currentTime = Number(a.currentTime ?? 0) + ms;
      }
    },
  };
  performance.now = () => (on ? now : real.now());
  Date.now = () => (on ? Math.round(epoch + now) : real.date());
  window.requestAnimationFrame = (cb) => { if (!on) return real.raf(cb); queue.set(++seq, cb); return 1e9 + seq; };
  const cancel = window.cancelAnimationFrame.bind(window);
  window.cancelAnimationFrame = (id) => (id > 1e9 ? queue.delete(id - 1e9) : cancel(id));
});
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const skip = page.getByRole("button", { name: /skip|saltar/i });
if (await skip.count()) await skip.first().click().catch(() => {});
await page.waitForTimeout(2500);

const scrollTo = (y) => page.evaluate((v) => window.__imxLenis.scrollTo(v, { immediate: true, force: true }), y);
const read = () =>
  page.evaluate(() => {
    const ix = document.querySelector("#impossivel");
    const st = ScrollTrigger.getAll().find((s) => s.trigger === ix && s.animation && s.animation.getChildren);
    return {
      car: { start: st.start, end: st.end, seconds: st.animation.duration(), time: st.animation.time() },
      height: document.documentElement.scrollHeight,
      sections: [...document.querySelectorAll("main > section")].map((s) => ({ id: s.id, top: Math.round(s.getBoundingClientRect().top + window.scrollY) })),
      turning: document.querySelector(".ix-gl2").classList.contains("is-play"),
    };
  });
const land = await read();
const tops = Object.fromEntries(land.sections.map((s) => [s.id, s.top]));
const where = (w) => {
  if ("car" in w) return land.car.start + (w.car / land.car.seconds) * (land.car.end - land.car.start);
  const top = tops[w.top.slice(1)];
  if (top === undefined) throw new Error(`no section ${w.top}`);
  return top + (w.dy ?? 0);
};
const keys = KEYS.map(([frame, w, ease = "linear"]) => {
  if (!EASE[ease]) throw new Error(`no easing ${ease}`);
  return { frame, y: Math.round(where(w)), ease: EASE[ease] };
});
const scrollAt = (k) => {
  const i = keys.findLastIndex((key) => key.frame <= k);
  const a = keys[i], b = keys[i + 1];
  return b ? a.y + (b.y - a.y) * b.ease((k - a.frame) / (b.frame - a.frame)) : a.y;
};
console.log(`page ${land.height} px; car ${land.car.start} to ${land.car.end}; keys ${keys.map((key) => `${key.frame}:${key.y}`).join(" ")}`);

// load what the route needs on the real clock: the printed car (three.js arrives with its section)
// and the lazy pictures; the reveals reset when their blocks leave the screen, so they play again
await scrollTo(keys[2].y);
await page.waitForTimeout(8000);
for (let y = keys[2].y; y <= keys.at(-1).y + height; y += Math.round(height * 0.8)) {
  await scrollTo(y);
  await page.waitForTimeout(500);
}

if (probe) {
  mkdirSync(probe, { recursive: true });
  const stops = [...keys.map((key) => key.y)];
  for (let y = keys[3].y; y < keys.at(-1).y; y += 180) stops.push(y);
  for (const y of [...new Set(stops)].sort((a, b) => a - b)) {
    await scrollTo(y);
    await page.waitForTimeout(1400);
    await page.screenshot({ path: `${probe}/y${String(y).padStart(5, "0")}.jpg`, type: "jpeg", quality: 75 });
  }
  await browser.close();
  process.exit(0);
}

mkdirSync(out, { recursive: true });
await scrollTo(keys[0].y);
await page.waitForTimeout(1500);
await page.mouse.move(2, Math.round(height / 2));
await page.evaluate(() => window.__clock.enable());
// the frames queued before the switch arrive on the real clock once, then re-queue on ours
await page.waitForTimeout(200);
// two half-steps per frame: the first lets scroll-driven work react, the second draws it
const half = 1000 / FPS / 2;
const step = async () => {
  await page.evaluate((ms) => window.__clock.step(ms), half);
  await page.evaluate((ms) => window.__clock.step(ms), half);
};
for (let i = 0; i < 2 * FPS; i++) await step();

const cx = Math.round(width / 2), cy = Math.round(height / 2);
const rows = [];
const started = Date.now();
for (let k = 0; k < FRAMES; k++) {
  await scrollTo(Math.round(scrollAt(k)));
  if (k === DRAG.from) {
    if (!(await read()).turning) throw new Error("the car is not yet the site's to turn at the frame the drag starts");
    await page.mouse.move(cx, cy);
    await page.mouse.down();
  } else if (k > DRAG.from && k <= DRAG.to) {
    await page.mouse.move(cx + yawAt(k) / 0.0075, cy);
  } else if (k === DRAG.to + 1) {
    // a last move of no distance leaves the car without spin, then the hand lets go and leaves the page
    await page.mouse.move(cx + yawAt(DRAG.to) / 0.0075, cy);
    await page.mouse.up();
    await page.mouse.move(2, cy);
  }
  await step();
  const r = await read();
  rows.push({ y: Math.round(scrollAt(k)), time: Number(r.car.time.toFixed(3)) });
  await page.screenshot({ path: `${out}/f${String(k).padStart(5, "0")}.jpg`, type: "jpeg", quality: 92 });
}
writeFileSync(
  dataPath,
  JSON.stringify(
    {
      source: "generated by scripts/capture-imacx-site-page.mjs; do not edit",
      url,
      read: new Date().toISOString().slice(0, 10),
      viewport: { width, height },
      frames: FRAMES,
      pageHeight: land.height,
      sections: land.sections,
      car: { start: land.car.start, end: land.car.end, seconds: land.car.seconds },
      matchTime: match,
      firstTime: rows[0].time,
      scroll: rows.map((r) => r.y),
    },
    null,
    1,
  ),
);
console.log(`frames ${FRAMES}, ${((Date.now() - started) / FRAMES).toFixed(0)} ms per frame; first frame at ${rows[0].time} s of the car's timeline (asked ${match})`);
await browser.close();
