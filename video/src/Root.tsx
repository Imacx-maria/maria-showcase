import { Composition } from "remotion";
import { BookPages, PAGES, PAGE_H, PAGE_W } from "./book/Pages";
import { BookPilot, BOOK_PILOT_FRAMES } from "./clips/BookPilot";
import { GithubYear, GITHUB_YEAR_FRAMES } from "./clips/GithubYear";
import { ImacxSite, IMACX_SITE_FRAMES } from "./clips/ImacxSite";
import { FPS, H, W } from "./theme";

export const Root = () => (
  <>
    <Composition id="BookPilot" component={BookPilot} durationInFrames={BOOK_PILOT_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="GithubYear" component={GithubYear} durationInFrames={GITHUB_YEAR_FRAMES} fps={FPS} width={W} height={H} />
    {/* one printed page per frame; baked to textures by scripts/bake-pages.sh */}
    <Composition id="BookPages" component={BookPages} durationInFrames={PAGES.length} fps={FPS} width={PAGE_W} height={PAGE_H} />
    {/* first look, superseded by the book */}
    <Composition id="ImacxSite" component={ImacxSite} durationInFrames={IMACX_SITE_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
