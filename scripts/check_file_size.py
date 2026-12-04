#!/usr/bin/env python3
"""Cap how many lines a code file may have, and ratchet the files already over it.

Contract: <ai-brain>/shared/file-size-cap.md. Canonical copy:
<ai-brain>/tools/file-size-cap/check_file_size.py; each repo carries a copy at
scripts/check_file_size.py. Standard library only.

  check_file_size.py              check tracked code files against .file-size-cap
  check_file_size.py --base REF   also fail when the config was loosened since REF
  check_file_size.py --staged     check what is staged, not the working tree (pre-commit)
  check_file_size.py --update     lock in shrinkage (only lowers or drops entries)
  check_file_size.py --init       write .file-size-cap, listing today's oversized files

Exit codes: 0 pass, 1 violation, 2 usage or config error.
"""
import argparse
import fnmatch
import os
import subprocess
import sys

CONFIG = ".file-size-cap"
DEFAULT_CAP = 1000
CODE_EXTENSIONS = {
    ".bash", ".c", ".cc", ".cjs", ".cpp", ".cs", ".cts", ".go", ".h", ".hpp",
    ".java", ".js", ".jsx", ".kt", ".lua", ".mjs", ".mts", ".php", ".ps1",
    ".py", ".qml", ".rb", ".rs", ".sh", ".svelte", ".swift", ".ts", ".tsx",
    ".vue",
}
SKIPPED_DIRS = {
    "__generated__", "_archive", "build", "dist", "generated", "migrations",
    "node_modules", "target", "vendor",
}
SKIPPED_SUFFIXES = (".bundle.js", ".d.ts", ".min.js")
SPLIT_ADVICE = (
    "Split it by responsibility, one concern per module. A mechanical split "
    "(foo_part2) or a higher number here is not a fix."
)


class ConfigError(Exception):
    pass


def git(*args):
    result = subprocess.run(["git", *args], capture_output=True)
    if result.returncode != 0:
        message = result.stderr.decode("utf-8", "replace").strip()
        raise ConfigError(f"git {args[0]} failed: {message}")
    return result.stdout.decode("utf-8", "surrogateescape")


def parse_config(text):
    config = {"cap": None, "excludes": [], "baseline": {}}
    for number, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split(None, 2)
        if parts[0] == "cap" and len(parts) == 2 and parts[1].isdigit():
            config["cap"] = int(parts[1])
        elif parts[0] == "exclude" and len(parts) >= 2:
            config["excludes"].append(line.split(None, 1)[1])
        elif parts[0] == "baseline" and len(parts) == 3 and parts[1].isdigit():
            config["baseline"][parts[2]] = int(parts[1])
        else:
            raise ConfigError(f"{CONFIG}:{number}: cannot read {raw!r}")
    if config["cap"] is None:
        raise ConfigError(f"{CONFIG}: no 'cap <lines>' line")
    return config


def read_config():
    try:
        with open(CONFIG, encoding="utf-8") as handle:
            return parse_config(handle.read())
    except FileNotFoundError:
        raise ConfigError(f"{CONFIG} not found; run with --init") from None


def read_staged_config():
    if not git("ls-files", "--", CONFIG).strip():
        raise ConfigError(f"{CONFIG} is not staged or tracked")
    return parse_config(git("show", f":{CONFIG}"))


def render_config(config):
    lines = [
        "# Line cap per code file. Contract: <ai-brain>/shared/file-size-cap.md",
        "# baseline = a file already over the cap; its number may only go down.",
        f"cap {config['cap']}",
    ]
    lines += [f"exclude {pattern}" for pattern in config["excludes"]]
    lines += [f"baseline {size} {path}" for path, size in sorted(config["baseline"].items())]
    return "\n".join(lines) + "\n"


