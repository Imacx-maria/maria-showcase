import type { CSSProperties } from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, BEAT } from "../film/beats";
import { PAGES, pageOf } from "../film/pages";
import { GUT, Ground, HEAD_RULE, Rise, RunningHead, SheetRow, ToneProvider, at, clamp, col, fig, inOut, span, useT, useTone, type Tone, TIGHT } from "../swiss/system";
import { F, PAPER } from "../theme";

// Girly Things: a shop for personalised planners, live at girly-things.com.
//
// A shop lives on the phone, so the product is not one wide plate but three tall ones. The
// running head sets four quarters; three of them each hang a phone-format plate from the head
// rule, and each plate is a different page of the shop scrolling at its own pace. On the three
// beats of the second bar the plates are pushed, one by one, to a second page, as a phone does:
// the row starts on home, planners and blog and ends on shop, product and finance planner. The
// fourth quarter is left to the ground: a statement on top, a fact sheet that lands on the
// plates' bottom edge on the third bar, nothing between. The name stands under all of it, as
// wide as the grid, cut by the bottom of the frame.
//
// Footage: the live public site, filmed 2026-12-04 at 390x682 at 2x (scripts/capture-girly-things.sh).
// Words and numbers, all read on 2026-12-04:
//   "your name on the cover": the product page ("agenda personalizada 2027 com o teu nome na capa")
//   stack: the repository's package.json (next 16.3.5, react 19.3.0, payload 3.90.1,
//          @payloadcms/db-postgres 3.90.1, drizzle-orm 0.45.2)
//   423 commits, 19 Sep to 30 Nov 2026: `git rev-list --count HEAD` and the first and last
//          commit dates on main
//   page names and addresses: the site's own navigation and URLs
// Colours: the site's own tokens (src/styles/globals.css): --color-surface-cream, --color-ink,
// --color-text-secondary, --color-line as it falls on cream, and --color-accent.
const TONE: Tone = PAPER;

export const GIRLY_THINGS_FRAMES = 3 * BAR;

const COMMITS = 423;
type Page = { take: string; frames: number; label: string; path: string };
/** Each plate shows two pages: the first from its opening, the second from its push. */
const PLATES: [Page, Page][] = [
  [
    { take: "home", frames: 87, label: "Home", path: "girly-things.com" },
    { take: "shop", frames: 99, label: "Shop", path: "/loja/" },
  ],
  [
    { take: "planners", frames: 96, label: "Planners", path: "/agendas-escolha/" },
    { take: "product", frames: 99, label: "Product", path: "/produto/agenda-blooming-yellow/" },
  ],
  [
    { take: "blog", frames: 105, label: "Blog", path: "/blog/" },
    { take: "finance", frames: 99, label: "Finance planner", path: "/planner-financeiro/" },
  ],
];

// ---- timing, in frames
const STEP = BEAT / 2;
const OPEN = STEP; // the plates drop from the head rule, one every half beat
const OPEN_LEN = 26;
const PUSH = BAR; // each plate is pushed to its second page, one on each beat of the second bar
const PUSH_LEN = 24;
const SHEET = 2 * BAR; // the fact sheet starts to draw

// ---- geometry: the running head's four quarters
const quarter = (k: number) => col(k * 3);
const QW = span(3);
const PLATE = { y: HEAD_RULE + 1, h: 752 }; // 390x682 CSS px, shown at the quarter's width
const FOOT = PLATE.y + PLATE.h; // the line the plates and the sheet end on
const NAME = { size: 282, top: 902 };

const src = (page: Page, n: number) => staticFile(`captures/girly-things/${page.take}/f${String(Math.max(0, Math.min(page.frames - 1, n))).padStart(5, "0")}.jpg`);
const plateImg: CSSProperties = { position: "absolute", left: 0, top: 0, width: "100%", display: "block" };

