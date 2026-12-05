import type { ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { GUT, HEAD_RULE, ToneProvider, at, clamp, col, fig, inOut, span, useT, type Tone } from "../swiss/system";
import { F, H, INK, W } from "../theme";

// The opener of the apps. Three products follow, and they are three different things: a web
// app, a desktop app, an Android app, each on its own stack. So the page is cut into three
// bands, and each band is set in the ground, the text colour and the accent of the chapter it
// announces: the film's next three cuts, stacked as a specimen. In each band the platform
// stands as one giant word on the left; on the right, on hairlines, the three layers it is
// built from. The bands open on beats 0, 2 and 4 and their layers land on the beat after; on
// beat 6 all nine layers are named at once, which is where the three read as one comparison.
// Stacks: src/data/apps-facts.json (the manifests of the three repositories).
export const APPS_INTRO_FRAMES = 2 * BAR;

type Layer = { name: string; role: string };
type Band = { no: string; name: string; does: string; word: string; bearing: number; tone: Tone; layers: [Layer, Layer, Layer] };
const BANDS: Band[] = [
  {
    no: "01",
    name: "App V2",
    does: "Runs a print factory, from quote to invoice",
    word: "Web",
    bearing: 0.012,
    tone: { ...INK, accent: "#f46105" }, // App V2: ink, and the app's orange
    layers: [
      { name: "TypeScript", role: "Language" },
      { name: "Next.js 16, React 19", role: "Interface" },
      { name: "Supabase Postgres", role: "Data" },
    ],
  },
  {
    no: "02",
    name: "Desk",
    does: "The same factory's sales desk, from email to quote",
    word: "Desktop",
    bearing: 0.058,
    tone: { bg: "#f6f5f2", line: "#d9d6cd", text: "#0a0a0a", mute: "#6f6b60", accent: "#f46105" }, // the Desk's light theme
    layers: [
      { name: "Rust", role: "Language" },
      { name: "Tauri 2", role: "Interface" },
      { name: "SQLite", role: "Data, on the machine" },
    ],
  },
  {
    no: "03",
    name: "Hermes",
    does: "A private messenger for her own bots",
    word: "Android",
    bearing: 0.012,
    tone: { bg: "#101315", line: "#343d41", text: "#cacccc", mute: "#9fa5a9", accent: "#de6145" }, // Hermes: its Solitude tokens
    layers: [
      { name: "Kotlin", role: "Language" },
      { name: "Jetpack Compose", role: "Interface" },
      { name: "WebRTC", role: "Live voice" },
    ],
  },
];

// ---- geometry: the page under the head rule, in three bands that run off both sides
const TOP = HEAD_RULE + 1;
const BAND = Math.round((H - TOP) / 3);
const bandTop = (i: number) => TOP + i * BAND;
const bandHeight = (i: number) => (i === 2 ? H - bandTop(2) : BAND);
const WORD = 228;
const BASE = 268; // the baseline of the giant word, from the band's top; the layers end on it
const ROW = 62;

// ---- time: a band opens on an even beat, its layers land on the next one, a triplet apart
const opensAt = (i: number) => i * 2 * BEAT;
const layerAt = (i: number, j: number) => opensAt(i) + BEAT + j * (BEAT / 3);
const ROLES = 6 * BEAT;

/** The giant word rising out of its baseline; the mask leaves room for a descender. */
const Word = ({ from, children }: { from: number; children: ReactNode }) => {
  const t = useT();
  const drop = WORD * 0.26;
  return (
    <div style={{ overflow: "hidden", padding: `0 60px ${drop}px`, margin: "0 -60px" }}>
      <div style={{ ...fig(WORD, 0), whiteSpace: "nowrap", transform: `translateY(${(1 - t(from, from + 26)) * (WORD * 0.82 + drop + 4)}px)` }}>{children}</div>
    </div>
  );
};

const BandView = ({ band, i }: { band: Band; i: number }) => {
  const frame = useCurrentFrame();
  const t = useT();
  const { tone } = band;
  const start = opensAt(i);
  // the first band is the page itself; the other two come down from their top edge
  const open = i === 0 ? 1 : interpolate(frame, [start - 2, start + 8], [0, 1], { ...clamp, easing: inOut });
  const line = t(start + 5, start + 23);
  const role = t(ROLES + i * 3, ROLES + i * 3 + 18);
  return (
    <ToneProvider value={tone}>
      <div style={{ position: "absolute", left: 0, top: bandTop(i), width: W, height: bandHeight(i), background: tone.bg, color: tone.text, clipPath: `inset(0 0 ${(1 - open) * 100}% 0)` }}>
        {/* which product, and what it does */}
        <div style={{ ...at(col(0), 30, span(8)), display: "flex", gap: 14, font: `400 21px/1 ${F.display}`, whiteSpace: "nowrap", opacity: line, transform: `translateX(${(1 - line) * 14}px)` }}>
          <span style={{ width: 30, color: tone.mute, fontVariantNumeric: "tabular-nums" }}>{band.no}</span>
          <b>{band.name}</b>
          <b style={{ color: tone.accent }}>/</b>
          <span style={{ color: tone.mute }}>{band.does}</span>
        </div>

        {/* the platform */}
        <div style={at(col(0) - WORD * band.bearing, BASE - WORD * 0.744)}>
          <Word from={start + 2}>{band.word}</Word>
        </div>

        {/* the stack: three layers on hairlines, the last one on the word's baseline */}
        <div style={at(col(8), BASE - 3 * ROW, span(4))}>
          {band.layers.map((layer, j) => {
            const from = layerAt(i, j);
            const p = t(from + 3, from + 21);
            return (
              <div key={layer.name} style={{ position: "relative", height: ROW, display: "flex", alignItems: "flex-end", justifyContent: "space-between", paddingBottom: 13, boxSizing: "border-box", whiteSpace: "nowrap" }}>
                <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, background: j === 2 ? tone.text : tone.line, transformOrigin: "left", transform: `scaleX(${t(from, from + 20)})` }} />
                <b style={{ font: `700 40px/1 ${F.display}`, letterSpacing: "-0.035em", opacity: p, transform: `translateX(${(1 - p) * 14}px)` }}>{layer.name}</b>
                <span style={{ font: `400 19px/1 ${F.display}`, color: tone.mute, paddingBottom: 3, opacity: role, transform: `translateX(${(1 - role) * 10}px)` }}>{layer.role}</span>
              </div>
            );
          })}
        </div>
      </div>
    </ToneProvider>
  );
};

/** The running head of a page that is not a project: the slash stands where the page number does (as on the closing page). */
const Head = ({ tone }: { tone: Tone }) => {
  const t = useT();
  return (
    <>
      <div style={{ ...at(col(0), 38, span(12)), display: "grid", gridTemplateColumns: "repeat(4, 1fr)", columnGap: GUT, font: `400 19px/1 ${F.display}`, color: tone.text, opacity: t(2, 20) }}>
        <b>Maria Martins</b>
        <span style={{ color: tone.mute }}>Apps</span>
        <span style={{ color: tone.mute }}>Three platforms</span>
        <b style={{ textAlign: "right", color: tone.accent }}>/</b>
      </div>
      <div style={{ ...at(col(0), HEAD_RULE, span(12)), height: 1, background: tone.line, transformOrigin: "left", transform: `scaleX(${t(0, 30)})` }} />
    </>
  );
};

export const AppsIntro = () => {
  const page = BANDS[0].tone;
  return (
    <div style={{ position: "absolute", inset: 0, background: page.bg, fontFamily: F.display, overflow: "hidden" }}>
      {BANDS.map((band, i) => (
        <BandView key={band.no} band={band} i={i} />
      ))}
      <Head tone={page} />
    </div>
  );
};
