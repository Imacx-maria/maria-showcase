// Film SnapShift being played, frame by frame, on a virtual clock.
//
// SnapShift is a WebGL game: its loop runs on requestAnimationFrame and performance.now, with a
// fixed 60 Hz simulation step inside. Here the page's clock is replaced once the title screen is
// up, then advanced exactly 1/fps per frame; between frames real key events are sent, so the
// game is played by its own keyboard controls, and each frame is screenshotted after it is drawn.
// The same plan gives the same footage every time.
//
// The game is opened with its own `?debug` switch, which only exposes a read-only state object
// (README: "inspection state ... for test harnesses, not a player control"); the script reads
// the courier's position and speed from it per frame and writes them next to the frames. It
// never writes to that object.
//
// Usage:
//   node scripts/capture-snapshift-film.mjs --base http://127.0.0.1:8790/ --plan <plan.json> --out <dir>
//        [--state <file.json>] [--every 1] [--fps 30]
// Plan: { "world": "commit" | "harbour", "lead": <frames played before filming>, "frames": <frames filmed>,
//         "keys": [[frame, "down" | "up" | "press", "KeyW"], ...] }   frame counts from the start of play
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const base = arg("base", "http://127.0.0.1:8790/");
const out = arg("out");
const plan = JSON.parse(readFileSync(arg("plan"), "utf8"));
const fps = Number(arg("fps", "30"));
const every = Number(arg("every", "1"));
const stateFile = arg("state");
if (!out) throw new Error("--out is required");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, locale: "en-US" });
const page = await context.newPage();
page.on("pageerror", (err) => console.error("page error:", err.message));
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

const url = new URL(plan.world === "harbour" ? "?world=harbour&debug" : "?debug", base).href;
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForSelector("#play-button", { timeout: 60000 });
await page.waitForTimeout(1500); // the title screen, on the real clock, so every model and texture is in
await page.evaluate(() => window.__clock.enable());
await page.waitForTimeout(250); // the frame queued before the switch arrives once, then re-queues on ours
await page.click("#play-button");
await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());

const handle = plan.world === "harbour" ? "__snapshift" : "__commitGame";
const read = () =>
  page.evaluate((h) => {
    const g = window[h].game;
    const s = window[h].state;
    // where the courier is on screen: its feet and its head through the game's own camera
    const cam = g.view.camera;
    const v = cam.matrixWorldInverse.elements;
    const p = cam.projectionMatrix.elements;
    const project = (x, y, z) => {
      const ex = v[0] * x + v[4] * y + v[8] * z + v[12];
      const ey = v[1] * x + v[5] * y + v[9] * z + v[13];
      const ez = v[2] * x + v[6] * y + v[10] * z + v[14];
      const ew = v[3] * x + v[7] * y + v[11] * z + v[15];
      const cx = p[0] * ex + p[4] * ey + p[8] * ez + p[12] * ew;
      const cy = p[1] * ex + p[5] * ey + p[9] * ez + p[13] * ew;
      const cw = p[3] * ex + p[7] * ey + p[11] * ez + p[15] * ew;
      return [Math.round(((cx / cw + 1) / 2) * innerWidth * 10) / 10, Math.round(((1 - cy / cw) / 2) * innerHeight * 10) / 10];
    };
    const r = (n) => Math.round(n * 1000) / 1000;
    const files = s.files ?? [];
    return {
      mode: s.mode, step: s.step ?? s.phase, seconds: r(s.seconds), health: s.health, state: s.playerState,
      x: r(s.player.x), y: r(s.player.y), z: r(s.player.z), vx: r(s.velocity.x), vy: r(s.velocity.y), vz: r(s.velocity.z),
      feet: project(s.player.x, s.player.y, s.player.z), head: project(s.player.x, s.player.y + 1.35, s.player.z),
      unstaged: files.filter((f) => f.unstaged).length, staged: files.filter((f) => f.staged).length,
      commit: s.commit ?? s.commits?.at?.(-1)?.id,
    };
  }, handle);

// The game simulates in 1/60 s steps out of an accumulator. A first step of a frame and a
// quarter leaves the accumulator a quarter step in hand, so every later frame of 1/fps runs
// exactly two steps and never one or three.
await page.evaluate((ms) => window.__clock.step(ms), 1000 / 60 / 4);
const frameMs = 1000 / fps;
const keys = plan.keys ?? [];
const total = (plan.lead ?? 0) + plan.frames;
const states = [];
const started = Date.now();
let shot = 0;
for (let f = 0; f < total; f++) {
  for (const [at, action, key] of keys) {
    if (at !== f) continue;
    if (action === "down") await page.keyboard.down(key);
    else if (action === "up") await page.keyboard.up(key);
    else await page.keyboard.press(key);
  }
  await page.evaluate((ms) => window.__clock.step(ms), frameMs);
  const filmed = f - (plan.lead ?? 0);
  const state = await read();
  if (filmed >= 0) {
    states.push(state);
    if (filmed % every === 0) await page.screenshot({ path: `${out}/f${String(shot++).padStart(5, "0")}.jpg`, type: "jpeg", quality: 93 });
  } else if (arg("trace")) states.push({ lead: f, ...state });
}
if (stateFile) writeFileSync(stateFile, JSON.stringify(states));
console.log(`frames ${shot} (of ${plan.frames} filmed, every ${every}) at ${fps} fps, ${((Date.now() - started) / Math.max(1, total)).toFixed(0)} ms per frame; last state ${JSON.stringify(states.at(-1))}`);
await browser.close();
