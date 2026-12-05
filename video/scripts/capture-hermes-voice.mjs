// Hermes messenger, live voice: the design prototype's own session, photographed tick by tick.
//
// The built app shows a live voice session only against a realtime key and a reachable host, so
// this one step of the film comes from the app's design prototype: a Claude Design project,
// exported as "Hermes Messenger.dc.html" with its support files. The export is private and is
// not in this repository; this script is given its path. The prototype plays a scripted session
// on a timer: status connecting, listening, thinking, speaking; a 20-cell meter; a transcript
// that fills. This script opens the prototype, opens the first bot's conversation and its live
// voice sheet, holds the prototype's timer and steps it by hand, one photograph of the phone a
// tick, at the size the film's other screens are kept at (scripts/capture-hermes-flow.py).
//
// Frames go to public/captures/hermes/voice/ (ignored by git); the status and the meter's level
// on each tick go to src/clips/hermes/voice.json.
// Usage: node scripts/capture-hermes-voice.mjs <path to Hermes Messenger.dc.html> <out dir> <manifest.json>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import { chromium } from "playwright";

const [file, out, manifestPath] = process.argv.slice(2);
if (!file || !out || !manifestPath) throw new Error("usage: capture-hermes-voice.mjs <prototype .dc.html> <out dir> <manifest.json>");
const PHONE = 390; // the prototype's phone, in CSS pixels
const WIDTH = 888; // the width the film's screens are kept at, twice what it shows
const TICK = 130; // the prototype's timer, in milliseconds
const TICKS = 88; // one whole session: on the next tick the prototype starts over
const STATES = ["connecting", "listening", "thinking", "speaking"];
mkdirSync(out, { recursive: true });

// the prototype reads its own file again to build itself, which a browser refuses on file://,
// so its folder is served to this machine only, for as long as the capture runs
const root = resolve(dirname(file));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
const server = createServer((request, response) => {
  const path = resolve(join(root, decodeURIComponent(new URL(request.url, "http://localhost").pathname)));
  try {
    if (!path.startsWith(root + sep)) throw new Error("outside the prototype's folder");
    const body = readFileSync(path);
    response.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: WIDTH / PHONE });
  // the prototype's timers are held: a tick happens when this script asks for one
  await page.addInitScript(() => {
    window.__timers = [];
    window.setInterval = (fn, ms) => window.__timers.push({ fn, ms });
    window.clearInterval = (id) => {
      if (window.__timers[id - 1]) window.__timers[id - 1].fn = null;
    };
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/${encodeURIComponent(basename(file))}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const phone = page.locator('[data-screen-label="phone"]');
  await phone.waitFor();
  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

  await phone.getByText("rune", { exact: true }).first().click();
  await settle();
  await phone.locator('button[title="live voice"]').click();
  await settle();

  const ticks = [];
  for (let tick = 0; tick < TICKS; tick += 1) {
    if (tick > 0) await page.evaluate((ms) => window.__timers.filter((timer) => timer.fn && timer.ms === ms).forEach((timer) => timer.fn()), TICK);
    await settle();
    const shot = `voice-${String(tick).padStart(3, "0")}`;
    await phone.screenshot({ path: `${out}/${shot}.jpg`, type: "jpeg", quality: 96 });
    let status = "";
    for (const state of STATES) if (await phone.getByText(state, { exact: true }).count()) status = state;
    const level = (await phone.innerText()).match(/measured input · (\d+)\/20/);
    if (!status || !level) throw new Error(`tick ${tick}: the voice sheet does not show its status and its level`);
    ticks.push({ shot, status, level: Number(level[1]) });
  }
  const box = await phone.boundingBox();
  const marks = Object.fromEntries(STATES.map((state) => [state, ticks.findIndex((tick) => tick.status === state)]));
  const manifest = { read: new Date().toISOString().slice(0, 10), source: "the design prototype's scripted session", tick_ms: TICK, size: [Math.round((box.width * WIDTH) / PHONE), Math.round((box.height * WIDTH) / PHONE)], marks, ticks };
  mkdirSync(dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`voice: ${ticks.length} ticks`, marks);
} finally {
  await browser.close();
  server.close();
}
