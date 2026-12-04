import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { BookScene, REST_DIST, type BookState, type Face } from "../book/BookScene";
import { PAGE_H, PAGE_W, PLATE_BAND, type PageName } from "../book/Pages";
import { BOOK, F, H, W } from "../theme";

export const BOOK_PILOT_FRAMES = 440;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);

// Timeline, in frames at 30 fps.
const T = {
  rise: [4, 38] as const, // the book comes up into frame
  turn1: [44, 90] as const, // cover spread -> the race film and the IMACX title page
  turn2: [150, 196] as const, // -> the site itself, as a double-page plate
  push: [190, 222] as const, // the camera goes down into the plate until it fills the frame
  car: [222, 296] as const, // the F1 comes together on scroll
  pull: [338, 368] as const, // back out to the book
  turn3: [360, 406] as const, // -> the next chapter's opener
};
// The camera at rest looks at a point just above the book's centre, so the book sits low in the frame.
const REST_Y = 50;
const PUSH_DIST = REST_DIST * ((BOOK.pageW * 2) / W);

const printed = (name: PageName): Face => [{ src: `book/pages/${name}.png` }];
const still = (take: string, n: number) => `captures/imacx-site/${take}/f${String(Math.round(n)).padStart(5, "0")}.jpg`;

/** The site's intro film on a portrait page: a 3:4 window that follows the action across the 16:9 frame. */
const filmPage = (frame: number): Face => {
  const n = Math.min(149, 38 + Math.max(0, frame - T.turn1[0]));
  // per shot (cuts at 69 and 99): where the window's centre sits, as a share of the film's width
  const centre =
    n < 69 ? interpolate(n, [38, 68], [0.4, 0.54]) : n < 99 ? interpolate(n, [69, 98], [0.76, 0.72]) : interpolate(n, [99, 149], [0.36, 0.5], { easing: Easing.out(Easing.quad) });
  const sx = Math.min(1920 - 810, Math.max(0, centre * 1920 - 405));
  return [{ src: still("intro", n), crop: [Math.round(sx), 0, 810, 1080] }];
};

/** One half of the double-page plate: the printed bands, and the live site between them. */
const platePage = (frame: number, side: "left" | "right"): Face => {
  let src: string;
  if (frame < T.car[0]) src = still("hero", interpolate(frame, [T.turn2[0], T.car[0]], [0, 112], { ...clamp, easing: inOut }));
  else if (frame < T.car[1]) src = still("f1", interpolate(frame, [T.car[0], T.car[1] - 1], [30, 345], { ...clamp, easing: Easing.bezier(0.25, 0.7, 0.4, 1) }));
  else src = still("statement", interpolate(frame, [T.car[1], T.car[1] + 26, T.turn3[1]], [2, 110, 168], clamp));
  return [
    { src: `book/pages/plate-${side}.png` },
    { src, crop: [side === "left" ? 0 : 960, 0, 960, 1080], at: [0, PLATE_BAND, PAGE_W, PAGE_H - PLATE_BAND * 2] },
  ];
};

const progress = (frame: number, [from, to]: readonly [number, number]) => interpolate(frame, [from, to], [0, 1], clamp);

export const BookPilot = () => {
  const frame = useCurrentFrame();

  const down = interpolate(frame, [T.push[0], T.push[1]], [0, 1], { ...clamp, easing: inOut }) - interpolate(frame, [T.pull[0], T.pull[1]], [0, 1], { ...clamp, easing: inOut });
  const settle = interpolate(frame, [0, T.push[0]], [0, 1], clamp);
  const restDist = REST_DIST - settle * 70; // a slow push the whole time the book is on the table
  const camera = { x: 0, y: REST_Y * (1 - down), dist: restDist + (PUSH_DIST - restDist) * down };
  const lift = interpolate(frame, [T.rise[0], T.rise[1]], [-1150, 0], { ...clamp, easing: outExpo });

  const state: BookState = {
    turns: [progress(frame, T.turn1), progress(frame, T.turn2), progress(frame, T.turn3)],
    baseLeft: printed("dev"),
    sheets: [
      { front: printed("creative"), back: filmPage(frame) },
      { front: printed("imacx"), back: platePage(frame, "left") },
      { front: platePage(frame, "right"), back: printed("app") },
    ],
    baseRight: printed("v2"),
    camera,
    lift,
    gutter: 1 - down,
  };

  // Everything in the page that is not the book follows the same camera.
  const scale = REST_DIST / camera.dist;
  const rise = (at: number) => interpolate(frame, [at, at + 26], [105, 0], { ...clamp, easing: outExpo });

  return (
    <AbsoluteFill style={{ background: BOOK.paper, color: BOOK.ink }}>
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${W / 2}px, ${H / 2}px) scale(${scale}) translate(${-camera.x}px, ${camera.y}px)` }}>
        <div style={{ position: "absolute", left: -W / 2, top: -(H / 2 + REST_Y), width: W, height: H }}>
          {/* the name, set behind the book */}
          <div style={{ position: "absolute", left: 0, right: 0, top: 18, display: "flex", justifyContent: "center", font: `400 290px/1 ${F.serif}`, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>
            {["Maria", "Martins"].map((word, i) => (
              <span key={word} style={{ display: "block", overflow: "hidden", padding: "0 0.05em 0.12em", marginLeft: i ? "0.12em" : 0 }}>
                <span style={{ display: "block", transform: `translateY(${rise(i * 5)}%)` }}>{word}</span>
              </span>
            ))}
          </div>
          {/* the soft shadow the book throws on the table */}
          <div
            style={{
              position: "absolute",
              left: W / 2 - BOOK.pageW,
              top: H / 2 + REST_Y - BOOK.pageH / 2 - lift,
              width: BOOK.pageW * 2,
              height: BOOK.pageH,
              borderRadius: 30,
              boxShadow: "0 70px 130px rgba(20,20,20,0.26), 0 18px 40px rgba(20,20,20,0.14)",
            }}
          />
        </div>
      </div>
      <BookScene state={state} />
    <div style={{ position: "absolute", left: 44, bottom: 36, font: `400 21px/1.3 ${F.serif}`, opacity: interpolate(frame, [20, 40], [0, 1], clamp) * (1 - Math.min(1, down * 3)) }}>
      Selected work, 2026.
      <br />
      Designed and built by Maria Martins.
    </div>

    </AbsoluteFill>
  );
};
