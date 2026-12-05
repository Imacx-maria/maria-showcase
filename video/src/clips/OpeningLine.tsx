import { Img, staticFile, useCurrentFrame } from "remotion";
import { GUT, Ground, RunningHead, ToneProvider, at, col, span, type Tone } from "../swiss/system";
import { ARCHIVO, F, PAPER } from "../theme";

// Proof still only: the film opens on the factory's line (the page's Fig. 02), with a plate of
// each system's own footage, not on the name the hero above it already says.
const TONE: Tone = PAPER;
const ROUND = ["1  Nutriva", "2  Moda Nova", "3  Maison Clair", "4  Sol Bronze", "5  Casal Verde"];
const SYSTEMS = [
  { no: "1.1", name: "Email Ops", does: "Reads it, proposes, acts on a yes", take: null },
  { no: "1.2", name: "Quote engine", does: "Prices every layer", take: { src: "desk-light/quote", w: 1885, x: -1040, y: -200, scale: 0.72 } },
  { no: "1.3", name: "Desk", does: "A task, then a quote", take: { src: "desk-light/queue", w: 1885, x: -40, y: -20, scale: 0.72 } },
  { no: "1.4", name: "App V2", does: "Job, delivery, billing", take: { src: "appv2/dashboard", w: 1920, x: -210, y: -60, scale: 0.62 } },
];
const END = span(1) + GUT; // "In" and "Out" take a column each
const WIDE = (span(12) - 2 * END - 3 * GUT) / 4;
const LINE = 800;
const PLATE = { top: 392, h: LINE - 392 - 44 };
const mono = { font: `400 22px/1.3 ${F.label}`, letterSpacing: "0.04em", textTransform: "uppercase" as const };
export const OPENING_LINE_FRAMES = 144;
export const OpeningLine = () => {
  const frame = useCurrentFrame();
  const n = String(Math.min(59, frame)).padStart(5, "0");
  const station = (x: number, no: string, name: string, does: string, mine: boolean) => (
    <div key={no} style={at(x, LINE - 13, mine ? WIDE : span(1))}>
      <i style={{ display: "block", width: 28, height: 28, boxSizing: "border-box", background: mine ? TONE.text : TONE.bg, border: `2px solid ${TONE.text}` }} />
      <div style={{ ...mono, marginTop: 20, color: mine ? TONE.accent : TONE.mute }}>{no}</div>
      <div style={{ marginTop: 6, font: `700 40px/1.05 ${F.display}`, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>{name}</div>
      <div style={{ marginTop: 8, font: `400 23px/1.3 ${F.display}`, color: TONE.mute }}>{does}</div>
    </div>
  );
  return (
    <ToneProvider value={TONE}>
      <Ground>
        <RunningHead where="IMACX, Portugal" what="The factory" page={0} of={10} />
        <div style={{ ...at(col(0) - 5, 118), font: `${ARCHIVO ? 900 : 700} ${ARCHIVO ? 112 : 124}px/0.96 ${F.display}`, fontStretch: ARCHIVO ? "112%" : undefined, letterSpacing: ARCHIVO ? "-0.04em" : "-0.03em", whiteSpace: "nowrap" }}>
          One line, from an email
          <br />
          to an invoice<span style={{ color: TONE.accent }}>.</span>
        </div>
        <div style={{ ...at(col(8), 132, span(4)), ...mono, color: TONE.mute, textAlign: "right" }}>
          A print factory runs
          <br />
          on software I built
        </div>
        {/* the line, in ink: it is the drawing */}
        <div style={{ ...at(col(0), LINE, span(12)), height: 2, background: TONE.text }} />
        {station(col(0), "In", "Email", "A request arrives", false)}
        {SYSTEMS.map((s, i) => {
          const x = col(0) + END + i * (WIDE + GUT);
          return (
            <div key={s.no}>
              <div style={{ ...at(x, PLATE.top, WIDE), height: PLATE.h, overflow: "hidden", background: s.take ? "#fff" : "#0e0e0c" }}>
                {s.take ? (
                  <Img src={staticFile(`captures/${s.take.src}/f${s.take.src.startsWith("appv2") ? n : "00000"}.jpg`)} style={{ position: "absolute", left: s.take.x * s.take.scale, top: s.take.y * s.take.scale, width: s.take.w * s.take.scale }} />
                ) : (
                  <div style={{ padding: "26px 28px", color: "#f2efe9" }}>
                    <div style={{ font: `400 16px/1 ${F.label}`, letterSpacing: "0.04em", textTransform: "uppercase", color: "#8f8b84" }}>It proposes, by number</div>
                    {ROUND.map((row) => (
                      <div key={row} style={{ marginTop: 16, font: `400 24px/1 ${F.label}`, whiteSpace: "pre" }}>
                        <span style={{ color: "#e63312" }}>{row[0]}</span>
                        {row.slice(1)}
                      </div>
                    ))}
                    <div style={{ marginTop: 26, font: `700 30px/1 ${F.display}`, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}>1 ok · 3 no · the rest ok</div>
                  </div>
                )}
              </div>
              {station(x, s.no, s.name, s.does, true)}
            </div>
          );
        })}
        {station(col(11), "Out", "Invoice", "The job is billed", false)}
      </Ground>
    </ToneProvider>
  );
};
