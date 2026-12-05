import type { ReactNode } from "react";
import { AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { F, H, W } from "../theme";
import { GUT, HEAD_RULE, Ground, Rise, RunningHead, SheetRow, ToneProvider, WIPE, at, clamp, col, columnWipe, fig, inOut, outExpo, span, useT, useTone, type Tone } from "./system";

// One project, in three beats, on the film's grid:
//   title   the name on top, a fact sheet low on the left, and the product as a plate that runs
//           off the lower right of the frame
//   screens the plate opens to the full width under the running head and the product plays;
//           screens change by the column wipe, and the head names each one
//   close   the plate shrinks into a contact sheet of every screen, under one big figure

export type Take = { take: string; frames: number; label: string };
export type Chapter = {
  tone: Tone;
  /** Position in the film, for the running head. */
  index: number;
  of: number;
  name: string;
  nameSize: number;
  /** One line under the name; the accent slash sits between the two halves. */
  statement: [string, string];
  where: string;
  kind: string;
  rows: { item: string; value: string; hot?: boolean }[];
  /** Folder under public/captures: `<take>/f00000.jpg` and `screens/<name>.jpg`. */
  captures: string;
  screens: Take[];
  closing: { figure: number; caption: [string, string]; tiles: { src: string; label: string }[]; landOn: number };
  /** Frames for each part; the film's cut sets these on the beat grid. */
  timing?: Partial<Timing>;
};

// ---- timing, in frames
type Timing = {
  /** The plate starts to open. */
  title: number;
  open: number;
  /** Each screen after the first; the first also plays through the opening. */
  screen: number;
  close: number;
  hold: number;
};
const TIMING: Timing = { title: 72, open: 26, screen: 46, close: 30, hold: 64 };
const timing = (c: Chapter): Timing => ({ ...TIMING, ...c.timing });
export const chapterFrames = (c: Chapter) => {
  const t = timing(c);
  return t.title + t.open + c.screens.length * t.screen + t.close + t.hold;
};

// ---- geometry
const AXIS = 800; // the line the fact sheet hangs from, as on the GitHub year page
const PLATE = { x: col(6), y: 556, w: 1120 }; // on the title page: runs off the right and the bottom
const FULL = { x: 0, y: HEAD_RULE + 1, w: W };
const TILE_W = span(2);
const TILE_H = (TILE_W * 9) / 16;
/** Tiles sit six to a row; a single row takes the lower of the two positions. */
const tile = (i: number, count: number) => ({ x: col((i % 6) * 2), y: 650 + (Math.floor(i / 6) + (count > 6 ? 0 : 1)) * (TILE_H + 58), w: TILE_W });
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

const frameSrc = (c: Chapter, take: string, n: number) => staticFile(`${c.captures}/${take}/f${String(n).padStart(5, "0")}.jpg`);

const TitlePage = ({ c }: { c: Chapter }) => {
  const t = useT();
  const tone = useTone();
  return (
    <Ground>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <line x1={col(0)} y1={AXIS} x2={col(0) + (PLATE.x - GUT - col(0)) * t(6, 40)} y2={AXIS} stroke={tone.line} strokeWidth={1} />
      </svg>
      <Rise from={2} style={at(col(0) - 10, 118)}>
        <div style={{ ...fig(c.nameSize), whiteSpace: "nowrap" }}>{c.name}</div>
      </Rise>
      <div style={{ ...at(col(0), 452), font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em", opacity: t(14, 34) }}>
        {c.statement[0]}
        <span style={{ color: tone.accent }}>/</span> {c.statement[1]}
      </div>
      <div style={at(col(0), AXIS, span(4))}>
        {c.rows.map((row, i) => (
          <SheetRow key={row.item} from={22 + i * 7} item={row.item} value={row.value} hot={row.hot} labelWidth={span(1) + GUT} />
        ))}
      </div>
    </Ground>
  );
};

const ClosingPage = ({ c, skip }: { c: Chapter; skip: number }) => {
  const t = useT();
  const tone = useTone();
  const count = Math.round(c.closing.figure * t(0, 40));
  return (
    <Ground>
      <Rise from={0} style={at(col(0) - 10, 118)}>
        <div style={fig(372)}>{count.toLocaleString("en-US")}</div>
      </Rise>
      <div style={{ ...at(col(0), 452), font: `700 58px/1 ${F.display}`, letterSpacing: "-0.035em", opacity: t(10, 30) }}>
        {c.closing.caption[0]}
        <span style={{ color: tone.accent }}>/</span> {c.closing.caption[1]}
      </div>
      {c.closing.tiles.map((item, i) => {
        const r = tile(i, c.closing.tiles.length);
        const from = 4 + (i % 6) * 3 + Math.floor(i / 6) * 5;
        const p = t(from, from + 24);
        return (
          <div key={item.src}>
            {i !== skip && (
              <div style={{ ...at(r.x, r.y, r.w), height: TILE_H, overflow: "hidden", clipPath: `inset(${(1 - p) * 100}% 0 0 0)` }}>
                <Img src={staticFile(`${c.captures}/screens/${item.src}.jpg`)} style={{ width: "100%", display: "block" }} />
              </div>
            )}
            <div style={{ ...at(r.x, r.y + TILE_H + 12, r.w), font: `400 17px/1 ${F.display}`, color: i === skip ? tone.text : tone.mute, opacity: t(from + 10, from + 28) }}>{item.label}</div>
          </div>
        );
      })}
    </Ground>
  );
};

export const ProjectChapter = ({ c }: { c: Chapter }) => {
  const frame = useCurrentFrame();
  const n = c.screens.length;
  const { title: TITLE, open: OPEN, screen: SCREEN, close: CLOSE } = timing(c);
  const opened = TITLE + OPEN;
  const closeAt = opened + n * SCREEN; // the plate starts to shrink
  const end = chapterFrames(c);
  // where each screen starts; the first one is already playing on the title page
  const starts = c.screens.map((_, i) => (i === 0 ? 0 : opened + i * SCREEN));
  const ends = c.screens.map((_, i) => (i === n - 1 ? end : opened + (i + 1) * SCREEN));
  const current = starts.reduce((hit, s, i) => (frame >= s ? i : hit), 0);

  const open = interpolate(frame, [TITLE, opened], [0, 1], { ...clamp, easing: inOut });
  const close = interpolate(frame, [closeAt, closeAt + CLOSE], [0, 1], { ...clamp, easing: inOut });
  const enter = interpolate(frame, [12, 44], [0, 1], { ...clamp, easing: outExpo });
  const land = tile(c.closing.landOn, c.closing.tiles.length);
  const rect = {
    x: mix(mix(PLATE.x, FULL.x, open), land.x, close),
    y: mix(mix(PLATE.y, FULL.y, open), land.y, close),
    w: mix(mix(PLATE.w, FULL.w, open), land.w, close),
  };
  // the plate is cut to 16:9 only when it lands as a tile; before that it runs to the bottom of the frame
  const height = close > 0 ? mix(H - rect.y, TILE_H, close) : H - rect.y;

  const plate = (i: number): ReactNode => {
    const s = c.screens[i];
    // each take plays once across the time its screen is on, the wipe included
    const from = i === 0 ? 12 : starts[i];
    const to = i === n - 1 ? closeAt : ends[i] + WIPE;
    const at = Math.round(interpolate(frame, [from, to], [0, s.frames - 1], clamp));
    return (
      <div style={{ position: "absolute", left: rect.x, top: rect.y, width: rect.w, height, overflow: "hidden", clipPath: i === 0 ? `inset(${(1 - enter) * 100}% 0 0 0)` : undefined }}>
        <Img src={frameSrc(c, s.take, at)} style={{ width: "100%", display: "block" }} />
      </div>
    );
  };

  return (
    <ToneProvider value={c.tone}>
      <Ground>
        {frame < closeAt ? <TitlePage c={c} /> : null}
        {frame >= closeAt ? (
          <Sequence from={closeAt} layout="none">
            <ClosingPage c={c} skip={c.closing.landOn} />
          </Sequence>
        ) : null}
        {/* later screens are drawn first, so an outgoing screen sits on top of the one it uncovers */}
        {c.screens
          .map((_, i) => i)
          .reverse()
          .map((i) => {
            const until = i === n - 1 ? Infinity : ends[i] + WIPE; // the last plate stays through the held tail
            if (frame < starts[i] || frame >= until) return null;
            return (
              <AbsoluteFill key={i} style={{ clipPath: i < n - 1 && frame >= ends[i] ? columnWipe(frame, ends[i]) : undefined }}>
                {plate(i)}
              </AbsoluteFill>
            );
          })}
        {/* the head stays above everything; while the product plays it names the screen */}
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: HEAD_RULE, background: c.tone.bg }} />
        <RunningHead where={c.where} what={frame >= opened - 6 && frame < closeAt ? c.screens[current].label : c.kind} page={c.index} of={c.of} enter />
      </Ground>
    </ToneProvider>
  );
};
