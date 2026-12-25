#!/usr/bin/env python3
"""Run this repo's checks: the one command agents and CI both use.

  python3 scripts/verify.py            every step that runs on this machine
  python3 scripts/verify.py --ci       what the pull request check runs
  python3 scripts/verify.py --only lint,tests
  python3 scripts/verify.py --list
  python3 scripts/verify.py --parallel  independent steps at once (-j N sets how many)

The steps live in `.verify.toml` at the repo root:

  [[step]]
  name = "tests"
  run = "{python} -m pytest -q"
  cwd = "web"          # optional, relative to the repo root
  when = "ci"          # optional: "ci" or "local"; a step without it runs in both
  needs = ["build"]    # optional: steps that must pass first; if one fails this one is skipped
  requires = ["pnpm", "node_modules/"]  # optional: programs, and paths (with a "/") from cwd

Steps run one at a time in file order unless `parallel = true` sits at the top
of the file or --parallel / -j N (N > 1) is given; -j 1 forces one at a time.
In parallel, a step starts once its `needs` have passed, so a step that relies
on another one's output must name it in `needs`. Each step's output is held
until it finishes, so sections never interleave. A `needs` entry naming a step
this run does not select (--only, when) does not hold anything back.

`{python}` is the interpreter running this script. `{base}` is the commit new
work is compared with: $VERIFY_BASE when set, else the remote default branch.

Every step runs even after one fails, so one run shows everything that is
wrong. Exit 0 only when every step that ran passed. A step that cannot start
(tool not installed) is a failure, never a skip. What `requires` names and this
machine lacks is listed before the first step, so a run that cannot pass is
known in seconds; the step itself is checked again when its turn comes, since an
earlier step may install it.

Canonical copy: <ai-brain>/tools/project-gates/verify.py. A repo carries a copy
at scripts/verify.py; do not edit the copy, re-run the adopter.
Contract: <ai-brain>/shared/project-gates.md.
"""
import argparse
import concurrent.futures
import os
import pathlib
import shutil
import subprocess  # nosec B404: running the repo's own check commands is this file's job
import sys
import time
import tomllib

CONFIG = ".verify.toml"
MODES = ("ci", "local")
STEP_KEYS = {"name", "run", "cwd", "when", "needs", "requires"}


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
    """The steps and whether the file asks for parallel runs; any mistake in the file stops here."""
    path = root / CONFIG
    if not path.is_file():
        raise SystemExit(f"{CONFIG} not found in {root}: this repo has not adopted the project gates.")
    with path.open("rb") as handle:
        config = tomllib.load(handle)
    steps = config.get("step", [])
    if not steps:
        raise SystemExit(f"{CONFIG} lists no [[step]]: nothing would be checked.")
    parallel = config.get("parallel", False)
    if not isinstance(parallel, bool):
        raise SystemExit(f"{CONFIG}: parallel must be true or false")
    names = set()
    for step in steps:
        unknown = set(step) - STEP_KEYS
        if unknown or not step.get("name") or not step.get("run"):
            raise SystemExit(f"{CONFIG}: a step needs name and run, and may set cwd, when, needs and requires; got {step}")
        if step.get("when") not in (None, *MODES):
            raise SystemExit(f"{CONFIG}: step {step['name']}: when must be \"ci\" or \"local\"")
        if step["name"] in names:
            raise SystemExit(f"{CONFIG}: two steps are named {step['name']}")
        names.add(step["name"])
        requires = step.get("requires", [])
        if not isinstance(requires, list) or not all(isinstance(item, str) and item for item in requires):
            raise SystemExit(f"{CONFIG}: step {step['name']}: requires must be a list of programs and paths")
    for step in steps:
        needs = step.get("needs", [])
        if not isinstance(needs, list) or not all(isinstance(need, str) for need in needs):
            raise SystemExit(f"{CONFIG}: step {step['name']}: needs must be a list of step names")
        missing = [need for need in needs if need not in names]
        if missing:
            raise SystemExit(f"{CONFIG}: step {step['name']} needs {', '.join(missing)}, and no step has that name")
    cycle = find_cycle(steps)
    if cycle:
        raise SystemExit(f"{CONFIG}: needs go in a circle: {' -> '.join(cycle)}")
    return steps, parallel


def find_cycle(steps):
    """One loop in the needs, as a list of names that starts and ends on the same step; [] when none."""
    needs = {step["name"]: step.get("needs", []) for step in steps}
    state = {}  # name -> "open" while on the current path, "done" once fully explored

    def visit(name, path):
        state[name] = "open"
        for need in needs[name]:
            if state.get(need) == "open":
                return path[path.index(need):] + [need]
            if need not in state:
                found = visit(need, path + [need])
                if found:
                    return found
        state[name] = "done"
        return []

    for step in steps:
        if step["name"] not in state:
            found = visit(step["name"], [step["name"]])
            if found:
                return found
    return []


def select(steps, mode, only):
    if only:
        missing = [name for name in only if name not in {step["name"] for step in steps}]
        if missing:
            raise SystemExit(f"no step named {', '.join(missing)}; --list shows the names")
        return [step for step in steps if step["name"] in only]
    return [step for step in steps if step.get("when") in (None, mode)]


def missing(step, root):
    """The programs and paths the step requires that are not here now."""
    cwd = root / step.get("cwd", ".")
    return [item for item in step.get("requires", [])
            if not ((cwd / item).exists() if "/" in item else shutil.which(item))]


