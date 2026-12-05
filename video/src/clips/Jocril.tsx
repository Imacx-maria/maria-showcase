import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { COL, GUT, Ground, HEAD_RULE, Rise, RunningHead, SheetRow, ToneProvider, at, clamp, col, fig, inOut, outExpo, span, useT, useTone, type Tone } from "../swiss/system";
import { F } from "../theme";

// The Jocril online shop (loja.jocril.pt), in three bars. The left six columns are always the
// shop itself; the right six say what it is, then what was built.
//   bar 1  what this is: the name, "Online shop", and the storefront running under its own
//          headline; then the catalogue as a specimen sheet of product photos on the lattice
//   bar 2  one specimen grows into its own product page; its unit price is set large, beside the
//          shop's five quantity tiers
//   bar 3  the quantity goes from 10 to 50 to 250 and the price follows down the tiers; the cart,
//          then the checkout at its payment methods
// Footage: the live public site, filmed by scripts/capture-jocril.sh on 2026-12-05. Facts: prices,
// quantities and tiers are the ones on the filmed pages; 346 is the count of product pages in the
// shop's sitemap; the stack is the repo's package.json; the tests are the test( and it( calls
// under tests/; 262 commits, the first on 2026-07-19, is `git rev-list --count HEAD` and
// `git log --reverse` in the shop's repo; the payment methods are the two the checkout offers.
export const JOCRIL_FRAMES = 3 * BAR;

// The shop's own dark theme: --dark-base-primary, --light-base-primary, --color-base-600,
// --neutral-800 and --accent-100.
const TONE: Tone = { bg: "#0a0a0a", line: "#262626", text: "#fafafa", mute: "#8a8a8a", accent: "#2dd4cd" };
const captures = (file: string) => staticFile(`captures/jocril/${file}`);

// ---- timing, in frames: every cut is on a beat
const T = {
  run: BEAT, // the storefront runs down from its headline, for two beats
  sheet: 3 * BEAT, // the storefront empties; the catalogue opens on the lattice
  take: 5 * BEAT, // one specimen starts to grow, the others empty
  page: 6 * BEAT, // its product page opens around it; the price rises, the tiers draw
  scroll: 6 * BEAT + 10, // the page runs down to the buy box
  fifty: 8 * BEAT, // 50 units: the second tier
  many: 9 * BEAT, // 250 units: the third
  cart: 10 * BEAT, // the cart
  pay: 11 * BEAT, // the checkout, at its payment methods
};
const HOME_FRAMES = 36; // as filmed, one photograph per frame
const SCROLL_FRAMES = 18;

// ---- the lattice: squares one column wide, the gutter between them in both directions
const PITCH = COL + GUT;
const TOP = 132;
const ROWS = 6;
const BOTTOM = TOP + (ROWS - 1) * PITCH + COL; // 1016: the line the price stands on
const row = (r: number) => TOP + r * PITCH;
/** The catalogue fills the left half and wraps under the text: the right half's first three rows stay with the title and the sheet. */
const CELLS = Array.from({ length: ROWS * 12 }, (_, i) => ({ c: i % 12, r: Math.floor(i / 12) })).filter(({ c, r }) => c < 6 || r >= 3);
/** The specimen that is filmed: first column, second row, which is where its page shows the photo. */
const HERO = CELLS.findIndex(({ c, r }) => c === 0 && r === 1);
/** The other photos are filed by name, so sizes of one product sit together; a stride through the list spreads them over the sheet. */
const OTHERS = CELLS.length - 1;
const photo = (cell: number) => ((cell < HERO ? cell : cell - 1) * 17) % OTHERS;

// ---- the shop's pages, as filmed: 934 x 1003, the product photo exactly on the left six columns
const PLATE = { x: col(0) - 25, y: HEAD_RULE + 1, w: 934, h: 1003 };
const PHOTO = { x: col(0), y: PLATE.y + 206, w: span(6) };

// ---- the price: euros large, cents and the sign at a third of the size beside them
const EUROS = 380;
const CENTS = 108;
// Archivo set at line-height 0.82: the baseline is 0.745 em under the top of the box, figures are 0.7 em tall
const BASELINE = 0.745;
const FIGURE = 0.7;

/** The product's price tiers, as its page lists them («Escalões de preço»): from this many units, this unit price in cents. */
const TIERS = [
  { from: 1, cents: 950, less: 0 },
  { from: 50, cents: 903, less: 5 },
  { from: 250, cents: 855, less: 10 },
  { from: 1000, cents: 808, less: 15 },
  { from: 5000, cents: 760, less: 20 },
];
const money = (cents: number) => `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, "0")}`;
/** Which tier the filmed quantity is on. */
const tierAt = (frame: number) => (frame < T.fifty ? 0 : frame < T.many ? 1 : 2);
const UNITS = [10, 50, 250];

