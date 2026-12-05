import { staticFile } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { SHOP_PLATE, ShopScene, type Shop } from "../swiss/Shop";
import { INKED } from "../theme";
import git from "./aresta/commits.json";
import repo from "./aresta/repo.json";
import store from "./aresta/store.json";

// Aresta Online: the online store of Aresta Periférica, printed promotional products, in build.
// Two bars, in the shops' form (swiss/Shop.tsx): two plates of the store's own pages, what it
// is, a short fact sheet, the name. The store is laid out for a wide screen, so each plate is a
// window on the page, 732 of its 1920 pixels across and its whole height.
//   left plate   the catalogue, then (pushed on beat 3) one category's shelf of products and prices
//   right plate  one product, used the way a customer uses it: down to the print techniques, two
//                of them chosen, down to the quantities, three chosen, and on to the price table
//
//   footage and the catalogue's counts: the live public site (scripts/capture-aresta-store.mjs,
//     aresta/store.json); only radio buttons and quantity buttons are clicked, nothing is submitted
//   stack, payment methods: the store's repository, counted by scripts/capture-aresta-repo.mjs
//     (aresta/repo.json)
//   commits and days: git, scripts/capture-aresta-commits.mjs (aresta/commits.json)
//   "Your print on ... products": the catalogue's own count of products, and the store's line
//     that personalisation is done in its own production
export const ARESTA_FRAMES = 2 * BAR;

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const COMMITS = git.days.reduce((sum, d) => sum + d.commits, 0);
const fmt = (n: number) => n.toLocaleString("en-US");
const major = (version: string) => version.split(".")[0];
const PAY: Record<string, string> = { multibanco: "Multibanco", mbway: "MB WAY" };

// ---- the windows: 732 px of the page as wide as a plate
const PAGE_W = store.size[0];
const SCALE = SHOP_PLATE.w / 732;
const window = (from: number) => ({ w: PAGE_W * SCALE, x: from * SCALE });

// ---- timing, in frames: cuts on beats and half beats
const T = {
  catalogue: 12, // the catalogue starts to scroll
  shelf: 3 * BEAT, // the left plate is pushed to one category
  toPrint: 2 * BEAT, // the product page goes down to the techniques
  print: [3 * BEAT, 3 * BEAT + 9], // two techniques chosen
  toQuantity: BAR, // down to the quantities
  quantity: [5 * BEAT, 5 * BEAT + 9, 6 * BEAT], // three quantities
  toTable: 6 * BEAT + 9, // down to the price table
};

const TAKES = store.takes;
const MARK = TAKES.product.marks;
const shot = (take: keyof typeof TAKES, index: number) => staticFile(`captures/aresta/${take}/f${String(Math.max(0, Math.min(TAKES[take].frames - 1, index))).padStart(5, "0")}.jpg`);
/** The product take as steps: from `at`, show photograph `index`, and if `run` is set play that many photographs, one per frame. */
const PRODUCT: { at: number; index: number; run?: number }[] = [
  { at: 0, index: MARK.toPrint },
  { at: T.toPrint, index: MARK.toPrint, run: MARK.print1 - MARK.toPrint },
  { at: T.print[0], index: MARK.print1 },
  { at: T.print[1], index: MARK.print2 },
  { at: T.toQuantity, index: MARK.toQuantity, run: MARK.quantity1 - MARK.toQuantity },
  { at: T.quantity[0], index: MARK.quantity1 },
  { at: T.quantity[1], index: MARK.quantity2 },
  { at: T.quantity[2], index: MARK.quantity3 },
  { at: T.toTable, index: MARK.toTable, run: TAKES.product.frames - MARK.toTable },
];
const product = (frame: number) => {
  const step = PRODUCT.filter((s) => s.at <= frame).at(-1)!;
  return shot("product", step.index + (step.run ? Math.min(step.run - 1, frame - step.at) : 0));
};

const SHOP: Shop = {
  id: "Aresta",
  name: "Aresta",
  where: "aresta-online.vercel.app",
  what: `Online store, ${git.first.slice(0, 4)}`,
  tone: INKED,
  statement: ["Your print", `on ${fmt(store.listed.products)}`, "products"],
  plates: [
    {
      first: { label: "Catalogue", path: `/${store.pages[0]}`, shot: (frame) => shot("catalogue", frame - T.catalogue), ...window(0) },
      then: { label: "A category", path: `/${store.pages[1]}`, shot: (frame) => shot("shelf", frame - T.shelf), ...window(595) },
      push: T.shelf,
    },
    { first: { label: "Product", path: `/${store.pages[2]}`, shot: product, ...window(1128) } },
  ],
  sheetAt: BAR + BEAT / 2,
  rows: [
    { item: "Status", value: "In build, pre-launch" },
    { item: "Stack", value: `Next.js ${major(repo.stack.next)}, Payload ${major(repo.stack.payload)}` },
    { item: "Print", value: `${store.listed.techniques} techniques` },
    { item: "Payment", value: repo.payments.methods.map((m) => PAY[m] ?? m).join(", ") },
    { item: "Commits", value: `${fmt(COMMITS)} in ${WORDS[git.days.length]} days` },
  ],
};

export const Aresta = () => <ShopScene shop={SHOP} />;
