import { continueRender, delayRender, staticFile } from "remotion";

const faces = [
  new FontFace("Inter Tight", `url(${staticFile("fonts/InterTight.woff2")})`, { weight: "100 900" }),
  new FontFace("JetBrains Mono", `url(${staticFile("fonts/JetBrainsMono.woff2")})`, { weight: "100 800" }),
  new FontFace("Archivo", `url(${staticFile("fonts/Archivo-Variable.ttf")})`, { weight: "100 900", stretch: "62% 125%" }),
  new FontFace("Space Mono", `url(${staticFile("fonts/SpaceMono-Regular.ttf")})`, { weight: "400" }),
  new FontFace("Space Mono", `url(${staticFile("fonts/SpaceMono-Bold.ttf")})`, { weight: "700" }),
  new FontFace("Newsreader", `url(${staticFile("fonts/Newsreader-Variable.ttf")})`, { weight: "200 800", style: "normal" }),
  new FontFace("Newsreader", `url(${staticFile("fonts/Newsreader-Italic-Variable.ttf")})`, { weight: "200 800", style: "italic" }),
];
const handle = delayRender("Loading fonts");
Promise.all(faces.map((f) => f.load()))
  .then((loaded) => {
    loaded.forEach((f) => document.fonts.add(f));
    continueRender(handle);
  })
  .catch((err) => {
    throw err;
  });
