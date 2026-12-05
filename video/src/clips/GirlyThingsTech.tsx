import type { CSSProperties } from "react";
import measured from "../data/girly-things-measured.json";
import { BAR, BEAT } from "../film/beats";
import { PAGES, pageOf } from "../film/pages";
import { GUT, Ground, Rise, RunningHead, SheetRow, ToneProvider, at, col, fig, inOut, span, useT, type Tone, TIGHT } from "../swiss/system";
import { F, PAPER } from "../theme";

// Girly Things, measured: the second page of the shop's chapter, for the developers who watch.
//
// The page before hangs three phone plates from the head rule over the shop's name. This one
// keeps its frame and empties it: the plates are gone and their field is left to the ground; the
// name's place along the bottom is taken by the four Lighthouse scores of the home page on a
// phone, one to each quarter of the running head, standing under one axis. Over the axis, from
// the last beat of the first bar, the lab metrics draw as bars on one scale: every metric is
// divided by Lighthouse's own limit for "good", so one rule at the right is the limit for all of
// them and everything stops short of it. The fourth quarter stays the column of facts, as on the
// page before: the on-page SEO, read from the server's HTML, over the SEO score it explains.
//
// Every number is read from src/data/girly-things-measured.json, which scripts/measure-site.mjs
// wrote (scripts/measure-girly-things.sh; raw reports in work/girly-things-tech/girly-things/).
// A metric is drawn only when it is inside Lighthouse's good range: on the phone run that leaves
// LCP out, and the page does not show it.
// Colours: the site's own tokens, as on the page before.
const TONE: Tone = PAPER;

export const GIRLY_THINGS_TECH_FRAMES = 2 * BAR;

// ---- the measurement
const home = measured.pages[0];
const seo = measured.seo;
const SCORES = [
  { label: "Performance", key: "performance" },
  { label: "Accessibility", key: "accessibility" },
  { label: "Best practices", key: "best-practices" },
  { label: "SEO", key: "seo" },
] as const;

type MetricKey = keyof typeof home.mobile.metrics;
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const millis = (ms: number) => `${Math.round(ms)} ms`;
const shift = (v: number) => (v === 0 ? "0" : String(Number(v.toFixed(2))));
const LAB: { key: MetricKey; name: string; show: (v: number) => string }[] = [
  { key: "lcp", name: "Largest Contentful Paint", show: seconds },
  { key: "fcp", name: "First Contentful Paint", show: seconds },
  { key: "si", name: "Speed Index", show: seconds },
  { key: "tbt", name: "Total Blocking Time", show: millis },
  { key: "cls", name: "Cumulative Layout Shift", show: shift },
];
/** Only what is inside Lighthouse's good range is drawn. */
const METRICS = LAB.map((m) => ({ ...m, ...home.mobile.metrics[m.key] })).filter((m) => m.value <= m.good);

const fmt = (n: number) => n.toLocaleString("en-US");
const types = seo.jsonLdTypes as Record<string, number>;
const [year, month, day] = measured.measured.split("-").map(Number);
const DATE = `${day} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][month - 1]} ${year}`;
const WORDS = ["no", "one", "two", "three", "four", "five"];

// ---- timing, in frames
const SCORE = 4; // the scores rise and count, one every third of a beat; the last lands on beat 3
const SCORE_STEP = 6;
const SCORE_LEN = 32;
const CHART = 3 * BEAT; // the limit is ruled and the lab metrics run toward it
const SHEET = BAR; // the SEO facts
const DESKTOP = 5 * BEAT; // the desktop scores, under the axis

// ---- geometry: the running head's four quarters; the rows of chart and sheet end on one axis
const quarter = (k: number) => col(k * 3);
const QW = span(3);
const ROW = 56;
const AXIS = 800;
const BAND = AXIS - 5 * ROW; // where the sheet starts
const FIGURE = { size: 188, base: 1004 }; // Archivo at line-height 0.82: the baseline is 0.745 em under the top of the box
const X0 = col(3); // the bars start on the second quarter
const LIMIT = col(9) - GUT; // and "good" ends where the third quarter ends

