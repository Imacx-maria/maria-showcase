import { Composition } from "remotion";
import { ImacxSite, IMACX_SITE_FRAMES } from "./clips/ImacxSite";
import { FPS, H, W } from "./theme";

export const Root = () => (
  <Composition id="ImacxSite" component={ImacxSite} durationInFrames={IMACX_SITE_FRAMES} fps={FPS} width={W} height={H} />
);
