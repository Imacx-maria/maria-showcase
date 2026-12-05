import { Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { PAGES } from "../film/pages";
import { GUT, Ground, RunningHead, ToneProvider, at, clamp, col, inOut, label, span, useT, type Tone } from "../swiss/system";
import { F, H, INKED, PAPER, W } from "../theme";
import { EMAIL_OPS_CORE, EmailOps } from "./EmailOps";

// The film's first page. It plays right under the page's hero, which already says the name and
// the claim, so it opens on the next thing the page says: the factory as one line, from an email
// to an invoice (the page's Fig. 02), and it is whole on its first frame, because that frame is
// also the poster. Over each of the four systems hangs a plate of that system at work, moving
// from the start: Email Ops has no screen, so its plate is the film's own picture of it, the
// Email Ops chapter cut to Email Ops itself, playing the two stretches of the round that pass
// through it, with the answer typed under it as the page's own example is; the other three are
// their own footage on invented names
// (scripts/capture-desk-film.sh, scripts/capture-appv2.sh). A marker walks the line, one station
// a beat, and the film then follows it in the same order.
export const OPENING_LINE_FRAMES = 2 * BAR;
const TONE: Tone = PAPER;

const ANSWER = "1 ok · 3 no · the rest ok";
/** A plate is a window on a take: the take's width in the frame, and where the window starts and ends over the two bars. */
type Take = { src: string; frames: number; every: number; w: number; from: [number, number]; to: [number, number] };
const SYSTEMS: { no: string; name: string; does: string; take?: Take }[] = [
  { no: "1.1", name: "Email Ops", does: "Reads it, proposes, acts on a yes" },
  { no: "1.2", name: "Quote engine", does: "Prices every layer", take: { src: "desk-light/quote", frames: 4, every: 2 * BEAT, w: 1360, from: [-1006, -96], to: [-1006, -128] } },
  { no: "1.3", name: "Desk", does: "A task, then a quote", take: { src: "desk-light/queue", frames: 1, every: 1, w: 1360, from: [-28, -14], to: [-28, -112] } },
  { no: "1.4", name: "App V2", does: "Job, delivery, billing", take: { src: "appv2/dashboard", frames: 72, every: 2, w: 1190, from: [-130, -36], to: [-130, -36] } },
];

// ---- geometry: "In" and "Out" take a column each, the four systems share the rest
const END = span(1) + GUT;
const WIDE = (span(12) - 2 * END - 3 * GUT) / 4;
const LINE = 800;
const PLATE = { top: 392, h: LINE - 392 - 44 };
const DOT = 28;
const stationX = (i: number) => (i === 0 ? col(0) : i === 5 ? col(11) : col(0) + END + (i - 1) * (WIDE + GUT));
// the Email Ops plate: the chapter's picture, as wide as the plate less a margin
const CORE = EMAIL_OPS_CORE;
const INSET = 14;
const SMALL = (WIDE - 2 * INSET) / CORE.w;
const [[FIRST, FIRST_END], [SECOND, SECOND_END]] = CORE.takes;
const ANSWER_TOP = 265; // where the answer has stood in the plate since the first cut

export const OpeningLine = () => {
  const frame = useCurrentFrame();
  const t = useT();
  // the marker: on the email at the start, then one station a beat, arriving on the beat
  const walk = [1, 2, 3, 4, 5].reduce((x, i) => x + (stationX(i) - stationX(i - 1)) * t(i * BEAT - 10, i * BEAT, inOut), stationX(0));
  const reached = (i: number) => frame >= i * BEAT;
  const typed = Math.round(ANSWER.length * interpolate(frame, [BEAT - 4, 3 * BEAT - 6], [0, 1], clamp));
  // the chapter's frame the plate shows: the first stretch of the round, then the second, held on its last frame
  const round = frame < FIRST_END - FIRST ? FIRST + frame : Math.min(SECOND_END, SECOND + frame - (FIRST_END - FIRST));
  const station = (i: number, no: string, name: string, does: string, mine: boolean) => (
    <div key={no} style={at(stationX(i), LINE - DOT / 2 + 1, mine ? WIDE : span(1))}>
      <i style={{ display: "block", width: DOT, height: DOT, boxSizing: "border-box", background: mine ? TONE.text : TONE.bg, border: `2px solid ${TONE.text}` }} />
      <div style={{ ...label(24), marginTop: 20, color: reached(i) ? TONE.accent : TONE.mute }}>{no}</div>
      <div style={{ marginTop: 8, font: `700 40px/1.05 ${F.display}`, letterSpacing: "-0.015em", whiteSpace: "nowrap" }}>{name}</div>
      <div style={{ marginTop: 8, font: `400 24px/1.3 ${F.display}`, color: TONE.mute }}>{does}</div>
    </div>
  );
  return (
    <ToneProvider value={TONE}>
      <Ground>
        <RunningHead where="IMACX, Portugal" what="A print factory" page={0} of={PAGES} />
        <div style={{ ...at(col(0) - 5, 118), font: `700 124px/0.96 ${F.display}`, letterSpacing: "-0.025em", whiteSpace: "nowrap" }}>
          One line, from an email
          <br />
          to an invoice<span style={{ color: TONE.accent }}>.</span>
        </div>
        <div style={{ ...at(col(8), 130, span(4)), ...label(24), lineHeight: 1.35, color: TONE.mute, textAlign: "right" }}>
          A print factory runs
          <br />
          on software I built
        </div>

        {/* the line, in ink: it is the drawing */}
        <div style={{ ...at(col(0), LINE, span(12)), height: 2, background: TONE.text }} />
        {station(0, "In", "Email", "A request arrives", false)}
        {SYSTEMS.map((s, i) => {
          const x = stationX(i + 1);
          const take = s.take;
          const pan = take ? [0, 1].map((k) => take.from[k] + (take.to[k] - take.from[k]) * t(0, OPENING_LINE_FRAMES, inOut)) : [0, 0];
          return (
            <div key={s.no}>
              <div style={{ ...at(x, PLATE.top, WIDE), height: PLATE.h, overflow: "hidden", background: take ? "#fff" : INKED.bg }}>
                {take ? (
                  <Img src={staticFile(`captures/${take.src}/f${String(Math.min(take.frames - 1, Math.floor(frame / take.every))).padStart(5, "0")}.jpg`)} style={{ position: "absolute", left: pan[0], top: pan[1], width: take.w }} />
                ) : (
                  <>
                    <div style={{ ...at(INSET, INSET, CORE.w * SMALL), height: CORE.h * SMALL, overflow: "hidden" }}>
                      <div style={{ ...at(-CORE.x * SMALL, -CORE.y * SMALL, W), height: H, transform: `scale(${SMALL})`, transformOrigin: "0 0" }}>
                        <Sequence from={frame - round} layout="none">
                          <EmailOps />
                        </Sequence>
                      </div>
                    </div>
                    <div style={{ ...at(INSET + 12, ANSWER_TOP), color: INKED.text }}>
                      <div style={{ ...label(18), color: INKED.mute }}>I answer</div>
                      <div style={{ marginTop: 10, font: `700 27px/1 ${F.display}`, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}>
                        {ANSWER.slice(0, typed)}
                        <span style={{ display: "inline-block", width: 3, height: 26, marginLeft: 3, verticalAlign: "-4px", background: INKED.accent }} />
                      </div>
                    </div>
                  </>
                )}
              </div>
              {station(i + 1, s.no, s.name, s.does, true)}
            </div>
          );
        })}
        {station(5, "Out", "Invoice", "The job is billed", false)}
        {/* the marker */}
        <i style={{ ...at(walk, LINE - DOT / 2 + 1), width: DOT, height: DOT, background: TONE.accent }} />
      </Ground>
    </ToneProvider>
  );
};
