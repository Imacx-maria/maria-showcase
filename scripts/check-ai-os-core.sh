#!/bin/sh
# AI_OS core guard — contract: <ai-brain>/shared/ai-os-core.md
# Canonical copy: <ai-brain>/tools/ai-os-core/check-ai-os-core.sh; projects carry
# a copy at scripts/check-ai-os-core.sh.
#
#   sh scripts/check-ai-os-core.sh           staged AI_OS files (pre-commit)
#   sh scripts/check-ai-os-core.sh --all     every tracked AI_OS file (CI)
#
# Fails when a committed AI_OS file is not in the fixed core list below
# (independent of .gitignore), is not plain text, is over MAX_FILE bytes, when
# the tracked core passes MAX_TOTAL bytes, when a blob cannot be read, or when
# a file looks like it holds a secret (heuristic: keys, tokens, JWT-shaped
# strings, credentialed DB URLs). Reads the index, so it checks exactly what
# will be committed.

MAX_FILE=${AI_OS_CORE_MAX_FILE:-102400}
MAX_TOTAL=${AI_OS_CORE_MAX_TOTAL:-1048576}
# Token prefixes must start a word, so "desk-wrappers" or "task-…" never match.
SECRET_RE='-----BEGIN [A-Z ]*PRIVATE KEY-----|postgres(ql)?://[^:@/[:space:]]+:[^@[:space:]]+@|(^|[^A-Za-z0-9_-])(eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}|sk-[A-Za-z0-9_-]{20,}|sk_live_[A-Za-z0-9]{16,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})'

in_core() {
  case "$1" in
    AI_OS/AGENTS.md | AI_OS/BOOT.md | AI_OS/ENTRY.md | AI_OS/CURRENT.md | AI_OS/VISION.md | \
    AI_OS/EXECUTION_CONTRACT.md | AI_OS/DECISIONS.md | AI_OS/DECISIONS.index.md | AI_OS/AI_DECISION_LOG.md | \
    AI_OS/LESSONS.md | AI_OS/MEMORY_INDEX.md | AI_OS/HANDOFF_INDEX.md | \
    AI_OS/DOCS_INDEX.md | AI_OS/router-enforcement.yaml) return 0 ;;
    AI_OS/FOLLOWUPS/*/*) return 1 ;;
    AI_OS/FOLLOWUPS/*.md) return 0 ;;
    *) return 1 ;;
  esac
}

cd "$(git rev-parse --show-toplevel)" || exit 2
g() { git -c core.quotePath=false "$@"; }

if [ "$1" = "--all" ]; then
  list() { g ls-files -- AI_OS; }
else
  list() { g diff --cached --name-only --diff-filter=ACMR -- AI_OS; }
fi

# Kept outside $( ): bash 3.2 (macOS /bin/sh) cannot parse case inside it.
quoted() {
  case "$1" in
    \"*) return 0 ;;
    *) return 1 ;;
  esac
}

scan() {
  while IFS= read -r f; do
  [ -n "$f" ] || continue
  if quoted "$f"; then
    echo "$f: path needs quoting (control characters); rename it"
    continue
  fi
  in_core "$f" || echo "$f is not in the AI_OS core list; unstage it"
  if ! size=$(g cat-file -s ":$f" 2>/dev/null); then
    echo "$f: cannot read the staged blob"
    continue
  fi
  [ "$size" -gt "$MAX_FILE" ] &&
    echo "$f is $size bytes (limit $MAX_FILE); move the bulk to cold storage"
  text=$(g cat-file blob ":$f" | tr -d '\000' | wc -c | tr -d ' ')
  [ "$text" = "$size" ] || echo "$f is not plain text (contains NUL bytes)"
  g cat-file blob ":$f" | grep -Eq -- "$SECRET_RE" &&
    echo "$f looks like it contains a secret (key, token or credentialed URL)"
  done
}

problems=$(list | scan)

total=$(g ls-files -s -- AI_OS | while read -r _mode obj _stage _path; do
  git cat-file -s "$obj" || echo 999999999
done | awk '{t += $1} END {print t + 0}')
[ "$total" -gt "$MAX_TOTAL" ] &&
  problems="$problems
tracked AI_OS core is $total bytes (limit $MAX_TOTAL)"

if [ -n "$(printf '%s' "$problems" | tr -d '[:space:]')" ]; then
  printf '%s\n' "$problems" | sed '/^$/d; s/^/ai-os-core: /' >&2
  exit 1
fi
exit 0
