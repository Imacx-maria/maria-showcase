import type { CSSProperties, ReactNode } from "react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { PAGES, pageOf as pageNumber } from "../film/pages";
import { COL, Ground, HEAD_RULE, RunningHead, ToneProvider, at, clamp, col, fig, inOut, span, useT, type Tone, TIGHT } from "../swiss/system";
import { F, H, PAPER, W } from "../theme";
import car from "./imacx-site/car.json";
import page from "./imacx-site/page.json";

// The IMACX site, as one page: the scroll is the instrument.
//
// Bars 1 and 2, the car. The car's stage hangs from the head rule and runs off the left of the
// frame. Its right edge is a scale of the scroll through the car's section: one tick where each
// part seats (the site's own choreography, 102 parts), then a solid stretch where the drawing turns
// into the printed car. A marker travels down the scale as the page scrolls and the count of seated
// parts hangs from it. The site's own sentence waits on its comma until the car is produced.
//
// Bars 3 and 4, the site. The stage opens one column to the right and the picture pulls back to the
// whole browser window, on the frame the car take ends on. The scale pulls back with it, from the
// car's section to the whole page: the 46 ticks close up into their place on it, the eight sections
// take their places, and the solid stretch becomes the window, a scrollbar drawn as a scale. Then
// the page is used: the car is dragged round, the scroll runs through the site's exit and its own
// sentence, past the process, and comes to rest on the production matrix. Between the two the site
// has its portfolio, a list of the factory's clients by name. The film names no client, so those
// frames of the take are left out and the scroll cuts from the process to the matrix (takeAt).
//
// Footage and facts: scripts/capture-imacx-site.sh. `car` holds one frame per scroll position,
// filmed with the page at rest, so the count on screen is the count in the picture; `page` is one
// take on a virtual clock (scripts/capture-imacx-site-page.mjs), one frame per frame of the film.
// Colours are the site's own tokens (index.html, :root). Sheet: the page's hero cell and script
// tags, assets/f1/f1-live.js and assets/f1/src/f1-real.src.js, git, and a Lighthouse run.
const TONE: Tone = PAPER;
const STAGE = "#161a25";
const AHEAD = "rgba(26, 25, 22, 0.32)"; // ticks the scroll has not reached

export const IMACX_SITE_FRAMES = 4 * BAR;

// ---- timing, in frames. The scroll starts on the half beat, the last part seats on beat 5, the
// car is printed on beat 6, and on beat 7 the stage opens to the site.
const START = BEAT / 2;
const DRAWN = 5 * BEAT;
const PRODUCED = 6 * BEAT;
const SITE = 7 * BEAT;
const OPENED = SITE + 16;

// ---- the car's scroll, in the pixels of the page it was filmed on (1920 wide)
const pxPerChoreoSecond = (car.sectionEnd - car.sectionStart) / car.timelineSeconds / car.choreoPerTimelineSecond;
const scrollOf = (t: number) => car.sectionStart + (t - car.choreoStart) * pxPerChoreoSecond;
const { firstY, lastY } = car.take;
const seats = car.seats as [number, number][];
const lastSeat = seats[seats.length - 1][0];
// one gesture: off decisively, slower through the wheels (two thirds of the parts seat in a seventh
// of the scroll), through the last seat exactly on the beat, then coming to rest on the printed car
const runIn = Easing.bezier(0.22, 0.2, 0.6, 0.85);
const runOut = Easing.bezier(0.4, 0.25, 0.75, 1);
const scrollAt = (frame: number) =>
  frame <= DRAWN
    ? interpolate(frame, [START, DRAWN], [firstY, scrollOf(lastSeat) + 1], { ...clamp, easing: runIn })
    : interpolate(frame, [DRAWN, PRODUCED], [scrollOf(lastSeat) + 1, lastY], { ...clamp, easing: runOut });
const seatedAt = (y: number) => seats.reduce((sum, [t, n]) => (scrollOf(t) <= y ? sum + n : sum), 0);

