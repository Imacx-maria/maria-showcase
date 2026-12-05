#!/usr/bin/env node
// Measure a public site the way a developer would check it: Lighthouse in the lab, and the
// on-page SEO read from the HTML the server sends.
//
//   node scripts/measure-site.mjs <origin> <out-dir> [--data <file.json>] [--runs 3] <path> [<path> ...]
//   node scripts/measure-site.mjs https://girly-things.com work/girly-things-tech/girly-things \
//        --data src/data/girly-things-measured.json / /loja/ /produto/agenda-blooming-yellow/
//
// Lighthouse: `npx lighthouse`, pinned below, with the Chromium that Playwright installed in this
// package; simulated throttling (Lighthouse's default), mobile and desktop, <runs> runs of every
// page. The value reported is the one of the median run (the run whose Performance score is the
// middle one; ties broken by LCP), and every run's value is kept beside it. If the Performance
// scores of a page disagree by more than SPREAD points, two more runs are made and the median is
// taken of five; the output says so (`extended`).
// SEO: every URL of sitemap.xml is opened with JavaScript off, so what is read is the server's
// HTML: title, description, canonical, Open Graph, JSON-LD types, h1, lang, image alt.
//
// Raw output: <out-dir>/lighthouse/<page>-<form>-<n>.json (full reports), <out-dir>/seo.json,
// <out-dir>/measured.json (the summary; --data writes a second copy where the film reads it).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { chromium } from "playwright";

const LIGHTHOUSE = "13.7.0";
const SPREAD = 5;
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];
const METRICS = {
  lcp: "largest-contentful-paint",
  cls: "cumulative-layout-shift",
  tbt: "total-blocking-time",
  fcp: "first-contentful-paint",
  si: "speed-index",
};

const args = process.argv.slice(2);
const take = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const dataFile = take("--data", null);
const baseRuns = Number(take("--runs", 3));
const seoOnly = args.includes("--seo-only") && args.splice(args.indexOf("--seo-only"), 1);
const [originArg, outArg, ...paths] = args;
if (!originArg || !outArg || paths.length === 0) {
  console.error("usage: measure-site.mjs <origin> <out-dir> [--data <file.json>] [--runs 3] [--seo-only] <path> [<path> ...]");
  process.exit(2);
}
const origin = originArg.replace(/\/$/, "");
const out = resolve(outArg);
mkdirSync(join(out, "lighthouse"), { recursive: true });
const slug = (path) => (path === "/" ? "home" : path.replace(/^\/|\/$/g, "").replace(/[^a-z0-9]+/gi, "-"));
const round = (n, digits = 0) => Number(n.toFixed(digits));

// ------------------------------------------------------------------ Lighthouse
const chrome = chromium.executablePath();

/** One Lighthouse run; the full report is kept on disk and the values the film may use are returned. */
function lighthouse(path, form, n) {
  const file = join(out, "lighthouse", `${slug(path)}-${form}-${n}.json`);
  if (!existsSync(file)) {
    const cmd = [
      `npx --yes lighthouse@${LIGHTHOUSE}`,
      `"${origin}${path}"`,
      "--output=json",
      `--output-path="${file}"`,
      `--only-categories=${CATEGORIES.join(",")}`,
      form === "desktop" ? "--preset=desktop" : "",
      '--chrome-flags="--headless=new --no-first-run --disable-extensions"',
      "--quiet",
    ].join(" ");
    // On Windows the launcher can fail to delete its temporary profile after the report is
    // written, and exits non-zero; the report on disk is what counts.
    const run = spawnSync(cmd, { shell: true, stdio: ["ignore", "ignore", "pipe"], env: { ...process.env, CHROME_PATH: chrome } });
    if (!existsSync(file)) throw new Error(`lighthouse wrote no report for ${path} (${form}, run ${n}): ${String(run.stderr).slice(-600)}`);
  }
  const lhr = JSON.parse(readFileSync(file, "utf8"));
  if (lhr.runtimeError) throw new Error(`lighthouse runtime error on ${path}: ${lhr.runtimeError.message}`);
  const value = {
    scores: Object.fromEntries(CATEGORIES.map((c) => [c, Math.round(lhr.categories[c].score * 100)])),
    metrics: Object.fromEntries(Object.entries(METRICS).map(([k, id]) => [k, round(lhr.audits[id].numericValue, k === "cls" ? 4 : 0)])),
    bytes: Math.round(lhr.audits["total-byte-weight"].numericValue),
    requests: lhr.audits["network-requests"].details.items.length,
    benchmarkIndex: lhr.environment.benchmarkIndex,
  };
  // the value at which Lighthouse stops scoring a metric as good (score 0.9), for this form factor
  const good = Object.fromEntries(Object.entries(METRICS).map(([k, id]) => [k, lhr.audits[id].scoringOptions.p10]));
  const failed = Object.fromEntries(
    CATEGORIES.map((c) => [
      c,
      lhr.categories[c].auditRefs
        .filter((ref) => ref.weight > 0 && lhr.audits[ref.id].score !== null && lhr.audits[ref.id].score < 0.9 && c !== "performance")
        .map((ref) => ref.id),
    ]),
  );
  return { value, failed, good, meta: { lighthouse: lhr.lighthouseVersion, chrome: /Chrome\/([\d.]+)/.exec(lhr.environment.hostUserAgent)?.[1], throttling: lhr.configSettings.throttlingMethod, settings: lhr.configSettings.throttling, fetched: lhr.fetchTime } };
}

