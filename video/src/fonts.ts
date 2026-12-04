import { continueRender, delayRender, staticFile } from "remotion";

const faces = [
  new FontFace("Archivo", `url(${staticFile("fonts/Archivo-Variable.ttf")})`, { weight: "100 900", stretch: "62% 125%" }),
  new FontFace("Space Mono", `url(${staticFile("fonts/SpaceMono-Regular.ttf")})`, { weight: "400" }),
  new FontFace("Space Mono", `url(${staticFile("fonts/SpaceMono-Bold.ttf")})`, { weight: "700" }),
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
