# Current State

Last updated: 2026-12-04

## Active Goal

Build the assets and one standalone clip per project, dramatic and AAA, so the film can be
assembled and judged. Sequence: apps, sites, Awwwards, then the jet and the logo. Maria asked to
try the art direction on one clip. She rejected the first pilot as PowerPoint and set two
concepts: the film as a book, and a Swiss data piece for the GitHub numbers.

## Active Branch / Deployment / Workspace

- Repo/workspace: `D:\Projects\maria-showcase` (gpu, `IMACX-GPU`)
- Branch: `claude/visual-system-first-look` (style frames, video package, book and GitHub pilots; waiting on Maria's eye); `main` holds the setup and the logo
- Jet: model and closing shot under `3d/jet/`, built in its own thread on `claude/jet-model`
- Deployment/proof URL: n/a (no Vercel page yet)

## Known Working Behavior

- Blender 5.3.0 on gpu renders on the GPU: Cycles lists `AMD Radeon RX 7600 XT [HIP]` (`3d/jet/scripts/probe_devices.py`); no OptiX or CUDA device.
- The jet exists as a scripted Blender 5.3 model with its closing shot (`3d/jet/README.md`): 270 frames, 1920x1080, 30 fps, about 23 s a frame on HIP. Preview `3d/jet/shot/jet-hero-preview.mp4`, contact sheet `3d/jet/shot/jet-hero-contact-sheet.jpg`. Local and git-ignored: the 16-bit frame sequence `3d/jet/frames/` and the photo comparison sheets `3d/jet/compare/`.
- Visual system, first look: `brand/tokens.css` (Archivo and Space Mono, Maria's own pair from the IMACX site; ink `#0a0a0a`, paper `#f4f2ee`, the mark's gold; the stroke of the 7 at 25.1 degrees as the recurring shape and the cut between clips). Two style frames in `brand/styleframes/`.
- The mark exists as vector in `assets/logo/` (three SVGs), checked against the source PNG: every inked pixel within one pixel (`assets/logo/README.md`).

- Video package `video/` (Remotion 4.0.539, React 19, three.js, pnpm): `pnpm typecheck` clean; renders 1920x1080, 30 fps, H.264. WebGL needs ANGLE (`video/remotion.config.ts`).
- Book pilot v1: `video/out/book-pilot-v1.mp4` (14.7 s, local, git-ignored), composition `BookPilot`. Beats: the book rises under "Maria Martins"; cover spread "Dev / & Creative"; page turn to the race film and the IMACX title page; page turn to the site as a double-page plate; camera down into the plate, full frame, the F1 assembles and the statement lands; back out; page turn to the "App / V2" opener.
- The book is real 3D (`video/src/book/`): sheets bend as they turn (`sheet.ts`), pages are textures drawn per frame from baked page designs and footage frames (`BookScene.tsx`), with cast shadows. Printed pages are designed in HTML (`Pages.tsx`) and baked with `bash video/scripts/bake-pages.sh`.
- GitHub year v3: `video/out/github-year-v3.mp4` (17.2 s), composition `GithubYear`: four Swiss pages on one 12-column grid, in GitHub's dark and green, no boxed cards. 01 the total on top (7,039) with the year dial running off the lower right and a four-row sheet on the dial's axis; 02 the rank (Top 0.5%, a field of 200 cells collapsing to one); 03 growth per month, one bar per grid column (x133, January to November); 04 "One year/ of building" over four figures (streak 47, active days 184, TypeScript, Wednesday). A frame-sized contribution graph is the break after page one; later pages leave by a column wipe. Data: `video/src/data/github-2026.json`, read from the GitHub API on 2026-12-04; rank and language shares are git-wrapped.com's and credited on screen. v1 and v2 are superseded.
- Site footage is filmed frame by frame on a virtual clock (`video/scripts/capture-scroll.mjs`; takes for the IMACX site: `video/scripts/capture-imacx-site.sh`). Stills sheet for any composition: `bash video/scripts/stills.sh <Id> <cols> <frames...>`.
- First look `ImacxSite` (slant wipe, lower-third) is kept in the code but superseded: Maria rejected it.

## Known Broken Or Unproven Behavior

- Two pilots only (book, GitHub year); no music or sound. Maria has seen book v1 and GitHub v1 and v2. She prefers the Swiss direction to the book and asked to iterate on it; v3 is that iteration and is not yet seen.
- The book pilot is a demo of the mechanism: Maria notes the IMACX site chapter is not done.
- Page copy is placeholder where it is not a verified fact: "The system the factory runs on." (App page) and the folio numbers.
- The jet shot has been checked as paused frames and frame-to-frame differences, not yet watched by Maria.
- MUSEU in the lockup is the least certain part of the vector (two-pixel strokes in the source); Maria's eye decides.
- Direction: Swiss (Maria, 2026-12-04). The look of v3 itself is not yet judged. `brand/tokens.css` and the style frames describe the rejected first look; they are not updated yet.

## Verified Facts For On-Screen Use (2026-12-04)

| Project | Stack (from manifests) | Number (from git) | Where it lives |
|---|---|---|---|
| IMACX App V2 | Next.js 16, React 19, TypeScript, Supabase (Postgres), Vitest, Playwright | 1,630 commits since 2026-06-11 | gpu `D:\Projects\Imacx\imacx-app-v2`; imacx-app-v2.vercel.app |
| IMACX Desk | Tauri 2, Rust, SQLite, vanilla JS UI; Windows and Linux | 949 commits since 2026-08-04 | gpu `D:\Projects\Imacx\app-orc\app-desktop` |
| IMACX site | Static HTML, GSAP, ScrollTrigger, Lenis | 220 commits since 2026-11-16 | gpu `D:\Projects\Imacx\imacx-homepage`; imacx-homepage.vercel.app |
| Girly Things | Next.js 16, React 19, TypeScript 7, Payload 3, Drizzle, Tailwind 4 | 423 commits, 2026-09-19 to 2026-11-30 | xenu `/run/media/xenu/FAST_USB/projects/girly-things-new`; girly-things.com |
| Aresta Online | Next.js 16, React 19, TypeScript 6, Payload 4, Supabase, Tailwind 4 | 1,128 commits, 2026-11-15 to 2026-11-30 | gpu `D:\Projects\aresta-online` |
| SnapShift | Three.js, TypeScript, Vite, Blender assets | n/a | gpu `D:\Projects\snapshift`; snapshift-ecru.vercel.app |
| Hermes messenger | Kotlin, Jetpack Compose (Android) | 193 commits, 2026-09-14 to 2026-10-05 | xenu `/run/media/xenu/FAST_USB/projects/hermes-android-app-v3` |
| Flow Party | Webflow, team of six | Awwwards Site of the Day, 26 Feb 2024, score 7.72, plus Developer Award | awwwards.com/sites/flow-party |

GitHub, read from the API on 2026-12-04: 7,026 contributions in 2026, 184 active days, longest
streak 47 days (still running), almost all in private repos. Maria's git-wrapped.com cards
(`refs/github-wrapped/`, made earlier) say 6,714, 182 and 44, languages TypeScript 49%, HTML 22%,
Rust 21%, Shell 4%, QML 4%, and "Top 0.5%", which is that site's own ranking. Re-read the API on
render day.

Jet reference set: `refs/jet/web/MANIFEST.md` (14 photos, local only). Read off them, by eye:
13 cabin windows port, 14 plus an overwing hatch starboard; pinstripes ring the nose and run
below the window line to about the wing root; the mark is roughly 11% of door height tall and
sits between the cockpit side window and the door; the silhouette is aft of the door; nacelles
carry "LX-GOL" in faint grey; the starboard side shows no mark (one frame only). Missing:
head-on, tail-on, top, underside, and any dimensioned three-view drawing.

Filming on demo data, routes found but not yet tried: App V2 keeps prototype pages with their own
data files at its repo root (`Dashboard.html`, `assets/*-data.js`); IMACX Desk has a standalone UI
(`ui/IMACX Desk.html`) and `tests/fixtures`.

Film format, taken from the earlier Remotion project (`imacx-tutoriais-video`): 1920x1080, 30 fps,
H.264, one composition driven by JSON props.

Jet: Bombardier Global Express XRS, LX-GOL. Livery "Carboneum" by Happy Design. The mark sits
port side, forward of the door: black stencil letters, gold stroke on the 7, no "MUSEU".
Measured on the door close-up for the model: cap height 0.248 m, 71 mm ahead of the door
outline, pinstripe pitch 0.13 m. The port-side photo of October 2026 shows the mark about
0.26 m higher and smaller; the model follows the close-up and photo 09. The figure aft of
the door is in the model as a plain dark figure with no number, and stays (Maria, 2026-12-05:
it is the real livery and sets up the ending). Its outline is `_figure_outline()` in
`3d/jet/jetlib/decals.py`, object `figure`. It is on screen, small, until the camera passes it
at about 6 s, and out of frame for the last 3 s.

## Next Safe Action

Maria judges GitHub year v3 (`video/out/github-year-v3.mp4`). Then carry the Swiss system (the
12-column grid, the running head, big figures, rules, one accent) to the project chapters: App V2
and IMACX Desk on demo data, the IMACX site, Girly Things, Aresta Online (Maria: can be shown).
Whether the book survives as separators inside a Swiss film is Maria's call. The jet: Maria
watches `3d/jet/shot/jet-hero-preview.mp4`.
