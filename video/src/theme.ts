// Shared constants. The Swiss system (grid, type, motion) is in swiss/system.tsx.
/** Open until Maria answers (2026-12-05): REMOTION_FACE=archivo keeps the film's first face on the page's colours and lines; unset, the film is set in the page's faces. */
declare const process: { env: Record<string, string | undefined> };
export const ARCHIVO = process.env.REMOTION_FACE === "archivo";
export const F = {
  display: ARCHIVO ? '"Archivo", "Helvetica Neue", Helvetica, Arial, sans-serif' : '"Inter Tight", "Helvetica Neue", Helvetica, Arial, sans-serif',
  /** Labels and data, as on the page. */
  label: '"JetBrains Mono", ui-monospace, monospace',
  mono: '"Space Mono", ui-monospace, monospace',
  serif: '"Newsreader", "Times New Roman", serif',
} as const;

/** The page's tokens (brand/anatomy-of-less/tokens.json), the film's only colours outside footage and the CR7 mark:
 *  two grounds, paper and ink, each with its hairline and its muted text, and one accent, vermillion. */
export const PAPER = { bg: "#f2efe9", line: "rgba(26, 25, 22, 0.18)", text: "#0e0e0c", mute: "#7c7870", accent: "#e63312" } as const;
export const INKED = { bg: "#0e0e0c", line: "rgba(242, 239, 233, 0.2)", text: "#f2efe9", mute: "#8f8b84", accent: "#e63312" } as const;

export const W = 1920;
export const H = 1080;
export const FPS = 30;

/** The book: page colours match the IMACX site's own paper and ink, so footage sits on the page without a seam. */
export const BOOK = {
  paper: "#f3f2ed",
  ink: "#141414",
  /** Page size in scene units (one unit is one pixel when the camera is at rest). */
  pageW: 600,
  pageH: 800,
  /** Page textures are drawn at this multiple of the page size. */
  texScale: 2,
} as const;
