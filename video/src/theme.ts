// The film's visual system in code. Mirrors brand/tokens.css.
export const C = {
  ink: "#0a0a0a",
  paper: "#f4f2ee",
  paperDim: "rgba(244,242,238,0.76)",
  mute: "#9a968f",
  rule: "rgba(244,242,238,0.18)",
  gold: "#867747",
  goldLit: "#b3a06a",
} as const;

export const F = {
  display: '"Archivo", "Helvetica Neue", Helvetica, Arial, sans-serif',
  mono: '"Space Mono", ui-monospace, monospace',
  serif: '"Newsreader", "Times New Roman", serif',
} as const;

export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const MARGIN = 72;
/** Horizontal run of the mark's stroke per unit of height (25.1 degrees from vertical). */
export const SLOPE = 0.4686;
/** How far the slant travels across the full frame height. */
export const RUN = H * SLOPE;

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
