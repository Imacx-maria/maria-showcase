import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { COL, Ground, HEAD_RULE, Rise, RunningHead, ToneProvider, WIPE, at, clamp, col, columnWipe, fig, inOut, span, useT, useTone, type Tone } from "../swiss/system";
import { F, H, W } from "../theme";

// Flow Party: the film's one award, so the film's one certificate, in two pages.
//   page 1  the site fills the page under the head (the ground is the site's own hero colour),
//           then steps up into a plate six columns wide. The six people credited for it stand
//           in the six columns beside it; the jury's score counts up on the bottom margin, and
//           the award is named on its baseline: Awwwards, Site of the Day.
//   page 2  the same bottom band, for the second award: every Site of the Day goes on to a jury
//           of developers, and above 7 it wins the Developer Award. Where the six names stood,
//           the six things that jury scores.
// Two bands at rest on both pages: who or what on top, the award below.
//
// The site's own words and numbers are from https://www.awwwards.com/sites/flow-party, read
// 2026-12-04 (scripts/capture-flow-party-facts.mjs): "Site of the Day - Feb 26, 2024",
// "SOTD / SCORE 7.72/ 10", "DEV AWARD 7.2/ 10" with its six criteria, and the credit "by Joseph
// Berry, Melissa Mendez, Diego Toda de Oliveira, Eric W Odom, Rahul Miah, Maria Martins". The
// credit gives no roles, so none is shown. What the awards are is from
// https://www.awwwards.com/about-evaluation/ and https://www.awwwards.com/faqs/, read
// 2026-12-05: a site goes to "a minimum of 18 jury members"; one Site of the Day a day; "All
// SOTD winning sites are sent to the developer jury", and "higher than a 7" is a Developer Award.
// Footage: the Internet Archive's snapshot of the site from the day of the award
// (scripts/capture-flow-party.sh); the site's own domain no longer serves it, so it is not
// named. Colours: the site's stylesheet (--slate-blue, white, --green-yellow).
export const FLOW_PARTY_FRAMES = 3 * BAR;

const TONE: Tone = { bg: "#5546ff", line: "#8d84ff", text: "#ffffff", mute: "#cfcbff", accent: "#bfff0a" };
const SCORE = 7.72;
const DEV_SCORE = 7.2;
/** The credit, in the order and spelling the award page gives; each name on two lines. */
const TEAM: [string, string][] = [
  ["Joseph", "Berry"],
  ["Melissa", "Mendez"],
  ["Diego Toda", "de Oliveira"],
  ["Eric W", "Odom"],
  ["Rahul", "Miah"],
  ["Maria", "Martins"],
];
const MARIA = 5;
/** What the developer jury scores, out of 10, in the award page's order. WPO is web performance. */
const CRITERIA: [string, string, number][] = [
  ["Semantics", "SEO", 6.8],
  ["Animations", "Transitions", 7.6],
  ["Accessibility", "", 6.8],
  ["Performance", "WPO", 7.4],
  ["Responsive", "design", 7.6],
  ["Markup", "Meta-data", 6.8],
];

// ---- footage
const TAKE = 162; // frames in public/captures/flow-party/scroll
const src = (n: number) => staticFile(`captures/flow-party/scroll/f${String(n).padStart(5, "0")}.jpg`);

