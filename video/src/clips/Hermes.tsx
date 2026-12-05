import type { CSSProperties, ReactNode } from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { GUT, Ground, HEAD_RULE, Rise, RunningHead, SheetRow, ToneProvider, at, clamp, col, inOut, outExpo, span, useT, type Tone } from "../swiss/system";
import { F, H } from "../theme";

// Hermes messenger: Maria's Android app for talking to the bots on her own agent host.
// One composition, built on the beat. The phone screen is a tall column, so it stands as one:
// a plate five columns wide hanging from the head rule and running off the bottom of the frame.
// It opens on the roster, moves into one conversation, and steps down it turn by turn; beside
// it the four turns are set as a conversation in type, hers flush right and the bot's flush
// left, the way the app sets them. The column between plate and type is left empty.
//
// Footage: the app's own screenshots (1080x2400, built-in sample data), copied from
// its repo by scripts/capture-hermes.sh. The page's ground, hairline, text and accent are the
// app's Solitude tokens (ui/theme/Solitude.kt: bg, line, fg, dim, acc); its theme is dark only.
// Facts: git and the manifests of the app's repository at HEAD, counted on 2026-12-05
// (src/data/apps-facts.json has the command for each).
//
// Second pass: it is the third of three apps and the only one for a phone, so the page says
// "Android app" at the film's statement size from its first frames, above the conversation.
export const HERMES_FRAMES = 2 * BAR;
const TONE: Tone = { bg: "#101315", line: "#343d41", text: "#cacccc", mute: "#707070", accent: "#de6145" };
/** The app's middle grey (Solitude.kt `mid`), for the sheet's values: its own three steps of text. */
const MID = "#9fa5a9";
const COMMITS = 193; // git rev-list --count HEAD
const DAYS = 6; // distinct commit dates, 14 Sep to 5 Oct 2026
const TESTS = 281; // @Test in app/src/test at HEAD
const KOTLIN = 13944; // lines of .kt under app/src/main at HEAD

// ---- the plate
const SHOT = { w: 1080, h: 2400 };
const PLATE = { x: col(0), y: HEAD_RULE + 1, w: span(5) };
const SCALE = PLATE.w / SHOT.w;
const VIEW = H - PLATE.y;

// ---- the conversation: where each turn sits in the screenshot (its own pixels), where the
// plate rests to show it (each rest puts the head rule in a gap between lines, never through
// one; the last leaves 16 px of the app's own ground under its navigation bar), and the word
// that stands for it
type Turn = { word: string; who?: string; time: string; mine: boolean; top: number; bottom: number; rest: number; hot?: boolean };
const TURNS: Turn[] = [
  { word: "Ask", time: "13:29", mine: true, top: 298, bottom: 442, rest: 0 },
  { word: "Preview", who: "rune", time: "13:30", mine: false, top: 606, bottom: 1596, rest: 520 },
  { word: "Approve", time: "13:32", mine: true, top: 1634, bottom: 1778, rest: 830, hot: true },
  { word: "Receipt", who: "rune", time: "13:33", mine: false, top: 1944, bottom: 2106, rest: 958 },
];

// ---- time, in frames: the plate opens, moves from roster to chat on beat 1, and the four
// turns land on beats 2 to 5. What the app is stands on the axis from the start, with the
// roster; what it took closes the page
const PUSH = BEAT;
const FIRST = 2 * BEAT;
const landsAt = (i: number) => FIRST + i * BEAT;
const STEP = 14; // a move of the plate, centred just after its beat
const FACTS = 6;
const BUILT = 5 * BEAT + 8;

// ---- the type beside it
const SIZE = 132;
const PITCH = 152;
const STATEMENT = 106;
const TOP = 186;
const AXIS = 846;
const word: CSSProperties = { font: `900 ${SIZE}px/1 ${F.display}`, fontStretch: "112%", letterSpacing: "-0.045em", whiteSpace: "nowrap" };

/** A word rising out of its baseline; unlike the system's `Rise` it leaves room for descenders. */
const RiseWord = ({ from, children, style }: { from: number; children: ReactNode; style?: CSSProperties }) => {
  const t = useT();
  return (
    <div style={{ overflow: "hidden", paddingBottom: "0.14em", ...style }}>
      <div style={{ transform: `translateY(${(1 - t(from, from + 26)) * 118}%)` }}>{children}</div>
    </div>
  );
};

