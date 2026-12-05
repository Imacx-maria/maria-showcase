import type { ReactNode } from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import cut from "../film/cut.json";
import { GUT, HEAD_RULE, Rise, SheetRow, ToneProvider, at, clamp, col, fig, inOut, span, useT, type Tone } from "../swiss/system";
import { F } from "../theme";

// The film's last page. A night apron, the aircraft, a push-in along the fuselage until the
// painted CR7 logo fills the frame; on the beat the paint becomes the drawing: the vector
// sits exactly over the painted one and the ground turns to paper. The logo then takes its
// place on the grid and the page says who designed it and whose work the rest is. Last, a
// figure jumps in beside it and lands in Cristiano Ronaldo's celebration: "Siu".
// The claim is the logo and the brand image, never the brand: that is Museu CR7's (Maria,
// 2026-12-05). The figure is a pictogram drawn for this film in the logo's own stencil
// language (same stroke, same gaps, one leg on the slant of the 7); it traces nothing.
// Footage: scripts/jet-frames.sh (from 3d/jet/frames). Fit: scripts/fit-mark.py.
/** The beat the picture cuts on; the score lands its hit on the same entry of cut.json. The shot is 270 frames, so it is beat 15. */
const JET = (cut.find((part) => part.id === "Closing")?.hit ?? 15) * BEAT;
export const CLOSING_FRAMES = 7 * BAR;

const NIGHT: Tone = { bg: "#000000", line: "rgba(244, 242, 238, 0.24)", text: "#f4f2ee", mute: "#8f8b84", accent: "#b3a160" };
const PAPER: Tone = { bg: "#f4f2ee", line: "#cbc7be", text: "#0a0a0a", mute: "#7a756d", accent: "#867747" };

// ---- the mark (assets/logo/cr7-mark-black-gold.svg)
const VB = { x: 23.29, y: 122.77, w: 323.72, h: 190.51 };
/** The letters start this far inside the viewBox, and the cap line this far down. */
const INK = { left: 29.64 - VB.x, top: 134.8 - VB.y, width: 335.01 - 29.64 };
/** The mark is drawn at K pixels per unit, so it stays sharp when it fills the frame. */
const K = 4;
/** SVG units to frame pixels, on the last frame of the shot: a homography, because the mark is
 *  painted on a cylinder and seen through a lens. */
const FIT = [
  [4.160657250668656, -0.0395123621158763, 34.60912982507154],
  [-0.0114012196352358, 4.09939674026133, -364.0997769502157],
  [-0.00001379702570609974, -0.00007967114880558006, 1],
];
type M3 = number[][];
const mul = (a: M3, b: M3): M3 => a.map((row) => b[0].map((_, j) => row.reduce((sum, v, k) => sum + v * b[k][j], 0)));
/** The same, from the pixels of the K-scaled drawing. */
const PAINTED = mul(FIT, [
  [1 / K, 0, VB.x],
  [0, 1 / K, VB.y],
  [0, 0, 1],
]);
/** On the page: the letters start on the first column and span four; the figure takes the next two. */
const UNIT = span(4) / INK.width;
const MARK_TOP = 128;
const PLACED: M3 = [
  [UNIT / K, 0, col(0) - INK.left * UNIT],
  [0, UNIT / K, MARK_TOP - INK.top * UNIT],
  [0, 0, 1],
];
const matrix3d = (m: M3) => {
  const n = m.map((row) => row.map((v) => v / m[2][2]));
  return `matrix3d(${n[0][0]}, ${n[1][0]}, 0, ${n[2][0]}, ${n[0][1]}, ${n[1][1]}, 0, ${n[2][1]}, 0, 0, 1, 0, ${n[0][2]}, ${n[1][2]}, 0, 1)`;
};

const Mark = ({ p }: { p: number }) => {
  const m = PAINTED.map((row, i) => row.map((v, j) => v + (PLACED[i][j] - v) * p));
  return (
    <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} width={VB.w * K} height={VB.h * K} style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: matrix3d(m) }}>
      <path
        fill="#0a0a0a"
        d="M89.71 135.05 A60.07 64.16 0 0 0 89.71 262.81 L89.71 243.49 A40.9 44.99 0 0 1 89.71 154.37 Z M97.26 134.8 A60.07 64.16 0 0 1 143.91 161.14 L127.8 171.53 A40.9 44.99 0 0 0 97.26 153.99 Z M97.26 263.06 A60.07 64.16 0 0 0 143.91 236.72 L127.8 226.33 A40.9 44.99 0 0 1 97.26 243.87 Z M151.47 137 H169.67 V261 H151.47 Z M179.53 137 H201.84 A37.08 37.96 0 0 1 210.98 211.76 L243.74 261 H220.17 L188.19 212.93 H179.53 V194.73 H201.84 A16.93 19.76 0 0 0 201.84 155.2 H179.53 Z M244.94 137 H305.47 L296.95 155.2 H244.94 Z"
      />
      <path fill="#867747" d="M316.47 137 H335.01 L258.04 301.27 H239.49 Z" />
    </svg>
  );
};

