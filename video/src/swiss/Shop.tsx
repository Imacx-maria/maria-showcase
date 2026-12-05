import type { CSSProperties, ReactNode } from "react";
import { Img, interpolate, useCurrentFrame } from "remotion";
import { PAGES, pageOf } from "../film/pages";
import { F } from "../theme";
import { GUT, Ground, HEAD_RULE, Rise, RunningHead, SheetRow, ToneProvider, at, clamp, col, fig, inOut, span, useTone, type Tone, TIGHT } from "./system";

// A shop built for a desk, in the form Girly Things has for a phone (clips/GirlyThings.tsx): the
// shop's own pages hang from the head rule as plates side by side, the last quarter of the grid
// says what the shop is and carries a short fact sheet that ends on the plates' bottom edge, and
// the name stands under all of it, cut by the bottom of the frame. A desk page is wider than it
// is tall, so there are two plates where the phone has three, each four and a half columns wide,
// or one plate nine columns wide, which shows a page across its whole width.
// A plate may be pushed once to a second page, as Girly Things' are.

/** A page of the shop in a plate: its name and address, which picture a frame of the scene shows, and the window the plate is on that picture (the picture's width in the frame and where the window starts; default: the whole picture, as wide as the plate). */
export type ShopPage = { label: string; path: string; shot: (frame: number) => string; w?: number; x?: number };
/** A plate shows one page, or two: the second arrives with a push on frame `push`. */
export type ShopPlate = { first: ShopPage; then?: ShopPage; push?: number };
export type Shop = {
  /** The chapter's id in the cut list: it gives the page number. */
  id: string;
  name: string;
  where: string;
  what: string;
  tone: Tone;
  /** Three short lines; the first takes the slash. */
  statement: [string, string, string];
  /** Two plates side by side, or one as wide as both. */
  plates: [ShopPlate, ShopPlate] | [ShopPlate];
  /** The frame the fact sheet starts to draw on. */
  sheetAt: number;
  rows: { item: string; value: ReactNode }[];
};

// ---- geometry
export const SHOP_PLATE = { w: (span(9) - GUT) / 2, y: HEAD_RULE + 1, h: 700 };
/** The one plate of a shop that shows whole pages. */
export const SHOP_WIDE = { w: span(9), h: SHOP_PLATE.h };
const FOOT = SHOP_PLATE.y + SHOP_PLATE.h; // the line the plates and the sheet end on
const NAME = { size: 282, top: 902 }; // where Girly Things' name stands
const STEP = 9; // the plates drop from the head rule half a beat apart
const OPEN_LEN = 26;
const PUSH_LEN = 24;
const LABEL = span(1) + GUT;

const Plate = ({ plate, k, w }: { plate: ShopPlate; k: number; w: number }) => {
  const frame = useCurrentFrame();
  const tone = useTone();
  const open = STEP + k * STEP;
  const x = col(0) + k * (w + GUT);
  const p = interpolate(frame, [open, open + OPEN_LEN], [0, 1], { ...clamp, easing: inOut });
  const q = plate.then && plate.push !== undefined ? interpolate(frame, [plate.push, plate.push + PUSH_LEN], [0, 1], { ...clamp, easing: inOut }) : 0;
  if (frame < open) return null;
  const picture = (page: ShopPage, shift: number) => (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", transform: `translateX(${shift * 100}%)` }}>
      <Img src={page.shot(frame)} style={{ position: "absolute", left: -(page.x ?? 0), top: 0, width: page.w ?? w, maxWidth: "none", display: "block" }} />
    </div>
  );
  const small: CSSProperties = { font: `400 19px/24px ${F.display}`, whiteSpace: "nowrap" };
  const label = (page: ShopPage, shift: number, opacity: number) => (
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, display: "flex", justifyContent: "space-between", transform: `translateY(${shift * 110}%)`, opacity, ...small }}>
      <b>{page.label}</b>
      <span style={{ color: tone.mute }}>{page.path}</span>
    </div>
  );
  return (
    <>
      <div style={{ ...at(x, SHOP_PLATE.y, w), height: SHOP_PLATE.h, overflow: "hidden", clipPath: `inset(0 0 ${(1 - p) * 100}% 0)` }}>
        {q < 1 && picture(plate.first, -q)}
        {q > 0 && plate.then && picture(plate.then, 1 - q)}
      </div>
      {/* the page's name and address, under its plate; it turns over with the push */}
      <div style={{ ...at(x, FOOT + 16, w), height: 24, overflow: "hidden" }}>
        {q < 1 && label(plate.first, -q, interpolate(frame, [open + 14, open + 30], [0, 1], clamp))}
        {q > 0 && plate.then && label(plate.then, 1 - q, 1)}
      </div>
    </>
  );
};

export const ShopScene = ({ shop }: { shop: Shop }) => {
  const { tone, statement, rows, sheetAt } = shop;
  return (
    <ToneProvider value={tone}>
      <Ground>
        <Rise from={2} style={at(col(0) - 14, NAME.top)}>
          <div style={{ ...fig(NAME.size), whiteSpace: "nowrap" }}>{shop.name}</div>
        </Rise>

        {shop.plates.map((plate, k) => (
          <Plate key={k} plate={plate} k={k} w={shop.plates.length === 1 ? SHOP_WIDE.w : SHOP_PLATE.w} />
        ))}

        {/* the last quarter: what it is, on top */}
        <div style={{ ...at(col(9), 112, span(3)), font: `700 56px/1.02 ${F.display}`, letterSpacing: TIGHT, whiteSpace: "nowrap" }}>
          <Rise from={12}>
            {statement[0]}
            <span style={{ color: tone.accent }}>/</span>
          </Rise>
          <Rise from={16}>{statement[1]}</Rise>
          <Rise from={20}>{statement[2]}</Rise>
        </div>

        {/* and the facts, ending on the line the plates end on */}
        <div style={at(col(9), FOOT - rows.length * 56, span(3))}>
          {rows.map((row, i) => (
            <SheetRow key={row.item} first={i === 0} from={sheetAt + i * 6} item={row.item} value={row.value} labelWidth={LABEL} />
          ))}
        </div>

        <RunningHead where={shop.where} what={shop.what} page={pageOf(shop.id)} of={PAGES} enter />
      </Ground>
    </ToneProvider>
  );
};
