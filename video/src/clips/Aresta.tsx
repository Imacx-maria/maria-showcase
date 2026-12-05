import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { PAGES, pageOf } from "../film/pages";
import { COL, GUT, Ground, HEAD_RULE, M, Rise, RunningHead, SheetRow, ToneProvider, at, clamp, col, fig, inOut, span, useT, type Tone, TIGHT } from "../swiss/system";
import { ARCHIVO, F, H, PAPER, W } from "../theme";
import git from "./aresta/commits.json";
import repo from "./aresta/repo.json";
import store from "./aresta/store.json";

// Aresta Online: the online store of Aresta Periférica, printed promotional products, in build.
// The store is the picture: the live site, at its own pixels, from the frame's left edge to its
// right and down off the bottom. It is used the way a customer uses it, cut on the beat:
//   bar 1  the catalogue and its counts, then one category's shelf of products and prices
//   bar 2  one product: a print technique is chosen, then a quantity, and the price table answers
//   bar 3  the store moves down the frame and what built it stands on it: the commits per day,
//          sixteen days, with the busiest in the store's own turquoise, and the repository's
//          tests and migrations on the chart's own caption line
// One edge moves: the top of the store. Above it, the left half says what the thing is. The right
// half is a sheet of four rows that hangs from the head rule and ends on the store's edge; it is
// empty paper at first, and a row is written when the picture reaches what the row is about:
// catalogue, print, price, payment, the order a purchase takes through the code.
//
//   footage and the catalogue's count: the live public site (scripts/capture-aresta-store.mjs,
//     aresta/store.json); only radio buttons and quantity buttons are clicked, nothing is submitted
//   importers, tests, migrations, stack, payment methods: the store's repository, counted by
//     scripts/capture-aresta-repo.mjs (aresta/repo.json)
//   price and print rows: src/lib/precos/calcular-linha.ts and impressao.ts in the store's
//     repository (the unit price is the supplier cost times the markup of its cost band at the
//     quantity's tier; print is read from the technique's table by quantity, colours and area)
//   commits per day, total, dates: git, scripts/capture-aresta-commits.mjs (aresta/commits.json)
//   colours: the store's own tokens (--mist, --ink, --muted, --line over mist, --aqua)
const TONE: Tone = PAPER;
export const ARESTA_FRAMES = 3 * BAR;

// ---- the data
const DAYS = git.days.map((d) => ({ day: Number(d.date.slice(8)), commits: d.commits }));
const PEAK = Math.max(...DAYS.map((d) => d.commits));
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH = MONTHS[Number(git.first.slice(5, 7)) - 1];
const YEAR = git.first.slice(0, 4);
const major = (version: string) => version.split(".")[0];

// ---- geometry
const ROW = 56; // a sheet row; four of them fill the band between the head rule and the store
const EDGE = [HEAD_RULE + 4 * ROW, 620] as const; // the top of the store, before and after it moves down
const PLATE_H = store.size[1]; // the footage is the plate, pixel for pixel
const LABEL = COL + GUT; // the sheet's labels take one column
// the chart, in the band the store leaves: a day is half a column
const HALF = (COL + GUT) / 2;
const BAR_W = (COL - GUT) / 2;
const dayX = (i: number) => col(0) + i * HALF;
const TOP = 330; // the top of the tallest bar and of the figure
const FLOOR = 540; // the chart's baseline
const FIG = ARCHIVO ? 212 : 180; // Inter Tight's numerals stand taller in the em than Archivo's

// ---- timing, in frames: cuts on beats and half beats
const T = {
  catalogue: 12, // the catalogue starts to scroll
  shelf: 2 * BEAT, // cut to one category
  product: 3 * BEAT + 9, // cut to one product
  toPrint: 4 * BEAT + 8, // down to the techniques, there on beat 5
  print: [5 * BEAT + 9, 6 * BEAT], // two techniques chosen
  toQuantity: 6 * BEAT + 5, // down to the quantities
  quantity: [7 * BEAT, 7 * BEAT + 9, 2 * BAR], // three quantities; the last on the bar line
  lower: [2 * BAR, 2 * BAR + BEAT], // the store moves down
  spike: 2 * BAR + 12, // the busiest day starts to grow
};

