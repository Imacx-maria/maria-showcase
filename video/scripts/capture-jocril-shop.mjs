// Footage of the Jocril online shop, from the live public site (https://loja.jocril.pt).
// Nothing is signed in, nothing is typed into a form but a quantity, and no order is placed: the
// cookie banner is answered «Recusar» (so no analytics load), and the cart of a visitor who is not
// signed in lives in the browser's own localStorage; the only request that is not a GET is the
// shop's own price check of that cart. The checkout step is opened and photographed, never sent.
//
//   specimens/  the first photo of 60 public product pages (scripts/capture-jocril-specimens.json),
//               as the shop serves them; hero.webp is the full-size photo of the product filmed
//   home/       the storefront, from its headline down to its product families, one photograph
//               per film frame on the film's own ease
//   product/    the product page at the plate's size, scrolling from the photo to the buy box
//   qty50/      the buy box at 50 units, qty250/ at 250: the shop's own price for each quantity
//   cart/       the cart
//   pay/        the checkout step, at its payment methods
//
// Output stays local (video/public/captures/jocril/ is ignored).
// Usage: node scripts/capture-jocril-shop.mjs [specimens|pages]
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const SHOP = "https://loja.jocril.pt";
const dest = "public/captures/jocril";
const only = process.argv[2];
const { hero, others } = JSON.parse(readFileSync(new URL("./capture-jocril-specimens.json", import.meta.url), "utf8"));

// The plate in the film: six columns and the page's own side padding wide, from the head rule to
// the bottom of the frame. At this width the page's photo is exactly six columns across.
const VIEW = { width: 934, height: 1003 };
/** Frames of the scroll from the photo to the buy box (the film plays one per frame). */
const SCROLL_FRAMES = 18;
/** The storefront's run, in frames and in pixels: two beats of the film. */
const HOME_FRAMES = 36;
const HOME_RUN = 720;

