# Verification skill — generate once per app repo

This project does not have a project-local `verify-<app>` skill yet.

## When to generate

Run after the app has a **runnable local surface** (dev server, CLI, API, desktop app):

```text
/create-verification-skill
```

That writes `.cursor/skills/verify-<app>/` with Launch, Doctor, Drive, Evidence, Cleanup, and a `features/` map. Commit it with the repo.

## Global layer (already on Maria's machine)

| Layer | Location | Role |
|---|---|---|
| pstack generator | Cursor plugin `/create-verification-skill` | Interviews the repo and writes the harness |
| Global router | `~/.cursor/skills/verify-project/` | Finds `verify-*` in any workspace; offers generation if missing |
| pstack models | `~/.cursor/rules/pstack-models.mdc` | Per-role model overrides for delegation |
| ai-brain | `ai-brain` L3 | Global Codex/Claude/Grok routers and skills |

## Skip generation when

- Config/docs-only repo with no runnable app (validators + `verify-this` are enough).
- App cannot start locally yet — wait until `npm run dev` (or equivalent) works.

## Maintenance

When the app changes:

```text
/maintain-verification-skill
```
