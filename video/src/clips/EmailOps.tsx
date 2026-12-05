import type { CSSProperties } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import source from "../data/email-ops-scheme.json";
import { BAR, BEAT } from "../film/beats";
import { PAGES, pageOf } from "../film/pages";
import { Ground, Rise, RunningHead, TIGHT, TIGHTER, ToneProvider, at, clamp, col, fig, inOut, label, useT, type Tone } from "../swiss/system";
import { F, H, INKED, W } from "../theme";

// Email Ops, four bars: the page's Fig. 05, moving. The drawing is the page's own, from the one
// description both read (data/email-ops-scheme.json: the parts, what connects to what, where each
// stands in the wide drawing, the figures), a little under one and a half times its size, which
// fills this frame because the wide drawing is 16 to 9 already. One round travels it: unread
// mail leaves the mailbox, is read, the case is rebuilt with what App V2 holds, a list is
// proposed and goes out, the answer is typed by number and comes back, each yes becomes a ticket
// applied to the mailbox, and the brief goes on to the quote engine and Desk. A part is lit
// while the round is there.
//
// What the film changes from the page's drawing, and nothing else: type is set for a film (the
// names large, the lines under them left out, the page's section numbers 1.1 to 1.4 left out
// because the film counts its own pages); the boxes are solid; the answer is typed above Maria
// instead of standing on an arrow; "It never sends" is said large. Grok Bot is a plan on the
// page and is drawn as one here: dashed, never filled.
// Figures: the four of the page's Email Ops sheet, from the description (scripts/site-system.mjs
// holds the page to the same four).
export const EMAIL_OPS_FRAMES = 4 * BAR;

const TONE: Tone = INKED;
const GREY = TONE.mute;
const INK = TONE.bg;
const FACTS: Record<string, string> = source.facts;
const say = (text: string) => text.replace(/\{([\w-]+)\}/g, (_, name: string) => FACTS[name]).replace(/^\d\.\d( · )?/, "");
type Part = { meta: string[]; name: string; sub?: string[]; words?: string[]; plan?: boolean };
const PARTS: Record<string, Part> = source.parts;
const BOXES: Record<string, number[]> = source.wide.boxes;
const EDGES: Record<string, number[][]> = source.wide.edges;

// ---- the page's drawing in this frame: its leftmost box on the grid's margin, its top under the head
const K = 1.45;
const OX = col(0) - K * Math.min(...Object.values(BOXES).map((box) => box[0]));
const OY = 104 - K * Math.min(...Object.values(BOXES).map((box) => box[1]));
const px = (x: number) => OX + K * x;
const py = (y: number) => OY + K * y;
const PAD = 22;

// ---- the round, in frames, on beats and half beats
const MAIL = BEAT / 2; // the mailbox, its unread arriving
const READ = 1.5 * BEAT; // three of them leave for Read
const REBUILD = 3 * BEAT; // on to Rebuild, while App V2 is read
const PROPOSE = 4.5 * BEAT;
const LIST = 5 * BEAT; // the list goes out, through the front door
const TYPE = 6.5 * BEAT; // the answer, a group every half beat
const BACK = 8.5 * BEAT; // and comes back by the same door
const TICKET = 10.5 * BEAT; // ledger, act, readback
const NEVER = 12 * BEAT;
const BRIEF = 12.5 * BEAT; // the brief, to the quote engine and Desk
/** A square travels an edge: [edge, from, frames]. */
const LEGS: [string, number, number][] = [
  ["in", READ, 12],
  ["in", READ + 6, 12],
  ["in", READ + 12, 12],
  ["read-rebuild", REBUILD, 10],
  ["app", REBUILD, 10],
  ["rebuild-propose", PROPOSE, 10],
  ["propose-grok", LIST + 2, 12],
  ["grok-maria", LIST + 14, 10],
  ["maria-grok", BACK, 10],
  ["grok-propose", BACK + 10, 11],
  ["propose-ticket", BACK + 21, 10],
  ["ticket-mail", TICKET + 9, 12],
  ["ticket-quote", BRIEF, 12],
  ["quote-desk", BRIEF + 14, 10],
];
for (const [edge] of LEGS) if (!(edge in EDGES)) throw new Error(`Email Ops: the round travels an edge the scheme does not have: ${edge}`);
const APPLIED = TICKET + 21; // the ticket has reached the mailbox
/** While a part is lit: [from, to]. */
const LIT: Record<string, [number, number][]> = {
  mailbox: [[MAIL, READ + 12], [APPLIED, BRIEF]],
  read: [[READ + 12, REBUILD + 10]],
  appv2: [[REBUILD - 4, REBUILD + 16]],
  rebuild: [[REBUILD + 10, PROPOSE + 10]],
  propose: [[PROPOSE + 10, LIST + 16], [BACK + 21, BACK + 33]],
  grok: [[LIST + 14, LIST + 26], [BACK + 10, BACK + 23]],
  maria: [[LIST + 24, BACK + 12]],
  ticket: [[BACK + 31, BRIEF + 14]],
  quote: [[BRIEF + 12, BRIEF + 26]],
  desk: [[BRIEF + 24, Infinity]],
};
for (const id of Object.keys(LIT)) if (!(id in PARTS)) throw new Error(`Email Ops: the round lights a part the scheme does not have: ${id}`);
const WORDS = [TICKET, TICKET + 9, APPLIED + 4]; // ledger, act, readback
const ANSWER = ["1 ok", " · 3 no", " · the rest ok"];
/** The words on the arrows say the flow, so they are set larger than the labels inside the boxes. A label
 *  stands where the page puts it, moved by this much where that larger type needs the room; the one under
 *  the mailbox is too long for its place beside the frame and breaks at its last point, as on a phone. */
