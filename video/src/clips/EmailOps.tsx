import type { CSSProperties } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { PAGES, pageOf } from "../film/pages";
import { GUT, Ground, Rise, RunningHead, ToneProvider, at, clamp, col, fig, outExpo, span, useT, type Tone } from "../swiss/system";
import { F, INKED } from "../theme";

// Email Ops, four bars. The page's Fig. 05 is the reference: one round, by number. The picture
// is the round itself: five messages become one numbered list, the answer is typed by number
// ("1 ok · 3 no · the rest ok", the page's own example), and every yes becomes a ticket that is
// written to a ledger, applied, and read back. Nothing here is a real message: the five senders
// are invented names (the brands the Desk footage already shows), checked against the local
// lists of real ones. The four figures are the page's (data-fact: mail-day, executed, rules,
// tests of Email Ops).
export const EMAIL_OPS_FRAMES = 4 * BAR;

const TONE: Tone = INKED;
const ROUND = [
  { who: "Nutriva", about: "Asks for a quote", does: "Brief the quote engine", yes: true },
  { who: "Moda Nova", about: "Approves the proof", does: "Label it, archive", yes: true },
  { who: "Maison Clair", about: "Asks to move a delivery", does: "Draft a reply", yes: false },
  { who: "Sol Bronze", about: "Sends an order number", does: "Write it on the job", yes: true },
  { who: "Casal Verde", about: "Confirms a delivery", does: "Archive", yes: true },
];
const ANSWER = ["1 ok", " · 3 no", " · the rest ok"];
const FACTS: [string, number][] = [
  ["Messages a day", 118],
  ["Actions executed on approval", 326],
  ["Rules learned from corrections", 33],
  ["Unit tests", 983],
];

// ---- time, on the beat grid
const LIST = BEAT; // the list is proposed, a row every half beat
const TYPE = 6 * BEAT; // the answer, a group a beat
const NO = 9 * BEAT; // the one refusal
const RUN = 10 * BEAT; // each yes becomes a ticket, half a beat apart
const NEVER = 13 * BEAT;

// ---- geometry
const TOP = 318; // the list's head
const ROW = 62;
const BASE = 1016;
const SIZE = 136;
const COLS = `${span(1) + GUT}px ${span(2) + GUT}px ${span(3) + GUT}px 1fr 64px`;
const mono: CSSProperties = { font: `400 20px/1 ${F.label}`, letterSpacing: "0.04em", textTransform: "uppercase" };
const head: CSSProperties = { font: `700 58px/1 ${F.display}`, letterSpacing: "-0.02em", whiteSpace: "nowrap" };
const STEPS = ["ledger", "act", "readback"];

