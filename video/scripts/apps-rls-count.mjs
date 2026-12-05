// Replays CREATE POLICY / DROP POLICY over the migrations in file order and prints what is left.
// Usage: node scripts/apps-rls-count.mjs <migrations dir>
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const dir = process.argv[2];
const live = new Map();
let created = 0, dropped = 0;
const norm = (s) => s.replace(/"/g, "").toLowerCase();
for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  const sql = readFileSync(join(dir, f), "utf8").replace(/--.*$/gm, "");
  const re = /\b(create|drop)\s+policy\s+(?:if\s+exists\s+)?("(?:[^"]+)"|[a-z0-9_]+)\s+on\s+((?:"?[a-z0-9_]+"?\.)?"?[a-z0-9_]+"?)/gi;
  let m;
  while ((m = re.exec(sql))) {
    const key = `${norm(m[3])} :: ${norm(m[2])}`;
    if (m[1].toLowerCase() === "create") { live.set(key, f); created++; } else { live.delete(key); dropped++; }
  }
}
const tables = new Set([...live.keys()].map((k) => k.split(" :: ")[0]));
const bySchema = {};
for (const t of tables) { const s = t.includes(".") ? t.split(".")[0] : "(default)"; bySchema[s] = (bySchema[s] ?? 0) + 1; }
console.log(JSON.stringify({ created, dropped, policiesLeft: live.size, tablesWithPolicies: tables.size, tablesBySchema: bySchema }, null, 1));
const perSchema = {};
for (const k of live.keys()) { const t = k.split(" :: ")[0]; const s = t.includes(".") ? t.split(".")[0] : "(default)"; perSchema[s] = (perSchema[s] ?? 0) + 1; }
console.log("policies by schema", JSON.stringify(perSchema));
