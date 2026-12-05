import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { ARCHIVO, F, H, INKED, W } from "../theme";

// The film's Swiss system (approved by Maria on the GitHub piece, 2026-12-04): one 12-column
// grid, a running head with a page index, very large figures, and negative space that is placed
// on purpose. Pages leave by a column wipe. Since the recut of 2026-12-05 it wears the page's
// design system (theme.ts: paper, ink, one vermillion) and the page's three rules for lines:
// ink is the frame (the rule under the running head, an axis a page stands on) and drawings;
// a hairline falls between the rows of a list and nowhere else; nothing else is ruled.

/** A chapter's colours: ground, hairline, text, secondary text, and the one accent. */
export type Tone = { bg: string; line: string; text: string; mute: string; accent: string };
const ToneContext = createContext<Tone>(INKED);
export const ToneProvider = ToneContext.Provider;
export const useTone = () => useContext(ToneContext);

// ---- the grid
export const M = 64;
export const GUT = 24;
export const COL = (W - 2 * M - 11 * GUT) / 12;
/** Left edge of column i (0 to 11). */
export const col = (i: number) => M + i * (COL + GUT);
/** Width of n columns and the gutters between them. */
export const span = (n: number) => n * COL + (n - 1) * GUT;
/** The rule under the running head; page content starts below it. */
export const HEAD_RULE = 76;

// ---- motion
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
export const inOut = Easing.bezier(0.65, 0, 0.35, 1);
/** Progress 0 to 1 between two frames of the current sequence. */
export const useT = () => {
  const frame = useCurrentFrame();
  return (from: number, to: number, easing = outExpo) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing });
};

// ---- type
/** The big figure, tight, with tabular numerals: Inter Tight bold as the page sets its giant line
 *  (or Archivo at its heaviest and widest). Words whose letters would touch at the default
 *  tracking (r before t, i before n) take a looser one. */
export const fig = (size: number, tracking = -0.045): CSSProperties =>
  ARCHIVO
    ? { font: `900 ${size}px/0.82 ${F.display}`, fontStretch: "112%", letterSpacing: `${tracking}em`, fontVariantNumeric: "tabular-nums" }
    : { font: `700 ${size}px/0.82 ${F.display}`, letterSpacing: `${tracking * 0.5}em`, fontVariantNumeric: "tabular-nums" };
/** Tracking of a statement (58 px and around) and of a display word: Inter Tight's letters touch where Archivo's did not. */
export const TIGHT = ARCHIVO ? "-0.035em" : "-0.015em";
export const TIGHTER = ARCHIVO ? "-0.04em" : "-0.02em";
/** A label or a datum, as the page sets them: mono, uppercase, open. In Archivo it stays plain text. */
export const label = (size: number): CSSProperties => (ARCHIVO ? { font: `400 ${size}px/1 ${F.display}` } : { font: `400 ${Math.round(size * 0.9)}px/1 ${F.label}`, letterSpacing: "0.04em", textTransform: "uppercase" });
export const at = (x: number, y: number, w?: number): CSSProperties => ({ position: "absolute", left: x, top: y, width: w });

/** A line of type rising out of its own baseline. */
export const Rise = ({ from, children, style }: { from: number; children: ReactNode; style?: CSSProperties }) => {
  const t = useT();
  return (
    <div style={{ overflow: "hidden", padding: "0 48px 0.24em", margin: "0 -48px -0.24em", ...style }}>
      <div style={{ transform: `translateY(${(1 - t(from, from + 26)) * 106}%)` }}>{children}</div>
    </div>
  );
};

/** The running head: who, where, what, and which page. `enter` draws it in; otherwise it is simply there. */
export const RunningHead = ({ where, what, page, of, enter }: { where: string; what: string; page: number; of: number; enter?: boolean }) => {
  const t = useT();
  const tone = useTone();
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    <>
      <div style={{ ...at(col(0), 38, span(12)), display: "grid", gridTemplateColumns: "repeat(4, 1fr)", columnGap: GUT, font: `400 22px/1 ${F.display}`, opacity: enter ? t(2, 20) : 1 }}>
        <b>Maria Martins</b>
        <span style={{ ...label(22), color: tone.mute, alignSelf: "center" }}>{where}</span>
        <span style={{ ...label(22), color: tone.mute, alignSelf: "center" }}>{what}</span>
        <span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
          <b>
            {page < 10 ? "0" : ""}
            {page}
          </b>{" "}
          <span style={{ color: tone.mute }}>/ {two(of)}</span>
        </span>
      </div>
      <div style={{ ...at(col(0), HEAD_RULE, span(12)), height: 1, background: tone.text, transformOrigin: "left", transform: `scaleX(${enter ? t(0, 30) : 1})` }} />
    </>
  );
};

/** One row of a fact sheet: a label, a value, and the hairline that parts it from the row above (`first` has none). */
export const SheetRow = ({ from, item, value, hot, first, labelWidth = span(2) + GUT }: { from: number; item: string; value: ReactNode; hot?: boolean; first?: boolean; labelWidth?: number }) => {
  const t = useT();
  const tone = useTone();
  const text = t(from + 4, from + 22);
  return (
    <div style={{ position: "relative", display: "grid", gridTemplateColumns: `${labelWidth}px 1fr`, alignItems: "center", height: 56, font: `400 23px/1 ${F.display}` }}>
      {!first && <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 1, background: tone.line, transformOrigin: "left", transform: `scaleX(${t(from, from + 20)})` }} />}
      <b style={{ opacity: text, transform: `translateX(${(1 - text) * 14}px)` }}>{item}</b>
      <span style={{ opacity: text, color: hot ? tone.accent : tone.mute, transform: `translateX(${(1 - text) * 14}px)` }}>{value}</span>
    </div>
  );
};

/** A full frame in the chapter's ground colour. */
export const Ground = ({ children, style }: { children?: ReactNode; style?: CSSProperties }) => {
  const tone = useTone();
  return <AbsoluteFill style={{ background: tone.bg, color: tone.text, fontFamily: F.display, ...style }}>{children}</AbsoluteFill>;
};

/** How long a column wipe takes, in frames. */
export const WIPE = 14;
/** Clip path for a page leaving column by column, from the left, each column emptying upward. */
export const columnWipe = (frame: number, start: number): string => {
  const points = ["0px 0px", `${W}px 0px`];
  for (let i = 11; i >= 0; i--) {
    const p = interpolate(frame, [start + i * 0.45, start + i * 0.45 + 8], [0, 1], { ...clamp, easing: inOut });
    const bottom = H * (1 - p);
    points.push(`${((i + 1) * W) / 12}px ${bottom}px`, `${(i * W) / 12}px ${bottom}px`);
  }
  return `polygon(${points.join(", ")})`;
};