// ---- specimens
const photoOf = async (slug) => {
  const html = await (await fetch(`${SHOP}/produtos/${slug}`)).text();
  const media = html.match(/\/api\/media\/file\/[^"&\\ ]+?\.(?:webp|jpg|jpeg|png)/)?.[0];
  if (!media) throw new Error(`${slug}: no photo on the page`);
  return media;
};
const save = async (url, file) => {
  const response = await fetch(url, { headers: { accept: "image/webp" } });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  writeFileSync(file, Buffer.from(await response.arrayBuffer()));
};
if (only !== "pages") {
  rmSync(`${dest}/specimens`, { recursive: true, force: true });
  mkdirSync(`${dest}/specimens`, { recursive: true });
  await save(`${SHOP}${await photoOf(hero)}`, `${dest}/specimens/hero.webp`);
  for (let i = 0; i < others.length; i += 4) {
    await Promise.all(
      others.slice(i, i + 4).map(async (slug, k) => {
        const media = await photoOf(slug);
        // the size the shop's own listing asks its image service for
        await save(`${SHOP}/_next/image?url=${encodeURIComponent(media)}&w=384&q=75`, `${dest}/specimens/p${String(i + k).padStart(2, "0")}.webp`);
      }),
    );
  }
  console.log(`specimens: ${others.length} + hero`);
}

// ---- the pages: storefront, product, price by quantity, cart, checkout
if (only !== "specimens") {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2, locale: "pt-PT", colorScheme: "dark" });
  await context.addInitScript(() => {
    try {
      localStorage.setItem("jocril-cookie-consent", "rejected");
    } catch {}
  });
  const page = await context.newPage();
  const sent = [];
  page.on("request", (request) => {
    if (request.method() !== "GET" && new URL(request.url()).host === new URL(SHOP).host) sent.push(`${request.method()} ${new URL(request.url()).pathname}`);
  });
  page.on("pageerror", (err) => console.error("page error:", err.message));
  const begin = (take) => {
    rmSync(`${dest}/${take}`, { recursive: true, force: true });
    mkdirSync(`${dest}/${take}`, { recursive: true });
  };
  const photograph = (take, n) => page.screenshot({ path: `${dest}/${take}/f${String(n).padStart(5, "0")}.jpg`, type: "jpeg", quality: 93 });

  // the film's `inOut`: cubic-bezier(0.65, 0, 0.35, 1)
  const bezier = (x1, y1, x2, y2) => (x) => {
    let lo = 0;
    let hi = 1;
    const at = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < x) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
  const inOut = bezier(0.65, 0, 0.35, 1);

  // ---- the storefront: from the headline to the product families. The film starts with the
  // headline under the shop's fixed header, so the first frame is the shop saying what it sells.
  await page.goto(SHOP, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const home = await page.evaluate(() => {
    const top = (el) => Math.round(el.getBoundingClientRect().y + scrollY);
    return { headline: top(document.querySelector("main h1")), header: Math.round(document.querySelector("header").getBoundingClientRect().bottom), height: document.documentElement.scrollHeight };
  });
  const homeFrom = home.headline - home.header - 28;
  const homeTo = homeFrom + HOME_RUN;
  console.log("storefront:", JSON.stringify(home), `scroll ${homeFrom} to ${homeTo}`);
  await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), homeTo);
  await page.waitForTimeout(1200);
  begin("home");
  for (let n = 0; n <= HOME_FRAMES; n++) {
    await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), Math.round(homeFrom + HOME_RUN * inOut(n / HOME_FRAMES)));
    await page.waitForTimeout(120);
    await photograph("home", n);
  }
  console.log(`home: ${HOME_FRAMES + 1} frames`);

  // ---- one product
  await page.goto(`${SHOP}/produtos/${hero}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const geometry = await page.evaluate(() => {
    const box = (el) => {
      const b = el.getBoundingClientRect();
      return [b.x, b.y + scrollY, b.width, b.height].map((v) => Math.round(v * 10) / 10);
    };
    const button = [...document.querySelectorAll("button")].find((b) => /adicionar ao carrinho/i.test(b.textContent));
    return { photo: box(document.querySelector("main img")), button: box(button), header: box(document.querySelector("header")) };
  });
  console.log("product page:", JSON.stringify(geometry));
  // run down the page once so everything below the fold has loaded, then film from the top
  const to = Math.round(geometry.button[1] - 700);
  await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), to);
  await page.waitForTimeout(900);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(500);

  begin("product");
  for (let n = 0; n <= SCROLL_FRAMES; n++) {
    await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), Math.round(to * inOut(n / SCROLL_FRAMES)));
    await page.waitForTimeout(120);
    await photograph("product", n);
  }
  console.log(`product: ${SCROLL_FRAMES + 1} frames, scroll 0 to ${to}`);

  // ---- the price by quantity: the buy box answers with the tier's unit price
  const quantity = page.getByRole("textbox", { name: "Quantidade" });
  const buyBox = () => page.evaluate(() => [...document.querySelectorAll("main div")].find((d) => /^escalão/i.test(d.innerText) && d.innerText.length < 120)?.innerText.replace(/\s+/g, " "));
  console.log("as the page opens:", await buyBox());
  for (const units of [50, 250]) {
    await quantity.fill(String(units));
    await quantity.blur();
    await page.mouse.move(VIEW.width - 4, VIEW.height - 4);
    await page.waitForTimeout(700);
    begin(`qty${units}`);
    await photograph(`qty${units}`, 0);
    console.log(`${units} units:`, await buyBox());
  }
  // the page's own list of its tiers («Escalões de preço»), for the ladder in the film
  await page.getByRole("tab", { name: /escalões de preço/i }).click();
  await page.waitForTimeout(500);
  const tiers = await page.evaluate(() => document.querySelector("#pdp-tabpanel").innerText.replace(/\s+/g, " "));
  console.log("tiers on the page:", tiers);

  // ---- the cart, then the checkout step (opened, not sent)
  await page.getByRole("button", { name: /adicionar ao carrinho/i }).first().click();
  await page.getByText(/adicionado ao carrinho/i).first().waitFor();
  console.log("added:", (await page.getByText(/adicionado ao carrinho/i).first().innerText()).trim());

  begin("cart");
  await page.goto(`${SHOP}/carrinho`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await photograph("cart", 0);
  const text = await page.evaluate(() => document.querySelector("main").innerText);
  console.log("cart:", text.replace(/\s+/g, " ").slice(0, 420));

  begin("pay");
  await page.getByRole("button", { name: /continuar para envio/i }).first().click();
  await page.getByText(/03 · Pagamento/i).first().waitFor();
  const pay = await page.evaluate(() => {
    const heading = [...document.querySelectorAll("main *")].find((el) => el.children.length === 0 && /03 · Pagamento/i.test(el.textContent));
    return Math.round(heading.getBoundingClientRect().y + scrollY);
  });
  // the heading goes right under the shop's fixed header, so the step before it is out of the picture
  await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), pay - home.header - 20);
  await page.mouse.move(VIEW.width - 4, VIEW.height - 4);
  await page.waitForTimeout(900);
  await photograph("pay", 0);
  const methods = await page.evaluate(() => [...document.querySelectorAll("main button, main label")].map((el) => el.innerText.replace(/\s+/g, " ").trim()).filter((t) => /mb ?way|multibanco/i.test(t) && t.length < 90));
  console.log("payment methods on the page:", JSON.stringify([...new Set(methods)]));
  console.log("requests that were not GET:", sent.length ? [...new Set(sent)].join(", ") : "none");
  await browser.close();
}
