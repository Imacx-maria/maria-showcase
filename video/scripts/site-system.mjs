// The page's design tokens, its chart and its scheme, generated from their sources so none is typed by hand.
// Usage: node video/scripts/site-system.mjs   (from anywhere; it has no dependencies)
//   brand/anatomy-of-less/tokens.json  -> site/tokens.css  (the design system "Anatomy of Less" as CSS custom properties)
//   video/src/data/github-2026.json    -> the block between the year-chart markers in site/index.html
//   video/scripts/site-scheme.mjs      -> the block between the scheme markers (Email Ops, drawn wide and narrow)
//   assets/logo/cr7-museu-lockup.svg   -> the block between the lockup markers (Fig. 04)
//   video/src/film/cut.json            -> the film's length and its count of projects, as typed in the page (checked, not written)
// It checks first and writes nothing if the figures typed in the page disagree with their sources,
// or if a pair of markers does not bound its block and only its block.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { scheme, schemeFacts } from "./site-scheme.mjs";

const root = new URL("../../", import.meta.url);
const read = (path) => readFileSync(fileURLToPath(new URL(path, root)), "utf8");
const write = (path, text) => writeFileSync(fileURLToPath(new URL(path, root)), text);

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

// the streak that is still running on the last day, and the longest one of the year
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

// every bar is a slot of seven days, so the month scale under them runs to the end of the last slot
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

// ---- Fig. 04 opens on the museum's lockup, drawn in the page so that its word can leave
const lockup = read("assets/logo/cr7-museu-lockup.svg").trim()
  .replace(/^<svg xmlns="[^"]+"( viewBox="[^"]+")>/, '<svg class="mark__svg"$1><g class="mark__art">')
  .replace("<g transform", '<g class="mark__museu" transform')
  .replace(/<\/svg>$/, "</g></svg>");
if (lockup.split('class="mark__').length !== 4 || /\n|<script|href/.test(lockup)) problems.push("assets/logo/cr7-museu-lockup.svg is not the one-line drawing with one group for MUSEU that Fig. 04 expects");

// ---- each generated block sits between its markers, the first and last thing inside its element
const blocks = [
  { name: "year-chart", open: '<figure class="chart">', close: "</figure>", html: chart },
  { name: "scheme", open: '<div class="scheme__plate">', close: "</div>", html: scheme.split("\n").join("\n      ") },
  { name: "lockup", open: '<div class="mark__lockup">', close: "</div>", html: lockup },
];
const count = (text) => page.split(text).length - 1;
for (const block of blocks) {
  block.begin = `<!-- ${block.name}:begin (generated by video/scripts/site-system.mjs) -->`;
  block.end = `<!-- ${block.name}:end -->`;
  const from = page.indexOf(block.begin);
  const to = page.indexOf(block.end);
  if (count(block.begin) !== 1 || count(block.end) !== 1 || to < from) problems.push(`the ${block.name} markers must each appear once, begin before end`);
  else if (!page.slice(0, from).trimEnd().endsWith(block.open) || !page.slice(to + block.end.length).trimStart().startsWith(block.close)) problems.push(`the ${block.name} markers must be the first and last thing inside ${block.open}`);
  else if (/<\/?(figure|section|main)\b/.test(page.slice(from + block.begin.length, to))) problems.push(`the ${block.name} markers enclose more than their block`);
}

// ---- the figures typed in the page must be the data's
const [asOfYear, asOfMonth, asOfDay] = year.asOf.split("-").map(Number);
// the film: its length is its bars (72 frames a bar at 30 a second: video/src/film/beats.ts, video/src/theme.ts) and its projects are the pages its running heads count to
const cut = JSON.parse(read("video/src/film/cut.json"));
const filmSeconds = Math.round((cut.reduce((sum, part) => sum + part.bars, 0) * 72) / 30);
const NUMBER = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const film = { "film-length": `${Math.floor(filmSeconds / 60)} min ${filmSeconds % 60} s`, "film-projects": NUMBER[Math.max(...cut.map((part) => part.page ?? 0))] };
const facts = { total: fmt(total), active: String(active), streak: String(longest), days: String(days), asof: `${asOfDay} ${MONTHS[asOfMonth - 1]} ${asOfYear}`, ...schemeFacts, ...film };
for (const [name, value] of Object.entries(facts)) {
  const found = [...page.matchAll(new RegExp(`data-fact="${name}">([^<]*)<`, "g"))];
  if (!found.length || found.some((match) => match[1] !== value)) problems.push(`${name} should read ${value}`);
}
if (page.includes('data-fact="running"') && running !== longest) problems.push(`the page says the longest streak is still running, but the running streak is ${running} days and the longest ${longest}`);

if (problems.length) {
  console.error(`site/index.html disagrees with its sources, nothing was written: ${problems.join("; ")}`);
  process.exit(1);
}
// --check, for the gate (.verify.toml): write nothing, and fail if a run would change the page or its tokens
if (process.argv.includes("--check")) {
  const lf = (text) => text.replaceAll("\r\n", "\n");
  const next = blocks.reduce((text, block) => `${text.slice(0, text.indexOf(block.begin) + block.begin.length)}\n      ${block.html}\n      ${text.slice(text.indexOf(block.end))}`, page);
  const stale = [lf(next) !== lf(page) && "site/index.html", lf(read("site/tokens.css")) !== lf(css) && "site/tokens.css"].filter(Boolean);
  if (stale.length) {
    console.error(`${stale.join(" and ")} would change: run node video/scripts/site-system.mjs`);
    process.exit(1);
  }
  console.log(`site: generated blocks and typed figures agree with their sources (film: ${film["film-length"]}, ${film["film-projects"].toLowerCase()} projects)`);
  process.exit(0);
}
write("site/tokens.css", css);
for (const block of blocks) page = `${page.slice(0, page.indexOf(block.begin) + block.begin.length)}\n      ${block.html}\n      ${page.slice(page.indexOf(block.end))}`;
write("site/index.html", page);
console.log(`tokens.css: ${css.split("\n").filter((line) => line.includes("--")).length} properties; chart: ${weeks.length} weeks, peak ${fmt(peak)}; streak: longest ${longest} days, running ${running}; scheme: ${scheme.split("<svg").length - 1} drawings`);
