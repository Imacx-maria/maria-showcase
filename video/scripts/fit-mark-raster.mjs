// Rasterise the CR7 mark at 6 px per unit (viewBox 323.72 x 190.51), on white, for
// scripts/fit-mark.py. Run from video/: node scripts/fit-mark-raster.mjs
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
const svg = readFileSync("../assets/logo/cr7-mark-black-gold.svg", "utf8");
const S = 6;
mkdirSync("work/jet", { recursive: true });
const w = Math.round(323.72 * S), h = Math.round(190.51 * S);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: w, height: h } });
await page.setContent(`<body style="margin:0;background:#fff">${svg.replace("<svg ", `<svg width="${w}" height="${h}" style="display:block" `)}</body>`);
await page.screenshot({ path: "work/jet/mark-raster.png" });
await browser.close();
console.log(w, h);