const FLOW = 22;
const NUDGE: Record<string, [number, number]> = { in: [-15, 0], "propose-grok": [15, 0], "grok-propose": [15, 0], "ticket-mail": [0, 6] };
const BREAKS = ["ticket-mail"];
/** For the opening page's plate (OpeningLine.tsx), which shows this chapter cut to Email Ops itself: that
 *  frame's place in the picture, and the two stretches of the round that pass through it, in frames: from
 *  Read lit to Propose handing the list on, and from the answer's return to the last frame Ticket is fully lit. */
const [FX, FY, FW, FH] = source.wide.frame;
export const EMAIL_OPS_CORE = { x: px(FX) - 1, y: py(FY) - 1, w: K * FW + 2, h: K * FH + 2, takes: [[READ + 19, LIST + 16], [BACK + 19, BRIEF + 13]] };
/** The order the parts are drawn in as the page opens: the round's. */
const BORN = ["mailbox", "read", "rebuild", "appv2", "propose", "grok", "maria", "ticket", "quote", "desk"];

const lengths = (points: number[][]) => points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
/** The point a share p of the way along an edge, in the frame. */
const along = (points: number[][], p: number) => {
  const each = lengths(points);
  let left = p * each.reduce((a, b) => a + b, 0);
  let i = 0;
  while (i < each.length - 1 && left > each[i]) left -= each[i++];
  const k = each[i] ? left / each[i] : 0;
  return [px(points[i][0] + (points[i + 1][0] - points[i][0]) * k), py(points[i][1] + (points[i + 1][1] - points[i][1]) * k)];
};
const line = (points: number[][]) => `M${points.map(([x, y]) => `${px(x)},${py(y)}`).join(" L")}`;
const head = (points: number[][]) => {
  const [[ax, ay], [bx, by]] = points.slice(-2);
  const dx = Math.sign(bx - ax), dy = Math.sign(by - ay);
  const [x, y] = [px(bx), py(by)];
  return dx ? `M${x - 11 * dx},${y - 8} L${x},${y} L${x - 11 * dx},${y + 8}` : `M${x - 8},${y - 11 * dy} L${x},${y} L${x + 8},${y - 11 * dy}`;
};
const CHAR = 10.9; // the advance of one character of mono(17), tracking included
const mono = (size: number): CSSProperties => ({ fontFamily: F.label, fontSize: size, letterSpacing: "0.04em", textTransform: "uppercase" });
const name: CSSProperties = { fontFamily: F.display, fontSize: 42, fontWeight: 700, letterSpacing: TIGHT };

