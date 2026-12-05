// Film the live Aresta store as pages, the whole width of each: the homepage from its hero down
// to the categories and how an order goes, then one product from its photograph and price
// down to the quantities and the price table answering. Two takes of JPEG frames, and a manifest
// that says where each state sits in its take and what the page itself printed there (quantity,
// unit price, line total), so the film shows nothing the page did not say. The catalogue page is
// read for its counts and not filmed.
//
// The page is filmed at 1338 x 700 CSS pixels at 1x: the film's wide plate, pixel for pixel.
// Scrolls are photographed one position per frame; a click is photographed once, after the page
// has settled, and the film holds it.
//
// What is touched on the live site: quantity buttons of one product page. Nothing is added to
// the cart, typed, or submitted. The visitor's cookie choice is set to the
// store's own "reject all" record first, so the notice does not cover the page and no statistics
// are sent.
//
// Usage: node scripts/capture-aresta-store.mjs <frames dir> <manifest.json>
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { chromium } from "playwright";

const [dest, manifestPath] = process.argv.slice(2);
if (!dest || !manifestPath) throw new Error("usage: capture-aresta-store.mjs <frames dir> <manifest.json>");

const BASE = "https://aresta-online.vercel.app";
const PRODUCT = "produto/abe-mo2105";
const VIEW = { width: 1338, height: 700 };
const SCALE = 1;
const QUANTITIES = [250, 500]; // clicked in this order; the page opens on the product's minimum

const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t) => 1 - (1 - t) ** 3;

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: SCALE, locale: "pt-PT" });
await context.addInitScript(() => {
  // the store's own record of "reject all" (src/lib/medicao/loja.ts in the store's repo)
  try {
    localStorage.setItem("aresta-cookies-v1", JSON.stringify({ estatistica: false, em: new Date().toISOString() }));
  } catch {}
});
const page = await context.newPage();

const open = async (path) => {
  await page.goto(`${BASE}/${path}`, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
};
const scrollTo = (y) => page.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y);
/** Walk a stretch once so its lazy images are loaded, then wait for them. */
const walk = async (from, to) => {
  for (let y = from; y <= to + VIEW.height; y += 260) {
    await scrollTo(y);
    await page.waitForTimeout(250);
  }
  await scrollTo(from);
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(800);
};
/** Page position that puts an element `gap` CSS pixels under the top of the window. */
const topOf = async (locator, gap) => Math.max(0, Math.round(await locator.first().evaluate((el, g) => el.getBoundingClientRect().top + window.scrollY - g, gap)));

const takes = {};
let take = "";
let n = 0;
const begin = (name) => {
  take = name;
  n = 0;
  rmSync(`${dest}/${name}`, { recursive: true, force: true });
  mkdirSync(`${dest}/${name}`, { recursive: true });
  takes[name] = { frames: 0, marks: {} };
};
const shoot = async () => {
  await page.screenshot({ path: `${dest}/${take}/f${String(n).padStart(5, "0")}.jpg`, type: "jpeg", quality: 95 });
  takes[take].frames = ++n;
};
/** One photograph of the page as it stands; returns its index in the take. */
const state = async (mark) => {
  takes[take].marks[mark] = n;
  await shoot();
};
/** `frames` photographs of a scroll from one position to another; the first is `from`, the last is `to`. */
const run = async (mark, from, to, frames, ease) => {
  takes[take].marks[mark] = n;
  for (let i = 0; i < frames; i++) {
    await scrollTo(Math.round(from + (to - from) * ease(i / (frames - 1))));
    await page.waitForTimeout(90);
    await shoot();
  }
};

// the catalogue: its counts
await open("catalogo");
const listed = await page.evaluate(() => {
  const figures = [...document.querySelectorAll("main *")].filter((el) => el.children.length === 0 && /^\d[\d\s  ]*$/.test(el.textContent.trim()));
  const read = (label) => {
    const el = figures.find((f) => f.parentElement?.textContent.includes(label));
    return el ? Number(el.textContent.replace(/\D/g, "")) : null;
  };
  return { products: read("produtos"), techniques: read("técnicas de impressão"), categories: new Set([...document.querySelectorAll('main a[href^="/catalogo/"]')].map((a) => a.getAttribute("href"))).size };
});
if (!listed.products) throw new Error("the catalogue page did not give a product count");
console.log(`catalogue: the page lists ${listed.products} products`);

// 1. the homepage: the hero, down to the categories, down to how an order goes
await open("");
const yCategories = await topOf(page.getByRole("heading", { name: "Escolha por categoria" }), 84);
const yHow = await topOf(page.getByRole("heading", { name: "Como funciona" }), 114);
await walk(0, yHow);
begin("home");
await state("hero");
await run("toCategories", 0, yCategories, 20, inOut);
await run("toHow", yCategories, yHow, 20, inOut);
console.log(`home: ${n} frames`);

// 2. one product: its page, down to the quantities, two of them chosen, the price table answering
await open(PRODUCT);
await walk(0, 2200);
const quantity = (q) => page.getByRole("button", { name: `${q} un.`, exact: true });
const readout = async () =>
  page.evaluate(() => {
    const text = document.querySelector("main").innerText.replace(/ | /g, " ");
    const m = text.match(/Resumo\s+Produto\s+([\d ,]+ €) \/ un\.\s+Impressão\s+([\d ,]+ €) \/ un\.\s+Total\s+([\d ,]+ €) sem IVA\s+(\d+) un\. · ([\d ,]+ €) \/ un\./);
    const chosen = document.querySelector('input[name="tecnica"]:checked')?.closest("label")?.innerText.trim().split("\n")[0] ?? null;
    return m ? { technique: chosen, quantity: Number(m[4]), product: m[1], print: m[2], unit: m[5], total: m[3] } : { technique: chosen };
  });
const states = {};
begin("product");
await state("top");
states.opened = await readout();
const yQuantity = await topOf(page.getByRole("heading", { name: "Indique a quantidade" }), 26);
await run("toQuantity", 0, yQuantity, 22, inOut);
for (const [i, q] of QUANTITIES.entries()) {
  await quantity(q).click();
  // the summary answers a moment after the click: wait until it says this quantity
  for (let tries = 0; tries < 40 && (await readout()).quantity !== q; tries++) await page.waitForTimeout(150);
  await page.waitForTimeout(300);
  await state(`quantity${i + 1}`);
  states[`quantity${i + 1}`] = await readout();
  if (states[`quantity${i + 1}`].quantity !== q) throw new Error(`the summary did not answer for ${q} units`);
}
console.log(`product: ${n} frames`, states);
await browser.close();

const manifest = {
  read: new Date().toISOString().slice(0, 10),
  site: BASE,
  pages: ["", PRODUCT],
  size: [VIEW.width * SCALE, VIEW.height * SCALE],
  listed,
  takes,
  states,
};
mkdirSync(dirname(manifestPath), { recursive: true });
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`manifest: ${manifestPath}`);
