// Film the live Aresta store the way a customer uses it: the catalogue, one category, one product,
// a print technique, a quantity, and the price table answering. Three takes of JPEG frames, and a
// manifest that says where each state sits in its take and what the page itself printed there
// (technique, quantity, unit price, line total), so the film shows nothing the page did not say.
//
// The page is filmed at 1280 x 520 CSS pixels at 1.5x, which is 1920 x 780: the plate's size in
// the film, pixel for pixel. Scrolls are photographed one position per frame; a click is
// photographed once, after the page has settled, and the film holds it.
//
// What is touched on the live site: radio buttons and quantity buttons of one product page.
// Nothing is added to the cart, typed, or submitted. The visitor's cookie choice is set to the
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
const CATEGORY = "catalogo/canecas-frascos-e-termos";
const PRODUCT = "produto/abe-mo2105";
const VIEW = { width: 1280, height: 520 };
const SCALE = 1.5;
const TECHNIQUES = ["Tampografia", "Serigrafia circular"]; // clicked in this order; the page opens on its own default
const QUANTITIES = [100, 250, 500];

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

// 1. the catalogue: its title and counts, then down its list of categories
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
await walk(0, 320);
begin("catalogue");
await run("scroll", 0, 170, 24, inOut); // short enough that the page's own product count stays in the window
console.log(`catalogue: ${n} frames; the page lists ${listed.products} products`);

// 2. one category: the shelf of product cards, from the photographs down to the names and prices
await open(CATEGORY);
await walk(0, 1300);
begin("shelf");
await run("scroll", 400, 740, 36, out);
console.log(`shelf: ${n} frames`);

// 3. one product: its page, a technique, a quantity, the price table
await open(PRODUCT);
await walk(0, 2200);
const technique = (name) => page.locator('label:has(input[name="tecnica"])').filter({ has: page.getByText(name, { exact: true }) });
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
const yPrint = await topOf(page.getByRole("heading", { name: "Escolha a personalização" }), 26);
await run("toPrint", 0, yPrint, 11, inOut);
states.opened = await readout();
for (const [i, name] of TECHNIQUES.entries()) {
  await technique(name).click();
  await page.waitForTimeout(700);
  await state(`print${i + 1}`);
  states[`print${i + 1}`] = await readout();
}
const yQuantity = await topOf(page.getByRole("heading", { name: "Indique a quantidade" }), 26);
await run("toQuantity", yPrint, yQuantity, 10, inOut);
for (const [i, q] of QUANTITIES.entries()) {
  await quantity(q).click();
  await page.waitForTimeout(700);
  await state(`quantity${i + 1}`);
  states[`quantity${i + 1}`] = await readout();
}
const yTable = await topOf(page.getByText("Preço por quantidade, sem IVA", { exact: true }), 12); // the quantity buttons just out of the window
await run("toTable", yQuantity, yTable, 18, inOut);
console.log(`product: ${n} frames`, states);
await browser.close();

const manifest = {
  read: new Date().toISOString().slice(0, 10),
  site: BASE,
  pages: ["catalogo", CATEGORY, PRODUCT],
  size: [VIEW.width * SCALE, VIEW.height * SCALE],
  listed,
  takes,
  states,
};
mkdirSync(dirname(manifestPath), { recursive: true });
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`manifest: ${manifestPath}`);
