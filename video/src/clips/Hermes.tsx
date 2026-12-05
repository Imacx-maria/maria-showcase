import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { PAGES, pageOf } from "../film/pages";
import { GUT, Ground, HEAD_RULE, Rise, RunningHead, SheetRow, ToneProvider, at, clamp, col, inOut, label, outExpo, span, useT, type Tone, TIGHT } from "../swiss/system";
import { F, INKED, W } from "../theme";
import flow from "./hermes/flow.json";
import voice from "./hermes/voice.json";

// Hermes messenger: Maria's Android app for talking to the agents on her own Hermes host.
// Seven bars, and not in the sites' form: the phone is the subject. It hangs whole from the head
// rule in the middle of the page and is used through five parts: the roster; one conversation and its approval (the
// preview, the run, the receipt); live voice; the groups and one room; the menu and the cron
// jobs. Inside a part every change of screen follows a tap, drawn where it landed; a new part
// may begin on a fresh screen.
//
// The form on the phone's left is borrowed from the walkthrough of the app's design: a framed
// card that numbers and names the part, says it in a title and a sentence and lists its states,
// the one on screen lit; and at the foot the five parts as a row of words, the current one in
// brackets. The card's faces, ground and accent are the film's. On the right, the app's facts.
//
// Footage: the built app on an emulator, on its built-in sample data, photographed step by step
// by scripts/capture-hermes.sh; hermes/flow.json says where each tap landed. The app has no
// transitions: a tap replaces the screen, and so does the film. One part is not the built app:
// a live voice session needs a realtime key and a reachable host, so the film draws the tap on
// the app's voice button and then plays the session of the app's design prototype
// (scripts/capture-hermes-voice.mjs, hermes/voice.json), faster than the prototype plays it; the
// caption under the facts says so. The bots' hues exist only inside the phone.
// Facts: git and the manifests of the app's repository, its README, and what the app is designed
// in (src/data/apps-facts.json has the source of each).
export const HERMES_FRAMES = 7 * BAR;
const TONE: Tone = INKED;
const COMMITS = 193; // git rev-list --count HEAD
const TESTS = 281; // @Test in app/src/test at HEAD

// ---- the phone: the screens are kept at twice the size they are shown
const SCALE = 0.5;
const PHONE = { w: flow.size[0] * SCALE, h: flow.size[1] * SCALE, x: (W - flow.size[0] * SCALE) / 2, y: HEAD_RULE + 1 };
const FOOT = PHONE.y + PHONE.h;

// ---- the flow, in frames: when the screen each step of the capture left arrives, on a beat or
// a half beat. The step named 05-voice is the tap on the app's voice button; from its beat to
// the next step's the phone shows the prototype's session instead of the screen the app left.
const ARRIVES: Record<string, number> = {
  "01-roster": 0,
  "02-chat": 2.5 * BEAT,
  "03-running": 5.5 * BEAT,
  "04-done": 6.5 * BEAT,
  "05-voice": 8.5 * BEAT,
  "06-groups": 20.5 * BEAT,
  "07-room": 21.5 * BEAT,
  "08-menu": 24.5 * BEAT,
  "09-cron": 25.5 * BEAT,
};
const TAP = 8; // a tap is drawn for this many frames before its screen arrives
type Step = { shot: string; at: number; tap?: { x: number; y: number } };
const STEPS: Step[] = flow.steps.map((step: { shot: string; tap?: { x: number; y: number } }) => {
  if (!(step.shot in ARRIVES)) throw new Error(`Hermes: the capture has a step the film gives no beat: ${step.shot}`);
  return { shot: step.shot, at: ARRIVES[step.shot], tap: step.tap };
});
if (STEPS.length !== Object.keys(ARRIVES).length) throw new Error("Hermes: the film gives a beat to a step the capture does not have");
const arrives = (shot: string) => ARRIVES[shot];

// ---- live voice: the prototype's session from its third tick to its last, spread over the part
const VOICE = { from: arrives("05-voice"), to: arrives("06-groups"), first: 2 };
const tickAt = (frame: number) => VOICE.first + Math.min(voice.ticks.length - 1 - VOICE.first, Math.floor(((frame - VOICE.from) * (voice.ticks.length - VOICE.first)) / (VOICE.to - VOICE.from)));

