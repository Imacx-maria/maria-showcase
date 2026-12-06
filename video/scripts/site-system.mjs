// The page's design tokens, minified styles, chart, scheme, lockup and JSON-LD, generated from their
// sources so none is typed by hand or drifts out of sync.
// Usage: node video/scripts/site-system.mjs [--check]  (from anywhere; zero external dependencies)
//   brand/anatomy-of-less/tokens.json  -> site/tokens.css
//   site/tokens.css + site/styles.css  -> minified <style> block in site/index.html
//   video/src/data/github-2026.json    -> year-chart block in site/index.html
//   video/scripts/site-scheme.mjs      -> scheme block in site/index.html
//   assets/logo/cr7-museu-lockup.svg   -> lockup block in site/index.html
//   video/src/film/cut.json            -> film length, project count, JSON-LD @graph & video clips
//   site/app.js + site/motion.mjs      -> cache-busted ?v=<sha8> query strings in site/index.html
//   site/vercel.json                   -> verified SHA-256 CSP hash of the inline reveal script
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { scheme, schemeFacts } from "./site-scheme.mjs";

const ORIGIN = "https://maria-showcase-opal.vercel.app";
const root = new URL("../../", import.meta.url);
const filePath = (path) => fileURLToPath(new URL(path, root));
const read = (path) => readFileSync(filePath(path), "utf8");
const write = (path, text) => writeFileSync(filePath(path), text);
const sha256 = (text, enc = "hex") => createHash("sha256").update(text, "utf8").digest(enc);

// Safe CSS minifier: strips comments and redundant whitespace without touching calc() operators or strings.
function minifyCss(source) {
  let out = "";
  let inStr = null;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (inStr) {
      out += ch;
      if (ch === "\\" && i + 1 < source.length) out += source[++i];
      else if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; out += ch; continue; }
    if (ch === "/" && source[i + 1] === "*") {
      const end = source.indexOf("*/", i + 2);
      if (end < 0) break;
      i = end + 1;
      continue;
    }
    out += ch;
  }
  return out
    .replace(/\s+/g, " ")
    .replace(/\s*([{};,])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

// ---- tokens.json -> tokens.css
const tokens = JSON.parse(read("brand/anatomy-of-less/tokens.json"));
const firstTheme = tokens.color.themes[0].id;
const cssValue = (value) => {
  const v = typeof value === "object" ? value[firstTheme] : String(value);
  const alias = /^\{(.+)\}$/.exec(v);
  return alias ? `var(--${alias[1]})` : v;
};
const block = (title, entries) => [`  /* ${title} */`, ...entries.map(([name, value]) => `  --${name}: ${value};`)].join("\n");
const families = Object.entries(tokens).filter(([key, family]) => key !== "color" && key !== "type" && Array.isArray(family?.tokens));
const css = [
  `/* ${tokens.name} — generated from brand/anatomy-of-less/tokens.json by video/scripts/site-system.mjs. Do not edit. */`,
  ":root {",
  [
    block("color", tokens.color.tokens.map((t) => [t.name, cssValue(t.value)])),
    block("type", Object.entries(tokens.type.families).map(([key, stack]) => [`font-${key}`, stack])),
    ...families.map(([key, family]) => block(key, family.tokens.map((t) => [t.name, cssValue(t.value)]))),
  ].join("\n\n"),
  "}",
  "",
].join("\n");

// ---- github-2026.json -> the chart of the year, one bar a week
const year = JSON.parse(read("video/src/data/github-2026.json"));
const counts = year.counts;
const days = counts.length;
const dayDate = (day) => new Date(Date.UTC(2026, 0, 1 + day));
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const longDate = (day) => `${dayDate(day).getUTCDate()} ${MONTHS[dayDate(day).getUTCMonth()]}`;
const fmt = (n) => n.toLocaleString("en-US");

let running = 0;
for (let i = days - 1; i >= 0 && counts[i] > 0; i--) running++;
let longest = 0;
for (let i = 0, run = 0; i < days; i++) longest = Math.max(longest, (run = counts[i] > 0 ? run + 1 : 0));
const active = counts.filter((c) => c > 0).length;
const total = counts.reduce((a, b) => a + b, 0);
const weeks = Array.from({ length: Math.ceil(days / 7) }, (_, w) => {
  const slice = counts.slice(w * 7, w * 7 + 7);
  return { sum: slice.reduce((a, b) => a + b, 0), inStreak: w * 7 + slice.length > days - running };
});
const peak = Math.max(...weeks.map((w) => w.sum));
const peakWeek = weeks.findIndex((w) => w.sum === peak);
const monthDays = MONTHS.map((_, m) => counts.filter((_, day) => dayDate(day).getUTCMonth() === m).length);

const bars = weeks.map((w) => `<i${w.inStreak ? ' class="is-streak"' : ""} style="--v:${(w.sum / peak).toFixed(4)}"></i>`).join("");
const months = monthDays.map((n, m) => (n ? `<span style="flex:${n}">${MONTHS[m][0]}</span>` : "")).join("") + (weeks.length * 7 > days ? `<b style="flex:${weeks.length * 7 - days}"></b>` : "");
const label = `Contributions per week in 2026, from ${longDate(0)} to ${longDate(days - 1)}: ${fmt(total)} in all, with a peak of ${fmt(peak)} in the week of ${longDate(peakWeek * 7)}.`;
const chart = [
  `<div class="chart__plot" role="img" aria-label="${label}">${bars}</div>`,
  `<div class="chart__months" aria-hidden="true">${months}</div>`,
  `<figcaption class="chart__caption ds-meta ds-meta--sm">`,
  `  <span><span class="accent">Fig. 03</span>&nbsp;&nbsp;Contributions per week, ${longDate(0)} to ${longDate(days - 1)}</span>`,
  `  <span>Peak ${fmt(peak)}, week of ${longDate(peakWeek * 7)}</span>`,
  `</figcaption>`,
].join("\n      ");

let page = read("site/index.html");
const problems = [];

// ---- Fig. 04 lockup
const lockup = read("assets/logo/cr7-museu-lockup.svg").trim()
  .replace(/^<svg xmlns="[^"]+"( viewBox="[^"]+")>/, '<svg class="mark__svg"$1><g class="mark__art">')
  .replace("<g transform", '<g class="mark__museu" transform')
  .replace(/<\/svg>$/, "</g></svg>");
