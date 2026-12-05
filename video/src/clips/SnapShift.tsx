import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { PAGES, pageOf } from "../film/pages";
import { Ground, HEAD_RULE, Rise, RunningHead, SheetRow, ToneProvider, at, clamp, col, fig, span, useT, type Tone, TIGHT } from "../swiss/system";
import { F, H, INKED, W } from "../theme";
import telemetry from "./snapshift/telemetry.json";

// SnapShift: a browser game that teaches Git, the one chapter in real-time 3D.
//
// The play runs from the first frame as a wide strip, edge to edge under the running head, on
// the game's own dark ink. The type lives in the band under it, where it can always be read,
// and the band has one slot: a small line on top, and one thing set as wide as the grid allows,
// standing on the bottom edge of the frame.
//   bar 1  the slot holds the name; the line over it is the game's own file count, which ticks
//          as the courier paints the banner (beat 1) and latches the bridge (beat 2)
//   bar 2  the courier dives on the downbeat; the name sinks out through the frame and the
//          courier's speed rises in its place, read from the game on every frame. A rule runs
//          from the figure along the edge of the picture and climbs to the courier's feet, and
//          follows it. What the game is goes on the right, small.
// The empty part is the sea in the picture, and in bar 2 the band between the figure and the
// sheet: the figure changes width as the courier moves, and that space is its room.
//
// Footage: the game's production build (the bundle the live site serves), played by keyboard on
// a virtual clock (scripts/capture-snapshift.sh). Speed, screen position and file counts come
// out of the same run (snapshift/telemetry.json), so the figures and the picture cannot drift.
// Colours are the game's own CSS variables: --ink, --cream, --coral, and its muted sage.
const TONE: Tone = INKED;

export const SNAPSHIFT_FRAMES = 2 * BAR;

// ---- the strip: 716 rows of the 1080 filmed, chosen so the picture holds the world, the
// courier and the game's own key prompt, and none of its corner panels is cut in half
const SHOT = { rows: 1080, from: 286, frames: telemetry.speed.length };
const STRIP = { y: HEAD_RULE + 1, h: 716 };
const BAND = STRIP.y + STRIP.h; // 793: where the picture ends and the band begins
const LABEL = BAND + 14; // the small line on top of the band
const LAST_RULE = H - 40; // the sheet's last rule

// ---- the big figure's own metrics (swiss/system.tsx, fig), so type sits on lines and not near them
const BASELINE = 0.744; // of the size, down from the top of a fig() box
const SLOT = 334; // at this size the name's ink is exactly twelve columns wide
const SLOT_TOP = H - 0.7 * SLOT; // 846: the top of the name and of the figure
const INK = 0.043; // the left side bearing of the S, in em
const FIGURE_INSET = 14; // and of a tabular numeral at that size, in px

const DIVE = BAR; // the downbeat of bar 2: the courier dives and the band changes
const frameSrc = (n: number) => staticFile(`captures/snapshift/play/f${String(n).padStart(5, "0")}.jpg`);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The frames on which the game's count of changed files moved, so each new count can rise on its own beat. */
const CHANGES = telemetry.changed.reduce<number[]>((hit, c, i) => (i === 0 || c !== telemetry.changed[i - 1] ? [...hit, i] : hit), []);

const Play = () => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 0, top: STRIP.y, width: W, height: STRIP.h, overflow: "hidden" }}>
      <Img src={frameSrc(Math.min(frame, SHOT.frames - 1))} style={{ position: "absolute", left: 0, top: -SHOT.from, width: W, height: SHOT.rows }} />
    </div>
  );
};

const label = { font: `400 21px/1 ${F.display}`, whiteSpace: "nowrap" } as const;

/** The band's slot: type at the size of the name, standing on the bottom edge of the frame; `away` (0 to 1) sinks it through that edge. */
const Slot = ({ children, away, inset }: { children: string; away: number; inset: number }) => (
  <div style={{ position: "absolute", left: 0, top: BAND, width: W, height: H - BAND, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: col(0) - inset, top: H - BAND - BASELINE * SLOT, ...fig(SLOT), fontVariantNumeric: "proportional-nums", whiteSpace: "nowrap", transform: `translateY(${away * (H - BAND)}px)` }}>{children}</div>
  </div>
);