/** All the runs of one page in one form factor, and the median run among them. */
function measure(path, form) {
  const runs = [];
  const add = (n) => {
    const run = lighthouse(path, form, n);
    runs.push(run);
    console.log(`  ${form} run ${n}: ${CATEGORIES.map((c) => run.value.scores[c]).join(" / ")}  LCP ${run.value.metrics.lcp} ms  CLS ${run.value.metrics.cls}  TBT ${run.value.metrics.tbt} ms`);
  };
  for (let n = 1; n <= baseRuns; n++) add(n);
  const spread = () => Math.max(...runs.map((r) => r.value.scores.performance)) - Math.min(...runs.map((r) => r.value.scores.performance));
  const extended = spread() > SPREAD;
  if (extended) for (let n = baseRuns + 1; n <= baseRuns + 2; n++) add(n);
  const order = runs.map((r, i) => i).sort((a, b) => runs[a].value.scores.performance - runs[b].value.scores.performance || runs[b].value.metrics.lcp - runs[a].value.metrics.lcp);
  const median = order[Math.floor(order.length / 2)];
  const pick = (get) => ({ value: get(runs[median].value), runs: runs.map((r) => get(r.value)) });
  return {
    runs: runs.length,
    extended,
    performanceSpread: spread(),
    medianRun: median + 1,
    scores: Object.fromEntries(CATEGORIES.map((c) => [c, pick((v) => v.scores[c])])),
    metrics: Object.fromEntries(Object.keys(METRICS).map((k) => [k, { ...pick((v) => v.metrics[k]), good: runs[median].good[k] }])),
    bytes: pick((v) => v.bytes),
    requests: pick((v) => v.requests),
    benchmarkIndex: runs.map((r) => r.value.benchmarkIndex),
    failedAudits: runs[median].failed,
    meta: runs[median].meta,
  };
}

// ------------------------------------------------------------------ on-page SEO
/** Runs in the page: what the server's HTML says about itself. */
function readHead() {
  const meta = (selector) => document.querySelector(selector)?.getAttribute("content")?.trim() ?? null;
  const types = new Set();
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    for (const t of [node["@type"]].flat()) if (typeof t === "string") types.add(t);
    Object.values(node).forEach(walk);
  };
  let invalidJsonLd = 0;
  const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')];
  for (const block of blocks) {
    try {
      walk(JSON.parse(block.textContent));
    } catch {
      invalidJsonLd++;
    }
  }
  // with JavaScript off the parser turns <noscript> fallbacks into elements: they repeat an image, so they are not counted
  const images = [...document.querySelectorAll("img")].filter((i) => !i.closest("noscript"));
  return {
    title: document.querySelector("title")?.textContent?.trim() ?? null,
    description: meta('meta[name="description"]'),
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
    robots: meta('meta[name="robots"]'),
    lang: document.documentElement.getAttribute("lang"),
    h1: [...document.querySelectorAll("h1")].map((h) => h.textContent.trim().replace(/\s+/g, " ")),
    og: Object.fromEntries(["title", "description", "image", "url", "type", "site_name", "locale"].map((k) => [k, meta(`meta[property="og:${k}"]`)])),
    twitterCard: meta('meta[name="twitter:card"]'),
    viewport: meta('meta[name="viewport"]'),
    hreflang: [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => l.getAttribute("hreflang")),
    jsonLd: { blocks: blocks.length, invalid: invalidJsonLd, types: [...types].sort() },
    images: { total: images.length, withAlt: images.filter((i) => i.hasAttribute("alt")).length, withText: images.filter((i) => (i.getAttribute("alt") ?? "").trim() !== "").length },
  };
}

async function text(url) {
  const res = await fetch(url, { redirect: "follow" });
  return { status: res.status, type: res.headers.get("content-type"), body: await res.text() };
}

async function sitemapUrls(url, depth = 0) {
  const { status, body } = await text(url);
  if (status !== 200) return [];
  const locs = [...body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replaceAll("&amp;", "&"));
  if (/<sitemapindex/.test(body) && depth < 2) return (await Promise.all(locs.map((l) => sitemapUrls(l, depth + 1)))).flat();
  return locs;
}

async function seo() {
  const robots = await text(`${origin}/robots.txt`);
  const sitemapLine = /^sitemap:\s*(\S+)/im.exec(robots.body)?.[1] ?? null;
  const sitemapUrl = sitemapLine ?? `${origin}/sitemap.xml`;
  const listed = await sitemapUrls(sitemapUrl);
  const urls = [...new Set([...paths.map((p) => origin + p), ...listed])];
  const browser = await chromium.launch();
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const pages = [];
  for (const url of urls) {
    const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    pages.push({ url, inSitemap: listed.includes(url), status: res?.status() ?? null, finalUrl: page.url(), ...(await page.evaluate(readHead)) });
  }
  await browser.close();
  return {
    robots: { status: robots.status, sitemapLine, userAgents: [...robots.body.matchAll(/^user-agent:\s*(\S+)/gim)].map((m) => m[1]), disallowAll: [...robots.body.matchAll(/^user-agent:\s*(\S+)\s*\r?\ndisallow:\s*\/\s*$/gim)].map((m) => m[1]) },
    sitemap: { url: sitemapUrl, urls: listed.length },
    pages,
  };
}

