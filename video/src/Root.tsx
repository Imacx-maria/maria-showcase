import { Composition } from "remotion";
import { AppV2, AppV2Film, APP_V2_FILM_FRAMES, APP_V2_FRAMES } from "./clips/AppV2";
import { BookPages, PAGES, PAGE_H, PAGE_W } from "./book/Pages";
import { BookPilot, BOOK_PILOT_FRAMES } from "./clips/BookPilot";
import { Desk, DESK_FRAMES } from "./clips/Desk";
import { DeskFilm, DESK_FILM_FRAMES } from "./clips/DeskFilm";
import { GithubYear, GithubYearFilm, GITHUB_YEAR_FILM_FRAMES, GITHUB_YEAR_FRAMES } from "./clips/GithubYear";
import { Opening, OPENING_FRAMES } from "./clips/Opening";
import { ImacxSite, IMACX_SITE_FRAMES } from "./clips/ImacxSite";
import { Jocril, JOCRIL_FRAMES } from "./clips/Jocril";
import { GirlyThings, GIRLY_THINGS_FRAMES } from "./clips/GirlyThings";
import { Aresta, ARESTA_FRAMES } from "./clips/Aresta";
import { SnapShift, SNAPSHIFT_FRAMES } from "./clips/SnapShift";
import { Hermes, HERMES_FRAMES } from "./clips/Hermes";
import { FlowParty, FLOW_PARTY_FRAMES } from "./clips/FlowParty";
import { Closing, CLOSING_FRAMES } from "./clips/Closing";
import { EmailOps, EMAIL_OPS_FRAMES } from "./clips/EmailOps";
import { OpeningLine, OPENING_LINE_FRAMES } from "./clips/OpeningLine";
import { AppsIntro, APPS_INTRO_FRAMES } from "./clips/AppsIntro";
import { SitesIntro, SITES_INTRO_FRAMES } from "./clips/SitesIntro";
import { GirlyThingsTech, GIRLY_THINGS_TECH_FRAMES } from "./clips/GirlyThingsTech";
import { TAIL } from "./film/beats";
import { Film, FILM_FRAMES } from "./film/Film";
import { FPS, H, W } from "./theme";

export const Root = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={FILM_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="FilmSilent" component={Film} defaultProps={{ sound: false }} durationInFrames={FILM_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="OpeningLine" component={OpeningLine} durationInFrames={OPENING_LINE_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="EmailOps" component={EmailOps} durationInFrames={EMAIL_OPS_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="Closing" component={Closing} durationInFrames={CLOSING_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="BookPilot" component={BookPilot} durationInFrames={BOOK_PILOT_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="AppV2" component={AppV2} durationInFrames={APP_V2_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="Opening" component={Opening} durationInFrames={OPENING_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="AppV2Film" component={AppV2Film} durationInFrames={APP_V2_FILM_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="GithubYearFilm" component={GithubYearFilm} durationInFrames={GITHUB_YEAR_FILM_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="Desk" component={Desk} durationInFrames={DESK_FRAMES} fps={FPS} width={W} height={H} />
    <Composition id="DeskFilm" component={DeskFilm} durationInFrames={DESK_FILM_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="ImacxSite" component={ImacxSite} durationInFrames={IMACX_SITE_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="Jocril" component={Jocril} durationInFrames={JOCRIL_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="GirlyThings" component={GirlyThings} durationInFrames={GIRLY_THINGS_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="Aresta" component={Aresta} durationInFrames={ARESTA_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="SnapShift" component={SnapShift} durationInFrames={SNAPSHIFT_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="Hermes" component={Hermes} durationInFrames={HERMES_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="FlowParty" component={FlowParty} durationInFrames={FLOW_PARTY_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="AppsIntro" component={AppsIntro} durationInFrames={APPS_INTRO_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="SitesIntro" component={SitesIntro} durationInFrames={SITES_INTRO_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="GirlyThingsTech" component={GirlyThingsTech} durationInFrames={GIRLY_THINGS_TECH_FRAMES + TAIL} fps={FPS} width={W} height={H} />
    <Composition id="GithubYear" component={GithubYear} durationInFrames={GITHUB_YEAR_FRAMES} fps={FPS} width={W} height={H} />
    {/* one printed page per frame; baked to textures by scripts/bake-pages.sh */}
    <Composition id="BookPages" component={BookPages} durationInFrames={PAGES.length} fps={FPS} width={PAGE_W} height={PAGE_H} />
  </>
);