def write_config(config):
    with open(CONFIG, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(render_config(config))


def may_be_code(path):
    extension = os.path.splitext(path)[1].lower()
    if extension and extension not in CODE_EXTENSIONS:
        return False
    if path.endswith(SKIPPED_SUFFIXES):
        return False
    return not SKIPPED_DIRS.intersection(path.split("/")[:-1])


def is_excluded(path, patterns):
    return any(fnmatch.fnmatchcase(path, pattern) for pattern in patterns)


def line_count(data):
    return data.count(b"\n") + (1 if data and not data.endswith(b"\n") else 0)


def is_code(path, data):
    """An extensionless file is code only when it starts with a shebang."""
    return bool(os.path.splitext(path)[1]) or data.startswith(b"#!")


def measure():
    """Line count of every tracked code file; excludes are applied by callers."""
    sizes = {}
    for path in git("ls-files", "-z").split("\0"):
        if path and may_be_code(path) and os.path.isfile(path) and not os.path.islink(path):
            with open(path, "rb") as handle:
                data = handle.read()
            if is_code(path, data):
                sizes[path] = line_count(data)
    return sizes


def measure_staged():
    """Line count of every code file as staged, read in one cat-file call."""
    entries = []
    for entry in git("ls-files", "-s", "-z").split("\0"):
        if entry:
            meta, path = entry.split("\t", 1)
            mode, sha, stage = meta.split()
            if stage == "0" and mode in ("100644", "100755") and may_be_code(path):
                entries.append((path, sha))
    batch = subprocess.run(
        ["git", "cat-file", "--batch"], capture_output=True, check=True,
        input="".join(f"{sha}\n" for _, sha in entries).encode(),
    ).stdout
    sizes, position = {}, 0
    for path, _ in entries:
        header_end = batch.index(b"\n", position)
        length = int(batch[position:header_end].split()[2])
        start = header_end + 1
        data = batch[start:start + length]
        if is_code(path, data):
            sizes[path] = line_count(data)
        position = start + length + 1
    return sizes


def check(config, sizes):
    cap, baseline = config["cap"], config["baseline"]
    tracked = {p: n for p, n in sizes.items() if not is_excluded(p, config["excludes"])}
    problems = []
    for path, size in sorted(tracked.items()):
        limit = baseline.get(path)
        if limit is None and size > cap:
            problems.append(f"{path}: {size} lines, cap {cap}. {SPLIT_ADVICE}")
        elif limit is not None and size > limit:
            problems.append(f"{path}: grew to {size} lines, its baseline is {limit}. {SPLIT_ADVICE}")
    for path, limit in sorted(baseline.items()):
        size = tracked.get(path)
        if size is None or size < limit:
            now = "gone or excluded" if size is None else f"now {size} lines"
            problems.append(f"{path}: baseline {limit}, {now}. Run --update to lock it in.")
    return problems


def renames_since(base):
    fields = git("diff", "--find-renames", "--diff-filter=R", "--name-status", "-z", base).split("\0")
    return {fields[i + 2]: fields[i + 1] for i in range(0, len(fields) - 2, 3)}


def check_against_base(config, base):
    """Fail when the config got looser than the one on the base ref."""
    git("rev-parse", "--verify", f"{base}^{{commit}}")
    listed = git("ls-tree", "--name-only", base, "--", CONFIG)
    if not listed.strip():
        return []  # the PR that adopts the cap
    old = parse_config(git("show", f"{base}:{CONFIG}"))
    problems = []
    if config["cap"] > old["cap"]:
        problems.append(f"{CONFIG}: cap raised from {old['cap']} to {config['cap']}.")
    renames = renames_since(base)
    for path, size in sorted(config["baseline"].items()):
        source = path if path in old["baseline"] else renames.get(path)
        allowed = old["baseline"].get(source)
        if allowed is None:
            problems.append(f"{CONFIG}: new baseline entry {path}. {SPLIT_ADVICE}")
        elif size > allowed:
            problems.append(f"{CONFIG}: baseline for {path} raised from {allowed} to {size}.")
    for pattern in sorted(set(config["excludes"]) - set(old["excludes"])):
        problems.append(f"{CONFIG}: new exclude {pattern!r}. A small file excluded today can grow unchecked.")
    return problems


def renames_since_config_changed():
    """Renames since .file-size-cap last changed, committed or not; old -> new."""
    commit = git("log", "-1", "--format=%H", "--", CONFIG).strip()
    if not commit:
        return {}
    return {old: new for new, old in renames_since(commit).items()}


def update(config, sizes):
    moved = renames_since_config_changed()
    kept = {}
    for old_path, limit in config["baseline"].items():
        path = old_path if old_path in sizes else moved.get(old_path, old_path)
        size = sizes.get(path)
        if size is not None and size > config["cap"] and not is_excluded(path, config["excludes"]):
            kept[path] = min(size, limit)
    config["baseline"] = kept
    write_config(config)
    return len(kept)


def init(cap, excludes):
    if os.path.exists(CONFIG):
        raise ConfigError(f"{CONFIG} already exists; a re-init would forgive growth")
    sizes = measure()
    baseline = {p: n for p, n in sizes.items() if n > cap and not is_excluded(p, excludes)}
    write_config({"cap": cap, "excludes": excludes, "baseline": baseline})
    return len(baseline)


def main():
    parser = argparse.ArgumentParser(description="Line cap per code file, with a ratchet.")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--base", metavar="REF", help="also fail when the config is looser than on REF")
    mode.add_argument("--staged", action="store_true", help="check the index; for the pre-commit hook")
    mode.add_argument("--update", action="store_true", help="lock in shrinkage; never raises a number")
    mode.add_argument("--init", action="store_true", help=f"write {CONFIG} for this repo")
    parser.add_argument("--cap", type=int, default=DEFAULT_CAP, help="--init only")
    parser.add_argument("--exclude", action="append", default=[], help="--init only; repeatable")
    args = parser.parse_args()
    try:
        os.chdir(git("rev-parse", "--show-toplevel").strip())
        if args.init:
            print(f"wrote {CONFIG}: cap {args.cap}, {init(args.cap, args.exclude)} baseline entries")
            return 0
        config = read_staged_config() if args.staged else read_config()
        sizes = measure_staged() if args.staged else measure()
        if args.update:
            print(f"updated {CONFIG}: {update(config, sizes)} baseline entries")
            return 0
        problems = check(config, sizes)
        if args.base:
            problems += check_against_base(config, args.base)
    except ConfigError as error:
        print(f"file-size-cap: {error}", file=sys.stderr)
        return 2
    for problem in problems:
        print(f"FAIL {problem}")
    if problems:
        return 1
    print(f"file-size-cap: ok, {len(sizes)} code files, cap {config['cap']}, "
          f"{len(config['baseline'])} on the baseline")
    return 0


if __name__ == "__main__":
    sys.exit(main())
