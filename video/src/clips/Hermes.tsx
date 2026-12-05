import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { PAGES, pageOf } from "../film/pages";
import { GUT, Ground, HEAD_RULE, Rise, RunningHead, SheetRow, ToneProvider, at, clamp, col, inOut, outExpo, span, useT, type Tone, TIGHT } from "../swiss/system";
import { F, INKED, W } from "../theme";
import flow from "./hermes/flow.json";

// Hermes messenger: Maria's Android app for talking to the agents on her own Hermes host.
// Four bars, and not in the sites' form: the phone is the subject. It hangs whole from the head
// rule in the middle of the page, at half of its own pixels, and is used: the roster of ten
// bots, one conversation and its approval (the preview, the run, the receipt), the groups, one
// room, the menu, the cron jobs. Every change of screen follows a tap, drawn where it landed.
// On the left, what the app is and its facts; on the right, the six things the flow shows, each
// arriving with the screen it is said over.
//
// Footage: the built app on an emulator, on its built-in sample data, photographed step by step
// by scripts/capture-hermes.sh; hermes/flow.json says where each tap landed. The app has no
// transitions: a tap replaces the screen, and so does the film. The page's ground, hairline and
// text are the film's ink tone; the bots' hues exist only inside the phone.
// Facts: git and the manifests of the app's repository, its README, and what the app is designed
// in (src/data/apps-facts.json has the source of each).
export const HERMES_FRAMES = 4 * BAR;
const TONE: Tone = INKED;
const COMMITS = 193; // git rev-list --count HEAD
const TESTS = 281; // @Test in app/src/test at HEAD

// ---- the phone: the app's screen at half size, pixel for two pixels
const SCALE = 0.5;
const PHONE = { w: flow.size[0] * SCALE, h: flow.size[1] * SCALE, x: (W - flow.size[0] * SCALE) / 2, y: HEAD_RULE + 1 };
const FOOT = PHONE.y + PHONE.h;

// ---- the flow, in frames: the screen each step of the capture left arrives on a beat or a half
// beat (the menu's is a third of a beat after its tap), in the order the app was used
const ARRIVES = [0, 2 * BEAT, 5 * BEAT, 6 * BEAT, 8 * BEAT, 9 * BEAT, 10 * BEAT, 12 * BEAT + 9, 13 * BEAT, 14 * BEAT];
const TAP = 8; // a tap is drawn for this many frames before its screen arrives
const STEPS = flow.steps.map((step, i) => ({ ...step, at: ARRIVES[i] }));

// ---- what the flow shows, said beside it. Each arrives with a screen, by its place in the flow:
// the first four with the screen that shows them; Rooms with the list of rooms, a beat before one
// is opened; Cron with the menu its entry is tapped in, a beat before the jobs, which are the
// scene's last two beats and too short to read a new line over
const SAID: { word: string; line: string; step: number }[] = [
  { word: "Roster", line: "Ten bots, each with its own face", step: 0 },
  { word: "Preview", line: "Every action previews first, then asks", step: 1 },
  { word: "Run", line: "One tap, and only then it runs", step: 2 },
  { word: "Receipt", line: "Done, exit 0, and what it left behind", step: 3 },
  { word: "Rooms", line: "Several bots answering in one room", step: 5 },
  { word: "Cron", line: "A prompt on a schedule", step: 8 },
];
const TOP = 112;
const PITCH = 140;

export const Hermes = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const now = STEPS.filter((step) => step.at <= frame).length - 1;
  const next = STEPS[now + 1];
  const open = t(4, 30, inOut);
  // the tap that brings the next screen: a ring where the capture tapped
  const tap = next && "tap" in next && next.tap && frame >= next.at - TAP ? { x: next.tap.x * SCALE, y: next.tap.y * SCALE, k: interpolate(frame, [next.at - TAP, next.at], [0, 1], clamp) } : null;
  const said = SAID.filter((s) => STEPS[s.step].at <= frame).length - 1;

  return (
    <ToneProvider value={TONE}>
      <Ground>
        <RunningHead where="Hermes" what="Android messenger, 2026" page={pageOf("Hermes")} of={PAGES} enter />

        {/* the phone */}
        <div style={{ ...at(PHONE.x, PHONE.y, PHONE.w), height: PHONE.h, overflow: "hidden", clipPath: `inset(0 0 ${(1 - open) * 100}% 0)` }}>
          <Img src={staticFile(`captures/hermes/${STEPS[now].shot}.jpg`)} style={{ position: "absolute", left: 0, top: 0, width: PHONE.w, height: PHONE.h }} />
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

        {/* left: what it is, and its facts, ending on the phone's bottom edge */}
        <div style={{ ...at(col(0), TOP, span(4)), font: `700 56px/1.02 ${F.display}`, letterSpacing: TIGHT, whiteSpace: "nowrap" }}>
          <Rise from={4}>
            Android app<span style={{ color: TONE.accent }}>/</span>
          </Rise>
          <Rise from={8}>a private</Rise>
          <Rise from={12}>messenger</Rise>
        </div>
        <div style={at(col(0), FOOT - 6 * 56, span(4) - GUT)}>
          <SheetRow first from={BEAT} item="Talks to" value="My own Hermes agents" labelWidth={span(1) + GUT} />
          <SheetRow from={BEAT + 6} item="Network" value="Private, over Tailscale" labelWidth={span(1) + GUT} />
          <SheetRow from={BEAT + 12} item="Voice" value="Live, over WebRTC" labelWidth={span(1) + GUT} />
          <SheetRow from={BAR} item="Stack" value="Kotlin, Compose without Material" labelWidth={span(1) + GUT} />
          <SheetRow from={BAR + 6} item="Designed" value="In Claude Design" labelWidth={span(1) + GUT} />
          <SheetRow from={2 * BAR} item="Built" value={`${Math.round(COMMITS * t(2 * BAR, 2 * BAR + 26, outExpo))} commits, ${TESTS} unit tests`} labelWidth={span(1) + GUT} hot />
        </div>

        {/* right: what the flow shows, each line arriving with the screen SAID gives it */}
        {SAID.map((s, i) => {
          const from = Math.max(6, STEPS[s.step].at);
          const lit = i === said;
          return (
            <div key={s.word} style={at(col(8), TOP + i * PITCH, span(4))}>
              <div style={{ position: "absolute", left: -GUT / 2 - 3, top: 6, width: 3, height: 86, background: TONE.accent, opacity: lit ? t(from, from + 10) : 0 }} />
              <Rise from={from}>
                <div style={{ font: `700 64px/1 ${F.display}`, letterSpacing: TIGHT, whiteSpace: "nowrap", color: i <= said && !lit ? TONE.mute : TONE.text }}>{s.word}</div>
              </Rise>
              <div style={{ marginTop: 8, font: `400 21px/1.2 ${F.display}`, color: TONE.mute, whiteSpace: "nowrap", opacity: t(from + 6, from + 22) }}>{s.line}</div>
            </div>
          );
        })}
        <div style={{ ...at(col(8), FOOT - 17, span(4)), font: `400 17px/1 ${F.display}`, color: TONE.mute, opacity: t(BEAT, BEAT + 18) }}>Screens: the app on its built-in sample data</div>
      </Ground>
    </ToneProvider>
  );
};
