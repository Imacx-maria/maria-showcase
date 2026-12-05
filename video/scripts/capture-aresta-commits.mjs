// Count the commits per day in the Aresta Online repository, for the chart in clips/Aresta.tsx.
// Read-only: one `git log` on the checked-out branch. Days are the commits' own author dates
// (every commit in this repository is stamped +0000), and days without commits are written as 0.
//
// Usage: node scripts/capture-aresta-commits.mjs <path to the aresta-online repo> <out.json>
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const [repo, out] = process.argv.slice(2);
if (!repo || !out) throw new Error("usage: capture-aresta-commits.mjs <repo> <out.json>");
const git = (...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim();

const dates = git("log", "--format=%ad", "--date=short").split("\n");
const per = new Map();
for (const d of dates) per.set(d, (per.get(d) ?? 0) + 1);
const sorted = [...per.keys()].sort();
const first = sorted[0];
const last = sorted.at(-1);
const days = [];
for (let t = Date.parse(`${first}T00:00:00Z`); t <= Date.parse(`${last}T00:00:00Z`); t += 86400000) {
  const date = new Date(t).toISOString().slice(0, 10);
  days.push({ date, commits: per.get(date) ?? 0 });
}
const data = {
  branch: git("branch", "--show-current"),
  head: git("rev-parse", "--short", "HEAD"),
  read: new Date().toISOString().slice(0, 10),
  total: Number(git("rev-list", "--count", "HEAD")),
  first,
  last,
  days,
};
if (data.total !== dates.length) throw new Error(`rev-list says ${data.total}, log says ${dates.length}`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify(data, null, 2)}\n`);
console.log(`${data.total} commits, ${days.length} days (${first} to ${last}), head ${data.head}`);
