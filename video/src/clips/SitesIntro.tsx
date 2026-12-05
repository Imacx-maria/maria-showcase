import { interpolate, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { GUT, HEAD_RULE, ToneProvider, at, clamp, col, fig, inOut, outExpo, span, useT, type Tone } from "../swiss/system";
import { F, H, W } from "../theme";

// The opener of the sites. Four follow: one website and three shops. Where the apps' opener
// stacks three bands, this one stands four columns side by side, one bar long: a count-in.
// Each column is set in the ground and the accent of the chapter it announces, carries that
// chapter's page number as its figure, and names what the site is built on. The columns open on
// the four beats of the bar, left to right, and the film cuts into the first of them.
// Stacks: each repository's manifest, as listed in AI_OS/CURRENT.md.
export const SITES_INTRO_FRAMES = 1 * BAR;

type Site = { no: string; name: string; kind: string; tone: Tone; stack: [string, string, string] };
const SITES: Site[] = [
  { no: "04", name: "IMACX", kind: "Website", tone: { bg: "#f3f2ed", line: "#d6d3cd", text: "#141414", mute: "#706d67", accent: "#ff5a00" }, stack: ["HTML, CSS", "GSAP ScrollTrigger", "Lenis"] },
  { no: "05", name: "Jocril", kind: "Online shop", tone: { bg: "#0a0a0a", line: "#262626", text: "#fafafa", mute: "#8a8a8a", accent: "#2dd4cd" }, stack: ["Next.js 16", "Payload CMS 3", "Postgres"] },
  { no: "06", name: "Girly Things", kind: "Online shop", tone: { bg: "#f6f0e4", line: "#d9d3c9", text: "#231f20", mute: "#5a5758", accent: "#ffa79d" }, stack: ["Next.js 16", "Payload CMS 3", "Postgres"] },
  { no: "07", name: "Aresta", kind: "Online store", tone: { bg: "#edf1f1", line: "#c6cccc", text: "#0a0f10", mute: "#566163", accent: "#00e5d6" }, stack: ["Next.js 16", "Payload CMS 4", "Supabase Postgres"] },
];

// ---- geometry: four columns of three, each running off the bottom
const TOP = HEAD_RULE + 1;
const left = (i: number) => (i === 0 ? 0 : col(i * 3) - GUT);
const right = (i: number) => (i === 3 ? W : col((i + 1) * 3) - GUT);
const FIGURE = 282; // two digits stay a gutter clear of the next column
const BASE = 560; // the baseline the four figures stand on
const ROW = 54;
const FOOT = 1016; // the last hairline of the stacks

const Column = ({ site, i }: { site: Site; i: number }) => {
  const frame = useCurrentFrame();
  const t = useT();
  const { tone } = site;
  const start = i * BEAT;
  const open = i === 0 ? 1 : interpolate(frame, [start - 2, start + 8], [0, 1], { ...clamp, easing: inOut });
  const x = col(i * 3) - left(i);
  const text = t(start + 5, start + 19);
  return (
    <ToneProvider value={tone}>
      <div style={{ position: "absolute", left: left(i), top: TOP, width: right(i) - left(i), height: H - TOP, background: tone.bg, color: tone.text, clipPath: `inset(0 0 ${(1 - open) * 100}% 0)` }}>
        <div style={{ ...at(x, 30), font: `400 21px/1 ${F.display}`, color: tone.mute, opacity: text }}>{site.kind}</div>

        {/* the chapter's page number, rising out of the baseline all four stand on */}
        <div style={{ ...at(x - FIGURE * 0.045, BASE - TOP - FIGURE * 0.744), height: FIGURE * 0.744 + 6, width: span(3) + 40, overflow: "hidden" }}>
          <div style={{ ...fig(FIGURE), transform: `translateY(${(1 - t(start + 1, start + 17, outExpo)) * FIGURE * 0.78}px)` }}>{site.no}</div>
        </div>
        <div style={{ ...at(x, BASE - TOP + 34), font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em", whiteSpace: "nowrap", opacity: text, transform: `translateY(${(1 - text) * 10}px)` }}>
          {site.name}
          <span style={{ color: tone.accent }}>/</span>
        </div>

        {/* what it is built on: three layers on hairlines */}
        <div style={at(x, FOOT - TOP - 3 * ROW, span(3) - (i === 3 ? 0 : GUT))}>
          {site.stack.map((layer, j) => {
            const from = start + 6 + j * 2;
            const p = t(from, from + 14);
            return (
              <div key={layer} style={{ position: "relative", height: ROW, display: "flex", alignItems: "flex-end", paddingBottom: 13, boxSizing: "border-box", whiteSpace: "nowrap" }}>
                <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, background: j === 2 ? tone.text : tone.line, transformOrigin: "left", transform: `scaleX(${t(from - 2, from + 12)})` }} />
                <b style={{ font: `700 27px/1 ${F.display}`, letterSpacing: "-0.02em", opacity: p, transform: `translateX(${(1 - p) * 12}px)` }}>{layer}</b>
              </div>
            );
          })}
        </div>
      </div>
    </ToneProvider>
  );
};

/** The running head of a page that is not a project: the slash stands where the page number does. */
const Head = ({ tone }: { tone: Tone }) => {
  const t = useT();
  return (
    <>
      <div style={{ ...at(col(0), 38, span(12)), display: "grid", gridTemplateColumns: "repeat(4, 1fr)", columnGap: GUT, font: `400 19px/1 ${F.display}`, color: tone.text, opacity: t(2, 16) }}>
        <b>Maria Martins</b>
        <span style={{ color: tone.mute }}>Sites and shops</span>
        <span style={{ color: tone.mute }}>One website, three shops</span>
        <b style={{ textAlign: "right", color: tone.accent }}>/</b>
      </div>
      <div style={{ ...at(col(0), HEAD_RULE, span(12)), height: 1, background: tone.line, transformOrigin: "left", transform: `scaleX(${t(0, 22)})` }} />
    </>
  );
};

export const SitesIntro = () => {
  const page = SITES[0].tone;
  return (
    <div style={{ position: "absolute", inset: 0, background: page.bg, fontFamily: F.display, overflow: "hidden" }}>
      {SITES.map((site, i) => (
        <Column key={site.no} site={site} i={i} />
      ))}
      <Head tone={page} />
    </div>
  );
};