const Specimens = () => {
  const frame = useCurrentFrame();
  if (frame < T.sheet || frame >= T.page + 12) return null;
  const opens = (c: number, r: number) => T.sheet + 2 + c * 0.6 + r * 1.2;
  // the filmed specimen opens with the sheet, then grows from its own top left corner to the size of the photo on its page
  const heroOpen = interpolate(frame, [opens(0, 1), opens(0, 1) + 14], [0, 1], { ...clamp, easing: outExpo });
  const grow = interpolate(frame, [T.take, T.page], [0, 1], { ...clamp, easing: inOut });
  const size = COL + (PHOTO.w - COL) * grow;
  return (
    <>
      {CELLS.map(({ c, r }, i) => {
        if (i === HERO) return null;
        const from = opens(c, r);
        const open = interpolate(frame, [from, from + 14], [0, 1], { ...clamp, easing: outExpo });
        // the sheet starts to empty two frames ahead of the beat, so the plate that grows on it meets no neighbour
        const leave = interpolate(frame, [T.take - 2 + c * 0.45, T.take + 6 + c * 0.45], [0, 1], { ...clamp, easing: inOut });
        if (open <= 0 || leave >= 1) return null;
        // a plate opens downward from its top edge, and leaves by emptying upward
        const cut = Math.max(1 - open, leave) * 100;
        return (
          <Img
            key={i}
            src={captures(`specimens/p${String(photo(i)).padStart(2, "0")}.webp`)}
            style={{ ...at(col(c), row(r), COL), height: COL, clipPath: `inset(0 0 ${cut}% 0)` }}
          />
        );
      })}
      <Img src={captures("specimens/hero.webp")} style={{ ...at(PHOTO.x, row(1) + (PHOTO.y - row(1)) * grow, size), height: size, clipPath: `inset(0 0 ${(1 - heroOpen) * 100}% 0)` }} />
    </>
  );
};

/** The shop's pages on the left six columns, cut half a gutter outside them. The top three pixels are cut too: the shop's skip link shows a sliver there. */
const Page = () => {
  const frame = useCurrentFrame();
  const storefront = frame < T.sheet + 4;
  if (!storefront && frame < T.page) return null;
  const n = (v: number) => String(v).padStart(5, "0");
  let take: string;
  let shut: number; // how much of the plate is cut away from the bottom, 0 to 1
  if (storefront) {
    // the storefront opens with the title, and empties upward as the catalogue takes the lattice
    take = `home/f${n(Math.round(interpolate(frame, [T.run, T.run + HOME_FRAMES], [0, HOME_FRAMES], clamp)))}`;
    shut = Math.max(1 - interpolate(frame, [0, 16], [0, 1], { ...clamp, easing: outExpo }), interpolate(frame, [T.sheet - 6, T.sheet + 4], [0, 1], { ...clamp, easing: inOut }));
  } else {
    const scroll = Math.round(interpolate(frame, [T.scroll, T.scroll + SCROLL_FRAMES], [0, SCROLL_FRAMES], clamp));
    take = frame >= T.pay ? "pay/f00000" : frame >= T.cart ? "cart/f00000" : frame >= T.many ? "qty250/f00000" : frame >= T.fifty ? "qty50/f00000" : `product/f${n(scroll)}`;
    shut = 1 - interpolate(frame, [T.page, T.page + 12], [0, 1], { ...clamp, easing: inOut });
  }
  return (
    <div style={{ ...at(PLATE.x, PLATE.y, PLATE.w), height: PLATE.h, overflow: "hidden", clipPath: `inset(3px ${PLATE.x + PLATE.w - (col(6) - GUT / 2)}px ${shut * 100}% ${col(0) - GUT / 2 - PLATE.x}px)` }}>
      <Img src={captures(`${take}.jpg`)} style={{ width: PLATE.w, height: PLATE.h, display: "block" }} />
    </div>
  );
};

/** The unit price, large, on the bottom line of the lattice: it follows the quantity down the tiers. */
const Price = () => {
  const frame = useCurrentFrame();
  if (frame < T.page) return null;
  const down = (from: number) => interpolate(frame, [from, from + 10], [0, 1], { ...clamp, easing: outExpo });
  const cents = Math.round(TIERS[0].cents + (TIERS[1].cents - TIERS[0].cents) * down(T.fifty) + (TIERS[2].cents - TIERS[1].cents) * down(T.many));
  // beside the euros: the cents hang from the top of the figures, the sign stands on their baseline
  const hung = { ...fig(CENTS), position: "absolute", left: 0, top: (BASELINE - FIGURE) * (EUROS - CENTS) } as const;
  const standing = { ...fig(CENTS), position: "absolute", left: 0, top: BASELINE * (EUROS - CENTS), color: TONE.accent } as const;
  return (
    <Rise from={T.page} style={at(col(6) - 12, BOTTOM - BASELINE * EUROS)}>
      <div style={{ display: "flex", height: 0.82 * EUROS }}>
        <div style={fig(EUROS)}>{Math.floor(cents / 100)}</div>
        <div style={{ position: "relative", marginLeft: 18, width: 1.75 * CENTS }}>
          <div style={hung}>,{String(cents % 100).padStart(2, "0")}</div>
          <div style={standing}>€</div>
        </div>
      </div>
    </Rise>
  );
};

