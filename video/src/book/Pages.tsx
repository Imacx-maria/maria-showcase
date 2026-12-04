import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BOOK, F } from "../theme";

// The book's printed pages. Each is designed here in HTML and baked to a PNG
// (scripts/bake-pages.sh); the 3D scene uses the PNGs as page textures.
export const PAGE_W = BOOK.pageW * BOOK.texScale;
export const PAGE_H = BOOK.pageH * BOOK.texScale;
/** The band of paper above and below a double-page plate of 16:9 footage. */
export const PLATE_BAND = (PAGE_H - (PAGE_W * 2 * 9) / 16) / 2;

const serif = (size: number, extra?: CSSProperties): CSSProperties => ({
  font: `400 ${size}px/0.9 ${F.serif}`,
  letterSpacing: "-0.035em",
  fontOpticalSizing: "auto",
  ...extra,
});
const folio: CSSProperties = { position: "absolute", bottom: 56, font: `400 19px/1 ${F.serif}`, letterSpacing: "0.02em", opacity: 0.55 };
const note: CSSProperties = { font: `400 34px/1.22 ${F.serif}`, letterSpacing: "-0.005em" };
const mono: CSSProperties = { font: `400 19px/1 ${F.mono}`, letterSpacing: "0.12em", textTransform: "uppercase" };

const Page = ({ dark, children }: { dark?: boolean; children?: ReactNode }) => (
  <AbsoluteFill style={{ background: dark ? BOOK.ink : BOOK.paper, color: dark ? BOOK.paper : BOOK.ink, overflow: "hidden" }}>{children}</AbsoluteFill>
);

const Dev = () => (
  <Page dark>
    <div style={{ position: "absolute", left: 30, top: 388, ...serif(770) }}>Dev</div>
    <div style={{ ...folio, left: 76 }}>04</div>
  </Page>
);

const Creative = () => (
  <Page>
    <div style={{ position: "absolute", left: 44, top: 372, ...serif(318, { lineHeight: 0.84 }) }}>
      &amp;
      <br />
      Creative
    </div>
    <div style={{ position: "absolute", left: 640, top: 1276, ...note }}>
      Maria Martins
      <br />
      <span style={{ opacity: 0.6 }}>Selected work, 2026</span>
    </div>
    <div style={{ ...folio, right: 76 }}>05</div>
  </Page>
);

const Imacx = () => (
  <Page>
    <div style={{ position: "absolute", left: 92, top: 96, ...serif(292, { letterSpacing: "-0.02em" }) }}>IMACX</div>
    <div style={{ position: "absolute", left: 100, top: 372, font: `italic 400 46px/1 ${F.serif}` }}>Website</div>
    <div style={{ position: "absolute", left: 640, top: 366, width: 470, ...note, fontSize: 29 }}>
      A factory&rsquo;s story told as a race. Scroll builds the car, part by part.
    </div>
    <div style={{ position: "absolute", left: 640, top: 520, width: 470, ...mono, lineHeight: 1.9, opacity: 0.7 }}>
      HTML &middot; GSAP
      <br />
      ScrollTrigger &middot; Lenis
      <br />
      <span style={{ opacity: 1, color: "#f25c05" }}>220 commits</span>
    </div>
    {/* the site's own hero drawing, cut out of the live page */}
    <Img
      src={staticFile("captures/imacx-site/hero/f00000.jpg")}
      style={{
        position: "absolute",
        left: -566,
        top: 448,
        width: 1920,
        height: 1080,
        maskImage: "radial-gradient(circle 452px at 1036px 592px, #000 99.5%, transparent 100%), linear-gradient(#000, #000)",
        maskSize: "auto, 920px 560px",
        maskPosition: "0 0, 1000px 520px",
        maskRepeat: "no-repeat",
        WebkitMaskImage: "radial-gradient(circle 452px at 1036px 592px, #000 99.5%, transparent 100%), linear-gradient(#000, #000)",
        WebkitMaskSize: "auto, 920px 560px",
        WebkitMaskPosition: "0 0, 1000px 520px",
        WebkitMaskRepeat: "no-repeat",
      }}
    />
    <div style={{ ...folio, left: 76 }}>113</div>
  </Page>
);

/** Paper bands for a double-page plate; the footage is drawn between them by the scene. */
const Plate = ({ side }: { side: "left" | "right" }) => (
  <Page>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: PLATE_BAND, display: "flex", alignItems: "center", padding: "0 76px", justifyContent: side === "left" ? "flex-start" : "flex-end", ...mono, fontSize: 17, opacity: 0.6 }}>
      {side === "left" ? "IMACX — Website" : "imacx-homepage.vercel.app"}
    </div>
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: PLATE_BAND, display: "flex", alignItems: "center", padding: "0 76px", justifyContent: side === "left" ? "flex-start" : "flex-end", font: `400 19px/1 ${F.serif}`, opacity: 0.55 }}>
      {side === "left" ? "114" : "115"}
    </div>
  </Page>
);

const App = () => (
  <Page dark>
    <div style={{ position: "absolute", right: -14, top: 330, ...serif(640) }}>App</div>
    <div style={{ position: "absolute", left: 76, top: 1250, width: 520, ...note, fontSize: 30, opacity: 0.8 }}>
      The system the factory runs on.
    </div>
    <div style={{ ...folio, left: 76 }}>116</div>
  </Page>
);

const V2 = () => (
  <Page>
    <div style={{ position: "absolute", left: 22, top: 330, ...serif(640) }}>V2</div>
    <div style={{ position: "absolute", left: 640, top: 1250, width: 480, ...mono, lineHeight: 1.9, opacity: 0.7 }}>
      Next.js 16 &middot; React 19
      <br />
      TypeScript &middot; Supabase
      <br />
      1,630 commits
    </div>
    <div style={{ ...folio, right: 76 }}>117</div>
  </Page>
);

export const PAGES = ["dev", "creative", "imacx", "plate-left", "plate-right", "app", "v2"] as const;
export type PageName = (typeof PAGES)[number];

/** One page per frame, so a still of frame n bakes page n. */
export const BookPages = () => {
  const name = PAGES[useCurrentFrame()];
  switch (name) {
    case "dev":
      return <Dev />;
    case "creative":
      return <Creative />;
    case "imacx":
      return <Imacx />;
    case "plate-left":
      return <Plate side="left" />;
    case "plate-right":
      return <Plate side="right" />;
    case "app":
      return <App />;
    default:
      return <V2 />;
  }
};
