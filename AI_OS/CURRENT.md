# Current State

Last updated: 2026-12-06

## Active Goal

The film is recut to the page: `film-v8`, 115.2 s. The recut was `film-v5` (Maria, 2026-12-05: "good now lets do the new fine
tuned video so that we can bring this public!"; on the stills of the recut, the same day: "I dont
see any value of a frame like this; Jocril and aresta should be presented somtthing along the lines
of girly things and not be so proeminent on the overall video. Make sure fonts and style align with
the site", then "all agreed proceed"); `film-v6` redoes two of its scenes on her notes after
watching it, the same day. Aresta, at 0:58: "it chose weird images here... it doesnt showcase the
homepage design just very much zoomed details?". Hermes, at 1:02: "this could be better showcased
too, especially because its also a claude artifact - Hermes Messenger app-design. maybe a better
demo since its a sistinctive android app (maybe it can break away from the site layout since its
harder and more dev oriented)". `film-v7` follows her notes on `film-v6`, the same day: "jocril
is fine"; "Meybe we don't need aresta in the video, its not live yet, and showcase better the
hermes App = Rune App"; "regarding the voice look at how claude on the artifact showcased it"
(with the walkthrough video of the app's design). Aresta is out of the film, its three bars went
to Hermes, and Hermes shows live voice. `film-v8` follows her note on `film-v7`, the same day, on
the Email Ops chapter: "why didnt you use the a diagramn here? maybe with a little bit more color
black and orange and white and gray... something like that. i believe it showcases better the
sysmem. If i didnt knew it i wouldnt have figure it out" and "remember this is how the video
starts it has to grab the person. the video is fast, animations work better than text". That
chapter is now the page's Fig. 05, moving. The film is set in the page's faces, colours and rules for lines,
runs in the page's order, opens on the line from an email to an invoice and ends in Fig. 04's
order. Maria approved `film-v8` on the content thread's report of it (2026-12-05: "all approved").
The page is public with it since 2026-12-06, on Maria's order ("make it public"): Vercel
Authentication is off. The repo is public and the profile README is published, the same day. Left
of the launch is one step, and it is hers: sending the application
(https://grok.com/builders?apply=true: GitHub profile and "Links to your work").

Page V2 is the page (Maria, 2026-12-05: "V2, keep the developer line, name Grok Bot"). It keeps
the design system and changes structure and copy: one claim in the hero ("A print factory runs
on software I built."), three crafts under it (designer, web designer, developer: her reason for
applying), then 01 the factory as one line (Email Ops, Quote engine, Desk, App V2), 02 how it is
built, 03 field notes, 04 also made, 05 why and what comes next with Grok. The film's player sits
right under the hero, as Fig. 01. The film is `film-v8`: the recut to the page of 2026-12-05,
reworked three times the same day on her notes. The App V2 card links to `https://app.imacx.pt/` (Maria,
2026-12-05: "you can add the link, no problem").

On the page and live since 2026-12-05 (Maria: "aproved"; pull request 8): an animated scheme of
Email Ops, Fig. 05, in section 05 after "Today". Maria,
2026-12-05: "Instead of showing a interface tha doesnt exist, we showcase with animation and
diagrams what exists applied to grok bot (what i want to build)". The drawing and its wording are
the content thread's; it is drawn wide for a desk and narrow below 1180 px, plays one round in
seven steps while it is in view, and marks Grok Bot as a plan. Its description (the parts, what
connects to what, the wide drawing, the four figures) is `video/src/data/email-ops-scheme.json`,
which the page's generator and the film's Email Ops chapter both read, so the two cannot drift;
the gate holds the page's four Email Ops figures to it. The Email Ops row now says
"Supabase", not "Supabase, read-only": Email Ops has one approved write, a purchase-order number
on a job.

On the page and live since 2026-12-05 (pull request 9; Maria, after the line pass: "good now lets
do the new fine tuned video so that we can bring this public!", which the content thread read as
her yes on the page and told her so): the motion she asked for on 2026-12-05 and her notes on it
of the same day.

- From her two recipes: Lenis 1.2.3 eases the wheel's scroll, and the hero claim and the five
  section titles rise out of a line mask as they come into view (GSAP 3.15.1 SplitText and
  ScrollTrigger, self-hosted under `site/vendor/` as of 2026-12-06 so the page makes zero third-party
  requests).
- "create some animations to make this lively": the 22 plain counts (`data-count`) climb once to
  the value printed in the page; the year's bars grow; the rule under each section title and the
  factory's line are drawn.
- "the animations here are too slow": a round of the scheme takes 15 s (was 37).
- "this should be removed, it doesn't lead anywhere": the hero's "Read the source" button is gone.
- "there's no source" (2026-12-05): the page links to the private repo nowhere; the film row lost its "Source" link and the colophon's "Source, public" column is now "Elsewhere" (GitHub profile, X).
- Fig. 04, her idea: the plate opens on the Museu CR7 lockup, the word "Museu" leaves, a cut along
  the slant of the 7 uncovers the same mark painted on the jet, and the camera pulls back to the
  whole aircraft; it loops while in view and has Pause. The clip is `site/media/cr7-jet.mp4`
  (575 kB, frames 270 to 30 of the jet shot, reversed; fetched when the plate comes near), its still
  `site/media/cr7-jet.jpg`; both are in the repo and must be copied to a deploy folder with the page.
- Motion & reduced motion (updated 2026-12-06 on Maria's approval): normal visitors get the full
  motion experience as before, while visitors with OS-level `prefers-reduced-motion: reduce` get
  instant text visibility, no smooth-scroll hijacking, and paused Fig. 01/04/05 players with Play
  controls. Without JavaScript, with a library blocked, and on paper, every heading, number, bar
  and drawing is simply there.
- "the chart with the email ops must really work": the scheme plays while any of its figure shows
  (it used to stop when the middle of the drawing left the window), and the words of the step being
  played stand under the drawing, held to the window's bottom edge while the drawing is taller than
  the window.
- "we should move the video right below the hero because people like to watch videos more than see
  text": the film's player sits between the hero and the three crafts, as Fig. 01; the line is
  Fig. 02, the year Fig. 03.
- "we have excessive horizontal lines across our design ... we must reduce the horizontal lines and
  make it coherent": three rules for lines, written at the top of `site/styles.css`. Ink is the
  page's frame (topbar, the rule under each section's head, the footer's rule) and drawings; a
  hairline falls between the rows of a list and nowhere else; columns, plates, captions and bars
  carry no line. 83 lines became 55, ink 41 became 12.

- From the reviews before the merge: Fig. 04 goes back to its still, signed with the lockup, when the
  clip breaks off or the browser refuses to start it; on paper it is that still and goes on after the
  print; nothing waits hidden on paper while the libraries load.

What changed from her recipes, and why, is in the commit messages of pull request 9.

## Active Branch / Deployment / Workspace

- Repo: GitHub `Imacx-maria/maria-showcase`, public since 2026-12-06 on Maria's order ("make it public"), with its history as it is. The profile README is published the same day: public repo `Imacx-maria/Imacx-maria`, one commit, its `README.md` equal to `profile/README.md` here; https://github.com/Imacx-maria shows it. A change to `profile/README.md` reaches the profile only when it is copied there
- The film: `video/out/film-v8.mp4` (local, git-ignored): the recut to the page, with Email Ops as the page's scheme in motion. The page is deployed from it. `video/out/film-v7.mp4` (Email Ops as a table of five messages), `video/out/film-v6.mp4` (Aresta in, Hermes on four bars), `video/out/film-v5.mp4` (the first recut) and `video/out/film-v4.mp4` (the cut before it) are kept for comparison only. Render: `npx remotion render src/index.ts Film out/film-v8.mp4` in `video/`
- The page: https://maria-showcase-opal.vercel.app, Vercel project `maria-showcase`, team `maria-martins-projects`. Public since 2026-12-06 on Maria's order ("make it public"): Vercel Authentication is off (`ssoProtection: null`; it was `all`), so every address of a deployment answers without a login. Nothing else in the project's settings changed. To close it again: `npx vercel project protection enable maria-showcase --sso --scope maria-martins-projects`
- Deploying the page: from a box where the Vercel CLI is logged in to that team. `bash video/scripts/site-media.sh out/film-v8.mp4` builds `site/media/film.mp4` (git-ignored) and the poster (the film's first frame, tracked); then `npx vercel deploy --prod --yes --scope maria-martins-projects` in `site/`
- Jet: model and closing shot under `3d/jet/` (`3d/jet/README.md`), built in its own thread on `claude/jet-model`; frames land in `3d/jet/frames/` (git-ignored), and `bash video/scripts/jet-frames.sh` turns them into the film's footage

## Known Working Behavior

- Visual system: the page's. Paper, ink and one vermillion, Inter Tight and JetBrains Mono, the page's three rules for lines; every chapter reads the page's tokens. In code: `video/src/theme.ts` and `video/src/swiss/system.tsx` (12-column grid, running head, sheet rows, big figures, column wipe), with `video/src/swiss/Shop.tsx` for a shop laid out for a desk (two plates of its own pages, or one as wide as two, a three-line statement, a five-row sheet, the name). `video/ART-DIRECTION.md` is the brief the chapters were first built to, before the recut.
- Beat grid: 100 bpm, 18 frames a beat, 72 a bar (`video/src/film/beats.ts`). `video/src/film/cut.json` lists the chapters with their bars, how they leave, their energy, an optional `hit` (a beat where the picture cuts) and an optional `land` (a beat where something lands). `Film.tsx` assembles the picture from it and `scripts/score.py` writes the score from it.
- The film, composition `Film` (`FilmSilent` without sound), 48 bars, 3,456 frames, 115.2 s:

| # | Page | Chapter | Bars | Composition | The idea |
|---|---|---|---|---|---|
| 0 | 00 | Opening | 2 | `OpeningLine` | The page's Fig. 02 as the first page: the factory as one line, from an email to an invoice; a marker walks its four stations and a plate of each system at work hangs over it. Email Ops has no screen, so its plate is the Email Ops chapter's own picture, cut to Email Ops itself (Read, Rebuild, Propose, Ticket): Read is lit on the first frame, which is the poster, and the plate ends held on Ticket lit; the answer is typed under it |
| 1 | 01 | Email Ops | 4 | `EmailOps` | The page's Fig. 05, moving: the page's wide drawing at 1.45 times its size, from the description both read. One round travels it (mailbox, Read, Rebuild with App V2 read, Propose, the list out through Grok Bot, the answer typed by number above Maria and back, Ticket, the mailbox again, the brief to the quote engine and Desk); a part is solid vermillion while the round is there, grey otherwise, Maria paper, Grok Bot dashed and never filled. The page's four figures; "It never sends." large. No sender is named |
| 2 | 02 | Desk | 2 | `DeskFilm` | "Desktop app/ Windows and Linux": the command palette's letters typed giant; the quote engine's three figures |
| 3 | 03 | App V2 | 4 | `AppV2Film` | "Web app/ from quote to invoice": the product plays; tables, policies, tests counted |
| 4 | / | Sites and shops | 1 | `SitesIntro` | Three columns, 04 to 06, each with its stack: a count-in on three beats, and a beat standing |
| 5 | 04 | IMACX site | 4 | `ImacxSite` | The car assembles from 102 parts, then the picture pulls back to the site and scrolls it, from the process straight to the production matrix |
| 6 | 05 | Jocril | 2 | `Jocril` | The shops' form: storefront and one product, then cart and checkout; the facts as five sheet rows |
| 7 | 06 | Girly Things | 3 | `GirlyThings` | Three pages of the shop scrolling side by side over the name |
| 8 | 06 | Girly Things, measured | 2 | `GirlyThingsTech` | Lighthouse 95 / 100 / 100 / 100, lab metrics against their limits, the SEO sheet |
| 9 | 07 | Hermes | 7 | `Hermes` | Not in the sites' form: the phone hangs whole in the middle of the page and is used through five parts: the roster, an approval (preview, run, receipt), live voice (status, meter and transcript), a room, the cron jobs. On its left a framed card numbers and names the part and lists its states, with the five parts as a row of words at the foot (the form of the design's walkthrough, in the film's faces); on its right six facts |
| 10 | 08 | SnapShift | 2 | `SnapShift` | A scripted play of the game as a strip, then the courier's live speed |
| 11 | 09 | Flow Party | 3 | `FlowParty` | Awwwards Site of the Day and the six who made it; then the Developer Award and what its jury scores |
| 12 | / | GitHub, 2026 | 5 | `GithubYearFilm` | The approved pages on faster clocks (`GithubYear` is the approved long cut) |
| 13 | / | Closing | 7 | `Closing` | Fig. 04's order: the lockup, "Museu" unwritten, the cut along the slant of the 7 to the paint, the pull-back to the whole jet, the end card, the celebration |

- Closing runs as the page's Fig. 04 does. The lockup is laid over the shot's last frame by a homography (`video/scripts/fit-mark.py`; matrix in `Closing.tsx`), so the cut along the slant uncovers the painted mark in the same place. The end card says "I designed this logo" (logo and brand image: Maria Martins; made for Museu CR7, Cristiano Ronaldo's museum), credits the aircraft as a model and the livery to Happy Design, and links her GitHub profile, not the repo. Last, an original pictogram of Cristiano Ronaldo's celebration lands beside the logo, named "Siu".
- Page numbers in the running heads and the film's length on the page come from `cut.json`; the gate's `site` step fails if the page's "1 min 55 s" disagrees with the cut.
- Score: `python video/scripts/score.py` writes `video/public/audio/score.wav` (git-ignored): synthesised, no samples, -14.0 LUFS.
- The page `site/` (plain HTML and CSS) is set in Maria's design system "Anatomy of Less" (a design system she keeps in Claude Design, under that name): paper ground, one vermillion accent, Inter Tight and JetBrains Mono, twelve columns. Topbar with a grid toggle; the name, one claim and four figures of use; the film's player (Fig. 01); three crafts, each linked to its proof; 01 the factory's line drawn on the grid, then its four systems as rows that open one at a time into a black slab with a fact sheet; 02 three rules, four figures and the GitHub year with one bar a week; 03 four field notes, one still open; 04 one line a project and the logo's plate (Fig. 04); 05 why, and what comes next with Grok; the closing mark and colophon. The film plays only while it is on screen.
- The system's tokens are vendored, unchanged, in `brand/anatomy-of-less/tokens.json`. `node video/scripts/site-system.mjs` writes `site/tokens.css` from them, the week chart in `site/index.html` from `video/src/data/github-2026.json` , the two drawings of the scheme from `video/scripts/site-scheme.mjs` and Fig. 04's lockup from `assets/logo/cr7-museu-lockup.svg`; it fails if the figures typed in the page disagree with their sources. `site/styles.css` ports the system's components (Topbar, SectionHeader, StatBlock, Button, PrincipleRow, ImagePlate, GeometricMark, GiantMark, Colophon, GridOverlay) to plain CSS.
- One departure from the system on the page, measured: at its display tracking (-0.055em, -0.04em) letters touch in Inter Tight ("rt", "ti", "fi", "ft") and at its display leading (0.9) descenders meet ascenders, which is the fault Maria named on the film's first cut. The name, titles and project names use `--track-lead`; titles that wrap use a leading of 1. The film's logo and the film itself keep their own colours on the page (no black-and-white plate filter).
- Checking the page: `node scripts/shoot-site.mjs` in `video/` photographs it at three widths into `video/work/site/` and prints the horizontal overflow.
- Footage: every chapter has a capture script (`video/scripts/capture-*.sh`) that films the real site or app frame by frame on a virtual clock into `video/public/captures/` (git-ignored). App V2 and Desk are filmed on invented names (`video/scripts/demo/`); the real-name lists stay in the ignored `video/scripts/demo/local/`. For App V2 that list is written by hand, 94 pairs: clients, their brands, carriers, suppliers; every email address outside the factory's own domain moves to a `.demo` domain. Towns, machines, materials and two- or three-letter job codes keep their names. Hermes is the built app itself: the debug build in its checkout, on an Android emulator started read-only, on the app's own sample data; `video/scripts/capture-hermes.sh` walks the flow by the text on screen and writes where each tap landed to `video/src/clips/hermes/flow.json`. Its live voice part alone is the scripted session of the app's design prototype, photographed tick by tick by `video/scripts/capture-hermes-voice.mjs` (states in `video/src/clips/hermes/voice.json`); the prototype's export is private, is given to the script by path and is not in the repository. Aresta's clip, capture scripts and counts stay in the repository as the composition `Aresta`, outside the film.
- Every number on screen was counted with a command; the commands are beside the numbers in `video/src/data/apps-facts.json`, `video/src/data/girly-things-measured.json`, `video/src/clips/aresta/*.json`, `video/src/clips/imacx-site/*.json` and the header of each chapter file.
- The logo exists as vector in `assets/logo/` (three SVGs), checked against the source PNG (`assets/logo/README.md`).
- The jet is a scripted Blender 5.3 model with its closing shot: 270 frames, 1920x1080, 30 fps, 16-bit PNG, about 21 s a frame on the GPU (Cycles, HIP). Preview `3d/jet/shot/jet-hero-preview.mp4`, contact sheet `3d/jet/shot/jet-hero-contact-sheet.jpg`. Local and git-ignored: the frames and the photo comparison sheets `3d/jet/compare/`.
- Stills sheet for any composition: `bash video/scripts/stills.sh <Id> <cols> <frames...>`; frames out of a render: `bash video/scripts/pull-frames.sh <video> <name> <cols> <frames...>`.

## Known Broken Or Unproven Behavior

- Maria watched `film-v5`, `film-v6` and `film-v7` and gave notes on each. `film-v8` she approved on the content thread's report of it (2026-12-05: "all approved"); whether she watched it playing is not recorded here. Whether she has heard the score is not known. The agent that built the film cannot play video or hear audio: it was checked as frame strips, so the pace of the Email Ops round (moves of ten to twelve frames) is judged by nobody yet.
- The jet shot was checked as paused frames and frame-to-frame differences; nobody has watched it playing on its own.
- The score was written and levelled by measurement only (loudness, band balance); no ear has judged it.
- Performance, WCAG 2.2 AA accessibility, SEO, and security pass (2026-12-06, approved by Maria):
  `site/styles.css` overrides `--mute` (`#635f58`, 5.53:1 on paper / 5.01:1 on raised plate) and
  small-text/badge vermillion (`--accent-text: #c4270a`, 5.02:1 on paper / 4.55:1 on raised plate;
  `--accent-on-ink: #f45d3f`) while leaving `brand/anatomy-of-less/tokens.json` untouched and keeping
  `#e63312` on large numerals and graphics. Added skip-to-content link, ≥24 px interactive target
  hit areas, `cursor: pointer`, label-in-name fix on the Grid button, `Maria <br>Martins` h1 spacing,
  and WebVTT chapters/captions tracks (`site/media/film-chapters.vtt`, `film-captions.vtt`).
  Inlined minified CSS and generated JSON-LD `@graph` (`WebSite`, `ProfilePage`, `Person`,
  `VideoObject` with `Clip` key moments, `ItemList`) via `video/scripts/site-system.mjs`; moved
  runtime JS to `site/app.js` and `site/motion.mjs` with cache-busting `?v=<sha8>`; optimized
  `site/media/poster.webp` (38 KB vs 157 KB JPEG) and `cr7-jet.avif`/`webp`; added `robots.txt`,
  `sitemap.xml`, `404.html`, crawlable SVG/PNG favicons + `apple-touch-icon.png`, and `site/vercel.json`
  with strict SHA-256 CSP, security headers, 1-year `immutable` caching on versioned fonts/vendor/JS,
  and revalidating cache (`max-age=3600, stale-while-revalidate=86400`) on stable `/media/*` URLs. Local proof: Lighthouse
  13.7.0 `100 / 100 / 100 / 100` on mobile and desktop, 0 WCAG 2.2 AA contrast or target-size fails.
- The repo went public with its history as it is, on Maria's order (2026-12-06: "make it public"; the routes offered before it were to recreate the repository from the final tree, or to ask GitHub Support for a purge). So two things are public and stay so unless she asks for one of those routes: GitHub serves, to whoever has its hash, an unreferenced commit of a task branch that held a private-network address and an ssh user name in a capture script (the branch was squashed and force-pushed; no branch or tag points at it); and the history of `main` holds a workstation name and one path on another machine in two docs. Neither is a credential. The content thread scanned the tree and the history of `main` before the change: no token, key, email or network address.
- Review follow-up, not done, public now: eight tracked capture scripts under `video/scripts/` default to one workstation's checkout paths. They are paths, not secrets; the scripts should take the path as an argument.
- Flow Party's own domain now serves an unrelated gambling page: never link or film it. The footage is the Internet Archive copy of 26 February 2024, and the take stops before the speakers' photos.
- Girly Things: the first page's footage shows the brand's own photo of a woman holding a planner (what the live site shows; Maria's call). On the measured page, mobile LCP (2.96 s) is past Lighthouse's 2.5 s limit and is left off the chart; the hero image is the element.
- Jocril: the shop's own listing says "3 referências" while its sitemap has 346 product pages; the film says "346 product pages". Maria confirms the number. The words on the two shops' pages ("Acrylic displays, made to order", the storefront's own headline; "Your print on 12,356 products" for Aresta) and their sheet rows were chosen by the agent, for her to accept or replace. So were the Hermes page's six sheet rows (Talks to, Network, Voice, Stack, Designed, Built) and the opener's head "One website, two shops". Accepted by Maria on 2026-12-05 ("all approved", on the content thread's report of `film-v8`), as they are: the Hermes page's five card titles ("Ten bots, each with its own face", "Preview first, then a yes", "Voice, measured", which is the walkthrough's, "Several bots, one room", "A prompt on a schedule") and the caption under the phone; and the film's choices in the Email Ops scheme: the line under each part's name left out (seven lines), the sentence under the head cut to "A sales desk run by agents, with a person deciding.", the colour (parts solid grey, her in paper, vermillion for what is live), the opening page's plate cut to four parts (Read, Rebuild, Propose, Ticket). With them go the page's section numbers left out, "It never sends." set large and the table of five invented senders gone. Jocril is closed (Maria, 2026-12-05: "jocril is fine").
- Aresta is out of the film because it is not live yet (Maria, 2026-12-05); the page's Aresta lines stay. When it launches, the composition `Aresta` is the scene to put back: three bars, its pages across their whole width. Two things to know then: its homepage hero is the store's own photograph of a woman holding a tote bag, and its product page carried an unfilled placeholder in the store's text, `[[30 % do valor do artigo]]`, in six frames of the glide.
- IMACX: the film never shows the site's portfolio, which names ten clients and shows one client's logo: `ImacxSite` leaves frames 97 to 136 of the page take out (`takeAt`) and the scroll cuts from the process to the production matrix. Maria can say "keep the portfolio". Lighthouse desktop performance is 89 from one run.
- Vercel keeps every earlier deployment at its own address (`maria-showcase-<hash>-maria-martins-projects.vercel.app`), each serving the film of its day, and with Vercel Authentication off every one of them is public. The 17 older ones (`film-v7` and every cut before it, `film-v4` among them) were deleted on 2026-12-05 on Maria's yes ("all approved"); one deployment was left, the live one, which serves `film-v8` and holds both production addresses, and it was the only one when the page opened on 2026-12-06. Every deploy from now on leaves the one before it public at its own address. So, after each deploy: `npx vercel ls maria-showcase --scope maria-martins-projects`, then `npx vercel remove <deployment address> --safe` for each one no alias points at (the deployment's address, never the project's name, which would remove the project), and the list read back.
- `film-v4`, the cut before this one, must not be published or deployed again: it shows that portfolio, and its App V2 footage carries real brand names in job titles and one client's email address, which the name list of the time missed (found by reading the frames with OCR on 2026-12-05). The names check that goes with any new App V2 or Desk footage: read the frames (OCR), search them for every real name in the local lists, and read the distinct lines by eye, because the list only knows the names somebody wrote into it.
- Hermes: the app works, against Maria's own Hermes host on her private network, with live voice (Maria, 2026-12-05: "the app exists, it's worked, it works, it's connected to my Hermes and my Tailscale network, it has voice, it's fully functional"); the film says so in the present tense. Four of its five parts are the built app on its sample data. The live voice part is the scripted session of the app's design prototype, because the built app shows a session only against her realtime key and a reachable host (without a key its voice sheet, which has the same parts as the prototype's, says "connecting" for about a second and ends); the film draws the tap on the built app's own voice button, then plays the prototype's session about one and a half times as fast as the prototype does, and its caption reads "Screens: the app on its sample data; live voice from its design prototype". A take of the built app in a real session is still possible and is hers to ask for: her key in the emulator session, a microphone source, a reachable host. On screen: one of her machines by name (in one line of the conversation through the approval part, in one line of the voice transcript, and dimmed in the prototype's status bar), a sample model label ("grok-4.6") and invented companies (acme, globex, initech). The transfers and settings screens are left out because they list her machines by name. The chapter is named Hermes: Maria wrote "the hermes App = Rune App", and on 2026-12-05 approved keeping the name Hermes in the film ("all approved", on the content thread's recommendation). Desk's quote builder shows the fixture's line items and prices.
- The page's copy of the film is not in the repository, so a Git-connected Vercel deploy would publish the page without it.
- Review follow-up, not done: `video/scripts/capture-snapshift-film.mjs` empties whatever directory `--out` names; it should refuse a path outside the capture directory.
- "Twelve a year" is Awwwards Site of the Month, which the Flow Party entry does not show; the film says Site of the Day (one a day) and Developer Award.

## Verified Facts For On-Screen Use (2026-12-05)

| Project | Stack (from manifests) | Numbers (counted) | Where it lives |
|---|---|---|---|
| IMACX App V2 | Next.js 16, React 19, TypeScript, Supabase Postgres | 1,709 commits since 2026-06-11; 87 tables, 316 migrations, 235 row-level-security policies, 3,663 unit tests, 149 end-to-end tests | app.imacx.pt, internal and protected (Maria, 2026-12-05: "it's just protected, but yeah, we can place: https://app.imacx.pt/") |
| IMACX Desk | Tauri 2, Rust, SQLite; Windows and Linux | 949 commits since 2026-08-04; 232 Rust commands, 67 tables; quotes offline and syncs | desktop app |
| Hermes messenger | Kotlin, Jetpack Compose (no Material), WebRTC | 193 commits on 6 days; 281 unit tests; 13,944 lines of Kotlin; the film shows the commits and the tests | Android app, on her own network |
| IMACX site | Static HTML, GSAP ScrollTrigger, Lenis; raw WebGL2 and three.js for the car | 102 parts; 220 commits since 2026-11-16; Lighthouse desktop 89 / 100 / 100 / 100 | www.imacx.pt |
| Jocril shop | Next.js 16, Payload CMS 3, Postgres | 346 product pages (sitemap); 1,065 tests declared; 262 commits since July 2026 | loja.jocril.pt |
| Girly Things | Next.js 16, React 19, Payload 3, Postgres | Lighthouse mobile 95 / 100 / 100 / 100, desktop 100 four times; 52 sitemap URLs, all with unique titles and self canonicals; 423 commits | girly-things.com |
| Aresta Online | Next.js 16, Payload 4, Supabase Postgres | 12,356 products; 1,128 commits in sixteen days; 783 tests declared; 28 migrations | aresta-online.vercel.app (pre-launch) |
| SnapShift | Three.js, TypeScript, Vite; 27 models made in Blender | n/a | snapshift-ecru.vercel.app |
| Flow Party | Webflow, team of six: Joseph Berry, Melissa Mendez, Diego Toda de Oliveira, Eric W Odom, Rahul Miah, Maria Martins | Awwwards Site of the Day, 26 Feb 2024, 7.72; Developer Award 7.2 (six criteria, 6.80 to 7.60) | awwwards.com/sites/flow-party |

GitHub, read from the API on 2026-12-04 (`video/src/data/github-2026.json`): 7,039 contributions
in 2026, 184 active days of 338, longest streak 47 days (still running), almost all in private
repos. "Top 0.5%" and the language shares are git-wrapped.com's and are credited on screen.

Awwwards, read 2026-12-05 (awwwards.com/about-evaluation, /faqs): a site goes to a minimum of 18
jury members; one Site of the Day a day; every Site of the Day goes to a developer jury, and a
score above 7 is a Developer Award.

Jet: Bombardier Global Express XRS, LX-GOL. Livery "Carboneum" by Happy Design, painted figure
included. The logo sits port side, forward of the door: black stencil letters, gold stroke on the
7, no "MUSEU". The reference photos (`refs/jet/`, local only) are never published.
Measured on the door close-up for the model: cap height 0.248 m, 71 mm ahead of the door
outline, pinstripe pitch 0.13 m. The port-side photo of October 2026 shows the logo about
0.26 m higher and smaller; the model follows the close-up and the three-quarter photo. The
painted figure is a plain dark shape with no number (Maria, 2026-12-05: it stays, it is the
real livery and sets up the ending): outline `_figure_outline()` in `3d/jet/jetlib/decals.py`,
object `figure`. It is on screen, small, until the camera passes it at about 6 s.

## Next Safe Action

Sending the form, which is Maria's (https://grok.com/builders?apply=true). Everything before it
is done, on her order of 2026-12-06 ("make it public"): the page is public with the film in its
approved `film-v8` cut, the repo is public, the profile README is published. Read back that day
with no login: the page 200, the film 200 with the bytes of `site/media/film.mp4` and 206 on a
range request, the poster 200; the content thread ran the player in a browser with no session at
desk and phone width (fonts loaded, it plays, seeks, loops, no page errors, no overflow).
Still open for her, none of it in the way of the form:
the hero says 39 people at the factory (counted) where she said 50 from memory; the three crafts
carry no years because the repo has no dated source for the logo. Every figure on the page and
the command that counted it: `video/scripts/demo/local/page-v2-facts.md` (local, git-ignored).
After any new deploy: remove the deployment it replaces (see above), because it is public at its
own address.
