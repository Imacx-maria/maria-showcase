# Current State

Last updated: 2026-12-04

## Active Goal

Build the assets and one standalone clip per project, dramatic and AAA, so the film can be
assembled and judged. Sequence: apps, sites, Awwwards, then the jet and the logo.

## Active Branch / Deployment / Workspace

- Repo/workspace: `D:\Projects\maria-showcase` (gpu, `IMACX-GPU`)
- Branch: `main`
- Deployment/proof URL: n/a (no Vercel page yet)

## Known Working Behavior

- The mark exists as vector in `assets/logo/` (three SVGs), checked against the source PNG: every inked pixel within one pixel (`assets/logo/README.md`).

## Known Broken Or Unproven Behavior

- No visual system, no clips, no jet model yet.
- MUSEU in the lockup is the least certain part of the vector (two-pixel strokes in the source); Maria's eye decides.
- Blender 5.3 is installed on gpu; the GPU render device is not yet confirmed.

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

Jet: Bombardier Global Express XRS, LX-GOL. Livery "Carboneum" by Happy Design. The mark sits
port side, forward of the door: black stencil letters, gold stroke on the 7, no "MUSEU".

## Next Safe Action

The visual system (`brand/`) and one pilot clip taken to finished quality, so Maria can judge
the look before the other clips are built. In parallel, the jet: block the airframe in Blender
from the reference set and match it against file 12 (port side) and the door close-up.