const Plate = ({ k }: { k: number }) => {
  const frame = useCurrentFrame();
  const tone = useTone();
  const [a, b] = PLATES[k];
  const open = OPEN + k * STEP;
  const push = PUSH + k * BEAT;
  const p = interpolate(frame, [open, open + OPEN_LEN], [0, 1], { ...clamp, easing: inOut });
  const q = interpolate(frame, [push, push + PUSH_LEN], [0, 1], { ...clamp, easing: inOut });
  const small: CSSProperties = { font: `400 19px/24px ${F.display}`, whiteSpace: "nowrap" };
  const label = (page: Page, shift: number, opacity: number) => (
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, display: "flex", justifyContent: "space-between", transform: `translateY(${shift * 110}%)`, opacity, ...small }}>
      <b>{page.label}</b>
      <span style={{ color: tone.mute }}>{page.path}</span>
    </div>
  );
  if (frame < open) return null;
  return (
    <>
      <div style={{ ...at(quarter(k), PLATE.y, QW), height: PLATE.h, overflow: "hidden", background: "#fff", clipPath: `inset(0 0 ${(1 - p) * 100}% 0)` }}>
        {q < 1 && <Img src={src(a, frame - open)} style={{ ...plateImg, transform: `translateX(${-q * 100}%)` }} />}
        {q > 0 && <Img src={src(b, frame - push)} style={{ ...plateImg, transform: `translateX(${(1 - q) * 100}%)` }} />}
      </div>
      {/* the page's name and address, under its plate; it turns over with the push */}
      <div style={{ ...at(quarter(k), FOOT + 16, QW), height: 24, overflow: "hidden" }}>
        {q < 1 && label(a, -q, interpolate(frame, [open + 14, open + 30], [0, 1], clamp))}
        {q > 0 && label(b, 1 - q, 1)}
      </div>
    </>
  );
};

export const GirlyThings = () => {
  const t = useT();
  const commits = Math.round(COMMITS * t(SHEET + 22, SHEET + 58));
  const statement: CSSProperties = { font: `700 56px/1.02 ${F.display}`, letterSpacing: TIGHT };
  return (
    <ToneProvider value={TONE}>
      <Ground>
        {/* the name, as wide as the grid, standing below the frame's edge */}
        <Rise from={2} style={at(col(0) - 14, NAME.top)}>
          <div style={{ ...fig(NAME.size), whiteSpace: "nowrap" }}>Girly Things</div>
        </Rise>

        {[0, 1, 2].map((k) => (
          <Plate key={k} k={k} />
        ))}

        {/* the fourth quarter: what it is, on top */}
        <div style={{ ...at(quarter(3), 112, QW), ...statement }}>
          <Rise from={12}>
            Planners<span style={{ color: TONE.accent }}>/</span>
          </Rise>
          <Rise from={16}>your name</Rise>
          <Rise from={20}>on the cover</Rise>
        </div>

        {/* and the facts, ending on the line the plates end on */}
        <div style={at(quarter(3), FOOT - 5 * 56, QW)}>
          <SheetRow first from={SHEET} item="Stack" value="Next.js 16, React 19" labelWidth={span(1) + GUT} />
          <SheetRow from={SHEET + 6} item="CMS" value="Payload 3" labelWidth={span(1) + GUT} />
          <SheetRow from={SHEET + 12} item="Data" value="Postgres, Drizzle" labelWidth={span(1) + GUT} />
          <SheetRow
            from={SHEET + 18}
            item="Commits"
            value={
              // the one hot value, marked the way the site marks a link: its accent as a rule under it
              <span style={{ position: "relative", color: TONE.text, fontVariantNumeric: "tabular-nums" }}>
                {commits}
                <i style={{ position: "absolute", left: 0, right: 0, bottom: -9, height: 4, background: TONE.accent, transformOrigin: "left", transform: `scaleX(${t(SHEET + 40, SHEET + 62)})` }} />
              </span>
            }
            labelWidth={span(1) + GUT}
          />
          <SheetRow from={SHEET + 24} item="Period" value="19 Sep to 30 Nov 2026" labelWidth={span(1) + GUT} />
        </div>

        <RunningHead where="girly-things.com" what="Online shop, 2026" page={pageOf("GirlyThings")} of={PAGES} enter />
      </Ground>
    </ToneProvider>
  );
};
