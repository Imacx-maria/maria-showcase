import type { CSSProperties } from "react";
import { C, H, RUN } from "../theme";

/** clip-path for everything to the right of a slanted line that meets the top edge at `topX`. */
export const rightOf = (topX: number): string =>
  `polygon(${topX}px 0, 6000px 0, 6000px ${H}px, ${topX - RUN}px ${H}px)`;

/** clip-path for everything to the left of that same line. */
export const leftOf = (topX: number): string =>
  `polygon(-4000px 0, ${topX}px 0, ${topX - RUN}px ${H}px, -4000px ${H}px)`;

/** The stroke of the 7 as a full-height band. `topX` is where its left edge meets the top. */
export const SlantBand = ({ topX, width, color = C.gold, style }: { topX: number; width: number; color?: string; style?: CSSProperties }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background: color,
      clipPath: `polygon(${topX}px 0, ${topX + width}px 0, ${topX + width - RUN}px ${H}px, ${topX - RUN}px ${H}px)`,
      ...style,
    }}
  />
);
