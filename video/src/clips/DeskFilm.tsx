import type { CSSProperties, ReactNode } from "react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { PAGES, pageOf } from "../film/pages";
import { COL, GUT, Ground, HEAD_RULE, M, Rise, RunningHead, ToneProvider, at, clamp, col, fig, inOut, outExpo, span, useT, type Tone, TIGHT } from "../swiss/system";
import { F, PAPER } from "../theme";

// IMACX Desk as it runs in the film: two bars, the app in its light theme. (Desk.tsx is the
// standalone chapter Maria approved on 2026-12-04; this is another form.)
//
// The Desk is a keyboard tool, so the page is a screen over a keyboard. Three letters are typed
// into the app's command palette; they stand on the bottom margin as the page's one big element,
// and above them the real palette filters letter by letter, then the app jumps to the screen the
// command opens. The ground is the app's own light background, so the footage sits on the page
// without an edge. Footage: scripts/capture-desk-light.sh (invented companies and people).
//
// Second pass: App V2 plays just before and is the same company's web app, so this page says
// first what it is instead, a desktop app for Windows and Linux, and what is different under
// it: Rust behind the interface and a SQLite database on the machine, so it quotes with no
// network. Counted on 2026-12-05 (src/data/apps-facts.json has the command for each).
export const DESK_FILM_FRAMES = 2 * BAR;

// the app's light theme (ui/assets/imacx.css): --bg, --border, --fg, --fg-subtle, --accent
const TONE: Tone = PAPER;
const COMMITS = 949; // git rev-list --count HEAD
const COMMANDS_IN_RUST = 232; // entries of tauri::generate_handler! in src-tauri/src/lib.rs
const TABLES = 67; // the 40 migrations applied to an empty SQLite database
// the quote engine ships inside the Desk: the page's three figures for it (site/index.html, 1.2)
const ENGINE = { quotes: 90, versions: 175, commits: 349 };

// ---- the three commands: what is typed, what the app opens, and its name in the running head
const COMMANDS = [
  { word: "con", take: "contacts", screen: "Companies and contacts", opens: "Companies and contacts" },
  { word: "cat", take: "catalogue", screen: "Catalogue", opens: "Materials and products" },
  { word: "kit", take: "quote", screen: "Quote builder", opens: "A job, and its quote" },
] as const;

// ---- time: a command is one beat of typing (three letters, a triplet) and Enter on the next beat
const KEY = BEAT / 3;
const typeAt = (c: number) => BEAT + c * 2 * BEAT;
const enterAt = (c: number) => typeAt(c) + BEAT;
/** The quote is walked line by line on the half beats after it opens. */
const LINES = [enterAt(2), enterAt(2) + 9, enterAt(2) + 18, enterAt(2) + 27];

// ---- geometry
const TOP = HEAD_RULE + 1; // the screen starts under the head rule
const AXIS = 639; // and is cut here; the keyboard's half of the page is below
const BASE = 1016; // the baseline the letters and the sheet share
const ROW = 44; // a line of the sheet
const LETTER = 460;
const TRACKING = -0.025; // at the default the leg of the k stands on the i
/** How far a letter's ink starts from its box, in em: the first letter of a word is set on the margin. */
const BEARING: Record<string, number> = { c: 0.033, k: 0.057 };
const ASCENDER = 0.728; // of k, in em
// the wide picture is the app at 0.9825, its content exactly twelve columns wide and 75 px in
// (scripts/capture-desk-light.mjs prints both)
const WIDE_INSET = 75;

const shot = (take: string, n = 0) => staticFile(`captures/desk-light/${take}/f${String(n).padStart(5, "0")}.jpg`);

type Shot = { from: number; what: string; picture: (frame: number) => ReactNode };
const wide = (take: string, n: (frame: number) => number = () => 0) => (frame: number) => <Img src={shot(take, n(frame))} style={{ position: "absolute", left: M - WIDE_INSET, top: 0 }} />;
const card = (word: string, from: number) => (frame: number) => <Img src={shot(word, Math.min(word.length - 1, Math.floor((frame - from) / KEY)))} style={{ position: "absolute", left: col(0), top: -1, width: span(12) }} />;

const SHOTS: Shot[] = [
  { from: 0, what: "Job queue", picture: wide("queue") },
  ...COMMANDS.flatMap((c, i): Shot[] => [
    { from: typeAt(i), what: "Command palette", picture: card(c.word, typeAt(i)) },
    { from: enterAt(i), what: c.screen, picture: wide(c.take, i === 2 ? (frame) => LINES.filter((l) => frame >= l).length - 1 : undefined) },
  ]),
];
// The app's rail hangs in the left margin, cut by the frame; on the right the screen ends on the grid.
const RIGHT = col(11) + COL + 3; // the three px keep the window's close button whole
/** A change of shot comes down from the head rule like a shutter. */
const SHUTTER = 5;

const Screen = () => {
  const frame = useCurrentFrame();
  const now = SHOTS.reduce((hit, s, i) => (frame >= s.from ? i : hit), 0);
  const open = now === 0 ? interpolate(frame, [0, 16], [0, 1], { ...clamp, easing: inOut }) : interpolate(frame, [SHOTS[now].from, SHOTS[now].from + SHUTTER], [0, 1], { ...clamp, easing: inOut });
  const layer = (i: number, clip?: string) => (
    <div key={i} style={{ position: "absolute", left: 0, top: TOP, width: RIGHT, height: AXIS - TOP, overflow: "hidden", background: TONE.bg, clipPath: clip }}>
      {SHOTS[i].picture(Math.min(frame, (SHOTS[i + 1]?.from ?? Infinity) - 1))}
    </div>
  );
  return (
    <>
      {now > 0 && open < 1 ? layer(now - 1) : null}
      {layer(now, `inset(0 0 ${(1 - open) * 100}% 0)`)}
    </>
  );
};