/** Bar 1: the name on the edge of the frame, under the game's own count of changed files. */
const Title = () => {
  const frame = useCurrentFrame();
  const t = useT();
  if (frame >= DIVE) return null;
  // it drops, gathering speed, and is gone one frame before the bar; the figure starts up as it leaves
  const sink = interpolate(frame, [DIVE - 10, DIVE - 1], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const since = CHANGES.reduce((hit, f) => (frame >= f ? f : hit), 0);
  const changed = telemetry.changed[Math.min(frame, SHOT.frames - 1)];
  const staged = telemetry.staged[Math.min(frame, SHOT.frames - 1)];
  return (
    <>
      <Slot away={1 - t(2, 30) + sink} inset={INK * SLOT}>
        SnapShift
      </Slot>
      {/* the game's own status line, in the game's own words */}
      <div style={{ ...at(col(0), LABEL), ...label, display: "flex", opacity: t(8, 24) * (1 - sink) }}>
        <b>Working area</b>
        <span style={{ color: TONE.accent, fontWeight: 700 }}>/</span>
        <Rise key={since} from={since === 0 ? -40 : since} style={{ marginLeft: 8 }}>
          <span style={{ fontVariantNumeric: "tabular-nums" }}>{plural(changed, "unstaged file", "unstaged files")},</span>
        </Rise>
        <span style={{ color: TONE.mute, marginLeft: 7 }}>{plural(staged, "staged change", "staged changes")}</span>
      </div>
    </>
  );
};

/** Bar 2: the courier's speed in the name's place, tied to the courier by a line; what the game is, on the right. */
const Telemetry = () => {
  const frame = useCurrentFrame();
  const t = useT();
  if (frame < DIVE - 1) return null;
  const now = Math.min(frame, SHOT.frames - 1);
  const [x, feet] = telemetry.feet[now];
  const y = feet - SHOT.from + STRIP.y;
  // the rule reaches the courier as it lands (the half beat), the line is on its feet by the next beat
  const rule = t(DIVE, DIVE + 12);
  const climb = t(DIVE + 6, DIVE + BEAT);
  return (
    <>
      {/* from the figure along the edge of the picture, then up to the courier's feet */}
      <div style={{ position: "absolute", left: col(0), top: BAND - 1, width: (x + 1 - col(0)) * rule, height: 2, background: TONE.accent }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 2, height: (BAND - y) * climb, background: TONE.accent, transform: `translate(${x - 1}px, ${BAND - (BAND - y) * climb}px)` }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 28, height: 2, background: TONE.accent, opacity: t(DIVE + BEAT - 3, DIVE + BEAT + 2), transform: `translate(${x - 14}px, ${y - 1}px)` }} />

      <Slot away={1 - t(DIVE - 1, DIVE + 19)} inset={FIGURE_INSET}>
        {telemetry.speed[now].toFixed(1)}
      </Slot>
      <div style={{ ...at(col(0), LABEL), ...label, opacity: t(DIVE + 4, DIVE + 20) }}>
        <b>Courier speed</b>
        <span style={{ color: TONE.accent, fontWeight: 700 }}>/</span> <span style={{ color: TONE.mute }}>metres per second, read from the game</span>
      </div>

      <Rise from={DIVE + 4} style={at(col(6), SLOT_TOP - 9)}>
        <div style={{ font: `700 58px/1 ${F.display}`, letterSpacing: TIGHT, whiteSpace: "nowrap" }}>
          SnapShift<span style={{ color: TONE.accent }}>/</span> a game that teaches Git
        </div>
      </Rise>
      <div style={at(col(6), LAST_RULE - 2 * 56, span(6))}>
        <SheetRow first from={DIVE + BEAT / 2} item="Teaches" value="Change, diff, stage, commit, history" />
        <SheetRow from={DIVE + BEAT} item="Built with" value="Three.js, TypeScript, 27 models made in Blender" />
      </div>
    </>
  );
};

export const SnapShift = () => (
  <ToneProvider value={TONE}>
    <Ground>
      <Play />
      <Title />
      <Telemetry />
      <RunningHead where="snapshift-ecru.vercel.app" what="Browser game, 2026" page={pageOf("SnapShift")} of={PAGES} enter />
    </Ground>
  </ToneProvider>
);