// ---- the five parts, as the card says them. A state is lit while the phone shows it: `on` is
// the capture's step, or the prototype's status during live voice.
type Part = { word: string; name: string; from: number; title: [string, string]; text: string; states: { say: string; on: string }[] };
const PARTS: Part[] = [
  {
    word: "roster",
    name: "Bots",
    from: 0,
    title: ["Ten bots, each", "with its own face"],
    text: "Every bot is a row: a face drawn in glyphs, a hue of its own, its role and its last line. The hue follows it into every screen.",
    states: [{ say: "10 bots", on: "01-roster" }],
  },
  {
    word: "approval",
    name: "Conversation",
    from: arrives("02-chat"),
    title: ["Preview first,", "then a yes"],
    text: "Every action shows what it will do, then asks. One tap runs it, and the receipt says what it left behind.",
    states: [
      { say: "Preview", on: "02-chat" },
      { say: "Running", on: "03-running" },
      { say: "Done, exit 0", on: "04-done" },
    ],
  },
  {
    word: "voice",
    name: "Live voice",
    from: arrives("05-voice"),
    title: ["Voice,", "measured"],
    text: "A sheet over the conversation. The meter is the measured input, the status says whose turn it is, and the transcript fills.",
    states: [
      { say: "Connecting", on: "connecting" },
      { say: "Listening", on: "listening" },
      { say: "Thinking", on: "thinking" },
      { say: "Speaking", on: "speaking" },
    ],
  },
  {
    word: "rooms",
    name: "Groups",
    from: arrives("06-groups"),
    title: ["Several bots,", "one room"],
    text: "A room holds two bots or more. Every reply carries its speaker's name and hue.",
    states: [
      { say: "2 rooms", on: "06-groups" },
      { say: "Rune, scribe, ledger", on: "07-room" },
    ],
  },
  {
    word: "cron",
    name: "Cron jobs",
    from: arrives("08-menu"),
    title: ["A prompt", "on a schedule"],
    text: "A job runs a prompt at its hour and puts the result where it says: a bot's chat, or the run history.",
    states: [
      { say: "Menu", on: "08-menu" },
      { say: "3 jobs, 2 on", on: "09-cron" },
    ],
  },
];
const two = (n: number) => String(n).padStart(2, "0");

// ---- beside the phone: the card and the row of words on the left, the facts and the caption on the right
const LEFT = { x: col(0), w: span(4) };
const RIGHT = { x: col(8), w: span(4) };
const CARD = { y: 118, h: 520, pad: 32 };
const ROWS = 6;
const WORDS_Y = FOOT - 20;
const SHEET_Y = WORDS_Y - 36 - ROWS * 56;