/** The typed letters: each rises out of the baseline as its key goes down; the word drops when the next one starts. */
const Letters = () => {
  const frame = useCurrentFrame();
  const c = COMMANDS.reduce((hit, _, i) => (frame >= typeAt(i) ? i : hit), -1);
  const word = c < 0 ? "" : COMMANDS[c].word;
  const next = c >= 0 && c < COMMANDS.length - 1 ? typeAt(c + 1) : null;
  const drop = next === null ? 0 : interpolate(frame, [next - 7, next - 1], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const caret = interpolate(frame, [4, 16], [1, 0], { ...clamp, easing: outExpo });
  const under = LETTER * 0.82 - (BASE - (BASE - LETTER * 0.744)); // from the box's bottom up to the baseline
  return (
    <div style={{ ...at(col(0) - LETTER * (BEARING[word[0]] ?? 0.033), BASE - LETTER * 0.744), ...fig(LETTER, TRACKING), height: LETTER * 0.82, display: "flex", whiteSpace: "nowrap", clipPath: `inset(-200px -2000px ${under}px -200px)` }}>
      {[...word].map((ch, j) => {
        const down = c >= 0 ? typeAt(c) + j * KEY : 0;
        const rise = interpolate(frame, [down - 1, down + 5], [1, 0], { ...clamp, easing: outExpo });
        return (
          <span key={`${c}-${j}`} style={{ display: "inline-block", transform: `translateY(${(rise + drop) * 100}%)` }}>
            {frame >= down ? ch : ""}
          </span>
        );
      })}
      {/* the caret: the page's accent */}
      <i style={{ display: "block", width: LETTER * 0.066, height: LETTER * ASCENDER, marginTop: LETTER * (0.744 - ASCENDER), marginLeft: LETTER * (word && drop < 1 ? 0.075 : BEARING.c), background: TONE.accent, transform: `translateY(${caret * 100}%)` }} />
    </div>
  );
};

const statement: CSSProperties = { font: `700 58px/1 ${F.display}`, letterSpacing: TIGHT, whiteSpace: "nowrap" };
const strong: CSSProperties = { color: TONE.text, fontWeight: 700 };

export const DeskFilm = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const now = SHOTS.reduce((hit, s) => (frame >= s.from ? s : hit), SHOTS[0]);
  const done = COMMANDS.reduce((hit, _, i) => (frame >= enterAt(i) ? i : hit), -1);
  return (
    <ToneProvider value={TONE}>
      <Ground>
        <Screen />
        {/* the cut between the screen and the keys */}
        <div style={{ ...at(col(0), AXIS, span(12)), height: 1, background: TONE.text, transformOrigin: "left", transform: `scaleX(${t(2, 30)})` }} />
        <RunningHead where="IMACX Desk" what={frame < typeAt(0) ? "Desktop app, 2026" : now.what} page={pageOf("DeskFilm")} of={PAGES} enter />

        <Letters />

        {/* what the app is, where it runs, what is under it, and what each command opened */}
        <Rise from={2} style={at(col(8), AXIS + 30)}>
          <div style={statement}>
            Desktop app<span style={{ color: TONE.accent }}>/</span>
          </div>
        </Rise>
        <Rise from={7} style={at(col(8), AXIS + 30 + 60)}>
          <div style={statement}>Windows and Linux</div>
        </Rise>
        <div style={{ ...at(col(8), AXIS + 162, span(4)), font: `400 21px/1.32 ${F.display}`, color: TONE.mute, whiteSpace: "nowrap", opacity: t(12, 30) }}>
          Tauri 2, <b style={strong}>Rust</b>, <b style={strong}>SQLite on the machine</b>: it quotes offline.
          <br />
          {COMMANDS_IN_RUST} Rust commands, {TABLES} tables, {COMMITS} commits since August.
          <br />
          <span style={{ opacity: t(enterAt(2) + 4, enterAt(2) + 22) }}>
            <b style={strong}>Quote engine</b>: {ENGINE.quotes} quotes, {ENGINE.versions} versions, {ENGINE.commits} commits.
          </span>
        </div>
        <div style={at(col(8), BASE - 3 * ROW, span(4))}>
          {COMMANDS.map((c, i) => {
            const p = t(enterAt(i) + 4, enterAt(i) + 22);
            return (
              <div key={c.word} style={{ position: "relative", display: "grid", gridTemplateColumns: `${span(1) + GUT}px 1fr`, alignItems: "center", height: ROW, font: `400 21px/1 ${F.display}` }}>
                {i > 0 && <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 1, background: TONE.line, transformOrigin: "left", transform: `scaleX(${t(enterAt(i), enterAt(i) + 20)})` }} />}
                <b style={{ opacity: p, transform: `translateX(${(1 - p) * 14}px)` }}>{c.word}</b>
                <span style={{ opacity: p, color: i === done ? TONE.accent : TONE.mute, transform: `translateX(${(1 - p) * 14}px)` }}>{c.opens}</span>
              </div>
            );
          })}
        </div>
      </Ground>
    </ToneProvider>
  );
};
