# Current State

Last updated: 2026-12-05

## Active Goal

The film's second pass is assembled (108 s): it answers Maria's notes on v1 of 2026-12-05, whose
point was that the film must read "developer", not "designer". The page is deployed behind Vercel
login. On 2026-12-05 Maria asked for her Claude Design system "Anatomy of Less" to be used,
"start with the webpage": the page is rebuilt in it; the film is still in its own Swiss system
(Archivo, gold accent) and its recut is ordered (Maria, 2026-12-05: "good now lets do the new fine
tuned video so that we can bring this public!"). Then the launch steps, which are hers: open the page to
the public, make the repo public, publish the profile README, send the application
(https://grok.com/builders?apply=true: GitHub profile and "Links to your work").

Page V2 is the page (Maria, 2026-12-05: "V2, keep the developer line, name Grok Bot"). It keeps
the design system and changes structure and copy: one claim in the hero ("A print factory runs
on software I built."), three crafts under it (designer, web designer, developer: her reason for
applying), then 01 the factory as one line (Email Ops, Quote engine, Desk, App V2), 02 how it is
built, 03 field notes, 04 also made, 05 why and what comes next with Grok. The film's player sits
right under the hero, as Fig. 01. The film itself is still the cut of 2026-12-05 (`film-v4`); its recut is the open work (Next Safe Action).

On the page and live since 2026-12-05 (Maria: "aproved"; pull request 8): an animated scheme of
Email Ops, Fig. 05, in section 05 after "Today". Maria,
2026-12-05: "Instead of showing a interface tha doesnt exist, we showcase with animation and
diagrams what exists applied to grok bot (what i want to build)". The drawing and its wording are
the content thread's; it is drawn wide for a desk and narrow below 1180 px, plays one round in
seven steps while it is in view, and marks Grok Bot as a plan. The Email Ops row now says
"Supabase", not "Supabase, read-only": Email Ops has one approved write, a purchase-order number
on a job.

On the page and live since 2026-12-05 (pull request 9; Maria, after the line pass: "good now lets
do the new fine tuned video so that we can bring this public!", which the content thread read as
her yes on the page and told her so): the motion she asked for on 2026-12-05 and her notes on it
of the same day.

- From her two recipes: Lenis 1.2.3 eases the wheel's scroll, and the hero claim and the five
  section titles rise out of a line mask as they come into view (GSAP 3.15 SplitText and
  ScrollTrigger, from jsDelivr). Still hers to decide: the libraries self-hosted or from jsDelivr.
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
- "it doesn't need to be reduced motion": nothing on the page reads `prefers-reduced-motion` any
  more; the motion plays for every visitor. What stays: without JavaScript, with a library blocked
  or hanging, and on paper, every heading, number, bar and drawing is simply there.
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

- Repo: GitHub `Imacx-maria/maria-showcase`, private until launch
- The film: `video/out/film-v4.mp4` (local, git-ignored): the second pass with the jet's corrected frames (main gear fixed, painted figure kept). The page is deployed from it. Render: `npx remotion render src/index.ts Film out/film.mp4` in `video/`
- The page: https://maria-showcase-opal.vercel.app, Vercel project `maria-showcase`, team `maria-martins-projects`. Every deployment asks for a Vercel login (`ssoProtection: all`) until Maria opens it: Project Settings, Deployment Protection, Vercel Authentication off
- Deploying the page: from a box where the Vercel CLI is logged in to that team. `bash video/scripts/site-media.sh out/film.mp4` builds `site/media/film.mp4` (git-ignored) and the poster; then `npx vercel deploy --prod --yes --scope maria-martins-projects` in `site/`
- Jet: model and closing shot under `3d/jet/` (`3d/jet/README.md`), built in its own thread on `claude/jet-model`; frames land in `3d/jet/frames/` (git-ignored), and `bash video/scripts/jet-frames.sh` turns them into the film's footage

## Known Working Behavior

- Visual system: Swiss, approved by Maria on GitHub year v3. In code: `video/src/swiss/system.tsx` (12-column grid, running head, sheet rows, big figures, column wipe). The brief every chapter was built to: `video/ART-DIRECTION.md`; its last section is the second pass.
- Beat grid: 100 bpm, 18 frames a beat, 72 a bar (`video/src/film/beats.ts`). `video/src/film/cut.json` lists the chapters with their bars, how they leave, their energy, an optional `hit` (a beat where the picture cuts) and an optional `land` (a beat where something lands). `Film.tsx` assembles the picture from it and `scripts/score.py` writes the score from it.
- The film, composition `Film` (`FilmSilent` without sound), 45 bars, 3,240 frames, 108 s:

| # | Page | Chapter | Bars | Composition | The idea |
|---|---|---|---|---|---|
| 0 | 00 | Opening | 2 | `Opening` | The grid draws, the name lands on it, the contents count in |
| 1 | / | Apps | 2 | `AppsIntro` | Three bands in the colours of the three chapters: Web, Desktop, Android, each with its stack |
| 2 | 01 | App V2 | 4 | `AppV2Film` | "Web app/ from quote to invoice": the product plays; tables, policies, tests counted |
| 3 | 02 | Desk | 2 | `DeskFilm` | "Desktop app/ Windows and Linux": the command palette's letters typed giant |
| 4 | 03 | Hermes | 2 | `Hermes` | "Android app/ a private messenger": ask, preview, approve, receipt |
| 5 | / | Sites and shops | 1 | `SitesIntro` | Four columns, 04 to 07, in the colours of the chapters, each with its stack: a count-in |
| 6 | 04 | IMACX site | 4 | `ImacxSite` | The car assembles from 102 parts, then the picture pulls back to the site and scrolls it |
| 7 | 05 | Jocril | 3 | `Jocril` | Storefront, catalogue, one product, the price falling by quantity, checkout |
| 8 | 06 | Girly Things | 3 | `GirlyThings` | Three pages of the shop scrolling side by side over the name |
| 9 | 06 | Girly Things, measured | 2 | `GirlyThingsTech` | Lighthouse 95 / 100 / 100 / 100, lab metrics against their limits, the SEO sheet |
| 10 | 07 | Aresta | 3 | `Aresta` | The store: catalogue, product, print technique, price table; then commits per day |
| 11 | 08 | SnapShift | 2 | `SnapShift` | A scripted play of the game as a strip, then the courier's live speed |
| 12 | 09 | Flow Party | 3 | `FlowParty` | Awwwards Site of the Day and the six who made it; then the Developer Award and what its jury scores |
| 13 | / | GitHub, 2026 | 5 | `GithubYearFilm` | The approved pages on faster clocks (`GithubYear` is the approved long cut) |
| 14 | / | Closing | 7 | `Closing` | The jet, the push-in to the painted logo, the cut to the drawn one, the end card, the celebration |

- Closing: the cut from the painted logo to the vector lands on beat 15. The vector is laid over the last frame of the shot by a homography (`video/scripts/fit-mark.py`; matrix in `Closing.tsx`). The end card says "I designed this logo" (logo and brand image: Maria Martins; made for Museu CR7, Cristiano Ronaldo's museum), credits the aircraft as a model and the livery to Happy Design. On beat 22 an original pictogram of Cristiano Ronaldo's celebration lands beside the logo, named "Siu".
- Score: `python video/scripts/score.py` writes `video/public/audio/score.wav` (git-ignored): synthesised, no samples, -14.0 LUFS.
- The page `site/` (plain HTML and CSS) is set in Maria's design system "Anatomy of Less" (a design system she keeps in Claude Design, under that name): paper ground, one vermillion accent, Inter Tight and JetBrains Mono, twelve columns. Topbar with a grid toggle; the name, one claim and four figures of use; the film's player (Fig. 01); three crafts, each linked to its proof; 01 the factory's line drawn on the grid, then its four systems as rows that open one at a time into a black slab with a fact sheet; 02 three rules, four figures and the GitHub year with one bar a week; 03 four field notes, one still open; 04 one line a project and the logo's plate (Fig. 04); 05 why, and what comes next with Grok; the closing mark and colophon. The film plays only while it is on screen.
- The system's tokens are vendored, unchanged, in `brand/anatomy-of-less/tokens.json`. `node video/scripts/site-system.mjs` writes `site/tokens.css` from them, the week chart in `site/index.html` from `video/src/data/github-2026.json` , the two drawings of the scheme from `video/scripts/site-scheme.mjs` and Fig. 04's lockup from `assets/logo/cr7-museu-lockup.svg`; it fails if the figures typed in the page disagree with their sources. `site/styles.css` ports the system's components (Topbar, SectionHeader, StatBlock, Button, PrincipleRow, ImagePlate, GeometricMark, GiantMark, Colophon, GridOverlay) to plain CSS.
- One departure from the system on the page, measured: at its display tracking (-0.055em, -0.04em) letters touch in Inter Tight ("rt", "ti", "fi", "ft") and at its display leading (0.9) descenders meet ascenders, which is the fault Maria named on the film's first cut. The name, titles and project names use `--track-lead`; titles that wrap use a leading of 1. The film's logo and the film itself keep their own colours on the page (no black-and-white plate filter).
- Checking the page: `node scripts/shoot-site.mjs` in `video/` photographs it at three widths into `video/work/site/` and prints the horizontal overflow.
- Footage: every chapter has a capture script (`video/scripts/capture-*.sh`) that films the real site or app frame by frame on a virtual clock into `video/public/captures/` (git-ignored). App V2 and Desk are filmed on invented names (`video/scripts/demo/`); the real-name lists stay in the ignored `video/scripts/demo/local/`.
- Every number on screen was counted with a command; the commands are beside the numbers in `video/src/data/apps-facts.json`, `video/src/data/girly-things-measured.json`, `video/src/clips/aresta/*.json`, `video/src/clips/imacx-site/*.json` and the header of each chapter file.
- The logo exists as vector in `assets/logo/` (three SVGs), checked against the source PNG (`assets/logo/README.md`).
- The jet is a scripted Blender 5.3 model with its closing shot: 270 frames, 1920x1080, 30 fps, 16-bit PNG, about 21 s a frame on the GPU (Cycles, HIP). Preview `3d/jet/shot/jet-hero-preview.mp4`, contact sheet `3d/jet/shot/jet-hero-contact-sheet.jpg`. Local and git-ignored: the frames and the photo comparison sheets `3d/jet/compare/`.
- Stills sheet for any composition: `bash video/scripts/stills.sh <Id> <cols> <frames...>`; frames out of a render: `bash video/scripts/pull-frames.sh <video> <name> <cols> <frames...>`.

## Known Broken Or Unproven Behavior

- Maria has not seen the second pass, and has not heard the score.
- The jet shot was checked as paused frames and frame-to-frame differences; nobody has watched it playing on its own.
- The score was written and levelled by measurement only (loudness, band balance); no ear has judged it.
- The page and the film are in two different systems until the film follows: the film's opening frame (its name page, in Archivo) sits right under the page's name in Inter Tight.
- The system's `mute` (#7c7870) is 3.8:1 on paper, under the 4.5:1 that WCAG AA asks of small text; the page uses it only for mono metadata, as the system says. A Lighthouse accessibility audit will count it.
- The repo is private: the page no longer links to it, but the film's end card still reads "Source github.com/Imacx-maria/maria-showcase" (`video/src/clips/Closing.tsx`) until the recut.
- Before the repo goes public: GitHub still serves, by its hash, an unreferenced commit of the task branch that held a private-network address and an ssh user name in a capture script (the branch was squashed and force-pushed; no branch or tag points at it). The history of `main` also holds a workstation name and one path on another machine in two docs. Neither is a credential. Maria decides between two routes, and the repo stays private until the route she chose is finished and checked:
  - Recreate the repository from the final tree (one commit) under the same name. This clears both. Check: `git log --oneline --all` shows one commit, and `gh api repos/Imacx-maria/maria-showcase/commits/cb71602` answers "No commit found".
  - Ask GitHub Support to purge the unreferenced commit. A request sent is not a purge done: the same `gh api` call must answer "No commit found" first. This route leaves the workstation name and the path in the history of `main`; Maria then either accepts those two as public, in writing here, or takes the first route after all.
- Flow Party's own domain now serves an unrelated gambling page: never link or film it. The footage is the Internet Archive copy of 26 February 2024, and the take stops before the speakers' photos.
- Girly Things: the first page's footage shows the brand's own photo of a woman holding a planner (what the live site shows; Maria's call). On the measured page, mobile LCP (2.96 s) is past Lighthouse's 2.5 s limit and is left off the chart; the hero image is the element.
- Jocril: the shop's own listing says "3 referências" while its sitemap has 346 product pages; the film says "346 product pages". Maria confirms the number.
- IMACX: `film-v4` (on `main` and production until the recut lands) shows the site's portfolio for about half a second, with ten client names and one client's logo. The recut never shows it: `ImacxSite` leaves frames 97 to 136 of the page take out (`takeAt`) and the scroll cuts from the process to the production matrix. Lighthouse desktop performance is 89 from one run.
- Hermes footage shows the app's sample data, which names a machine and a model label. Desk's quote builder shows the fixture's line items and prices.
- The page's copy of the film is not in the repository, so a Git-connected Vercel deploy would publish the page without it.
- Review follow-up, not done: `video/scripts/capture-snapshift-film.mjs` empties whatever directory `--out` names; it should refuse a path outside the capture directory.
- "Twelve a year" is Awwwards Site of the Month, which the Flow Party entry does not show; the film says Site of the Day (one a day) and Developer Award.

## Verified Facts For On-Screen Use (2026-12-05)

| Project | Stack (from manifests) | Numbers (counted) | Where it lives |
|---|---|---|---|
| IMACX App V2 | Next.js 16, React 19, TypeScript, Supabase Postgres | 1,709 commits since 2026-06-11; 87 tables, 316 migrations, 235 row-level-security policies, 3,663 unit tests, 149 end-to-end tests | imacx-app-v2.vercel.app |
| IMACX Desk | Tauri 2, Rust, SQLite; Windows and Linux | 949 commits since 2026-08-04; 232 Rust commands, 67 tables; quotes offline and syncs | desktop app |
| Hermes messenger | Kotlin, Jetpack Compose (no Material), WebRTC | 193 commits on 6 days; 281 unit tests; 13,944 lines of Kotlin | Android app |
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

The film's recut, on branch `claude/film-recut` (base: `main` at pull request 9's merge). Maria,
2026-12-05: "when we are done and happy, we'll have to rebuild the video. there are a lot of things
I'm happy with, but we messed with the design style and we need to fine tune it". The audit of
`film-v4` against the page (2026-12-05) found that all 15 scenes drift from the page's system
(Archivo where the page has Inter Tight and JetBrains Mono; an accent per chapter, none vermillion;
eleven grounds; rules the page's three rules for lines forbid; small text unreadable in the player)
and that the page's argument is missing from the film (the line from an email to an invoice, Email
Ops, Grok Bot); the ending says "The source is public" and runs jet, then mark, where Fig. 04 runs
lockup, then jet. Nothing is rendered as a film until Maria answers, through the content thread:
(1) the film takes the page's faces (A, recommended) or keeps Archivo on the page's colours and
lines (B; `REMOTION_FACE=archivo` renders it); (2) the opening is the line of Fig. 02 with a moving
plate per system and the Apps opener folded into it, or the Apps opener stays; (3) about
1 min 53 s with ten projects, or hold 1 min 48 s; (4) the ending runs as Fig. 04 does (lockup,
"Museu" unwritten, the mark in paint, the pull-back, then the credits), or keeps the old push-in
with the lockup in front of it. The branch holds the recommended version of all four, built up to
the render (stills only; `video/work/recut/` has the sheets): the page's tokens in every chapter,
the page's three rules for lines, `OpeningLine`, `EmailOps` on invented senders with the page's
figures, the quote engine's three figures in the Desk scene, the ending recut, the cut list in the
page's order (47 bars), page numbers and the film's length read from `cut.json`, and a second gate
step, `site`, that holds the page's "Ten of these projects in 1 min 53 s" to the cut. Until this
branch lands, `main` and production carry `film-v4` and the page's old words. After her answer:
fit what is left by eye, render, `site-media.sh` (a new poster frame: the opening is whole on
frame 0), contact sheet old against new, review, pull request, deploy with the film. Found on
the way and cut on the content thread's word (her rule: no client names): the IMACX site's
portfolio, with ten client names and one client's logo; she can say "keep the portfolio". Open for
her besides:
the hero says 39 people at the factory (counted) where she said 50 from memory; the three crafts
carry no years because the repo has no dated source for the logo. Every figure on the page and
the command that counted it: `video/scripts/demo/local/page-v2-facts.md` (local, git-ignored). She also
watches `video/out/film-v4.mp4`. Launch, in order, when she is happy, each step only after the one before it is done: the
history decision above, carried out and checked as written there (deciding is not enough);
Vercel Authentication off; repo public
(`gh repo edit Imacx-maria/maria-showcase --visibility public --accept-visibility-change-consequences`);
profile README (`profile/README.md` goes into a public repo named `Imacx-maria`); send the form.
