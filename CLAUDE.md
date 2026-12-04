# maria-showcase - Project CLAUDE.md (stub)

Project-specific rules only. Global behavior lives in the active Claude runtime; do not duplicate it here.

## Owner and machines
- **Owner side:** personal, GitHub `Imacx-maria/maria-showcase`.
- **Checks and CI run on:** no CI runner: the repo goes public at launch and self-hosted runners never serve public repos. `python scripts/verify.py` runs on the box you are on (built on gpu, `IMACX-GPU`). Machines and routes: Fleet `COMPUTERS.md` and `RUNNERS.md`, through `<ai-brain>/FLEET.md`.

## Start here
- `AI_OS\ENTRY.md` - the single "where are we" entrypoint (identity, current truth, active goal, next step).

## Domain Glossary
No database. Film terms (clip, beat, lower-third, the mark, LX-GOL) are defined in `VISION.md` Vocabulary.

## Build & Verification Commands
- `python scripts/verify.py`: the project gate; run before calling work done.
- Blender 5.3: `"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python <script>`.
- Video: [open] set when the video package lands (`video/`).