if (lockup.split('class="mark__').length !== 4 || /\n|<script|href/.test(lockup)) problems.push("assets/logo/cr7-museu-lockup.svg is not the one-line drawing with one group for MUSEU that Fig. 04 expects");

// ---- cut.json -> film duration, project count, and JSON-LD VideoObject clips
const cut = JSON.parse(read("video/src/film/cut.json"));
const filmSeconds = Math.round((cut.reduce((sum, part) => sum + part.bars, 0) * 72) / 30);
const NUMBER = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const film = { "film-length": `${Math.floor(filmSeconds / 60)} min ${filmSeconds % 60} s`, "film-projects": NUMBER[Math.max(...cut.map((part) => part.page ?? 0))] };

const CLIP_NAMES = {
  OpeningLine: "Opening — One line, from an email to an invoice",
  EmailOps: "Email Ops — Agent pipeline with human approval",
  DeskFilm: "IMACX Desk — Offline desktop app (Tauri 2, Rust, SQLite)",
  AppV2Film: "IMACX App V2 — Production web app (Next.js 16, React 19, Supabase)",
  SitesIntro: "Sites and shops overview",
  ImacxSite: "IMACX site — 102-part WebGL2 and Three.js assembly",
  Jocril: "Jocril shop — 346 product pages (Next.js 16, Payload CMS)",
  GirlyThings: "Girly Things — Storefront (Next.js 16, Payload 3)",
  GirlyThingsTech: "Girly Things, measured — Lighthouse 95 / 100 / 100 / 100",
  Hermes: "Hermes messenger — Android, Kotlin, Jetpack Compose, WebRTC",
  SnapShift: "SnapShift — Three.js and Blender browser game",
  FlowParty: "Flow Party — Awwwards Site of the Day and Developer Award",
  GithubYearFilm: "GitHub, 2026 — 7,039 contributions across 184 active days",
  Closing: "Closing — Museu CR7 logo and Bombardier Global Express XRS model",
};
let offsetSec = 0;
const videoClips = cut.map((part) => {
  const startOffset = Math.round(offsetSec);
  offsetSec += (part.bars * 72) / 30;
  const endOffset = Math.round(offsetSec);
  return {
    "@type": "Clip",
    name: CLIP_NAMES[part.id] ?? part.id,
    startOffset,
    endOffset,
    url: startOffset > 0 ? `${ORIGIN}/?t=${startOffset}#film` : `${ORIGIN}/#film`,
  };
});

const jsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${ORIGIN}/#website`,
      url: `${ORIGIN}/`,
      name: "Maria Martins — Selected Work, 2026",
      inLanguage: "en",
      author: { "@id": `${ORIGIN}/#person` },
    },
    {
      "@type": "ProfilePage",
      "@id": `${ORIGIN}/#webpage`,
      url: `${ORIGIN}/`,
      name: "Maria Martins: selected work, 2026",
      description: "A print factory runs on software I built with a fleet of coding agents: Claude, Codex, Grok. The line from an email to an invoice, how it is built, what broke, and the rest of the work.",
      inLanguage: "en",
      isPartOf: { "@id": `${ORIGIN}/#website` },
      mainEntity: { "@id": `${ORIGIN}/#person` },
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${ORIGIN}/media/poster.jpg`,
        width: 1920,
        height: 1080,
      },
      datePublished: "2026-12-06",
      dateModified: "2026-12-06",
    },
    {
      "@type": "Person",
      "@id": `${ORIGIN}/#person`,
      name: "Maria Martins",
      url: `${ORIGIN}/`,
      jobTitle: "Software Builder, Web Designer, and Graphic Designer",
      description: "Designer, web designer, and developer building production factory software with a fleet of coding agents (Claude, Codex, Grok) in Lisbon, Portugal.",
      homeLocation: { "@type": "Place", name: "Lisbon, Portugal" },
      sameAs: [
        "https://github.com/Imacx-maria",
        "https://x.com/MariaMartinsPT",
        "https://www.awwwards.com/sites/flow-party",
      ],
      knowsAbout: [
        "Software Engineering",
        "AI Coding Agents",
        "Web Design",
        "Graphic Design",
        "Next.js",
        "React",
        "TypeScript",
        "Python",
        "Rust",
        "Tauri",
        "Kotlin",
        "Three.js",
        "Supabase",
      ],
      award: [
        "Awwwards Site of the Day (Flow Party, team of six)",
        "Awwwards Developer Award (Flow Party, team of six)",
      ],
    },
    {
      "@type": "VideoObject",
      "@id": `${ORIGIN}/#film`,
      name: "Maria Martins — Selected Work, 2026 (Showcase Film)",
      description: `${film["film-projects"]} software, web, and design projects in ${film["film-length"]}, rendered from code with Remotion, React, and Blender, with a synthesised score.`,
      thumbnailUrl: `${ORIGIN}/media/poster.jpg`,
      contentUrl: `${ORIGIN}/media/film.mp4`,
      embedUrl: `${ORIGIN}/#film`,
      uploadDate: "2026-12-06T00:00:00Z",
      duration: `PT${Math.floor(filmSeconds / 60)}M${filmSeconds % 60}S`,
      encodingFormat: "video/mp4",
      width: 1920,
      height: 1080,
      inLanguage: "en",
      creator: { "@id": `${ORIGIN}/#person` },
      hasPart: videoClips,
    },
    {
      "@type": "ItemList",
      "@id": `${ORIGIN}/#work`,
      name: "Selected Work, 2026",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Email Ops — Agent system (Python, Gmail, Supabase, Grok Bot)" },
        { "@type": "ListItem", position: 2, name: "Quote engine — Agent skill (Python, Supabase)" },
        { "@type": "ListItem", position: 3, name: "IMACX Desk — Desktop app (Tauri 2, Rust, SQLite)" },
        { "@type": "ListItem", position: 4, name: "IMACX App V2 — Production web app", url: "https://app.imacx.pt/" },
        { "@type": "ListItem", position: 5, name: "Jocril shop — E-commerce (Next.js 16, Payload, Postgres)", url: "https://loja.jocril.pt" },
        { "@type": "ListItem", position: 6, name: "Girly Things — E-commerce (Next.js 16, Payload, Postgres)", url: "https://girly-things.com" },
        { "@type": "ListItem", position: 7, name: "IMACX site — 102-part WebGL2 car assembly", url: "https://www.imacx.pt/en/" },
        { "@type": "ListItem", position: 8, name: "Hermes — Android messenger with live WebRTC voice (Kotlin)" },
        { "@type": "ListItem", position: 9, name: "SnapShift — Three.js browser game that teaches Git", url: "https://snapshift-ecru.vercel.app" },
        { "@type": "ListItem", position: 10, name: "Flow Party — Awwwards Site of the Day & Developer Award", url: "https://www.awwwards.com/sites/flow-party" },
        { "@type": "ListItem", position: 11, name: "Museu CR7 — Logo and brand image design" },
      ],
    },
  ],
});