export const EmailOps = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const lit = (id: string) => Math.max(0, ...(LIT[id] ?? []).map(([from, to]) => Math.min(t(from, from + 5), 1 - (to === Infinity ? 0 : t(to, to + 8)))));
  const born = (id: string) => 2 + BORN.indexOf(id) * 2;
  /** An edge is grey until the round travels it, vermillion while it does, and stays paper after. */
  const edge = (id: string) => {
    const legs = LEGS.filter(([e]) => e === id);
    const first = Math.min(...legs.map(([, from]) => from));
    const last = Math.max(...legs.map(([, from, frames]) => from + frames));
    return { on: frame >= first && frame < last, done: t(last, last + 6), first };
  };
  const typed = ANSWER.map((group, g) => group.slice(0, Math.round(group.length * interpolate(frame, [TYPE + g * 9, TYPE + g * 9 + 8], [0, 1], clamp)))).join("");
  const [fx, fy, fw, fh] = source.wide.frame;
  const squares = source.wide.squares;
  const done = (i: number) => frame >= APPLIED + i * 1.5; // an unread square, dealt with
  const executed = Math.round(Number(FACTS.executed) * t(TICKET + 9, NEVER + BEAT));

  return (
    <ToneProvider value={TONE}>
      <Ground>
        <RunningHead where="Email Ops" what="Agent system, 2026" page={pageOf("EmailOps")} of={PAGES} enter />
        <div style={{ ...at(col(0), 104), font: `700 58px/1.04 ${F.display}`, letterSpacing: TIGHTER, whiteSpace: "nowrap" }}>
          <Rise from={2}>
            Email Ops<span style={{ color: TONE.accent }}>/</span>
          </Rise>
          <Rise from={5}>it proposes, I decide</Rise>
        </div>
        <div style={{ ...at(col(0), 242), font: `400 24px/1.3 ${F.display}`, color: TONE.mute, whiteSpace: "nowrap", opacity: t(10, 28) }}>A sales desk run by agents, with a person deciding.</div>

        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
          {/* Email Ops itself: the only writer */}
          <g opacity={t(4, 20)}>
            <rect x={px(fx)} y={py(fy)} width={K * fw} height={K * fh} fill="none" stroke={TONE.text} strokeWidth={2} />
            <text x={px(fx) + PAD} y={py(fy) + 42} fill={TONE.text} style={mono(18)}>
              {say(String(source.wide.notes[0][2]))} · {FACTS["unit-tests"]} unit tests
            </text>
            <text x={px(Number(source.wide.notes[1][0]))} y={py(Number(source.wide.notes[1][1])) + 4} fill={TONE.mute} style={mono(18)}>
              {say(String(source.wide.notes[1][2]))}
            </text>
          </g>

          {/* what connects to what */}
          {Object.entries(EDGES).map(([id, points]) => {
            const e = edge(id);
            const stroke = e.on ? TONE.accent : e.done > 0 ? TONE.text : GREY;
            return (
              <g key={id} fill="none" stroke={stroke} strokeWidth={e.on ? 4 : 2.5} opacity={t(14, 30)}>
                <path d={line(points)} />
                <path d={head(points)} />
              </g>
            );
          })}

          {/* the parts: solid, vermillion while the round is there; the person is paper; the plan is dashed */}
          {Object.entries(BOXES).map(([id, [x, y, w, h]]) => {
            const part = PARTS[id];
            const on = lit(id);
            const meta = say(part.meta[0]) || (part.sub?.[0] ?? "");
            const ink = part.plan ? (on > 0.5 ? TONE.accent : TONE.text) : INK;
            const [left, top] = [px(x), py(y)];
            const low = K * h < 140; // the two low boxes at the foot
            return (
              <g key={id} opacity={t(born(id), born(id) + 8)} transform={`translate(0 ${(1 - t(born(id), born(id) + 14)) * 18})`}>
                {part.plan ? (
                  <rect x={left} y={top} width={K * w} height={K * h} fill="none" stroke={on > 0.5 ? TONE.accent : GREY} strokeWidth={2.5} strokeDasharray="10 8" />
                ) : (
                  <>
                    <rect x={left} y={top} width={K * w} height={K * h} fill={id === "maria" ? TONE.text : GREY} />
                    <rect x={left} y={top} width={K * w} height={K * h} fill={TONE.accent} opacity={on} />
                  </>
                )}
                <text x={left + PAD} y={top + (low ? 38 : 40)} fill={part.plan ? TONE.mute : ink} opacity={part.plan ? 1 : 0.72} style={mono(17)}>
                  {meta}
                </text>
                <text x={left + PAD} y={top + (low ? 88 : 92)} fill={ink} style={name}>
                  {part.name}
                </text>
                {part.words?.map((word, i) => (
                  <text key={word} x={left + PAD + part.words!.slice(0, i).reduce((sum, w) => sum + w.length * CHAR + 22, 0)} y={top + 128} fill={INK} opacity={frame >= WORDS[i] ? 1 : 0.4} style={{ ...mono(17), fontWeight: frame >= WORDS[i] ? 700 : 400 }}>
                    {word}
                  </text>
                ))}
                {id === "mailbox" && (
                  <>
                    <text x={left + PAD} y={top + 158} fill={INK} style={{ ...name, fontSize: 56 }}>
                      {Math.round(Number(FACTS["mail-day"]) * t(MAIL, MAIL + 20))}
                    </text>
                    <text y={top + 136} fill={INK} opacity={0.72} style={mono(17)}>
                      <tspan x={left + PAD + 104}>messages</tspan>
                      <tspan x={left + PAD + 104} dy={21}>
                        a day
                      </tspan>
                    </text>
                    {Array.from({ length: source.squares }, (_, i) => {
                      const unread = i < source.unread;
                      const here = t(MAIL + i * 0.6, MAIL + i * 0.6 + 5);
                      const full = unread && !done(i);
                      return <rect key={i} x={px(squares.at[0] + (i % squares.cols) * squares.pitch)} y={py(squares.at[1] + Math.floor(i / squares.cols) * squares.pitch)} width={K * squares.size} height={K * squares.size} fill={full ? INK : "none"} stroke={INK} strokeWidth={1.5} opacity={(unread ? here : 1) * (full ? 1 : 0.45)} />;
                    })}
                  </>
                )}
              </g>
            );
          })}

          {/* what travels: said once the round is on that edge */}
          {source.wide.labels.map(([id, x, y, anchor, text, strong]) => {
            if (id === "maria-grok" || strong) return null; // the answer is typed above Maria, and "It never sends" is said large
            const e = edge(String(id));
            const words = String(text).replace(", then it watches", "");
            const cut = BREAKS.includes(String(id)) ? words.lastIndexOf(" · ") : -1;
            const lines = cut < 0 ? [words] : [words.slice(0, cut), words.slice(cut + 3)];
            const [nx, ny] = NUDGE[`${id}`] ?? [0, 0];
            return (
              <text key={`${id}${text}`} x={px(Number(x)) + nx} y={py(Number(y)) + ny} textAnchor={String(anchor) as "start" | "middle" | "end"} fill={e.on ? TONE.accent : TONE.text} opacity={t(e.first, e.first + 8)} style={mono(FLOW)}>
                {lines.map((each, i) => (
                  <tspan key={each} x={px(Number(x)) + nx} dy={i ? FLOW + 7 : 0}>
                    {each}
                  </tspan>
                ))}
              </text>
            );
          })}

          {/* the round itself */}
          {LEGS.map(([id, from, frames], i) => {
            if (frame < from || frame >= from + frames) return null;
            const [x, y] = along(EDGES[id], interpolate(frame, [from, from + frames], [0, 1], { ...clamp, easing: inOut }));
            return <rect key={i} x={x - 10} y={y - 10} width={20} height={20} fill={TONE.accent} stroke={INK} strokeWidth={2} />;
          })}
        </svg>

        {/* the answer, typed by number, over the person who gives it */}
        <div style={{ ...at(px(BOXES.maria[0]), py(BOXES.maria[1]) - 124), ...label(20), color: TONE.mute, whiteSpace: "nowrap", opacity: t(TYPE - 6, TYPE + 8) }}>My answer, typed or spoken</div>
        <div style={{ ...at(px(BOXES.maria[0]), py(BOXES.maria[1]) - 88), ...fig(46, -0.02), height: 46, display: "flex", whiteSpace: "pre", opacity: frame < TYPE - 6 ? 0 : 1 }}>
          {typed}
          <i style={{ display: "block", width: 5, height: 40, marginTop: 1, marginLeft: 6, background: TONE.accent }} />
        </div>

        {/* what a ticket leaves in the mailbox */}
        <Rise from={NEVER} style={{ ...at(px(BOXES.maria[0]), py(BOXES.desk[1]) + 22), font: `700 76px/1 ${F.display}`, letterSpacing: TIGHTER, whiteSpace: "nowrap", opacity: frame < NEVER ? 0 : 1 }}>
          It never sends.
        </Rise>
        <div style={{ ...at(col(0), py(fy + fh) + 124), display: "flex", alignItems: "flex-end", gap: 16, opacity: t(TICKET + 9, TICKET + 19) }}>
          <span style={{ ...fig(56), color: TONE.text }}>{executed}</span>
          <span style={{ ...label(19), lineHeight: 1.25, color: TONE.mute }}>
            actions executed
            <br />
            on approval
          </span>
        </div>
      </Ground>
    </ToneProvider>
  );
};
