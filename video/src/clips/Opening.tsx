import { interpolate, useCurrentFrame } from "remotion";
import { BAR } from "../film/beats";
import { Ground, HEAD_RULE, M, Rise, RunningHead, ToneProvider, at, clamp, col, fig, inOut, span, useT, type Tone } from "../swiss/system";
import { F, H, W } from "../theme";

// The film's first page: the grid itself draws in, the name lands on it, and the contents of
// the film count in under it. Paper and ink; the one accent is the gold of the CR7 mark, which
// the film ends on (assets/logo/README.md).
export const OPENING_FRAMES = 2 * BAR;
const TONE: Tone = { bg: "#f4f2ee", line: "#cbc7be", text: "#0a0a0a", mute: "#7a756d", accent: "#867747" };

/** The film in order. The nine projects carry their page number; the last two are not projects. */
const CONTENTS: [string, string][] = [
  ["01", "App V2"],
  ["02", "Desk"],
  ["03", "Hermes"],
  ["04", "IMACX"],
  ["05", "Jocril"],
  ["06", "Girly Things"],
  ["07", "Aresta"],
  ["08", "SnapShift"],
  ["09", "Flow Party"],
  ["", "GitHub, 2026"],
  ["", "The CR7 logo"],
];

const NAME = 413; // the size at which "Martins" spans the twelve columns at this tracking
const TRACK = -0.012; // looser than the figures: at the default the r runs into the t and the i into the n
const INSET = NAME * 0.072; // the M's side bearing, so its stem stands on the margin
const TOP = 133;
const AXIS = 836;
const ROW = 46;

export const Opening = () => {
  const frame = useCurrentFrame();
  const t = useT();
  return (
    <ToneProvider value={TONE}>
      <Ground>
        {/* the twelve columns, drawn from the head rule down to the axis */}
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 13 }, (_, i) => {
            const x = i === 12 ? W - M : col(i);
            const p = interpolate(frame, [i * 1.4, i * 1.4 + 24], [0, 1], { ...clamp, easing: inOut });
            return <line key={i} x1={x} y1={HEAD_RULE} x2={x} y2={HEAD_RULE + (AXIS - HEAD_RULE) * p} stroke={TONE.line} strokeWidth={1} />;
          })}
          <line x1={col(0)} y1={AXIS} x2={col(0) + span(12) * t(44, 74)} y2={AXIS} stroke={TONE.text} strokeWidth={1} />
        </svg>
        <RunningHead where="Lisbon" what="Selected work, 2026" page={0} of={9} enter />

        <Rise from={14} style={at(col(0) - INSET, TOP)}>
          <div style={fig(NAME, TRACK)}>Maria</div>
        </Rise>
        <Rise from={30} style={at(col(0) - INSET, TOP + NAME * 0.82)}>
          <div style={fig(NAME, TRACK)}>Martins</div>
        </Rise>

        {/* what the film is, low on the left */}
        <div style={{ ...at(col(0), AXIS + 28), font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em", opacity: t(50, 68) }}>
          Selected work<span style={{ color: TONE.accent }}>/</span> 2026
        </div>
        <div style={{ ...at(col(0), AXIS + 106, span(6)), font: `400 23px/1.45 ${F.display}`, color: TONE.mute, opacity: t(58, 78) }}>
          Three apps, five sites, a game and one logo.
          <br />
          Designed and built with a fleet of coding agents: <b style={{ color: TONE.text }}>Claude, Codex, Grok</b>.
        </div>

        {/* the contents, three columns of four, counted in */}
        {CONTENTS.map(([no, name], i) => {
          const from = 62 + i * 5;
          const p = t(from, from + 16);
          const x = col(6 + Math.floor(i / 4) * 2);
          const y = AXIS + 1 + (i % 4) * ROW;
          return (
            <div key={name} style={{ ...at(x, y, span(2)), height: ROW, display: "flex", alignItems: "center", gap: 14, font: `400 21px/1 ${F.display}`, borderBottom: `1px solid ${TONE.line}`, boxSizing: "border-box", clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` }}>
              <span style={{ width: 30, color: no ? TONE.mute : TONE.accent, fontVariantNumeric: "tabular-nums", fontWeight: no ? 400 : 700 }}>{no || "/"}</span>
              <b>{name}</b>
            </div>
          );
        })}
      </Ground>
    </ToneProvider>
  );
};
