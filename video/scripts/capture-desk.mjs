// Footage of IMACX Desk: the app's own UI folder served as a page, with every company, brand,
// campaign and person replaced by invented ones (scripts/demo/desk.mjs). The Desk does not
// scroll; it changes state. Each take is a run of states (a tab, a selected row, a typed
// letter), each held for a number of frames, so the film can play it at any speed.
// Output stays local (video/public/captures/desk/ is ignored).
// Usage: node scripts/capture-desk.mjs [base url, default http://127.0.0.1:8742/]
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { chromium } from "playwright";
import { localNames, routeThrough } from "./demo/route.mjs";

const base = process.argv[2] ?? "http://127.0.0.1:8742/";
const dest = "public/captures/desk";
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, locale: "pt-PT" });
await routeThrough(context, "scripts/demo/desk.mjs");
const page = await context.newPage();
page.on("pageerror", (err) => console.error("page error:", err.message));
await page.goto(new URL("IMACX%20Desk.html", base).href, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);

const settle = () => page.waitForTimeout(700);
let take = "";
let n = 0;
const begin = (name) => {
  take = name;
  n = 0;
  rmSync(`${dest}/${name}`, { recursive: true, force: true });
  mkdirSync(`${dest}/${name}`, { recursive: true });
};
/** Photograph the current state and hold it for `frames` frames of the take. */
const hold = async (frames) => {
  const file = (i) => `${dest}/${take}/f${String(i).padStart(5, "0")}.jpg`;
  await page.screenshot({ path: file(n), type: "jpeg", quality: 93 });
  for (let i = 1; i < frames; i++) copyFileSync(file(n), file(n + i));
  n += frames;
};
const still = async (name) => {
  mkdirSync(`${dest}/screens`, { recursive: true });
  await page.screenshot({ path: `${dest}/screens/${name}.jpg`, type: "jpeg", quality: 93 });
};
const tab = { enviado: 466, maquete: 727, producao: 987, todos: 1768 };
const clickTab = async (name) => {
  await page.mouse.click(tab[name], 134);
  await settle();
};

// 1. the job queue: every job, then by state
begin("queue");
await clickTab("todos");
await still("queue");
await hold(6);
for (const name of ["enviado", "maquete", "producao"]) {
  await clickTab(name);
  await hold(2);
}
console.log(`queue: ${n} frames`);

// 2. the quote builder: open a job and walk its lines
await clickTab("todos");
await page.mouse.click(1874, 275);
await page.waitForTimeout(1200);
begin("quote");
await still("quote");
await hold(1);
for (const y of [344, 398, 452]) {
  await page.mouse.click(300, y);
  await settle();
  await hold(1);
}
console.log(`quote: ${n} frames`);
await page.mouse.click(96, 82);
await settle();

// 3. companies and contacts
await page.mouse.click(28, 112);
await settle();
begin("contacts");
for (const name of ["ATLANTICA MEDIA", "POMAR BEBIDAS", "NORTE RETAIL", "FAROL GLOBAL"]) {
  await page.getByText(name, { exact: true }).first().click();
  await settle();
  if (n === 0) await still("contacts");
  await hold(1);
}
console.log(`contacts: ${n} frames`);

// stills for the contact sheet: the catalogue and the AI panel
await page.mouse.click(28, 156);
await settle();
await still("catalogue");
await page.mouse.click(28, 68);
await settle();
await clickTab("todos");
await page.mouse.click(28, 244);
await settle();
await still("ai");
await page.mouse.click(28, 244); // the same button closes the panel
await settle();
await page.mouse.click(28, 68);
await settle();

// 4. the command palette: open it and type
begin("palette");
await page.keyboard.press("Control+k");
await settle();
await hold(2);
for (const key of ["e", "x", "p"]) {
  await page.keyboard.type(key);
  await page.waitForTimeout(350);
  await hold(1);
}
await still("palette");
await page.keyboard.press("ArrowDown");
await page.waitForTimeout(300);
await hold(1);
console.log(`palette: ${n} frames`);

const real = localNames("desk-names.json").map(([name]) => name);
const left = await page.evaluate((names) => names.filter((name) => document.body.innerText.includes(name)), real);
if (left.length) throw new Error(`real names still on screen: ${left.join(", ")}`);
await browser.close();