// ---- minified inline styles built from tokens.css + styles.css
const inlineCss = minifyCss(`${css}\n${read("site/styles.css")}`);

// ---- generated blocks in site/index.html
const blocks = [
  { name: "styles", html: `<style id="site-styles">${inlineCss}</style>`, pad: "" },
  { name: "jsonld", html: `<script type="application/ld+json">${jsonLd}</script>`, pad: "" },
  { name: "year-chart", open: '<figure class="chart">', close: "</figure>", html: chart, pad: "      " },
  { name: "scheme", open: '<div class="scheme__plate">', close: "</div>", html: scheme.split("\n").join("\n      "), pad: "      " },
  { name: "lockup", open: '<div class="mark__lockup">', close: "</div>", html: lockup, pad: "      " },
];
const count = (text) => page.split(text).length - 1;
for (const b of blocks) {
  b.begin = `<!-- ${b.name}:begin (generated by video/scripts/site-system.mjs) -->`;
  b.end = `<!-- ${b.name}:end -->`;
  const from = page.indexOf(b.begin);
  const to = page.indexOf(b.end);
  if (count(b.begin) !== 1 || count(b.end) !== 1 || to < from) problems.push(`the ${b.name} markers must each appear once, begin before end`);
  else if (b.open && (!page.slice(0, from).trimEnd().endsWith(b.open) || !page.slice(to + b.end.length).trimStart().startsWith(b.close))) problems.push(`the ${b.name} markers must be the first and last thing inside ${b.open}`);
  else if (/<\/?(figure|section|main)\b/.test(page.slice(from + b.begin.length, to))) problems.push(`the ${b.name} markers enclose more than their block`);
}

// ---- verify typed facts agree with sources
const [asOfYear, asOfMonth, asOfDay] = year.asOf.split("-").map(Number);
const facts = { total: fmt(total), active: String(active), streak: String(longest), days: String(days), asof: `${asOfDay} ${MONTHS[asOfMonth - 1]} ${asOfYear}`, ...schemeFacts, ...film };
for (const [name, value] of Object.entries(facts)) {
  const found = [...page.matchAll(new RegExp(`data-fact="${name}">([^<]*)<`, "g"))];
  if (!found.length || found.some((match) => match[1] !== value)) problems.push(`${name} should read ${value}`);
}
if (page.includes('data-fact="running"') && running !== longest) problems.push(`the page says the longest streak is still running, but the running streak is ${running} days and the longest ${longest}`);

// ---- verify SEO/security static files and CSP hash for the inline reveal script
for (const required of [
  "site/robots.txt",
  "site/sitemap.xml",
  "site/404.html",
  "site/vercel.json",
  "site/favicon.svg",
  "site/favicon-48.png",
  "site/apple-touch-icon.png",
  "site/app.js",
  "site/motion.mjs",
  "site/media/film-chapters.vtt",
  "site/media/film-captions.vtt",
  "site/vendor/gsap-3.15.1.min.js",
  "site/vendor/ScrollTrigger-3.15.1.min.js",
  "site/vendor/SplitText-3.15.1.min.js",
  "site/vendor/lenis-1.2.3.min.mjs",
]) {
  if (!existsSync(filePath(required))) problems.push(`missing required file ${required}`);
}

const revealMatch = /<script id="reveal-init">([\s\S]*?)<\/script>/.exec(page);
let revealHash = null;
if (!revealMatch) problems.push('site/index.html must contain <script id="reveal-init">');
else revealHash = `sha256-${sha256(revealMatch[1], "base64")}`;