const Chart = () => {
  const t = useT();
  const top = AXIS - (METRICS.length + 1) * ROW;
  const row: CSSProperties = { position: "relative", height: ROW, font: `400 23px/1 ${F.display}` };
  const rule = (from: number): CSSProperties => ({ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, background: TONE.line, transformOrigin: "left", transform: `scaleX(${t(from, from + 22)})` });
  const cell = (x: number, text: number): CSSProperties => ({ position: "absolute", left: x - col(0), top: 0, height: ROW, display: "flex", alignItems: "center", whiteSpace: "nowrap", opacity: text, transform: `translateX(${(1 - text) * 14}px)` });
  const limit = (text: number): CSSProperties => ({ position: "absolute", right: 16, top: 0, height: ROW, display: "flex", alignItems: "center", opacity: text });
  const head = t(CHART + 4, CHART + 22);
  return (
    <div style={at(col(0), top, LIMIT - col(0))}>
      <div style={row}>
        <div style={rule(CHART)} />
        <b style={cell(col(0), head)}>Lab metrics</b>
        <span style={{ ...cell(col(2), head), color: TONE.mute }}>Home page, on a phone</span>
        <span style={{ ...limit(head), color: TONE.mute }}>
          <b style={{ color: TONE.text, marginRight: 8 }}>Good</b> up to
        </span>
      </div>
      {METRICS.map((m, i) => {
        const from = CHART + 6 + i * 5;
        const text = t(from + 4, from + 22);
        const run = t(from + 6, from + 34, inOut);
        const length = (LIMIT - X0) * (m.value / m.good) * run;
        return (
          <div key={m.key} style={row}>
            {i < METRICS.length - 1 && <div style={rule(from)} />}
            <b style={cell(col(0), text)}>{m.name}</b>
            <span style={{ ...cell(col(2), text), fontVariantNumeric: "tabular-nums" }}>{m.show(m.value * run)}</span>
            <span style={{ ...limit(text), color: TONE.mute, fontSize: 19 }}>{m.show(m.good)}</span>
            {/* the metric as a share of its limit: the site's accent, closed by a tick in ink */}
            <i style={{ position: "absolute", left: X0 - col(0), top: ROW / 2 - 6, width: length, height: 12, background: TONE.accent }} />
            <i style={{ position: "absolute", left: X0 - col(0) + length, top: ROW / 2 - 15, width: 2, height: 30, background: TONE.text, opacity: text }} />
          </div>
        );
      })}
      {/* the limit of good, one rule for every row */}
      <i style={{ position: "absolute", right: 0, top: ROW, bottom: 0, width: 2, background: TONE.text, transformOrigin: "top", transform: `scaleY(${t(CHART, CHART + 26, inOut)})` }} />
    </div>
  );
};

export const GirlyThingsTech = () => {
  const t = useT();
  const statement: CSSProperties = { font: `700 56px/1.02 ${F.display}`, letterSpacing: TIGHT };
  const small: CSSProperties = { font: `400 19px/24px ${F.display}`, whiteSpace: "nowrap" };
  const label = span(1) + GUT;
  return (
    <ToneProvider value={TONE}>
      <Ground>
        {/* the fourth quarter says what the page is, where the page before said what the shop is */}
        <div style={{ ...at(quarter(3), 112, QW), ...statement }}>
          <Rise from={2}>
            Speed<span style={{ color: TONE.accent }}>/</span>
          </Rise>
          <Rise from={6}>and SEO,</Rise>
          <Rise from={10}>measured</Rise>
        </div>

        {/* the axis the scores stand under and the rows end on */}
        <div style={{ ...at(col(0), AXIS - 1, span(12)), height: 1, background: TONE.text, transformOrigin: "left", transform: `scaleX(${t(0, 30)})` }} />

        {SCORES.map((s, k) => {
          const from = SCORE + k * SCORE_STEP;
          const phone = home.mobile.scores[s.key].value;
          const desk = home.desktop.scores[s.key].value;
          const name = t(from + 8, from + 26);
          const also = t(DESKTOP + k * 4, DESKTOP + k * 4 + 18);
          return (
            <div key={s.key}>
              <div style={{ ...at(quarter(k), AXIS + 16, QW), display: "flex", justifyContent: "space-between", ...small }}>
                <b style={{ opacity: name }}>{s.label}</b>
                <span style={{ color: TONE.mute, opacity: also, transform: `translateX(${(1 - also) * 14}px)` }}>
                  Desktop <b style={{ color: TONE.text, fontVariantNumeric: "tabular-nums" }}>{desk}</b>
                </span>
              </div>
              <Rise from={from} style={at(quarter(k) - 7, FIGURE.base - 0.745 * FIGURE.size)}>
                <div style={fig(FIGURE.size, -0.03)}>{Math.round(phone * t(from, from + SCORE_LEN))}</div>
              </Rise>
            </div>
          );
        })}

        <Chart />

        {/* on-page SEO, over the score it explains */}
        <div style={at(quarter(3), BAND, QW)}>
          <SheetRow first from={SHEET} item="Sitemap" value={`${seo.sitemap.urls} URLs, ${seo.status200 === seo.sitemap.urls ? "all" : seo.status200} answer 200`} labelWidth={label} />
          <SheetRow from={SHEET + 4} item="Titles" value={`${seo.uniqueTitles} of ${seo.pages} unique`} labelWidth={label} />
          <SheetRow from={SHEET + 8} item="Canonical" value={`${seo.canonicalToSelf} of ${seo.pages}, to self`} labelWidth={label} />
          <SheetRow from={SHEET + 12} item="JSON-LD" value={["Product", "Offer", "FAQPage"].filter((type) => type in types).join(", ")} labelWidth={label} />
          <SheetRow from={SHEET + 16} item="Alt text" value={`${fmt(seo.images.withText)} of ${fmt(seo.images.total)} images`} labelWidth={label} />
        </div>

        {/* what measured it */}
        <div style={{ ...at(col(0), 1036, span(12)), display: "flex", justifyContent: "space-between", font: `400 17px/1 ${F.display}`, color: TONE.mute, opacity: t(SHEET, SHEET + 20) }}>
          <span>
            {measured.tool.name} {measured.tool.version}, mobile, {DATE}. Simulated throttling, the median of {WORDS[home.mobile.runs] ?? home.mobile.runs} runs.
          </span>
          <span>SEO: the {seo.pages} pages of sitemap.xml, as the server sends them</span>
        </div>

        <RunningHead where="girly-things.com" what="Measured" page={pageOf("GirlyThingsTech")} of={PAGES} />
      </Ground>
    </ToneProvider>
  );
};
