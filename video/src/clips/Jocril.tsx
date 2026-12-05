import { staticFile } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { ShopScene, type Shop } from "../swiss/Shop";
import { INKED } from "../theme";

// The Jocril online shop (loja.jocril.pt), in two bars and in the shops' form (swiss/Shop.tsx):
// two plates of the shop's own pages, what it is, a short fact sheet, the name.
//   left plate   the storefront running down from its own headline; on the second bar, the cart
//   right plate  one product's page, down to its buy box; the quantity goes from 10 to 50 to 250
//                and the page's unit price follows; then the checkout at its payment methods
// Footage: the live public site, filmed by scripts/capture-jocril.sh on 2026-12-05 at 934 x 1003;
// the checkout step is opened and photographed, never sent. Facts: "Acrylic displays, made to
// order" is the storefront's own headline, in English; 346 is the count of product pages in the
// shop's sitemap; the stack is the repo's package.json; the tests are the test( and it( calls
// under tests/; 262 commits, the first on 2026-07-19, is `git rev-list --count HEAD` and
// `git log --reverse` in the shop's repo; the payment methods are the two the checkout offers.
export const JOCRIL_FRAMES = 2 * BAR;

// ---- timing, in frames: every change is on a beat or a half beat
const T = {
  run: 2 * BEAT, // the storefront runs down from its headline, and is at its first product when the cart arrives
  scroll: 2 * BEAT, // the product page runs down to the buy box
  fifty: 3 * BEAT, // 50 units
  many: 3 * BEAT + 9, // 250 units
  cart: BAR, // the left plate is pushed to the cart
  pay: BAR + BEAT, // the right plate to the checkout
};
const HOME_FRAMES = 37; // as filmed, one photograph per frame
const SCROLL_FRAMES = 19;

const take = (name: string, n = 0) => staticFile(`captures/jocril/${name}/f${String(n).padStart(5, "0")}.jpg`);
const within = (n: number, frames: number) => Math.max(0, Math.min(frames - 1, n));

const SHOP: Shop = {
  id: "Jocril",
  name: "Jocril",
  where: "loja.jocril.pt",
  what: "Online shop, 2026",
  tone: INKED,
  statement: ["Acrylic", "displays,", "made to order"],
  plates: [
    {
      first: { label: "Storefront", path: "loja.jocril.pt", shot: (frame) => take("home", within(frame - T.run, HOME_FRAMES)) },
      then: { label: "Cart", path: "/carrinho", shot: () => take("cart") },
      push: T.cart,
    },
    {
      first: { label: "Product", path: "/produtos/porta-folhetos-vertical-a5-com-3-niveis", shot: (frame) => (frame >= T.many ? take("qty250") : frame >= T.fifty ? take("qty50") : take("product", within(frame - T.scroll, SCROLL_FRAMES))) },
      then: { label: "Checkout", path: "03 · Pagamento", shot: () => take("pay") },
      push: T.pay,
    },
  ],
  sheetAt: BAR + BEAT / 2,
  rows: [
    { item: "Stack", value: "Next.js 16, Payload 3" },
    { item: "Catalogue", value: "346 product pages" },
    { item: "Checkout", value: "MB WAY, Multibanco" },
    { item: "Tests", value: "1,065" },
    { item: "Commits", value: "262 since July 2026" },
  ],
};

export const Jocril = () => <ShopScene shop={SHOP} />;