/** The facts counted over every page of the sitemap. */
function seoSummary(raw) {
  const listed = raw.pages.filter((p) => p.inSitemap);
  const count = (test) => listed.filter(test).length;
  const unique = (get) => new Set(listed.map(get).filter(Boolean)).size;
  const same = (a, b) => a && b && a.replace(/\/$/, "") === b.replace(/\/$/, "");
  const types = {};
  for (const p of listed) for (const t of p.jsonLd.types) types[t] = (types[t] ?? 0) + 1;
  return {
    pages: listed.length,
    status200: count((p) => p.status === 200),
    withTitle: count((p) => p.title),
    uniqueTitles: unique((p) => p.title),
    withDescription: count((p) => p.description),
    uniqueDescriptions: unique((p) => p.description),
    canonicalToSelf: count((p) => same(p.canonical, p.url)),
    withCanonical: count((p) => p.canonical),
    oneH1: count((p) => p.h1.length === 1),
    langs: [...new Set(listed.map((p) => p.lang))],
    withOpenGraph: count((p) => p.og.title && p.og.description && p.og.image && p.og.url),
    withJsonLd: count((p) => p.jsonLd.types.length > 0),
    invalidJsonLdBlocks: listed.reduce((n, p) => n + p.jsonLd.invalid, 0),
    jsonLdTypes: Object.fromEntries(Object.entries(types).sort((a, b) => b[1] - a[1])),
    images: { total: listed.reduce((n, p) => n + p.images.total, 0), withAlt: listed.reduce((n, p) => n + p.images.withAlt, 0), withText: listed.reduce((n, p) => n + p.images.withText, 0) },
  };
}

// ------------------------------------------------------------------ run
console.log(`on-page SEO: ${origin}`);
const rawSeo = await seo();
writeFileSync(join(out, "seo.json"), JSON.stringify(rawSeo, null, 2) + "\n");
const summary = seoSummary(rawSeo);
console.log(`  sitemap ${rawSeo.sitemap.urls} URLs; ${summary.status200} answer 200; ${summary.uniqueTitles} unique titles; ${summary.uniqueDescriptions} unique descriptions; ${summary.canonicalToSelf} canonical to self; ${summary.oneH1} with one h1`);

const pages = [];
if (!seoOnly) {
  for (const path of paths) {
    console.log(`lighthouse: ${origin}${path}`);
    const mobile = measure(path, "mobile");
    const desktop = measure(path, "desktop");
    pages.push({ path, mobile, desktop });
  }
}

const first = pages[0]?.mobile.meta;
const measured = {
  site: origin,
  measured: new Date().toISOString().slice(0, 10),
  tool: first && {
    name: "Lighthouse",
    version: first.lighthouse,
    chrome: first.chrome,
    throttling: first.throttling,
    mobileThrottling: first.settings,
    runsPerPage: baseRuns,
    medianRule: `the run with the middle Performance score, ties broken by LCP; five runs when the scores disagree by more than ${SPREAD} points`,
    command: `npx lighthouse@${LIGHTHOUSE} <url> --only-categories=${CATEGORIES.join(",")} [--preset=desktop] --chrome-flags="--headless=new"`,
  },
  units: { lcp: "ms", cls: "unitless", tbt: "ms", fcp: "ms", si: "ms", good: "the limit of Lighthouse's good range for the metric (scoringOptions.p10), same unit", bytes: "bytes over the network", requests: "network requests" },
  pages: pages.map(({ path, mobile, desktop }) => {
    const strip = ({ meta, ...rest }) => rest;
    const head = rawSeo.pages.find((p) => p.url === origin + path);
    return { path, mobile: strip(mobile), desktop: strip(desktop), html: head && { status: head.status, title: head.title, description: head.description, canonical: head.canonical, lang: head.lang, h1: head.h1, og: head.og, twitterCard: head.twitterCard, jsonLdTypes: head.jsonLd.types, images: head.images } };
  }),
  seo: { method: "every URL of sitemap.xml opened with JavaScript off (Playwright), so the values are the server's HTML", robots: rawSeo.robots, sitemap: rawSeo.sitemap, ...summary },
};
const body = JSON.stringify(measured, null, 2) + "\n";
writeFileSync(join(out, "measured.json"), body);
if (dataFile && !seoOnly) {
  mkdirSync(dirname(resolve(dataFile)), { recursive: true });
  writeFileSync(resolve(dataFile), body);
}
console.log(`wrote ${join(out, "measured.json")}${dataFile && !seoOnly ? ` and ${resolve(dataFile)}` : ""}`);