// ---- geometry
const FULL = { x: 0, y: HEAD_RULE + 1, w: W, h: H - HEAD_RULE - 1 };
const PLATE = { x: col(6), y: 100, w: span(6), h: (span(6) * 9) / 16 }; // six columns wide, as many as made it
const BASELINE = 1000; // the figure and the award stand on it
const FIG = 540;
const RULE = BASELINE + 16;
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const head: CSSProperties = { font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em", whiteSpace: "nowrap" };
const note: CSSProperties = { font: `400 18px/1 ${F.display}` };

// ---- timing, on the beat grid
const STEP = 2 * BEAT; // the plate leaves the full page
const SET = 3 * BEAT; // and is in place
const LAND = 4 * BEAT; // the score lands and Maria's column lights
const TURN = 7 * BEAT; // the page turns to the second award
const DEV = 9 * BEAT; // and its score lands

/** The bottom band both pages share: a figure standing on the bottom margin, and the award named on the same baseline. */
const Band = ({ from, land, value, digits, x, award, when, left, right }: { from: number; land: number; value: number; digits: number; x: number; award: string; when: string; left: string; right: ReactNode }) => {
  const frame = useCurrentFrame();
  const t = useT();
  const tone = useTone();
  const count = value * interpolate(frame, [from, land], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 0.7, 0.2, 1) });
  return (
    <>
      {/* cut at the baseline (plus the round digits' overshoot), so the figure comes up out of the line it stands on */}
      <div style={{ ...at(col(0) - 29, BASELINE - FIG * 0.744), height: FIG * 0.744 + 9, overflow: "hidden" }}>
        <div style={{ ...fig(FIG), transform: `translateY(${(1 - t(from, from + 26)) * FIG * 0.76}px)` }}>{count.toFixed(digits)}</div>
      </div>
      <div style={{ ...at(x, BASELINE - 48 - 2 * 58), height: 48 + 2 * 58 + 3, overflow: "hidden", ...head }}>
        <Rise from={land - 13}>
          {/* looser than the rest: at the headline's tracking the three w's run together */}
          <span style={{ color: tone.accent, letterSpacing: "-0.005em" }}>Awwwards</span>
        </Rise>
        <Rise from={land - 9}>{award}</Rise>
        <Rise from={land - 5}>
          <span style={{ color: tone.mute }}>{when}</span>
        </Rise>
      </div>
      <div style={{ ...at(col(0), RULE, span(12)), height: 1, background: tone.line, transformOrigin: "left", transform: `scaleX(${t(from - 2, land)})` }} />
      <div style={{ ...at(col(0), RULE + 15), ...note, color: tone.mute, opacity: t(land - 6, land + 12) }}>{left}</div>
      <div style={{ ...at(x, RULE + 15), ...note, color: tone.mute, opacity: t(land, land + 18) }}>{right}</div>
    </>
  );
};

/** Page 1: the site, the six who made it, and the Site of the Day. */
const SitePage = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const p = interpolate(frame, [STEP, SET], [0, 1], { ...clamp, easing: inOut });
  const plate = { x: mix(FULL.x, PLATE.x, p), y: mix(FULL.y, PLATE.y, p), w: mix(FULL.w, PLATE.w, p), h: mix(FULL.h, PLATE.h, p) };
  return (
    <Ground>
      <Rise from={SET - 6} style={at(col(0), 108)}>
        <div style={head}>
          Flow Party<span style={{ color: TONE.accent }}>/</span> team of six
        </div>
      </Rise>
      {TEAM.map(([first, last], i) => {
        const from = LAND - (TEAM.length - 1 - i) * 3 - 6;
        const text = t(from + 4, from + 20);
        const hot = i === MARIA;
        return (
          <div key={last} style={at(col(i), 212, COL)}>
            <div style={{ height: hot ? 3 : 1, background: hot ? TONE.accent : TONE.line, transformOrigin: "left", transform: `scaleX(${t(from, from + 18)})` }} />
            <div style={{ opacity: text, transform: `translateY(${(1 - text) * 10}px)` }}>
              <div style={{ marginTop: hot ? 14 : 16, font: `400 19px/1 ${F.display}`, color: hot ? TONE.accent : TONE.mute, fontVariantNumeric: "tabular-nums" }}>0{i + 1}</div>
              <div style={{ marginTop: 14, font: `700 21px/1.22 ${F.display}`, color: hot ? TONE.accent : TONE.text }}>
                {first}
                <br />
                {last}
              </div>
            </div>
          </div>
        );
      })}
      <Band
        from={STEP + 8}
        land={LAND}
        value={SCORE}
        digits={2}
        x={col(9)}
        award="Site of the Day"
        when="26 Feb 2024"
        left="Jury score, out of 10. Each site goes to at least 18 jurors"
        right={
          <>
            <b style={{ color: TONE.text }}>One site a day</b>, from the whole web
          </>
        }
      />
      {/* the site */}
      <div style={{ position: "absolute", left: plate.x, top: plate.y, width: plate.w, height: plate.h, overflow: "hidden" }}>
        <Img src={src(Math.min(TAKE - 1, frame))} style={{ width: "100%", display: "block" }} />
      </div>
      <div style={{ ...at(PLATE.x, PLATE.y + PLATE.h + 14, PLATE.w), textAlign: "right", font: `400 17px/1 ${F.display}`, color: TONE.mute, opacity: t(SET + 6, SET + 24) }}>
        The site as archived on 26 Feb 2024, web.archive.org
      </div>
    </Ground>
  );
};

