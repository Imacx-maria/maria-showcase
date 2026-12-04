import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { SlantBand, leftOf, rightOf } from "../components/Slant";
import { Chips, FadeUp, Label, RiseLine, easeOut } from "../components/Type";
import { C, F, H, MARGIN, RUN, W } from "../theme";

export const IMACX_SITE_FRAMES = 240;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const take = (name: string, n: number) => staticFile(`captures/imacx-site/${name}/f${String(Math.round(n)).padStart(5, "0")}.jpg`);

// Clip timeline, in frames at 30 fps.
const T = {
  introEnd: 44, // the site's own intro film
  heroEnd: 80, // down the hero
  carEnd: 170, // the F1 comes together; the footage runs on into the statement
  open: [174, 198] as const, // the stage opens to full frame
  out: 222, // closing wipe starts
};
// Where the cut meets the top edge while the stage shares the frame with the text.
const CUT = 1440;
const BAND = 520;

/** What plays inside the stage at a given frame. Source takes are 60 fps frame sequences, so any re-timing is exact. */
const Footage = () => {
  const frame = useCurrentFrame();
  if (frame < T.introEnd) {
    return (
      <Sequence durationInFrames={T.introEnd} layout="none">
        <OffthreadVideo src={staticFile("captures/imacx-site/intro.mp4")} startFrom={30} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </Sequence>
    );
  }
  let src: string;
  if (frame < T.heroEnd) {
    src = take("hero", interpolate(frame, [T.introEnd, T.introEnd + 8, T.heroEnd - 1], [0, 6, 112], { ...clamp, easing: inOut }));
  } else if (frame < T.carEnd) {
    // fast through the loose parts, slow as the car comes together and the render arrives
    src = take("f1", interpolate(frame, [T.heroEnd, T.carEnd - 1], [30, 345], { ...clamp, easing: Easing.bezier(0.25, 0.7, 0.4, 1) }));
  } else {
    // same scroll, continued: the car leaves and the statement arrives as the stage opens
    src = take("statement", interpolate(frame, [T.carEnd, T.open[1], IMACX_SITE_FRAMES - 1], [2, 110, 168], clamp));
  }
  return <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />;
};

export const ImacxSite = () => {
  const frame = useCurrentFrame();

  // opening wipe: a gold band crosses right to left and the clip appears behind it
  const inX = interpolate(frame, [0, 20], [W + RUN, -BAND - 20], { ...clamp, easing: inOut });
  // closing wipe: the band crosses again and leaves ink behind it
  const outX = interpolate(frame, [T.out, IMACX_SITE_FRAMES - 1], [W + RUN, -BAND - 20], { ...clamp, easing: inOut });

  // 0 = tilted stage beside the text, 1 = full frame
  const full = interpolate(frame, [T.open[0], T.open[1] - 4], [0, 1], { ...clamp, easing: inOut });
  const lerp = (a: number, b: number) => a + (b - a) * full;
  // the cut trails the plane by a few frames, so the footage always reaches the stroke
  const sweep = interpolate(frame, [T.open[0] + 5, T.open[1] + 3], [0, 1], { ...clamp, easing: inOut });
  const cutTop = CUT + (W + RUN + 60 - CUT) * sweep;

  // the camera: a slow push through the whole clip, and a truck across the hero to take in the "26"
  const push = interpolate(frame, [0, T.open[0]], [0, 1], clamp);
  const truck = interpolate(frame, [T.introEnd + 4, T.heroEnd - 1], [0, 1], { ...clamp, easing: inOut });
  const planeX = frame >= T.introEnd && frame < T.heroEnd ? 44 - truck * 380 : 44 - push * 30;
  // a small punch on every cut inside the stage
  const sinceCut = Math.min(...[0, T.introEnd, T.heroEnd].filter((c) => frame >= c).map((c) => frame - c));
  const punch = 1 + 0.05 * (1 - interpolate(sinceCut, [0, 10], [0, 1], { ...clamp, easing: easeOut }));

  return (
    <AbsoluteFill style={{ background: C.ink, fontFamily: F.display, color: C.paper }}>
      <AbsoluteFill style={{ clipPath: rightOf(inX + BAND) }}>
        {/* hairline grid */}
        <div style={{ position: "absolute", inset: `0 ${MARGIN}px`, display: "grid", gridTemplateColumns: "repeat(12, 1fr)" }}>
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ borderLeft: "1px solid rgba(244,242,238,0.05)", borderRight: i === 11 ? "1px solid rgba(244,242,238,0.05)" : undefined }} />
          ))}
        </div>

        {/* lower-third, in the wide end of the slant */}
        <div style={{ position: "absolute", left: 1200, bottom: 76, width: 660 }}>
          <FadeUp at={10} dy={8} style={{ marginBottom: 26 }}>
            <Label>
              <b style={{ color: C.paper, fontWeight: 700 }}>03</b> / 08 &nbsp;&nbsp; what I build
            </Label>
          </FadeUp>
          <h2 style={{ margin: 0, font: `900 124px/0.88 ${F.display}`, fontStretch: "125%", letterSpacing: "-0.03em", textTransform: "uppercase" }}>
            <RiseLine at={12}>Imacx</RiseLine>
            <RiseLine at={17} style={{ fontWeight: 200 }}>
              site
            </RiseLine>
          </h2>
          <FadeUp at={28} style={{ margin: "22px 0 26px", font: `400 26px/1.3 ${F.display}`, color: C.paperDim, width: 560 }}>
            A factory's story told as a race. Scroll builds the car, part by part.
          </FadeUp>
          <Chips at={36} items={["HTML", "GSAP", "ScrollTrigger", "Lenis", "220 commits"]} />
        </div>

        {/* the stage: footage on a tilted plane, cut by the slant */}
        <AbsoluteFill style={{ clipPath: leftOf(cutTop), perspective: 2400, perspectiveOrigin: "30% 50%" }}>
          <div
            style={{
              position: "absolute",
              left: lerp(planeX, 0),
              top: lerp(104, 0),
              width: lerp(1550, W),
              height: lerp(872, H),
              transformOrigin: "20% 50%",
              transform: `rotateY(${lerp(11 - push * 3, 0)}deg) rotateX(${lerp(3, 0)}deg) rotateZ(${lerp(0.6, 0)}deg) scale(${lerp(1 + push * 0.04, 1)})`,
              boxShadow: `40px 60px 120px rgba(0,0,0,${0.8 * (1 - full)})`,
              outline: `1px solid rgba(244,242,238,${0.22 * (1 - full)})`,
              overflow: "hidden",
              background: "#000",
            }}
          >
            <div style={{ width: "100%", height: "100%", transform: `scale(${punch})` }}>
              <Footage />
            </div>
          </div>
        </AbsoluteFill>

        {/* the thin stroke riding the cut */}
        <SlantBand topX={cutTop} width={12} />
      </AbsoluteFill>

      {/* opening band */}
      {frame < 24 && <SlantBand topX={inX} width={BAND} />}
      {/* closing band and the ink it leaves */}
      {frame >= T.out && (
        <>
          <AbsoluteFill style={{ background: C.ink, clipPath: rightOf(outX + BAND) }} />
          <SlantBand topX={outX} width={BAND} />
        </>
      )}
    </AbsoluteFill>
  );
};