// ---- the figure, in the logo's units: 150 wide, as tall as the logo from its cap line to the foot of the 7
const SLANT = (Math.atan((335.01 - 258.04) / (301.27 - 137)) * 180) / Math.PI; // the 7's stroke, from the vertical
const LIMB = 17; // the stroke of the letters
const FIGURE = { w: 150, h: 301.27 - 134.8, x: col(4) + 30, pad: 80 };
/** How far the jump has come: 0 under the page, 1 landed. */
const Figure = ({ p, land }: { p: number; land: number }) => {
  const up = Math.min(1, p / 0.62); // the rise to the top of the jump
  const down = Math.max(0, (p - 0.62) / 0.38); // the fall to the landing
  const lift = p < 0.62 ? 190 * (1 - up) * (1 - up) - 20 * up : -20 * (1 - down * down);
  const arms = 122 + (SLANT + 19 - 122) * down * down; // thrown out and up in the air, down and out on landing
  const legs = 7 + (SLANT - 7) * down; // together in the air, apart on the ground
  const squash = 1 - 0.07 * land * (1 - land) * 4; // the knees take the landing
  const limb = (x: number, y: number, deg: number, from: number, to: number, fill = "#0a0a0a") => <rect x={-LIMB / 2} y={from} width={LIMB} height={to - from} fill={fill} transform={`translate(${x} ${y}) rotate(${deg})`} />;
  return (
    <div style={{ ...at(FIGURE.x - FIGURE.pad, MARK_TOP - 200), width: FIGURE.w * UNIT + 2 * FIGURE.pad, height: 200 + FIGURE.h * UNIT + 2, overflow: "hidden" }}>
      <svg viewBox={`${-FIGURE.w / 2} 0 ${FIGURE.w} ${FIGURE.h}`} width={FIGURE.w * UNIT} height={FIGURE.h * UNIT} style={{ position: "absolute", left: FIGURE.pad, top: 200, overflow: "visible", transformOrigin: "50% 100%", transform: `translateY(${lift * UNIT}px) scaleY(${squash})` }}>
        <circle cx={0} cy={11.5} r={11} fill="#0a0a0a" />
        {/* the chest, wide at the shoulders */}
        <path d="M-27 28 H27 L13 82 H-13 Z" fill="#0a0a0a" />
        {limb(-32, 31, arms, 9, 74, "#0a0a0a")}
        {limb(32, 31, -arms, 9, 74, "#0a0a0a")}
        {/* the leg that stands on the slant of the 7 takes its gold */}
        {limb(-7, 84, legs, 7, 90, "#867747")}
        {limb(7, 84, -legs, 7, 90)}
      </svg>
    </div>
  );
};

/** The running head of a page that is not a project: the slash stands where the page number does. */
const Head = ({ tone, opacity }: { tone: Tone; opacity: number }) => (
  <div style={{ opacity }}>
    <div style={{ ...at(col(0), 38, span(12)), display: "grid", gridTemplateColumns: "repeat(4, 1fr)", columnGap: GUT, font: `400 19px/1 ${F.display}`, color: tone.text }}>
      <b>Maria Martins</b>
      <span style={{ color: tone.mute }}>Lisbon</span>
      <span style={{ color: tone.mute }}>The CR7 logo</span>
      <b style={{ textAlign: "right", color: tone.accent }}>/</b>
    </div>
    <div style={{ ...at(col(0), HEAD_RULE, span(12)), height: 1, background: tone.line }} />
  </div>
);

const NAME = 228; // the size at which "Maria Martins" spans the twelve columns at this tracking
const TRACK = -0.012; // as on the first page: at the figures' tracking the r runs into the t
const AXIS = 836; // the same axis as the film's first page
const ROW = 46;
const FIND: [string, ReactNode][] = [
  ["GitHub", "github.com/Imacx-maria"],
  ["X", "@MariaMartinsPT"],
  ["Source", "github.com/Imacx-maria/maria-showcase"],
  ["Made for", "Grok for Builders, December 2026"],
];

const SHEET_LABEL = 214;
/** The jump starts a beat and a half before it lands, and it lands on a beat, when the page has been read; the score lands with it ("land" in cut.json). */
const SIU = (cut.find((part) => part.id === "Closing")?.land ?? 22) * BEAT;
const JUMP = SIU - 26;

