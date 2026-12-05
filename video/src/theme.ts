// Shared constants. The Swiss system (grid, type, motion) is in swiss/system.tsx.
export const F = {
  display: '"Archivo", "Helvetica Neue", Helvetica, Arial, sans-serif',
  mono: '"Space Mono", ui-monospace, monospace',
  serif: '"Newsreader", "Times New Roman", serif',
} as const;

/** The ground of the project chapters; each chapter adds its own accent. */
export const INK = { bg: "#0a0a0a", line: "#2b2b2b", text: "#f4f2ee", mute: "#8f8b84" } as const;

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
