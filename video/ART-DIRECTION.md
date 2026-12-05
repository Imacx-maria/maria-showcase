# Art direction: the showcase film

> History. This is the brief the chapters were first built to, up to the cut of 2026-12-05
> (`film-v4`). The film has since been recut to the page: its faces, colours, rules for lines
> and order are the page's, the apps' opener is gone, and the order is `src/film/cut.json`.
> Read `AI_OS/CURRENT.md` for the film as it is.

The film shows Maria Martins's work to the people who judge Grok for Builders. It is 1920x1080,
30 fps, about 75 seconds, no voiceover. Maria's words for it: minimal, strong animation, AAA,
negative space, Swiss, **not PowerPoint**, and **not the same formula every time**. She approved
the system on the GitHub year clip and the App V2 chapter. Each chapter is a new composition in
the same system, not a template filled in again.

## The system (do not change it; `src/swiss/system.tsx`)

- **Grid**: 12 columns, margin 64, gutter 24 (`col(i)`, `span(n)`). Every edge sits on a column
  edge or on a line that another element already set (an axis, a baseline, the head rule).
- **Running head**: `RunningHead` on every page: Maria Martins, where, what, page index, with a
  hairline under it at y 76. Content starts below it.
- **Type**: Archivo only (`F.display`). The big figure or name uses `fig(size)` (weight 900, wide,
  tight). Statements are 700 at about 58 px with tight tracking; labels 700 at 21 px; small text
  400 at 19 to 23 px in the mute colour. No second typeface, no all-caps tracking labels, no
  italics.
- **Colour**: one ground, one text colour, one mute, one hairline colour, and **one accent taken
  from the project itself**. The accent is used a few times, never as a fill for large areas
  unless that is the chapter's one idea. Grounds alternate through the film between dark and
  light; use the ground assigned in your task.
- **Rules and sheets**: hairlines (1 px) that draw in; fact sheets as rows on hairlines
  (`SheetRow`), never tables with boxes.
- **Motion**: decisive. Type rises out of its baseline (`Rise`), rules draw from the left, figures
  count up, plates open by a clip or a move on `inOut`, entries on `outExpo`. Things move on the
  grid's axes. No bounces, no blur, no drop shadows, no glows, no gradients, no parallax tilt, no
  fake 3D, and fades only as a helper for small text.
- **Time**: 100 bpm. `BEAT` is 18 frames, `BAR` 72 (`src/film/beats.ts`). A chapter is a whole
  number of bars. Put the big moments on beats (multiples of 18) and smaller ones on half beats
  (9). The film cuts between chapters; a chapter must be a complete composition at its last
  frame and keep rendering that held state for `TAIL` (14) more frames.

## What makes it not PowerPoint

- One dominant element per composition; everything else is small and far from it.
- Negative space is placed, not left over: say where the empty area is and why.
- Asymmetry. Nothing centred by default. No boxed cards, no rounded panels, no icons, no bullet
  lists, no device mockups with bezels: a product is shown as a plain plate with a hairline or no
  edge at all, cropped by the frame or by the grid.
- The product is the picture. Footage is large, sharp and readable; type is either very large or
  small, seldom in between.
- The data is real. Every word and number on screen is a fact you checked this session (a
  manifest, `git`, the live page). If you cannot check it, it does not go on screen.

## What already exists (read, do not copy)

- `src/clips/GithubYear.tsx`: four pages; a dial running off the frame, a field of 200 cells, bars
  on grid columns, four figures. The reference for quality and density.
- `src/swiss/Chapter.tsx` + `src/clips/AppV2.tsx`: the App V2 chapter: name on top, fact sheet low
  on the left, the product as a plate off the lower right, the plate opening under the head, a
  contact sheet under a commit count. **This form is taken. Find another one** that comes from
  what your project is.

## Footage

- Frame sequences as JPEG under `public/captures/<chapter>/<take>/f00000.jpg`, 30 fps, shown with
  `<Img src={staticFile(...)} />` so timing is exact. Ignored by git.
- Scroll on a virtual clock: `scripts/capture-scroll.mjs` (GSAP, Lenis and WebGL follow it; CSS
  transitions and `<video>` do not). States (a click, a typed letter): photograph and hold, as
  `scripts/capture-desk.mjs` does. Stills: `scripts/capture-screens.mjs`.
- Public pages are filmed as they are. Anything behind a login is filmed on demo data only, and
  real client, company or people names in that data are replaced before the page runs
  (`scripts/demo/`); lists of real names live in `scripts/demo/local/` and are never committed.
- No third-party photo, logo or screenshot is committed. The repository becomes public.

## Checks before you report

- `pnpm typecheck` clean in `video/`.
- A stills sheet: `bash scripts/stills.sh <CompositionId> 4 <frames...>` (it writes
  `work/stills/<Id>-sheet.jpg`). Look at it, and at three or four single stills at full size.
  Fix what you would not sign: overlaps, type cut by an edge, a dead area, a weak last frame.
- Pull frames from the rendered video around every move and look at them: stills at rest do not
  prove motion.
- Render: `npx remotion render src/index.ts <Id> out/<name>-v1.mp4 --log=error`.

## Second pass: the film has to read "developer" (Maria, 2026-12-05)

Maria watched the first assembly. The direction stays; nothing that works is undone. What she
asked for, in her words where they matter:

- The film goes to the developers who judge Grok for Builders. "If I see this, I would hire a
  designer." It must show the developer: what each product **is** (a web app, a desktop app, an
  Android app, a shop, a site), what it is **built with**, and what was **hard**.
- Every chapter says what the thing is in its first second. A viewer who has never heard the
  name must not have to guess ("it jumps to it and I don't get it").
- Show the product itself, generously. A chart about the product is not the product.
- Engineering facts are numbers read from the repository or measured, this session: tests,
  migrations, tables, routes, importers, models, pages, a Lighthouse score. Three or four per
  chapter, the ones another developer would respect. No adjectives, no claims you cannot show
  the command for.
- Typography: letters must never touch or overlap, and no glyph may be cut by a mask or the
  frame unless the cut is the idea. At very large sizes the default tracking makes "rt", "in",
  "ns" collide: `fig(size, tracking)` takes a looser tracking (try -0.02 to 0); look at your big
  words at full size, letter by letter.
- Still Swiss, still not PowerPoint, still not one formula repeated: the new facts are part of
  the composition (a sheet on hairlines, a figure, a scale, a chart drawn on the grid), not a
  slide of bullets added at the end.

The film's order is now: Opening; **Apps** (an opener, then 01 App V2 web app, 02 Desk desktop
app, 03 Hermes Android app); **Sites and shops** (an opener, then 04 IMACX, 05 Jocril, 06 Girly
Things and its measured page, 07 Aresta); 08 SnapShift; 09 Flow Party; GitHub; Closing. Page
numbers in the running heads follow that order, of 09.