// ---- the footage: which photograph of the store each frame shows
const TAKES = store.takes;
const MARK = TAKES.product.marks;
/** The product take as steps: from `at`, show photograph `index`, and if `run` is set play that many photographs, one per frame. */
const PRODUCT: { at: number; index: number; run?: number }[] = [
  { at: T.product, index: MARK.toPrint },
  { at: T.toPrint, index: MARK.toPrint, run: MARK.print1 - MARK.toPrint },
  { at: T.print[0], index: MARK.print1 },
  { at: T.print[1], index: MARK.print2 },
  { at: T.toQuantity, index: MARK.toQuantity, run: MARK.quantity1 - MARK.toQuantity },
  { at: T.quantity[0], index: MARK.quantity1 },
  { at: T.quantity[1], index: MARK.quantity2 },
  { at: T.quantity[2], index: MARK.quantity3 },
  { at: T.lower[0] + 2, index: MARK.toTable, run: TAKES.product.frames - MARK.toTable },
];
const photograph = (frame: number): string => {
  let take: keyof typeof TAKES = "catalogue";
  let index = Math.min(TAKES.catalogue.frames - 1, Math.max(0, frame - T.catalogue));
  if (frame >= T.product) {
    const step = PRODUCT.filter((s) => s.at <= frame).at(-1)!;
    take = "product";
    index = step.index + (step.run ? Math.min(step.run - 1, frame - step.at) : 0);
  } else if (frame >= T.shelf) {
    take = "shelf";
    index = Math.round(((frame - T.shelf) / (T.product - T.shelf - 1)) * (TAKES.shelf.frames - 1));
  }
  return staticFile(`captures/aresta/${take}/f${String(index).padStart(5, "0")}.jpg`);
};

const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