// ---- geometry
const PLATE = { x: 0, y: HEAD_RULE + 1, w: col(8) + COL, h: 763 };
const WIDE = col(9) + COL; // the stage once it has opened: one column more, the whole browser window
const RIGHT = col(11) + COL;
const BAND = PLATE.y + PLATE.h; // where the plate ends and the marker comes to rest
const LINE = 868;
const SHEET = 968;
// the car's scale: the stretch of scroll the car take covers, down the plate's height
const yOf = (scroll: number) => PLATE.y + ((scroll - firstY) / (lastY - firstY)) * PLATE.h;
// the page's scale: the whole page, down the same height (in the pixels of the page take's layout)
const yOnPage = (px: number) => PLATE.y + (px / page.pageHeight) * PLATE.h;
// where a moment of the car's choreography sits on the page take's layout
const pageOf = (t: number) => page.car.start + ((t - car.choreoStart) / car.choreoPerTimelineSecond / page.car.seconds) * (page.car.end - page.car.start);
// The page take's first frame is the car take's last picture, seen whole. Shown this wide and from
// this corner of the plate, the two coincide (measured on the frames; scripts/capture-imacx-site.sh).
const MATCH = page.match as { w: number; x: number; y: number };
const SHOT_H = (w: number) => (w * page.viewport.height) / page.viewport.width;
// Which frame of the page take a frame of the film shows. The take is one frame per frame of the
// film until the scroll leaves the process section; frames OUT[0] to OUT[1] of it, exclusive, have
// the portfolio's client names in the window and are never shown. The page is at rest on frame REST,
// so that picture is held HOLD frames longer and the matrix is still reached on a beat (beat 13).
const REST = 84;
const HOLD = 4;
const OUT = [96, 137];
const takeAt = (n: number) => (n <= REST ? n : n <= REST + HOLD ? REST : n - HOLD <= OUT[0] ? n - HOLD : Math.min(page.frames - 1, n - HOLD + OUT[1] - OUT[0] - 1));

// the scale's graduations: the part that seats at a tick, by its name in the choreography, and how
// many parts are in place once it has
const MARKS = (
  [
    ["floor_plate", "Floor plate"],
    ["side_profile_L", "Side profiles"],
    ["sidepod_panel_L", "Sidepod panels"],
    ["axle_front_a", "Axles"],
    ["susp_arm_FL", "Suspension arms"],
    ["nose_doubler_L", "Nose doublers"],
    ["roll_hoop", "Roll hoop"],
    ["rear_endplate_L", "Rear endplates"],
    ["wheel_front_L_disc_01", "Wheel discs"],
    ["rear_wing_plane", "Rear wing"],
    ["tread_front_L", "Front treads"],
    ["seat", "Seat"],
    ["mirror_L_back", "Mirrors"],
    ["nose_cover", "Nose cover"],
  ] as const
).map(([id, name]) => {
  const at = (car.order as [string, number][]).find(([part]) => part === id)![1];
  return { name, y: yOf(scrollOf(at)), count: seatedAt(scrollOf(at)), px: Math.round(scrollOf(at)) };
});

// the page's eight sections, by their ids in index.html, in the order the page has them
const NAMES: Record<string, string> = { top: "Hero", posicionamento: "Positioning", impossivel: "The car", processo: "Process", portefolio: "Portfolio", atividade: "Production", dados: "Company", contacto: "Contact" };
const SECTIONS = (page.sections as { id: string; top: number }[]).map((s, i) => ({ id: s.id, n: i + 1, name: NAMES[s.id], top: s.top, y: yOnPage(s.top) }));

const firstCommit = new Date(`${car.firstCommit}T00:00:00Z`);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const [said, done] = car.statement.split(/(?<=,)\s*/);
const lh = page.lighthouse;
const others = [lh.accessibility, lh.bestPractices, lh.seo];
// the last two cells take the columns the count rests in, once it has left; the last one is set
// from the right margin, like the page index in the running head
const CELLS: { x?: number; item: string; value: string; from: number }[] = [
  { x: col(0), item: "IMACX", value: "POS displays, since 1998", from: 14 },
  { x: col(2), item: "Built with", value: "Static HTML, no framework", from: 19 },
  { x: col(4), item: "Scroll", value: "GSAP ScrollTrigger, Lenis", from: 24 },
  { x: col(6), item: "The car", value: "Lines in raw WebGL2, print in three.js", from: 29 },
  { x: col(9), item: "Lighthouse, desktop", value: others.every((n) => n === others[0]) ? `Performance ${lh.performance}, the rest ${others[0]}` : [lh.performance, ...others].join(" / "), from: OPENED - 4 },
  { item: "Commits", value: `${car.commits} since ${firstCommit.getUTCDate()} ${MONTHS[firstCommit.getUTCMonth()]}`, from: OPENED + 1 },
];