if (existsSync(filePath("site/vercel.json")) && revealHash) {
  const vercelCfg = read("site/vercel.json");
  try { JSON.parse(vercelCfg); } catch { problems.push("site/vercel.json is not valid JSON"); }
  if (!vercelCfg.includes(`'${revealHash}'`)) problems.push(`site/vercel.json CSP must include '${revealHash}' for #reveal-init`);
}
if (!page.includes(`<link rel="canonical" href="${ORIGIN}/">`)) problems.push(`site/index.html must carry canonical ${ORIGIN}/`);
if (page.includes("cdn.jsdelivr.net")) problems.push("site/index.html must not reference cdn.jsdelivr.net (libraries are self-hosted)");
if (/<h1[^>]*>Maria<br>Martins<\/h1>/.test(page)) problems.push("h1 must include a space before <br> so assistive tech reads 'Maria Martins'");
if (existsSync(filePath("site/robots.txt")) && !read("site/robots.txt").includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) problems.push("site/robots.txt must point to sitemap.xml");
if (existsSync(filePath("site/sitemap.xml")) && !read("site/sitemap.xml").includes(`<loc>${ORIGIN}/</loc>`)) problems.push("site/sitemap.xml must include the canonical home URL");
try {
  const parsedLd = JSON.parse(jsonLd);
  const types = new Set(parsedLd["@graph"].map((n) => n["@type"]));
  for (const needed of ["WebSite", "ProfilePage", "Person", "VideoObject", "ItemList"]) {
    if (!types.has(needed)) problems.push(`JSON-LD missing ${needed}`);
  }
} catch { problems.push("generated JSON-LD is not valid JSON"); }

// ---- cache-busting query hashes for app.js and motion.mjs
const assetHashes = {
  "app.js": existsSync(filePath("site/app.js")) ? sha256(read("site/app.js")).slice(0, 8) : "",
  "motion.mjs": existsSync(filePath("site/motion.mjs")) ? sha256(read("site/motion.mjs")).slice(0, 8) : "",
};
const applyAssets = (html) => html
  .replace(/src="app\.js(?:\?v=[0-9a-f]+)?"/g, `src="app.js?v=${assetHashes["app.js"]}"`)
  .replace(/src="motion\.mjs(?:\?v=[0-9a-f]+)?"/g, `src="motion.mjs?v=${assetHashes["motion.mjs"]}"`);

if (problems.length) {
  console.error(`site/index.html disagrees with its sources, nothing was written: ${problems.join("; ")}`);
  process.exit(1);
}

const renderPage = (source) => {
  let out = source;
  for (const b of blocks) {
    const start = out.indexOf(b.begin) + b.begin.length;
    const end = out.indexOf(b.end);
    const body = b.pad ? `\n${b.pad}${b.html}\n${b.pad}` : `\n${b.html}\n`;
    out = `${out.slice(0, start)}${body}${out.slice(end)}`;
  }
  return applyAssets(out);
};

if (process.argv.includes("--check")) {
  const lf = (text) => text.replaceAll("\r\n", "\n");
  const next = renderPage(page);
  const stale = [lf(next) !== lf(page) && "site/index.html", lf(read("site/tokens.css")) !== lf(css) && "site/tokens.css"].filter(Boolean);
  if (stale.length) {
    console.error(`${stale.join(" and ")} would change: run node video/scripts/site-system.mjs`);
    process.exit(1);
  }
  console.log(`site: generated blocks, minified CSS, JSON-LD, CSP hash and typed figures agree with their sources (film: ${film["film-length"]}, ${film["film-projects"].toLowerCase()} projects)`);
  process.exit(0);
}

write("site/tokens.css", css);
write("site/index.html", renderPage(page));
console.log(`tokens.css: ${css.split("\n").filter((line) => line.includes("--")).length} properties; inline CSS: ${inlineCss.length} B; JSON-LD: ${jsonLd.length} B; chart: ${weeks.length} weeks, peak ${fmt(peak)}; streak: longest ${longest} days, running ${running}; scheme: ${scheme.split("<svg").length - 1} drawings; csp: '${revealHash}'`);