/** Page 2: the developer jury. Six columns again, now the six things it scores. */
const DeveloperPage = () => {
  const t = useT();
  const c = TURN;
  return (
    <Ground>
      <Rise from={c + 4} style={at(col(0), 108)}>
        <div style={head}>
          Flow Party<span style={{ color: TONE.accent }}>/</span> then the developer jury
        </div>
      </Rise>
      {CRITERIA.map(([first, second, value], i) => {
        const from = c + 8 + i * 3;
        const text = t(from + 4, from + 20);
        const grown = t(from + 6, from + 34);
        return (
          <div key={first} style={at(col(i * 2), 212, span(2))}>
            <div style={{ height: 1, background: TONE.line, transformOrigin: "left", transform: `scaleX(${t(from, from + 18)})` }} />
            <div style={{ opacity: text, transform: `translateY(${(1 - text) * 10}px)` }}>
              <div style={{ marginTop: 16, font: `400 19px/1 ${F.display}`, color: TONE.mute, fontVariantNumeric: "tabular-nums" }}>0{i + 1}</div>
              <div style={{ marginTop: 14, height: 52, font: `700 21px/1.22 ${F.display}` }}>
                {first}
                <br />
                <span style={{ color: TONE.mute }}>{second}</span>
              </div>
              <div style={{ marginTop: 22, font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em", fontVariantNumeric: "tabular-nums" }}>{(value * grown).toFixed(2)}</div>
            </div>
            {/* the score on a scale of ten */}
            <div style={{ position: "relative", marginTop: 18, height: 5 }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 2, height: 1, background: TONE.line, transformOrigin: "left", transform: `scaleX(${t(from, from + 18)})` }} />
              <div style={{ position: "absolute", left: 0, top: 0, height: 5, width: `${value * 10 * grown}%`, background: TONE.accent }} />
            </div>
          </div>
        );
      })}
      <Band
        from={c + 10}
        land={DEV}
        value={DEV_SCORE}
        digits={1}
        x={col(8)}
        award="Developer Award"
        when="The bar is 7"
        left="Developer jury score, out of 10"
        right={
          <>
            <b style={{ color: TONE.text }}>Only a Site of the Day</b> is sent to the developer jury
          </>
        }
      />
    </Ground>
  );
};

export const FlowParty = () => {
  const frame = useCurrentFrame();
  return (
    <ToneProvider value={TONE}>
      <Ground>
        {frame >= TURN ? <DeveloperPage /> : null}
        {frame < TURN + WIPE ? (
          <AbsoluteFill style={{ clipPath: frame >= TURN ? columnWipe(frame, TURN) : undefined }}>
            <SitePage />
          </AbsoluteFill>
        ) : null}
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: HEAD_RULE, background: TONE.bg }} />
        <RunningHead where="awwwards.com/sites/flow-party" what={frame < TURN + 6 ? "Webflow site, 2024" : "Judged on its code"} page={9} of={9} enter />
      </Ground>
    </ToneProvider>
  );
};