export const Aresta = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const edge = mix(EDGE[0], EDGE[1], interpolate(frame, [T.lower[0], T.lower[1]], [0, 1], { ...clamp, easing: inOut }));
  const grown = DAYS.map((_, i) => t(T.spike + (i - 7) * 1.5, T.spike + (i - 7) * 1.5 + 26));
  const total = DAYS.reduce((sum, d, i) => sum + d.commits * grown[i], 0);

  return (
    <ToneProvider value={TONE}>
      <Ground>
        <RunningHead where="aresta-online.vercel.app" what={`Online store, ${YEAR}`} page={pageOf("Aresta")} of={PAGES} enter />

        {/* what it is: the left half of the band */}
        <Rise from={2} style={at(col(0) - 3, 96)}>
          <div style={{ font: `700 58px/1 ${F.display}`, letterSpacing: TIGHT, whiteSpace: "nowrap" }}>Aresta Online</div>
        </Rise>
        <div style={{ ...at(col(0), 168, span(6)), font: `700 34px/1.18 ${F.display}`, letterSpacing: "-0.025em" }}>
          <Rise from={5}>The online store of Aresta Periférica:</Rise>
          <Rise from={8}>printed promotional products.</Rise>
        </div>
        <div style={{ ...at(col(0), 262, span(6)), display: "flex", alignItems: "center", font: `400 21px/1 ${F.display}`, color: TONE.mute, whiteSpace: "nowrap", opacity: t(12, 30) }}>
          <i style={{ width: 11, height: 11, marginRight: 10, background: TONE.accent }} />
          <b style={{ color: TONE.text, marginRight: 14 }}>In build, pre-launch.</b>
          Next.js {major(repo.stack.next)}, Payload {major(repo.stack.payload)}, Supabase Postgres.
        </div>

        {/* what is behind the picture: four rows from the head rule down to the store's edge */}
        <div style={at(col(6), HEAD_RULE, span(6))}>
          <SheetRow first from={BEAT} labelWidth={LABEL} item="Catalogue" value={`${fmt(store.listed.products)} products, ${repo.importers} supplier importers`} />
          <SheetRow from={T.print[0]} labelWidth={LABEL} item="Print" value="a price table per technique: quantity, colours, area" />
          <SheetRow from={T.quantity[0]} labelWidth={LABEL} item="Price" value="supplier cost × markup by cost band and quantity tier" />
          <SheetRow from={T.lower[0] + 6} labelWidth={LABEL} item="Payment" value="Eupago: Multibanco, MB WAY" />
        </div>

        {/* what built it: the commits per day, in the band the store leaves */}
        {frame >= T.lower[0] && (
          <Rise from={T.lower[0] + 4} style={{ position: "absolute", right: M, top: TOP - FIG * 0.045, paddingBottom: FIG * 0.2, marginBottom: -FIG * 0.2 }}>
            <div style={{ ...fig(FIG, -0.02), whiteSpace: "nowrap" }}>{fmt(total)}</div>
          </Rise>
        )}
        <div style={{ ...(ARCHIVO ? at(col(9), TOP + Math.round(FIG * 0.7) + 14) : { position: "absolute" as const, right: M, top: TOP + Math.round(FIG * 0.7) + 36 }), font: `700 34px/1 ${F.display}`, letterSpacing: "-0.025em", whiteSpace: "nowrap", opacity: t(T.lower[1], T.lower[1] + 18) }}>
          commits<span style={{ color: TONE.accent }}>/</span> {WORDS[DAYS.length]} days
        </div>
        <div style={{ ...at(col(0), FLOOR, span(12)), height: 1, background: TONE.text, transformOrigin: "left", transform: `scaleX(${t(T.lower[0], T.lower[0] + 24)})` }} />
        {DAYS.map((d, i) => {
          const h = d.commits === 0 ? 0 : Math.max(3, (d.commits / PEAK) * (FLOOR - TOP)) * grown[i];
          const label = t(T.lower[0] + 6 + i, T.lower[0] + 22 + i);
          return (
            <div key={d.day}>
              <div style={{ position: "absolute", left: dayX(i), top: FLOOR - h, width: BAR_W, height: h, background: d.commits === PEAK ? TONE.accent : TONE.text }} />
              <div style={{ ...at(dayX(i), FLOOR + 12, BAR_W), font: `400 19px/1 ${F.display}`, color: TONE.mute, fontVariantNumeric: "tabular-nums", opacity: label }}>{d.day}</div>
              <div style={{ ...at(dayX(i), FLOOR + 36, BAR_W), font: `${d.commits === PEAK ? 700 : 400} 21px/1 ${F.display}`, color: d.commits === 0 ? TONE.mute : TONE.text, fontVariantNumeric: "tabular-nums", opacity: Math.max(label * (d.commits === 0 ? 1 : 0), grown[i]) }}>
                {fmt(d.commits * grown[i])}
              </div>
            </div>
          );
        })}
        {[
          { x: col(8), small: `${MONTH} ${YEAR}`, strong: "Commits per day" },
          { x: col(10), small: "Tests", strong: fmt(repo.tests.cases) },
          { x: col(11), small: "Migrations", strong: fmt(repo.migrations.total) },
        ].map((c, i) => (
          <div key={c.small} style={{ ...at(c.x, FLOOR + 12), whiteSpace: "nowrap", opacity: t(T.lower[1] + 4 + i * 5, T.lower[1] + 22 + i * 5) }}>
            <div style={{ font: `400 19px/1 ${F.display}`, color: TONE.mute }}>{c.small}</div>
            <div style={{ marginTop: 5, font: `700 21px/1 ${F.display}`, fontVariantNumeric: "tabular-nums" }}>{c.strong}</div>
          </div>
        ))}

        {/* the store: the live site at its own pixels. The chapter is cut to with the store already three quarters open
            from its edge; on the third bar it moves down */}
        <div style={{ position: "absolute", left: 0, top: edge, width: W, height: Math.min(PLATE_H, H - edge) * t(-3, 11), overflow: "hidden", background: "#fff" }}>
          <Img src={photograph(frame)} style={{ width: W, height: PLATE_H, display: "block" }} />
        </div>
      </Ground>
    </ToneProvider>
  );
};