export const EmailOps = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const typed = ANSWER.map((group, g) => group.slice(0, Math.round(group.length * interpolate(frame, [TYPE + g * BEAT, TYPE + g * BEAT + 12], [0, 1], clamp)))).join("");
  const ran = (k: number) => RUN + k * 9;
  let ticket = -1;
  return (
    <ToneProvider value={TONE}>
      <Ground>
        <RunningHead where="Email Ops" what="Agent system, 2026" page={pageOf("EmailOps")} of={PAGES} enter />
        <Rise from={2} style={at(col(0), 108)}>
          <div style={head}>
            Email Ops<span style={{ color: TONE.accent }}>/</span> it proposes, I decide
          </div>
        </Rise>
        <div style={{ ...at(col(0), 188, span(7)), font: `400 23px/1.4 ${F.display}`, color: TONE.mute, opacity: t(10, 28) }}>A sales desk run by agents, with a person deciding. Python, Gmail, Supabase.</div>

        {/* the round: one list, by number */}
        <div style={{ ...at(col(0), TOP, span(9)), ...mono, color: TONE.mute, display: "grid", gridTemplateColumns: COLS, opacity: t(LIST - 8, LIST + 8) }}>
          <span>No.</span>
          <span>From</span>
          <span>About</span>
          <span>It proposes</span>
          <span style={{ opacity: t(RUN - 6, RUN + 6) }}>Ticket</span>
        </div>
        {ROUND.map((m, i) => {
          const from = LIST + i * 9;
          const p = t(from, from + 16);
          const refused = !m.yes ? t(NO, NO + 10) : 0;
          const k = m.yes ? ++ticket : -1;
          return (
            <div key={m.who} style={{ ...at(col(0), TOP + 34 + i * ROW, span(9)), height: ROW, display: "grid", gridTemplateColumns: COLS, alignItems: "center", boxSizing: "border-box", borderTop: i ? `1px solid ${TONE.line}` : undefined, font: `400 28px/1 ${F.display}`, whiteSpace: "nowrap", clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`, opacity: 1 - refused * 0.62 }}>
              <span style={{ font: `400 26px/1 ${F.label}`, color: TONE.accent }}>{i + 1}</span>
              <b>{m.who}</b>
              <span style={{ color: TONE.mute }}>{m.about}</span>
              <span>{m.does}</span>
              <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {m.yes ? (
                  STEPS.map((step, s) => {
                    const on = frame >= ran(k) + s * 6;
                    return <i key={step} style={{ flex: "none", width: 16, height: 16, boxSizing: "border-box", border: `1px solid ${TONE.text}`, background: on ? (s === 2 ? TONE.accent : TONE.text) : "transparent", borderColor: on && s === 2 ? TONE.accent : TONE.text, opacity: t(RUN - 6, RUN + 6) }} />;
                  })
                ) : (
                  <span style={{ ...mono, color: TONE.text, opacity: t(NO, NO + 10) }}>No</span>
                )}
              </span>
            </div>
          );
        })}
        <div style={{ ...at(col(0), TOP + 34 + ROUND.length * ROW + 26, span(9)), font: `400 26px/1.4 ${F.display}`, color: TONE.mute, opacity: t(NEVER, NEVER + 18) }}>
          A ticket is written to a ledger, applied, then read back. <b style={{ color: TONE.text }}>It never sends.</b>
        </div>

        {/* what was counted, on the page too */}
        <div style={at(col(9) + GUT, TOP, span(3) - GUT)}>
          {FACTS.map(([label, value], i) => {
            const from = 2 * BEAT + i * 6;
            const p = t(from, from + 18);
            const hot = label === "Actions executed on approval";
            return (
              <div key={label} style={{ height: ROW, marginTop: i ? 0 : 34, display: "flex", justifyContent: "space-between", alignItems: "center", boxSizing: "border-box", borderTop: i ? `1px solid ${TONE.line}` : undefined, font: `400 26px/1 ${F.display}`, whiteSpace: "nowrap", opacity: p }}>
                <span style={{ color: TONE.mute }}>{label}</span>
                <b style={{ fontVariantNumeric: "tabular-nums", color: hot ? TONE.accent : TONE.text }}>{hot ? Math.round(value * interpolate(frame, [from, RUN + 3 * BEAT], [0, 1], { ...clamp, easing: outExpo })) : value}</b>
              </div>
            );
          })}
          <div style={{ height: ROW, display: "flex", justifyContent: "space-between", alignItems: "center", boxSizing: "border-box", borderTop: `1px solid ${TONE.line}`, font: `400 26px/1 ${F.display}`, whiteSpace: "nowrap", opacity: t(2 * BEAT + 24, 2 * BEAT + 42) }}>
            <span style={{ color: TONE.mute }}>Front door</span>
            <b>Grok Bot, a plan</b>
          </div>
        </div>

        {/* the answer, typed by number: the chapter's one big element */}
        <div style={{ ...at(col(0) - SIZE * 0.05, BASE - SIZE * 0.744), ...fig(SIZE, -0.03), height: SIZE * 0.82, display: "flex", whiteSpace: "pre" }}>
          {typed}
          <i style={{ display: "block", width: SIZE * 0.07, height: SIZE * 0.73, marginTop: SIZE * 0.014, marginLeft: SIZE * 0.06, background: TONE.accent, opacity: frame < TYPE - 6 ? 0 : 1 }} />
        </div>
        <div style={{ ...at(col(0), BASE - SIZE * 0.744 - 44), ...mono, color: TONE.mute, opacity: t(TYPE - 6, TYPE + 10) }}>My answer, typed or spoken</div>
      </Ground>
    </ToneProvider>
  );
};