export const Closing = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const shot = Math.min(frame, JET - 1);
  const paper = frame >= JET;
  const c = JET; // everything on paper is timed from the cut
  const caption = t(16, 36) * (1 - t(82, 96, inOut));
  return (
    <AbsoluteFill style={{ background: paper ? PAPER.bg : NIGHT.bg, fontFamily: F.display, color: PAPER.text }}>
      {!paper && (
        <>
          <Img src={staticFile(`captures/jet/f${String(shot).padStart(5, "0")}.jpg`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: interpolate(frame, [0, 12], [0, 1], clamp) }} />
          {/* the line the first page left open: "Three apps, five sites, a game and one logo." */}
          <div style={{ ...at(col(0), 108), color: NIGHT.text, opacity: caption, transform: `translateY(${(1 - t(16, 40)) * 16}px)` }}>
            <div style={{ font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em" }}>
              And one logo<span style={{ color: NIGHT.accent }}>/</span>
            </div>
            <div style={{ marginTop: 18, font: `400 23px/1.45 ${F.display}`, color: NIGHT.mute }}>
              Designed for Museu CR7, the museum of Cristiano Ronaldo.
              <br />
              It flies on his jet, forward of the door.
            </div>
          </div>
        </>
      )}

      {paper && (
        <ToneProvider value={PAPER}>
          <Mark p={interpolate(frame, [c + 9, c + 41], [0, 1], { ...clamp, easing: inOut })} />
          <div style={{ ...at(col(0), AXIS, span(12)), height: 1, background: PAPER.text, transformOrigin: "left", transform: `scaleX(${t(c + 26, c + 54)})` }} />

          {/* whose work is whose */}
          <div style={{ ...at(col(7), MARK_TOP - 6, span(5)) }}>
            <div style={{ font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em", opacity: t(c + 28, c + 46), paddingBottom: 26, borderBottom: `1px solid ${PAPER.line}` }}>
              I designed this logo<span style={{ color: PAPER.accent }}>/</span>
            </div>
            <SheetRow from={c + 34} item="Logo, brand image" value="Maria Martins" hot labelWidth={SHEET_LABEL} />
            <SheetRow from={c + 38} item="Made for" value="Museu CR7, Cristiano Ronaldo's museum" labelWidth={SHEET_LABEL} />
            <SheetRow from={c + 42} item="Aircraft" value="A model built for this film" labelWidth={SHEET_LABEL} />
            <SheetRow from={c + 46} item="Livery" value="“Carboneum”, by Happy Design" labelWidth={SHEET_LABEL} />
            <SheetRow from={c + 50} item="Film" value="Rendered from code: React, Blender, Python" labelWidth={SHEET_LABEL} />
          </div>

          {/* the celebration: the jump, and its name when the feet touch */}
          <Figure p={interpolate(frame, [JUMP, SIU], [0, 1], clamp)} land={interpolate(frame, [SIU, SIU + 9], [0, 1], clamp)} />
          <div style={at(FIGURE.x, MARK_TOP + FIGURE.h * UNIT + 30)}>
            <Rise from={SIU - 4}>
              <div style={{ font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em" }}>
                Siu<span style={{ color: PAPER.accent }}>/</span>
              </div>
            </Rise>
            <div style={{ marginTop: 12, font: `400 19px/1 ${F.display}`, color: PAPER.mute, whiteSpace: "nowrap", opacity: t(SIU + 2, SIU + 20) }}>Cristiano Ronaldo's celebration</div>
          </div>

          <Rise from={c + 32} style={at(col(0) - NAME * 0.072, AXIS - 24 - NAME * 0.82)}>
            <div style={{ ...fig(NAME, TRACK), whiteSpace: "nowrap" }}>Maria Martins</div>
          </Rise>

          {/* the strip under the axis, as on the first page: what this was, and where to find her */}
          <div style={{ ...at(col(0), AXIS + 28), font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em", opacity: t(c + 40, c + 58) }}>
            Selected work<span style={{ color: PAPER.accent }}>/</span> 2026
          </div>
          <div style={{ ...at(col(0), AXIS + 106, span(5)), font: `400 23px/1.45 ${F.display}`, color: PAPER.mute, opacity: t(c + 46, c + 66) }}>
            Every frame of this film is rendered from code.
            <br />
            The source is public.
          </div>
          {FIND.map(([label, value], i) => {
            const from = c + 48 + i * 5;
            const p = t(from, from + 16);
            return (
              <div key={label} style={{ ...at(col(6), AXIS + 1 + i * ROW, span(6)), height: ROW, display: "grid", gridTemplateColumns: `30px ${span(2) - 30 - 14}px 1fr`, columnGap: 14, alignItems: "center", font: `400 21px/1 ${F.display}`, borderBottom: `1px solid ${PAPER.line}`, boxSizing: "border-box", clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` }}>
                <b style={{ color: PAPER.accent }}>/</b>
                <span style={{ color: PAPER.mute }}>{label}</span>
                <b>{value}</b>
              </div>
            );
          })}
        </ToneProvider>
      )}
      <Head tone={paper ? PAPER : NIGHT} opacity={interpolate(frame, [8, 26], [0, 1], clamp)} />
    </AbsoluteFill>
  );
};
