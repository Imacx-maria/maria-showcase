import { staticFile } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { ShopScene, type Shop } from "../swiss/Shop";
import { INKED } from "../theme";
import git from "./aresta/commits.json";
import repo from "./aresta/repo.json";
import store from "./aresta/store.json";

// Aresta Online: the online store of Aresta Periférica, printed promotional products, in build.
// Out of the film until the store is live (Maria, 2026-12-05): it is not in film/cut.json, so it
// has no page number, and stays here as a composition of its own to put back.
// Three bars, in the shops' form (swiss/Shop.tsx) with one plate as wide as two: the store's own
// pages across their whole width, as a visitor's screen shows them, what it is, a short fact
// sheet, the name.
//   the homepage   its hero, then down to the categories, then down to how an order goes
//   one product    (pushed on beat 7) its photograph and price, then down to the quantities, two
//                  of them chosen, the price table answering
//
//   footage and the catalogue's counts: the live public site (scripts/capture-aresta-store.mjs,
//     aresta/store.json); only quantity buttons are clicked, nothing is submitted
//   stack, payment methods: the store's repository, counted by scripts/capture-aresta-repo.mjs
//     (aresta/repo.json)
//   commits and days: git, scripts/capture-aresta-commits.mjs (aresta/commits.json)
//   "Your print on ... products": the catalogue's own count of products, and the store's line
//     that personalisation is done in its own production
export const ARESTA_FRAMES = 3 * BAR;

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const COMMITS = git.days.reduce((sum, d) => sum + d.commits, 0);
const fmt = (n: number) => n.toLocaleString("en-US");
const major = (version: string) => version.split(".")[0];
const PAY: Record<string, string> = { multibanco: "Multibanco", mbway: "MB WAY" };

// ---- timing, in frames: moves start on beats and half beats
const T = {
  toCategories: 2 * BEAT + 12, // the homepage goes down to the categories
  toHow: 5 * BEAT, // and on to how an order goes
  product: 7 * BEAT, // the plate is pushed to one product
  toQuantity: 9 * BEAT, // the product page goes down to the quantities
  quantity: [10 * BEAT + 9, 11 * BEAT], // two quantities
};

const TAKES = store.takes;
type Take = keyof typeof TAKES;
const shot = (take: Take, index: number) => staticFile(`captures/aresta/${take}/f${String(Math.max(0, Math.min(TAKES[take].frames - 1, index))).padStart(5, "0")}.jpg`);
/** A take as steps: from `at`, show photograph `index`, and if `run` is set play that many photographs, one per frame. */
type Step = { at: number; index: number; run?: number };
const play = (take: Take, steps: Step[]) => (frame: number) => {
  const step = steps.filter((s) => s.at <= frame).at(-1)!;
  return shot(take, step.index + (step.run ? Math.min(step.run - 1, frame - step.at) : 0));
};
const HOME = TAKES.home.marks;
const home = play("home", [
  { at: 0, index: HOME.hero },
  { at: T.toCategories, index: HOME.toCategories, run: HOME.toHow - HOME.toCategories },
  { at: T.toHow, index: HOME.toHow, run: TAKES.home.frames - HOME.toHow },
]);
const MARK = TAKES.product.marks;
const product = play("product", [
  { at: 0, index: MARK.top },
  { at: T.toQuantity, index: MARK.toQuantity, run: MARK.quantity1 - MARK.toQuantity },
  { at: T.quantity[0], index: MARK.quantity1 },
  { at: T.quantity[1], index: MARK.quantity2 },
]);

const SHOP: Shop = {
  id: "Aresta",
  name: "Aresta",
  where: "aresta-online.vercel.app",
  what: `Online store, ${git.first.slice(0, 4)}`,
  tone: INKED,
  statement: ["Your print", `on ${fmt(store.listed.products)}`, "products"],
  plates: [
    {
      first: { label: "Home", path: "/", shot: home },
      then: { label: "Product", path: `/${store.pages[1]}`, shot: product },
      push: T.product,
    },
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