/** A line of type that rises out of its baseline and, if asked, leaves it again: on upward, or back down into it. */
const Line = ({ from, out, up, children, style }: { from: number; out?: number; up?: boolean; children: ReactNode; style?: CSSProperties }) => {
  const t = useT();
  const gone = out === undefined ? 0 : t(out, out + 14, inOut);
  return (
    <div style={{ overflow: "hidden", padding: "0 48px 0.1em", margin: "0 -48px -0.1em", ...style }}>
      <div style={{ transform: `translateY(${(1 - t(from, from + 26)) * 106 + gone * (up ? -112 : 106)}%)` }}>{children}</div>
    </div>
  );
};

export const ImacxSite = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const scroll = scrollAt(frame);
  const count = seatedAt(scroll);
  const shot = Math.round(((scroll - firstY) / (lastY - firstY)) * (car.take.frames - 1));
  const open = t(0, 16, inOut);
  // the stage opening to the site, and everything that pulls back with it
  const g = t(SITE, OPENED, inOut);
  const mix = (a: number, b: number) => a + (b - a) * g;
  const k = takeAt(Math.max(0, frame - SITE));
  const pageScroll = (page.scroll as number[])[k];
  const plateW = mix(PLATE.w, WIDE);
  const scaleX = plateW; // the plate's right edge is the scale
  const marker = mix(yOf(scroll), yOnPage(pageScroll));
  const windowEnd = mix(BAND, yOnPage(pageScroll + page.viewport.height));
  const producedFrom = yOf(scrollOf(car.assembledAt));
  const shotW = mix(MATCH.w, WIDE);
  const leave = t(SITE - 6, SITE + 4);
  const here = SECTIONS.filter((s) => s.top <= pageScroll + page.viewport.height / 2).at(-1);

  return (
    <ToneProvider value={TONE}>
      <Ground>
        {/* the stage: the page at this scroll position; from SITE on, the page take, pulling back to the whole window */}
        <div style={{ ...at(PLATE.x, PLATE.y, plateW), height: PLATE.h, background: STAGE, overflow: "hidden", clipPath: `inset(0 0 ${(1 - open) * 100}% 0)` }}>
          {frame < SITE ? (
            <Img src={staticFile(`captures/imacx-site/car/f${String(shot).padStart(5, "0")}.jpg`)} style={{ width: PLATE.w, height: PLATE.h, display: "block" }} />
          ) : (
            <Img src={staticFile(`captures/imacx-site/page/f${String(k).padStart(5, "0")}.jpg`)} style={{ position: "absolute", left: mix(MATCH.x, 0), top: mix(MATCH.y, 0), width: shotW, height: SHOT_H(shotW), maxWidth: "none" }} />
          )}
        </div>

        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
          {/* one tick where each part seats; parts that seat together make a longer tick. On the page's scale they close up into the car's section. */}
          {seats.map(([at, n]) => {
            const rest = yOf(scrollOf(at));
            const y = mix(rest, yOnPage(pageOf(at)));
            const drawn = t(4 + ((rest - PLATE.y) / PLATE.h) * 14, 14 + ((rest - PLATE.y) / PLATE.h) * 14);
            const passed = scrollOf(at) <= scroll;
            const fresh = passed && scrollOf(at) > scrollAt(frame - 5);
            return <line key={at} x1={scaleX + 2} x2={scaleX + 2 + mix(4 + 3 * n, 6) * drawn} y1={y} y2={y} stroke={fresh ? TONE.accent : passed ? TONE.text : AHEAD} strokeWidth={fresh ? 2 : 1} />;
          })}
          {/* the window's foot and side, for the stretches of the page that are the colour of this paper */}
          <rect x={0} y={BAND} width={plateW} height={1} fill={TONE.line} opacity={g} />
          <rect x={plateW} y={PLATE.y} width={1} height={PLATE.h + 1} fill={TONE.line} opacity={g} />
          {/* where each section of the page starts */}
          {SECTIONS.map((s, i) => (
            <line key={s.id} x1={scaleX + 2} x2={scaleX + 2 + 16 * t(SITE + 4 + i * 2, OPENED + 4 + i * 2)} y1={s.y} y2={s.y} stroke={TONE.text} strokeWidth={1} />
          ))}
          {/* the stretch of scroll where the drawing becomes the printed car; on the page's scale, the window itself */}
          {g === 0 && <rect x={scaleX + 2} y={producedFrom} width={6} height={(BAND - producedFrom) * t(14, 30)} fill={TONE.line} />}
          <rect x={scaleX + 2} y={mix(producedFrom, marker)} width={6} height={Math.max(0, mix(Math.min(marker, BAND) - producedFrom, windowEnd - marker))} fill={TONE.accent} />
          {/* the marker: a hairline across the stage, a rule across the paper */}
          <rect x={0} y={marker - 0.5} width={scaleX} height={1} fill={TONE.accent} opacity={interpolate(marker - PLATE.y, [0, 8], [0, 0.6], clamp) * (1 - g)} />
          <rect x={scaleX} y={marker - 1} width={(RIGHT - scaleX) * t(4, 26) * (1 - g)} height={2} fill={TONE.accent} />
        </svg>

        {/* the graduations the marker has left behind */}
        {MARKS.map((mark) => {
          const p = interpolate(yOf(scroll) - mark.y, [14, 44], [0, 1], clamp);
          return (
            <div key={mark.name} style={{ ...at(col(9), mark.y - 10, span(3)), display: "flex", gap: 12, font: `400 18px/20px ${F.display}`, fontVariantNumeric: "tabular-nums", opacity: p * (1 - leave), transform: `translateX(${(1 - p) * 10}px)` }}>
              <b style={{ width: 34, textAlign: "right" }}>{mark.count}</b>
              <span style={{ flex: 1, color: TONE.mute }}>{mark.name}</span>
              <span style={{ color: TONE.mute }}>{mark.px.toLocaleString("en-US")} px</span>
            </div>
          );
        })}

        {/* the count hangs from the marker and travels with it; it goes back into its baseline when the stage opens */}
        <div style={at(col(9), yOf(scroll), span(3))}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 15, display: "flex", justifyContent: "space-between", font: `400 21px/1 ${F.display}`, opacity: t(8, 24) * (1 - leave) }}>
            <b>Parts in place</b>
            <span style={{ color: TONE.mute, fontVariantNumeric: "tabular-nums" }}>Scroll {Math.round(scroll).toLocaleString("en-US")} px</span>
          </div>
          <Line from={4} out={SITE - 8} style={{ position: "absolute", left: String(count)[0] === "1" ? -16 : -5, top: 48 }}>
            <div style={{ ...fig(200), fontVariantNumeric: "normal" }}>{count}</div>
          </Line>
        </div>

        {/* the page's sections, each hanging from its tick on the scale; the one in the window is named in full weight */}
        {SECTIONS.map((s, i) => {
          const p = t(OPENED - 6 + i * 2, OPENED + 12 + i * 2);
          const on = s === here;
          return (
            <div key={s.id} style={{ ...at(col(10), s.y + 5, span(2)), display: "flex", gap: 12, font: `400 18px/20px ${F.display}`, fontVariantNumeric: "tabular-nums", opacity: p, transform: `translateX(${(1 - p) * 10}px)` }}>
              <b style={{ width: 22 }}>{String(s.n).padStart(2, "0")}</b>
              <span style={{ color: on ? TONE.text : TONE.mute, fontWeight: on ? 700 : 400 }}>{s.name}</span>
            </div>
          );
        })}

        {/* what this is, said once; then the site's own sentence, in two halves: drawn, then produced */}
        <div style={{ ...at(col(0) - 2, LINE), font: `700 58px/1 ${F.display}`, letterSpacing: TIGHT, whiteSpace: "nowrap" }}>
          <Line from={2} out={3 * BEAT - 12} up style={{ position: "absolute", left: 0, top: 0 }}>
            The website of IMACX, a point-of-sale display factory.
          </Line>
          <div style={{ display: "flex", gap: "0.24em" }}>
            <Line from={3 * BEAT - 4}>{said}</Line>
            <Line from={DRAWN + BEAT / 2}>{done}</Line>
          </div>
        </div>

        {/* the sheet, as one row of cells */}
        {CELLS.map((cell) => {
          const p = t(cell.from, cell.from + 20);
          return (
            <div key={cell.item} style={{ position: "absolute", top: SHEET + 17, ...(cell.x === undefined ? { right: W - RIGHT, textAlign: "right" } : { left: cell.x }), font: `400 19px/1.36 ${F.display}`, whiteSpace: "nowrap", opacity: p, transform: `translateX(${(1 - p) * 14}px)` }}>
              <b style={{ display: "block" }}>{cell.item}</b>
              <span style={{ color: TONE.mute }}>{cell.value}</span>
            </div>
          );
        })}

        <RunningHead where="www.imacx.pt" what="Website, 2026" page={pageNumber("ImacxSite")} of={PAGES} enter />
      </Ground>
    </ToneProvider>
  );
};