// ---- the tiers: a ladder on the last two columns, as tall as the price beside it
const LADDER = { x: col(10), y: row(4), w: span(2), head: 50, step: 46 };

/** The shop's five quantity tiers. The accent rule stands under the tier the filmed quantity is on, and steps down with it. */
const Tiers = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const tone = useTone();
  if (frame < T.page) return null;
  const on = tierAt(frame);
  const step = (from: number) => interpolate(frame, [from, from + 8], [0, 1], { ...clamp, easing: inOut });
  const marker = LADDER.head + LADDER.step * (1 + step(T.fifty) + step(T.many)) - 2;
  const line = { display: "grid", gridTemplateColumns: `${COL - 30}px 1fr auto`, alignItems: "center", fontVariantNumeric: "tabular-nums" } as const;
  return (
    <div style={{ ...at(LADDER.x, LADDER.y, LADDER.w), font: `400 21px/1 ${F.display}` }}>
      <div style={{ ...line, height: LADDER.head, fontWeight: 700, opacity: t(T.page + 2, T.page + 18) }}>
        <span>Units</span>
        <span>Each</span>
      </div>
      {TIERS.map((tier, i) => {
        const from = T.page + 2 + i * 3;
        const text = t(from + 4, from + 20);
        return (
          <div key={tier.from} style={{ ...line, position: "relative", height: LADDER.step, color: i === on ? tone.text : tone.mute, fontWeight: i === on ? 700 : 400 }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 1, background: tone.line, transformOrigin: "left", transform: `scaleX(${t(from, from + 20)})` }} />
            <span style={{ opacity: text }}>{tier.from}+</span>
            <span style={{ opacity: text }}>{money(tier.cents)}</span>
            <span style={{ opacity: text, color: i === on && tier.less ? tone.accent : tone.mute, fontWeight: 400 }}>{tier.less ? `−${tier.less}%` : ""}</span>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 0, top: marker, width: LADDER.w, height: 3, background: tone.accent, transformOrigin: "left", transform: `scaleX(${t(T.page + 6, T.page + 24)})` }} />
    </div>
  );
};

export const Jocril = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const on = tierAt(frame);
  const label = span(1) + GUT;
  return (
    <ToneProvider value={TONE}>
      <Ground>
        <RunningHead where="loja.jocril.pt" what={frame < T.sheet ? "Online shop" : frame < T.page ? "Catalogue" : frame < T.cart ? "Product" : "Checkout"} page={5} of={9} enter />

        {/* what this is: the first two rows of the right half */}
        <Rise from={0} style={at(col(6) - 8, TOP - 0.045 * 190)}>
          <div style={fig(190, -0.02)}>Jocril</div>
        </Rise>
        <Rise from={3} style={at(col(6) - 3, 288)}>
          <div style={{ font: `700 72px/1 ${F.display}`, letterSpacing: "-0.035em" }}>Online shop</div>
        </Rise>
        <div style={{ ...at(col(6), 380, span(6)), font: `400 25px/1 ${F.display}`, color: TONE.mute, opacity: t(8, 24), transform: `translateX(${(1 - t(8, 24)) * 14}px)` }}>
          <span style={{ color: TONE.text }}>Acrylic displays, made to order.</span> Live at loja.jocril.pt
        </div>

        {/* what was built: a row for each part of the story, as it is shown */}
        <div style={at(col(6), row(2), span(6))}>
          <SheetRow from={T.run} labelWidth={label} item="Stack" value="Next.js 16, Payload CMS 3, Postgres" />
          <SheetRow from={T.sheet} labelWidth={label} item="Catalogue" value="346 product pages" />
          {frame >= T.page - 2 && <SheetRow from={T.page - 2} labelWidth={label} item="Price" value={`${UNITS[on]} units at € ${money(TIERS[on].cents)} each${on ? `, ${TIERS[on].less}% less` : ""}`} hot={on > 0} />}
          {frame >= T.cart && <SheetRow from={T.cart} labelWidth={label} item="Checkout" value="MB WAY or Multibanco, priced on the server" />}
          {frame >= T.cart + 9 && <SheetRow from={T.cart + 9} labelWidth={label} item="Code" value="1,065 tests, 262 commits since July 2026" />}
        </div>

        <Specimens />
        <Page />
        <Price />
        <Tiers />
      </Ground>
    </ToneProvider>
  );
};
