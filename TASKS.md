# TASKS: showcase film, second pass (dev proof)

Opened 2026-12-05, after Maria watched film v1. She is asleep; `/full-send` still stands (finish,
review, PR, land on gate PASS). Delete this file when the run closes.

## What Maria said (2026-12-05)

The direction is right; build on it, undo nothing that works. The film must make a reviewer at
xAI (Grok for Builders, a developer programme) think "developer", not "designer": show the dev
skills, the stacks, what was hard.

1. **Flow Party**: the film does not say it is an Awwwards award or what that means. Research it and make the point. (Researched: Site of the Day, 26 Feb 2024, jury of at least 18, score 7.72; then the **Developer Award**, 7.2, given by a developer jury to Sites of the Day that score above 7. "12 a year" is Site of the Month, which this site did not win: tell her.)
2. **Her name on the opening**: cut on the right, letters on top of one another. Bad typography. Fix (also the page and the end card).
3. **IMACX site**: the car is good but it is all we see. Show the car, then the site.
4. **App V2 and Desk** read as one product. They are different: say what each is (web app, desktop app; Hermes is the Android app), show the stack, use separators for apps and for sites.
5. **Jocril**: it jumps in and she does not get it. Make it clear what it is and what she built.
6. **Aresta**: she did not see the store. Show it.
7. **A second card for one site with speed and SEO numbers** (she cares about SEO): Girly Things, if it rates well. Charts of the technical things.
8. **Ending**: Cristiano Ronaldo's celebration (the jump, arms stretched, "Siu") as a vector after the logo; his name may be used (the logo was made for his museum).
9. **Credit wording**: never "the mark/brand is mine". Say the logo, or the brand image and logo, were designed by her.

## Film plan, v3 (bars of 72 frames; `video/src/film/cut.json`)

| # | Page | Chapter | Bars | Composition | Owner | State |
|---|---|---|---|---|---|---|
| 0 | 00 | Opening | 2 | `Opening` | lead | fix the name; contents in the new order |
| 1 | / | Apps: three platforms, three stacks | 2 | `AppsIntro` | worker apps | new |
| 2 | 01 | App V2, web app | 4 | `AppV2Film` | worker apps | say web app; engineering facts |
| 3 | 02 | Desk, desktop app | 2 | `DeskFilm` | worker apps | say desktop app; what is hard |
| 4 | 03 | Hermes, Android app | 2 | `Hermes` | worker apps | page 03 |
| 5 | / | Sites and shops | 1 | `SitesIntro` | lead | new |
| 6 | 04 | IMACX site | 4 | `ImacxSite` | worker imacx | car, then the site |
| 7 | 05 | Jocril shop | 3 | `Jocril` | worker jocril | clear story |
| 8 | 06 | Girly Things | 3 | `GirlyThings` | worker girly | page 06 |
| 9 | 06 | Girly Things, measured | 2 | `GirlyThingsTech` | worker girly | new: Lighthouse and SEO |
| 10 | 07 | Aresta | 3 | `Aresta` | worker aresta | show the store |
| 11 | 08 | SnapShift | 2 | `SnapShift` | lead | page 08 |
| 12 | 09 | Flow Party | 3 | `FlowParty` | lead | Awwwards: Site of the Day and Developer Award |
| 13 | / | GitHub, 2026 | 5 | `GithubYearFilm` | n/a | approved, untouched |
| 14 | / | Closing | 7 | `Closing` | lead | credit wording, Cristiano Ronaldo, the celebration |

Total 45 bars = 108 s.

## Checklist

- [x] Sol round 1 findings (S1 host and address in `capture-hermes.sh`, S3 plate in the tail, S4 reduced motion, S5 font licence in `site/fonts/`, S6 README prerequisites, S7 closing cut read from `cut.json`; S2 is the page's film, rebuilt from the final render)
- [x] Placeholders and `cut.json` for v3, then five workers launched together
- [x] Lead: Opening typography, `SitesIntro`, Flow Party, Closing with the celebration, SnapShift page number (committed; score has a `land` accent at the jump)
- [ ] Jet thread: frames re-rendered with the figure kept and the gear fix (running, due about 01:45; its check says frame 270 is unchanged within 2/255, so no refit); then `bash scripts/jet-frames.sh`, re-render the film, rebuild the page's film
- [ ] Review every worker's sheet and video; commit
- [ ] Score regenerated; film rendered; frames either side of every cut checked; loudness
- [ ] Page and READMEs: new order, Awwwards, dev proof, credit wording (text done, uncommitted; check against the workers' final facts); film and poster rebuilt; redeployed (still behind login)
- [ ] `AI_OS/CURRENT.md`, `DECISIONS.md`, `VISION.md` current
- [ ] Sol round 2, PR, babysit, land on PASS; delete this file

## Decisions taken for Maria (list in the report)

- The painted figure stays on the jet: it is the real livery and her ending needs it. This reverses my request of last night to remove it.
- The celebration at the end is an original pictogram drawn for the film, not a tracing of a photo or of the livery's artwork.
- Speed and SEO numbers come from Lighthouse run here (Google's public PageSpeed API was out of quota), and only numbers that are good and true go on screen.
- Film grows from 84 s to about 108 s.
- Before the PR: the branch is squashed onto main as one commit, so the private-network address that sat in `capture-hermes.sh` in pushed commit `cb71602` is not in the history that goes public.
