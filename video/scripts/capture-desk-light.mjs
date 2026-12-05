// Footage of IMACX Desk in its light theme, for the film's chapter (src/clips/DeskFilm.tsx).
// The app's own UI folder is served as a page; every company, brand, campaign and person is
// replaced by an invented one before the page runs (scripts/demo/desk.mjs), and so are the
// carriers of the quote's delivery panel (below). The Desk does not scroll; it changes state.
//
// Two kinds of picture, each photographed at the size it is shown, so no pixel is resampled:
//   wide   the top of the app, its content exactly as wide as the film's twelve columns
//   card   the command palette alone, as wide as the twelve columns, after each typed letter
// One frame per state; the film holds each for as long as it needs.
// Output stays local (video/public/captures/desk-light/ is ignored).
// Usage: node scripts/capture-desk-light.mjs [base url, default http://127.0.0.1:8781/]
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import deskDemo from "./demo/desk.mjs";
import { localNames } from "./demo/route.mjs";

const base = process.argv[2] ?? "http://127.0.0.1:8781/";
const dest = "public/captures/desk-light";
const GRID = 1792; // twelve columns and their gutters (src/swiss/system.tsx)
const WIDE_TOP = 720; // CSS px of the app, from its top, kept in a wide picture
const VIEW = { width: 1920, height: 1080 };

/** The three commands of the film: the letters typed into the palette, and the take each one opens. */
const COMMANDS = [
  { word: "con", opens: "contacts" },
  { word: "cat", opens: "catalogue" },
  { word: "kit", opens: "quote" },
];

// The delivery panel of the quote lists carriers by name; the film shows invented ones.
const CARRIERS = ["Rota Azul", "Via Lume", "Eixo Norte", "Carga Clara"];
const demo = (url, body) => {
  body = deskDemo(url, body);
  if (!/desk-data\.js/.test(url)) return body;
  return body
    .replace(/transportadoras: \[[^\]]*\]/, `transportadoras: ['—', 'Próprio', ${CARRIERS.map((c) => `'${c}'`).join(", ")}]`)
    .replace(/transp: '(?!—|Próprio)[^']*'/g, `transp: '${CARRIERS[0]}'`);
};

const real = localNames("desk-names.json").map(([name]) => name);
const browser = await chromium.launch();

/** A page of the Desk in the light theme, at a given device scale. */
const open = async (deviceScaleFactor) => {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor, locale: "pt-PT" });
  // the app keeps its theme in localStorage and writes it to <html data-theme> (ui/assets/desk-shell.jsx)
  await context.addInitScript(() => localStorage.setItem("imacx-theme", "light"));
  await context.route(/\.(js|jsx)(\?.*)?$/, async (route) => {
    // a small local server can refuse a burst of parallel requests; ask again
    let response;
    for (let attempt = 0; ; attempt++) {
      try {
        response = await route.fetch();
        break;
      } catch (err) {
        if (attempt === 5) throw err;
        await new Promise((done) => setTimeout(done, 150 * (attempt + 1)));
      }
    }
    await route.fulfill({ response, body: demo(route.request().url(), await response.text()) });
  });
  const page = await context.newPage();
  page.on("pageerror", (err) => console.error("page error:", err.message));
  await page.goto(new URL("IMACX%20Desk.html", base).href, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const theme = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  if (theme !== "light") throw new Error(`the Desk is in the ${theme} theme, not light`);
  return page;
};

/** Fail if a real company name is on the page as it is being photographed. */
const checkNames = async (page, where) => {
  const left = await page.evaluate((names) => names.filter((name) => document.body.innerText.includes(name)).length, real);
  if (left) throw new Error(`${left} real name(s) still on screen at "${where}"`);
};

const frames = {};
const file = (take, i) => `${dest}/${take}/f${String(i).padStart(5, "0")}.jpg`;
const begin = (take) => {
  rmSync(`${dest}/${take}`, { recursive: true, force: true });
  mkdirSync(`${dest}/${take}`, { recursive: true });
  frames[take] = 0;
};
/** Photograph a rectangle of the page (CSS px), snapped to whole device pixels. */
const shoot = async (page, take, scale, rect) => {
  const snap = (v, round = Math.round) => round(v * scale - 0.001) / scale;
  // the height is rounded up, so a border on the last row of pixels is kept
  const clip = { x: snap(rect.x), y: snap(rect.y), width: snap(rect.width), height: snap(rect.height, Math.ceil) };
  await checkNames(page, `${take} ${frames[take]}`);
  await page.screenshot({ path: file(take, frames[take]++), type: "jpeg", quality: 95, clip });
};
const settle = (page, ms = 700) => page.waitForTimeout(ms);

/** Run the film's sequence on a page; `on` is told about every state as it is reached. */
const play = async (page, on) => {
  // the queue, every job
  await page.getByText(/^TODOS/i).first().click();
  await settle(page);
  await on.screen?.("queue");
  for (const { word, opens } of COMMANDS) {
    await page.keyboard.press("Control+k");
    await settle(page, 500);
    for (let i = 0; i < word.length; i++) {
      await page.keyboard.type(word[i]);
      await settle(page, 350);
      await on.letter?.(word, i);
    }
    await page.keyboard.press("Enter");
    await settle(page, 1300);
    await on.screen?.(opens);
  }
  // the quote: walk its lines
  for (const y of [344, 398, 452]) {
    await page.mouse.click(300, y);
    await settle(page);
    await on.screen?.("quote");
  }
};

// ---- measure the app: where its content starts and ends, and how wide the palette is
const probe = await open(1);
const content = await probe.evaluate(() => {
  const tab = [...document.querySelectorAll("button, [role=tab], div")].find((el) => /^OR.AMENTO\s*\(\d+\)$/i.test(el.textContent.trim()) && el.children.length <= 2);
  const row = tab.parentElement.getBoundingClientRect();
  return { left: row.left, right: row.right };
});
await probe.keyboard.press("Control+k");
await settle(probe, 500);
const card = await probe.evaluate(() => document.querySelector(".desk-pal .card").getBoundingClientRect().width);
await probe.context().close();
const wideScale = GRID / (content.right - content.left);
const cardScale = GRID / card;
console.log(`content ${content.left} to ${content.right}, palette ${card} wide: wide at ${wideScale.toFixed(4)}, card at ${cardScale.toFixed(4)}`);

// ---- wide pictures
const taken = new Set();
const wide = await open(wideScale);
await play(wide, {
  screen: async (take) => {
    if (!taken.has(take)) begin(take);
    taken.add(take);
    await shoot(wide, take, wideScale, { x: 0, y: 0, width: VIEW.width, height: WIDE_TOP });
  },
});
await wide.context().close();

// ---- the palette, letter by letter
const close = await open(cardScale);
await play(close, {
  letter: async (word, i) => {
    if (i === 0) begin(word);
    const rect = await close.evaluate(() => {
      const r = document.querySelector(".desk-pal .card").getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    });
    await shoot(close, word, cardScale, rect);
  },
});
await close.context().close();
await browser.close();

// what the film needs to place the pictures: the wide picture's content starts `inset` px from its left edge
const manifest = { wideScale, cardScale, inset: Math.round(content.left * wideScale), frames };
writeFileSync(`${dest}/takes.json`, JSON.stringify(manifest, null, 2));
console.log(JSON.stringify(manifest));
