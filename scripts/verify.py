#!/usr/bin/env python3
"""Run this repo's checks: the one command agents and CI both use.

  python3 scripts/verify.py            every step that runs on this machine
  python3 scripts/verify.py --ci       what the pull request check runs
  python3 scripts/verify.py --only lint,tests
  python3 scripts/verify.py --list

The steps live in `.verify.toml` at the repo root:

  [[step]]
  name = "tests"
  run = "{python} -m pytest -q"
  cwd = "web"          # optional, relative to the repo root
  when = "ci"          # optional: "ci" or "local"; a step without it runs in both

`{python}` is the interpreter running this script. `{base}` is the commit new
work is compared with: $VERIFY_BASE when set, else the remote default branch.

Every step runs even after one fails, so one run shows everything that is
wrong. Exit 0 only when every step that ran passed. A step that cannot start
(tool not installed) is a failure, never a skip.

Canonical copy: <ai-brain>/tools/project-gates/verify.py. A repo carries a copy
at scripts/verify.py; do not edit the copy, re-run the adopter.
Contract: <ai-brain>/shared/project-gates.md.
"""
import argparse
import os
import pathlib
import subprocess  # nosec B404: running the repo's own check commands is this file's job
import sys
import time
import tomllib

CONFIG = ".verify.toml"
MODES = ("ci", "local")


def git(*args):
    """A read-only git query. The arguments are fixed strings from this file, plus the repo path."""
    return subprocess.run(["git", *args], capture_output=True, text=True)  # nosec B603 B607


def repo_root():
    result = git("rev-parse", "--show-toplevel")
    if result.returncode == 0:
        return pathlib.Path(result.stdout.strip())
    return pathlib.Path.cwd()


def base_ref(root):
    """The commit new work is compared with."""
    if os.environ.get("VERIFY_BASE"):
        return os.environ["VERIFY_BASE"]
    result = git("-C", str(root), "symbolic-ref", "--short", "refs/remotes/origin/HEAD")
    if result.returncode == 0:
        return result.stdout.strip()
    # A CI checkout has no origin/HEAD: take whichever default branch exists.
    for ref in ("origin/main", "origin/master"):
        if git("-C", str(root), "rev-parse", "--verify", "--quiet", ref).returncode == 0:
            return ref
    return "origin/main"


def load_steps(root):
    path = root / CONFIG
    if not path.is_file():
        raise SystemExit(f"{CONFIG} not found in {root}: this repo has not adopted the project gates.")
    with path.open("rb") as handle:
        steps = tomllib.load(handle).get("step", [])
    if not steps:
        raise SystemExit(f"{CONFIG} lists no [[step]]: nothing would be checked.")
    names = set()
    for step in steps:
        unknown = set(step) - {"name", "run", "cwd", "when"}
        if unknown or not step.get("name") or not step.get("run"):
            raise SystemExit(f"{CONFIG}: a step needs name and run, and may set cwd and when; got {step}")
        if step.get("when") not in (None, *MODES):
            raise SystemExit(f"{CONFIG}: step {step['name']}: when must be \"ci\" or \"local\"")
        if step["name"] in names:
            raise SystemExit(f"{CONFIG}: two steps are named {step['name']}")
        names.add(step["name"])
    return steps


def select(steps, mode, only):
    if only:
        missing = [name for name in only if name not in {step["name"] for step in steps}]
        if missing:
            raise SystemExit(f"no step named {', '.join(missing)}; --list shows the names")
        return [step for step in steps if step["name"] in only]
    return [step for step in steps if step.get("when") in (None, mode)]


def run_step(step, root, base):
    command = step["run"].replace("{python}", f'"{sys.executable}"').replace("{base}", base)
    cwd = root / step.get("cwd", ".")
    print(f"\n=== {step['name']}: {command}" + (f"  (in {step['cwd']})" if step.get("cwd") else ""), flush=True)
    started = time.monotonic()
    if not cwd.is_dir():
        print(f"folder {cwd} does not exist", flush=True)
        return 127, time.monotonic() - started
    # The command is a step from the repo's own .verify.toml: as trusted as the repo's code.
    code = subprocess.run(command, shell=True, cwd=cwd).returncode  # nosec B602
    return code, time.monotonic() - started


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--ci", action="store_true", help="run the steps the pull request check runs")
    parser.add_argument("--only", default="", help="comma-separated step names")
    parser.add_argument("--list", action="store_true", help="print the steps and exit")
    args = parser.parse_args()

    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")

    root = repo_root()
    steps = load_steps(root)
    mode = "ci" if args.ci else "local"
    only = [name.strip() for name in args.only.split(",") if name.strip()]

    if args.list:
        for step in steps:
            where = step.get("when", "ci + local")
            print(f"{step['name']:<16} {where:<11} {step['run']}")
        return 0

    chosen = select(steps, mode, only)
    if not chosen:
        raise SystemExit(f"no step runs in {mode} mode: nothing was checked.")
    base = base_ref(root)
    results = [(step["name"], *run_step(step, root, base)) for step in chosen]

    print("\n=== verify summary", flush=True)
    for name, code, seconds in results:
        print(f"{'PASS' if code == 0 else 'FAIL':<5} {name:<16} {seconds:6.1f}s" + ("" if code == 0 else f"  exit {code}"))
    skipped = [step["name"] for step in steps if step not in chosen]
    if skipped:
        print(f"not run ({'--only' if only else mode + ' mode'}): {', '.join(skipped)}")
    failed = [name for name, code, _ in results if code != 0]
    print(f"verify: {'FAIL (' + ', '.join(failed) + ')' if failed else 'PASS'}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
