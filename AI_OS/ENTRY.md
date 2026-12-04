# AI_OS Entry

Read this after root `VISION.md`.

## Hot Path

Read for ordinary work:

1. `../VISION.md`
2. This file
3. `CURRENT.md`

Read only when triggered:

- `DECISIONS.md` for architecture, contract, integration, data, or behavior
  questions.
- `MEMORY_INDEX.md` for prior context lookup.
- `HANDOFF_INDEX.md` for handoff recovery.
- `AUDITS/` for audit continuation.
- `RUNS/` for execution history.
- `_archive/` only when explicitly requested.

## Owner Surfaces

| Surface | Owner | Notes |
|---|---|---|
| Film and page source | Maria (agents build) | `video/`, `site/`, `brand/` |
| 3D and logo | Maria (agents build) | `3d/`, `assets/logo/`; `refs/jet/` is local only, never published |
| Docs | Maria | `VISION.md`, `AI_OS/`, `README.md` |
| Prompts/plans | Maria | `TASKS.md` while a run is open |
| External systems | Maria | GitHub `Imacx-maria/maria-showcase`, Vercel page; the showcased projects are read-only here |

## Evidence Surfaces

| Claim | Required proof |
|---|---|
| Build/test works | `python scripts/verify.py` prints `verify: PASS` |
| UI works | `.cursor/skills/verify-<app>/` when present; else browser/screenshot/manual + `/create-verification-skill` |
| Deployment works | the Vercel URL loads and the film plays, checked in a browser |
| A clip or render is good | the rendered file opened and frames inspected (contact sheet), not the script exiting 0 |
| A number or stack name on screen | the command that produced it (git, package manifest, Awwwards page) |
| User-path / app behavior | `.cursor/skills/verify-<app>/` feature map; stub at `.cursor/skills/VERIFY-SETUP.md` until generated |

## Cold Storage Rule

Handoffs, old runs, and old audits are not day-to-day context.
Use indexes first.
Open the underlying artifact only when the current task needs it.
