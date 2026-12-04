import type { CSSProperties, ReactNode } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C, F } from "../theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

/** A line that rises out of its own baseline. */
export const RiseLine = ({ at, children, style, dur = 20 }: { at: number; children: ReactNode; style?: CSSProperties; dur?: number }) => {
  const frame = useCurrentFrame();
  const y = interpolate(frame, [at, at + dur], [108, 0], { ...clamp, easing: easeOut });
  return (
    <span style={{ display: "block", overflow: "hidden", paddingBottom: "0.06em", marginBottom: "-0.06em" }}>
      <span style={{ display: "block", transform: `translateY(${y}%)`, ...style }}>{children}</span>
    </span>
  );
};

export const FadeUp = ({ at, children, style, dur = 16, dy = 18 }: { at: number; children: ReactNode; style?: CSSProperties; dur?: number; dy?: number }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: easeOut });
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * dy}px)`, ...style }}>{children}</div>;
};

/** Mono label: small caps, wide tracking. */
export const Label = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <span style={{ font: `400 15px/1 ${F.mono}`, letterSpacing: "0.14em", textTransform: "uppercase", color: C.mute, ...style }}>{children}</span>
);

/** The stack strip: rules draw first, then each chip types on. The last chip is the number, in gold. */
export const Chips = ({ at, items }: { at: number; items: string[] }) => {
  const frame = useCurrentFrame();
  const rule = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: easeOut });
  return (
    <div style={{ position: "relative", display: "inline-flex", padding: "16px 0" }}>
      {[0, 1].map((i) => (
        <div key={i} style={{ position: "absolute", left: 0, right: 0, [i ? "bottom" : "top"]: 0, height: 1, background: C.rule, transformOrigin: "left", transform: `scaleX(${rule})` }} />
      ))}
      {items.map((text, i) => {
        const start = at + 6 + i * 5;
        const shown = Math.round(interpolate(frame, [start, start + 8], [0, text.length], clamp));
        const last = i === items.length - 1;
        return (
          <span
            key={text}
            style={{
              font: `400 15px/1 ${F.mono}`,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: last ? C.goldLit : C.paper,
              padding: i === 0 ? "0 22px 0 0" : "0 22px",
              borderRight: last ? "none" : `1px solid ${frame >= start ? C.rule : "transparent"}`,
              whiteSpace: "pre",
            }}
          >
            {text.slice(0, shown)}
            <span style={{ opacity: 0 }}>{text.slice(shown)}</span>
          </span>
        );
      })}
    </div>
  );
};