export const Hermes = () => {
  const frame = useCurrentFrame();
  const t = useT();

  // where the plate is in the conversation: a turn index that advances by one on each beat
  const place = TURNS.slice(1).reduce((sum, _, i) => sum + interpolate(frame, [landsAt(i + 1) - 5, landsAt(i + 1) - 5 + STEP], [0, 1], { ...clamp, easing: inOut }), 0);
  const a = TURNS[Math.min(TURNS.length - 1, Math.floor(place))];
  const b = TURNS[Math.min(TURNS.length - 1, Math.floor(place) + 1)];
  const k = place - Math.floor(place);
  const mix = (from: number, to: number) => from + (to - from) * k;
  const travel = Math.round(mix(a.rest, b.rest) * SCALE);

  const open = t(0, 16);
  const push = t(PUSH, PUSH + STEP, inOut);
  // the mark beside the plate: the turn being read
  const mark = t(FIRST, FIRST + 14);
  const markTop = PLATE.y + mix(a.top, b.top) * SCALE - travel;
  const markBottom = PLATE.y + mix(a.bottom, b.bottom) * SCALE - travel;

  return (
    <ToneProvider value={TONE}>
      <Ground>
        <RunningHead where="Hermes" what="Android messenger, 2026" page={3} of={9} enter />

        {/* the plate: roster first, then one conversation, stepped through on the beat */}
        <div style={{ position: "absolute", left: PLATE.x, top: PLATE.y, width: PLATE.w, height: VIEW, overflow: "hidden", clipPath: `inset(0 0 ${(1 - open) * 100}% 0)` }}>
          {push < 1 && <Img src={staticFile("captures/hermes/bots.jpg")} style={{ position: "absolute", left: 0, top: 0, width: PLATE.w, transform: `translateX(${-push * PLATE.w}px)` }} />}
          {push > 0 && <Img src={staticFile("captures/hermes/chat.jpg")} style={{ position: "absolute", left: 0, top: 0, width: PLATE.w, transform: `translate(${(1 - push) * PLATE.w}px, ${-travel}px)` }} />}
        </div>
        <div style={{ position: "absolute", left: PLATE.x + PLATE.w + 10, top: markTop, width: 3, height: (markBottom - markTop) * mark, background: TONE.accent }} />

        {/* what it is, before anything else */}
        <Rise from={2} style={at(col(6), STATEMENT)}>
          <div style={{ font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em", whiteSpace: "nowrap" }}>
            Android app<span style={{ color: TONE.accent }}>/</span> a private messenger
          </div>
        </Rise>

        {/* the same four turns, as type */}
        {TURNS.map((turn, i) => {
          const from = landsAt(i);
          const y = TOP + i * PITCH;
          const label = t(from + 4, from + 20);
          return (
            <div key={turn.word} style={{ ...at(col(6), y, span(6)), textAlign: turn.mine ? "right" : "left" }}>
              <div style={{ font: `400 19px/1 ${F.display}`, color: TONE.mute, fontVariantNumeric: "tabular-nums", opacity: label }}>
                {turn.who ? <b style={{ color: TONE.text }}>{turn.who} </b> : null}
                {turn.time}
              </div>
              <RiseWord from={from} style={{ marginTop: -2, marginLeft: -8, marginRight: -1 }}>
                <div style={{ ...word, color: turn.hot ? TONE.accent : TONE.text, paddingRight: turn.mine ? "0.045em" : 0 }}>{turn.word}</div>
              </RiseWord>
            </div>
          );
        })}

        {/* the facts, on the axis */}
        <div style={{ ...at(col(6), AXIS, span(6)), height: 1, background: TONE.line, transformOrigin: "left", transform: `scaleX(${t(FACTS - 4, FACTS + 26)})` }} />
        <div style={at(col(6), AXIS, span(6))}>
          <SheetRow from={FACTS + 4} item="Talks to" value={<span style={{ color: MID }}>Her own bots, one at a time or in group rooms</span>} labelWidth={span(1) + GUT} />
          <SheetRow from={FACTS + 10} item="Stack" value={<span style={{ color: MID }}>Kotlin, Jetpack Compose without Material, WebRTC for live voice</span>} labelWidth={span(1) + GUT} />
          <SheetRow from={BUILT} item="Built" value={`${Math.round(COMMITS * t(BUILT, BUILT + 26, outExpo))} commits across ${DAYS} days, ${TESTS} unit tests, ${KOTLIN.toLocaleString("en-US")} lines of Kotlin`} labelWidth={span(1) + GUT} hot />
        </div>
        <div style={{ ...at(col(6), 1040, span(6)), font: `400 17px/1 ${F.display}`, color: TONE.mute, opacity: t(FACTS + 16, FACTS + 34) }}>Screens: the app on its built-in sample data</div>
      </Ground>
    </ToneProvider>
  );
};
