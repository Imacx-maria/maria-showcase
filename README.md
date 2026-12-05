# Maria Martins: selected work, 2026

A film of 1 min 55 s and the page it lives on: an agent system, three apps, five sites, a game,
one year on GitHub and one logo, made for my application to Grok for Builders.

[![The first page of the film: one line, from an email to an invoice](site/media/poster.jpg)](https://maria-showcase-opal.vercel.app)

**[Watch the film](https://maria-showcase-opal.vercel.app)**

Every frame is rendered from the code in this repository. The pages are React components, the
aircraft in the last shot is a Blender model, and the score is synthesised in Python on the
same grid the picture is cut on.

## In the film

| | Project | What it is | Built with |
|---|---|---|---|
| 01 | **Email Ops** | Agent system. A sales desk run by agents, with a person deciding: it reads the mail, proposes by number and acts on a yes. 118 messages a day, 326 actions executed on approval, 33 rules learned from corrections, 983 unit tests | Python, Gmail, Supabase |
| 02 | **Desk** | Desktop app, Windows and Linux. The same factory's sales desk: an email request becomes a quote; works offline and syncs; 232 Rust commands behind the interface | Tauri 2, Rust, SQLite |
| 03 | **App V2** | Web app. The system a print and display factory runs on, from quote to invoice: 87 tables behind 235 row-level-security policies, 3,663 unit tests, 149 end-to-end tests | Next.js 16, React 19, TypeScript, Supabase Postgres |
| 04 | **IMACX** | Website. Scrolling builds a cardboard racing car from 102 parts, then the site goes on | HTML, CSS, GSAP ScrollTrigger, Lenis |
| 05 | **Jocril** | Online shop for acrylic displays, 346 product pages | Next.js 16, Payload CMS 3, Postgres |
| 06 | **Girly Things** | Online shop for personalised planners. Lighthouse on mobile: performance 95, accessibility 100, best practices 100, SEO 100 | Next.js 16, Payload CMS 3, Postgres |
| 07 | **Aresta** | The online store of Aresta Periférica, for printed promotional products; 1,128 commits in its first sixteen days | Next.js 16, Payload CMS 4, Supabase Postgres |
| 08 | **Hermes** | Android app. A private messenger for my own bots, with live voice; 281 unit tests | Kotlin, Jetpack Compose, WebRTC |
| 09 | **SnapShift** | A browser game that teaches Git by playing it | Three.js, TypeScript, Blender |
| 10 | **Flow Party** | A Webflow site by a team of six. Awwwards Site of the Day, 26 February 2024, and the Developer Award a second, developer jury gives to a Site of the Day it scores above 7 | Webflow |
| / | **GitHub, 2026** | 7,039 contributions, 184 active days, a streak of 47 days | |
| / | **The CR7 logo** | The logo and brand image I designed for Museu CR7, the museum of Cristiano Ronaldo | |

I design the product, decide how it is built, and direct a fleet of coding agents that builds it
with me: Claude, Codex and Grok. Where the apps hold client data, the film shows them on
invented data. Every number in the film was counted with a command on the day it was written
(`video/src/data/`).

## How it is made

- **One grid for picture and sound.** The film runs at 100 beats per minute: 18 frames to a
  beat, 72 to a bar. `video/src/film/cut.json` lists the chapters, their length in bars and their
  energy. `video/src/film/Film.tsx` assembles the picture from it and `video/scripts/score.py`
  writes the score from it, so a cut and a downbeat are the same frame by construction.
- **One visual system.** `video/src/swiss/system.tsx`: a 12-column grid, a running head,
  hairlines, very large figures, and the page's own paper, ink and one vermillion. Each
  chapter is its own composition in `video/src/clips/`.
- **Real products, filmed by script.** The footage is the real site or app, driven by Playwright
  on a virtual clock and saved frame by frame (`video/scripts/capture-*.sh`), so a scroll is as
  smooth at render time as the page can draw it.
- **The last shot.** The aircraft is modelled and lit in Blender (`3d/jet/`). The logo was
  rebuilt as vector from my original (`assets/logo/`). The cut from the painted logo to the drawn
  one is a homography fitted to the last rendered frame (`video/scripts/fit-mark.py`), so the two
  sit on each other to the pixel. The figure that lands beside it is a pictogram drawn in code,
  in the logo's own stroke.
- **The score** has no samples: kick, hats, bass, plucks, pad and room are sines, additive saws
  and filtered noise (`video/scripts/score.py`), levelled to -14 LUFS.

## Run it

```bash
cd video
pnpm install
python scripts/score.py                                  # writes public/audio/score.wav (needs NumPy, SciPy and ffmpeg)
npx remotion studio                                      # every chapter is a composition
npx remotion render src/index.ts Film out/film.mp4
```

The footage under `video/public/captures/` is not in the repository: it is filmed from the
projects themselves, most of which are private. Without it the typographic pages (`EmailOps`,
`GithubYear`) render as they are and the others need their capture script run against a checkout
of the project.

## Where things are

| Path | What |
|---|---|
| `video/` | The film: Remotion 4, React 19, TypeScript |
| `video/src/swiss/` | The grid, the type, the motion rules |
| `video/src/clips/` | One file per chapter |
| `video/src/film/` | The beat grid, the cut, the assembly |
| `video/scripts/` | Capture, score, stills and checks |
| `3d/jet/` | The aircraft and the closing shot, in Blender |
| `assets/logo/` | The CR7 logo as vector, and how it was rebuilt |
| `site/` | The page the film lives on: plain HTML and CSS, set in my design system "Anatomy of Less" |
| `brand/anatomy-of-less/` | That system's tokens; `video/scripts/site-system.mjs` turns them into the page's CSS |

## Credits

- **Flow Party** was made by six people: Joseph Berry, Melissa Mendez, Diego Toda de Oliveira,
  Eric W Odom, Rahul Miah and me. Source: [awwwards.com/sites/flow-party](https://www.awwwards.com/sites/flow-party).
- **The CR7 logo and brand image** are my design, made for Museu CR7, the museum of Cristiano
  Ronaldo. The brand is the museum's.
- **The aircraft's livery**, "Carboneum", is the work of Happy Design. The aircraft in the film
  is a model built for the film.
- **"Top 0.5%"** and the language shares are [git-wrapped.com](https://git-wrapped.com)'s
  reading of my GitHub year; the other figures are read from the GitHub API.
- **Type**: the film and the page are set in Inter Tight, by The Inter Project Authors, and
  JetBrains Mono, by JetBrains. Both are under the SIL Open Font License. The page's two files
  are subsets: Latin, weights 400 to 700 and 400 to 500.

Maria Martins, Lisbon. [GitHub](https://github.com/Imacx-maria) · [X](https://x.com/MariaMartinsPT)