def run_step(step, root, base, hold_output=False):
    """Exit code, seconds, and the step's output when it was held back (else it went straight out)."""
    command = step["run"].replace("{python}", f'"{sys.executable}"').replace("{base}", base)
    cwd = root / step.get("cwd", ".")
    header = f"\n=== {step['name']}: {command}" + (f"  (in {step['cwd']})" if step.get("cwd") else "")
    if not hold_output:
        print(header, flush=True)
    started = time.monotonic()
    absent = missing(step, root)
    if not cwd.is_dir() or absent:
        message = f"not here: {', '.join(absent)}" if cwd.is_dir() else f"folder {cwd} does not exist"
        if not hold_output:
            print(message, flush=True)
        return 127, time.monotonic() - started, f"{header}\n{message}\n"
    # The command is a step from the repo's own .verify.toml: as trusted as the repo's code.
    if not hold_output:
        code = subprocess.run(command, shell=True, cwd=cwd).returncode  # nosec B602
        return code, time.monotonic() - started, ""
    result = subprocess.run(command, shell=True, cwd=cwd, stdout=subprocess.PIPE,  # nosec B602
                            stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace")
    return result.returncode, time.monotonic() - started, f"{header}\n{result.stdout}"


def run_all(chosen, run, jobs):
    """Run the chosen steps, `jobs` at a time, each once its needs have passed.

    Returns (name, exit code or None when skipped, seconds, failed needs) in file order.
    Every step that does not depend on a failure still runs.
    """
    names = {step["name"] for step in chosen}
    needs = {step["name"]: [n for n in step.get("needs", []) if n in names] for step in chosen}
    results, pending, running = {}, list(chosen), {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=jobs) as pool:
        while pending or running:
            for step in list(pending):
                waiting_on = needs[step["name"]]
                if len(running) >= jobs or any(need not in results for need in waiting_on):
                    continue
                pending.remove(step)
                failed = [need for need in waiting_on if results[need][0] != 0]
                if failed:
                    results[step["name"]] = (None, 0.0, failed)
                else:
                    running[pool.submit(run, step)] = step
            if not running:
                continue  # only skips happened: look again at what they unblocked
            done, _ = concurrent.futures.wait(running, return_when=concurrent.futures.FIRST_COMPLETED)
            for future in done:
                step = running.pop(future)
                code, seconds, output = future.result()
                if output:
                    print(output, end="" if output.endswith("\n") else "\n", flush=True)
                results[step["name"]] = (code, seconds, [])
    return [(step["name"], *results[step["name"]]) for step in chosen]


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--ci", action="store_true", help="run the steps the pull request check runs")
    parser.add_argument("--only", default="", help="comma-separated step names")
    parser.add_argument("--list", action="store_true", help="print the steps and exit")
    parser.add_argument("--parallel", action="store_true", help="run independent steps at once")
    parser.add_argument("-j", "--jobs", type=int, help="steps at once (implies --parallel when over 1)")
    args = parser.parse_args()
    if args.jobs is not None and args.jobs < 1:
        parser.error("--jobs must be 1 or more")

    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")

    root = repo_root()
    steps, parallel = load_steps(root)
    mode = "ci" if args.ci else "local"
    only = [name.strip() for name in args.only.split(",") if name.strip()]

    if args.list:
        for step in steps:
            where = step.get("when", "ci + local")
            needs = f"  (needs {', '.join(step['needs'])})" if step.get("needs") else ""
            print(f"{step['name']:<16} {where:<11} {step['run']}{needs}")
        return 0

    chosen = select(steps, mode, only)
    if not chosen:
        raise SystemExit(f"no step runs in {mode} mode: nothing was checked.")
    base = base_ref(root)
    jobs = args.jobs or (min(4, os.cpu_count() or 2) if args.parallel or parallel else 1)
    for step in chosen:
        absent = missing(step, root)
        if absent:
            print(f"MISSING {step['name']} needs {', '.join(absent)}: it fails unless an earlier step "
                  "provides it", flush=True)
    results = run_all(chosen, lambda step: run_step(step, root, base, hold_output=jobs > 1), jobs)

    print("\n=== verify summary" + (f" ({jobs} steps at once)" if jobs > 1 else ""), flush=True)
    for name, code, seconds, failed_needs in results:
        if code is None:
            print(f"{'SKIP':<5} {name:<16} {seconds:6.1f}s  needs failed: {', '.join(failed_needs)}")
        else:
            print(f"{'PASS' if code == 0 else 'FAIL':<5} {name:<16} {seconds:6.1f}s" + ("" if code == 0 else f"  exit {code}"))
    skipped = [step["name"] for step in steps if step not in chosen]
    if skipped:
        print(f"not run ({'--only' if only else mode + ' mode'}): {', '.join(skipped)}")
    failed = [name for name, code, _, _ in results if code not in (0, None)]
    held = [name for name, code, _, _ in results if code is None]
    detail = ", ".join(failed) + (f"; skipped: {', '.join(held)}" if held else "")
    print(f"verify: {'FAIL (' + detail + ')' if failed else 'PASS'}")
    if failed:
        print("next: fix it, then check only that with --only " + ",".join(failed)
              + "; run everything once more at the end")
    return 1 if failed or held else 0


if __name__ == "__main__":
    sys.exit(main())
