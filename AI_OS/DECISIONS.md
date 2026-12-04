# Decisions

| Date | Decision | Owner Surface | Status | Revisit |
|---|---|---|---|---|
| 2026-12-04 | AI_OS-lite installed from the project-setup bundle (AI_OS master snapshot `262f10c`) | `AI_OS/` | active | n/a |
| 2026-12-04 | Sequence: apps first, then sites, then Awwwards, ending on the jet and the logo (Maria: the audience is developers) | `video/` | active | after first assembly |
| 2026-12-04 | No voiceover: text, music and sound design (Maria) | `video/` | active | n/a |
| 2026-12-04 | Clips are built standalone, one per project, then assembled to see what is missing (Maria) | `video/` | active | n/a |
| 2026-12-04 | The jet is modelled in-house in Blender; the CR7 mark is rebuilt as vector from Maria's PNG (no vector exists). On the jet the letters are black and gold | `3d/`, `assets/logo/` | active | n/a |
| 2026-12-04 | Repo is public at launch (Maria). Kept private while it holds work in progress; no self-hosted CI is wired because of the public end state | repo | active | at launch |
| 2026-12-04 | Aresta Online can be shown (Maria) | `video/` | active | n/a |
| 2026-12-04 | The jet is built in its own thread and branch (`claude/jet-model`, writes only under `3d/jet/`) while the clips are built here (Maria) | `3d/jet/` | active | n/a |
| 2026-12-04 | Clip layout: footage on the left, title in the wide end of the slant on the right. The first look had it mirrored, which hid the top-left of every page, where sites and apps put their headline and navigation | `video/`, `brand/` | active | Maria's eye on the pilot |
| 2026-12-04 | Site footage is filmed frame by frame on a virtual clock (`video/scripts/capture-scroll.mjs`), not screen-recorded, so it is exact and can be re-timed | `video/` | active | n/a |
