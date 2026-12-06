# Project Agent Router

This file is the project-local hot path.
Read it before non-trivial work in this repo.

## Owner and machines
- **Owner side:** personal, GitHub `Imacx-maria/maria-showcase`.
- **Checks and CI run on:** no CI runner: the repo goes public at launch and self-hosted runners never serve public repos. `python scripts/verify.py` runs on the box you are on. Machines and routes: Fleet `COMPUTERS.md` and `RUNNERS.md`, through `<ai-brain>/FLEET.md`.

## Source Boot

1. Read `VISION.md`.
2. Read `AI_OS/ENTRY.md`.
3. Read `AI_OS/CURRENT.md`.
4. Read `AI_OS/DECISIONS.md` only when the task touches architecture,
   behavior, data contracts, external integrations, or prior commitments.
5. Read `AI_OS/MEMORY_INDEX.md` or `AI_OS/HANDOFF_INDEX.md` only when the task
   asks for prior work, handoff recovery, historical debugging, or audit
   continuity.

Do not read `AI_OS/HANDOFFS/`, `AI_OS/RUNS/`, `AI_OS/AUDITS/`, or
`AI_OS/_archive/` by default.

## Project Contract

- Source of truth: `VISION.md` plus the files named in `AI_OS/ENTRY.md`.
- Current state: `AI_OS/CURRENT.md`.
- Durable decisions: `AI_OS/DECISIONS.md`.
- Old attempts and handoffs: cold storage; use indexes first.

## Domain Glossary
No database. Film terms (clip, beat, lower-third, the mark, LX-GOL) are defined in `VISION.md` Vocabulary.

## Build & Verification Commands
- `python scripts/verify.py`: the project gate; run before calling work done.
- Blender 5.3: `"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python <script>`.
- Video: [open] set when the video package lands (`video/`).

## Work Rules

- Keep edits scoped to the requested owner surface.
- Preserve existing working behavior.
- Use the requested evidence surface; do not substitute lower-tier proof.
- For substantial plans, prompts, audits, or handoffs, write Markdown first and
  render Review HTML only when triggered by Maria's global router.

## Verification (pstack + AI_OS)

1. Look for `.cursor/skills/verify-*/SKILL.md` in this repo.
2. If found, follow it for user-path proof (Launch → Doctor → Drive → Evidence → Cleanup).
3. If not found, read `.cursor/skills/VERIFY-SETUP.md` and offer `/create-verification-skill`
   once the app has a runnable local surface.
4. Global router `verify-project` (`~/.cursor/skills/`) applies in every workspace; the
   per-app harness lives only in this repo after generation.

<!-- project-gates:start -->
## Verification

One command checks this repo: `python3 scripts/verify.py` (steps in
`.verify.toml`; `--list` shows them, `--only <step>` runs one). Run it before
calling work done and before opening a pull request, and quote its summary.
The pull request check `verify` runs the same command with `--ci`. Do not
remove or weaken a step to get a pass: that needs Maria.
Contract: `<ai-brain>/shared/project-gates.md`.
<!-- project-gates:end -->