export const Hermes = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const now = STEPS.filter((step) => step.at <= frame).length - 1;
  const next = STEPS[now + 1];
  const open = t(4, 30, inOut);
  const inVoice = frame >= VOICE.from && frame < VOICE.to;
  const tick = voice.ticks[tickAt(Math.max(VOICE.from, Math.min(VOICE.to - 1, frame)))];
  const screen = inVoice ? `captures/hermes/voice/${tick.shot}.jpg` : `captures/hermes/${STEPS[now].shot}.jpg`;
  const on = inVoice ? tick.status : STEPS[now].shot;
  // the tap that brings the next screen: a ring where the capture tapped
  const tap = next?.tap && frame >= next.at - TAP ? { x: next.tap.x * SCALE, y: next.tap.y * SCALE, k: interpolate(frame, [next.at - TAP, next.at], [0, 1], clamp) } : null;
  const p = PARTS.filter((part) => part.from <= frame).length - 1;
  const part = PARTS[p];
  const from = Math.max(6, part.from);

  return (
    <ToneProvider value={TONE}>
      <Ground>
        <RunningHead where="Hermes" what="Android messenger, 2026" page={pageOf("Hermes")} of={PAGES} enter />

        {/* the phone */}
        <div style={{ ...at(PHONE.x, PHONE.y, PHONE.w), height: PHONE.h, overflow: "hidden", clipPath: `inset(0 0 ${(1 - open) * 100}% 0)` }}>
          <Img src={staticFile(screen)} style={{ position: "absolute", left: 0, top: 0, width: PHONE.w, height: PHONE.h }} />
          <div style={{ position: "absolute", inset: 0, boxShadow: `inset 0 0 0 1px ${TONE.line}` }} />
          {tap && (
            <div
              style={{
                position: "absolute",
                left: tap.x - 30,
                top: tap.y - 30,
                width: 60,
                height: 60,
                borderRadius: "50%",
                border: `2px solid ${TONE.text}`,
                opacity: 0.9 - tap.k * 0.5,
                transform: `scale(${0.35 + tap.k * 0.65})`,
              }}
            />
          )}
        </div>

        {/* the card: the part's number and name in the frame's notches, its title, a sentence, its states */}
        <div style={{ ...at(LEFT.x, CARD.y, LEFT.w), height: CARD.h, boxSizing: "border-box", border: `1px solid ${TONE.line}`, opacity: t(2, 20) }}>
          <div style={{ ...at(CARD.pad - 12, -10), ...label(20), padding: "0 12px", background: TONE.bg, whiteSpace: "nowrap" }}>
            <span style={{ color: TONE.accent }}>{two(p + 1)}</span>
            <span style={{ color: TONE.mute }}> / {two(PARTS.length)}</span>
          </div>
          <div style={{ position: "absolute", right: CARD.pad - 12, top: -10, ...label(20), padding: "0 12px", background: TONE.bg, color: TONE.mute, whiteSpace: "nowrap" }}>{part.name}</div>
          <div key={part.word}>
            <div style={{ ...at(CARD.pad, 50, LEFT.w - 2 * CARD.pad), font: `700 58px/1.04 ${F.display}`, letterSpacing: TIGHT, whiteSpace: "nowrap" }}>
              <Rise from={from}>{part.title[0]}</Rise>
              <Rise from={from + 3}>{part.title[1]}</Rise>
            </div>
            <div style={{ ...at(CARD.pad, 204, LEFT.w - 2 * CARD.pad), font: `400 24px/1.4 ${F.display}`, color: TONE.mute, opacity: t(from + 6, from + 22) }}>{part.text}</div>
            <div style={{ position: "absolute", left: CARD.pad, right: CARD.pad, bottom: 30, display: "flex", flexDirection: "column", gap: 14, ...label(20), whiteSpace: "nowrap", opacity: t(from + 8, from + 24) }}>
              {part.states.map((state) => (
                <span key={state.say} style={{ color: state.on === on ? TONE.text : TONE.mute }}>
                  <span style={{ color: TONE.accent, opacity: state.on === on ? 1 : 0 }}>■ </span>
                  {state.say}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* the five parts, the current one in brackets */}
        <div style={{ ...at(LEFT.x, WORDS_Y, LEFT.w), display: "flex", justifyContent: "space-between", ...label(19), whiteSpace: "nowrap", opacity: t(4, 22) }}>
          {PARTS.map((each, i) => (
            <span key={each.word} style={{ color: i === p ? TONE.text : TONE.mute }}>
              <span style={{ color: TONE.accent, opacity: i === p ? 1 : 0 }}>[</span>
              {each.word}
              <span style={{ color: TONE.accent, opacity: i === p ? 1 : 0 }}>]</span>
            </span>
          ))}
        </div>

        {/* the app's facts, and where the screens come from */}
        <div style={at(RIGHT.x, SHEET_Y, RIGHT.w)}>
          <SheetRow first from={BEAT} item="Talks to" value="My own Hermes agents" labelWidth={span(1) + GUT} />
          <SheetRow from={BEAT + 6} item="Network" value="Private, over Tailscale" labelWidth={span(1) + GUT} />
          <SheetRow from={BEAT + 12} item="Voice" value="Live, over WebRTC" labelWidth={span(1) + GUT} />
          <SheetRow from={BAR} item="Stack" value="Kotlin, Compose without Material" labelWidth={span(1) + GUT} />
          <SheetRow from={BAR + 6} item="Designed" value="In Claude Design" labelWidth={span(1) + GUT} />
          <SheetRow from={2 * BAR} item="Built" value={`${Math.round(COMMITS * t(2 * BAR, 2 * BAR + 26, outExpo))} commits, ${TESTS} unit tests`} labelWidth={span(1) + GUT} hot />
        </div>
        <div style={{ ...at(RIGHT.x, WORDS_Y, RIGHT.w), font: `400 17px/1 ${F.display}`, color: TONE.mute, whiteSpace: "nowrap", opacity: t(BEAT, BEAT + 18) }}>Screens: the app on its sample data; live voice from its design prototype</div>
      </Ground>
    </ToneProvider>
  );
};
