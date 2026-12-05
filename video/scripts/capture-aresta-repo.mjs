// Count the engineering facts of the Aresta Online repository for the sheet in clips/Aresta.tsx.
// Read-only: `git ls-files` and file reads on the checked-out branch; nothing is run or built.
//   importers    how many supplier adapters are registered in
//                scripts/suppliers/adaptadores/__init__.py (the count only: supplier names stay
//                in the store's repository)
//   tests        test files tracked by git (*.test.ts, *.test.tsx, test_*.py) and the test cases
//                declared in them (lines that open a `test(` / `it(` call, or a `def test_`);
//                declared, not run
//   migrations   Payload migrations (src/migrations/*.ts but the index) and the catalogue
//                schema's SQL migrations (supabase/catalogo/*.sql)
//   pricing      whether the line price is built from a cost band, a quantity tier and a print
//                table (the names the code uses in src/lib/precos)
//   payments     the Eupago methods the payments client handles (src/lib/pagamentos/eupago.ts)
//   stack        versions in package.json
//
// Usage: node scripts/capture-aresta-repo.mjs <path to the aresta-online repo> <out.json>
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const [repo, out] = process.argv.slice(2);
if (!repo || !out) throw new Error("usage: capture-aresta-repo.mjs <repo> <out.json>");
const git = (...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();
const read = (file) => readFileSync(join(repo, file), "utf8");
const files = git("ls-files").split("\n");
const count = (list, pattern) => list.reduce((sum, file) => sum + (read(file).match(pattern)?.length ?? 0), 0);

const registry = read("scripts/suppliers/adaptadores/__init__.py").match(/ADAPTADORES\s*=.*\(([^)]*)\)\}/);
if (!registry) throw new Error("the adapter registry was not found");
const importers = registry[1].split(",").map((name) => name.trim().toLowerCase()).filter(Boolean);
for (const name of importers) if (!files.includes(`scripts/suppliers/adaptadores/${name}.py`)) throw new Error(`no adapter file for ${name}`);

const tsTests = files.filter((f) => /\.test\.tsx?$/.test(f));
const pyTests = files.filter((f) => /(^|\/)test_[^/]*\.py$/.test(f));
const tests = {
  files: tsTests.length + pyTests.length,
  cases: count(tsTests, /^\s*(?:test|it)(?:\.\w+)?\(/gm) + count(pyTests, /^\s*(?:async )?def test_/gm),
  typescript: { files: tsTests.length, cases: count(tsTests, /^\s*(?:test|it)(?:\.\w+)?\(/gm) },
  python: { files: pyTests.length, cases: count(pyTests, /^\s*(?:async )?def test_/gm) },
};

const payload = files.filter((f) => /^src\/migrations\/[^/]+\.ts$/.test(f) && !f.endsWith("/index.ts")).length;
const sql = files.filter((f) => /^supabase\/catalogo\/[^/]+\.sql$/.test(f)).length;

const pricing = read("src/lib/precos/calcular-linha.ts");
const eupago = read("src/lib/pagamentos/eupago.ts");
const pkg = JSON.parse(read("package.json"));
const data = {
  head: git("rev-parse", "--short", "HEAD"),
  read: new Date().toISOString().slice(0, 10),
  importers: importers.length,
  tests,
  migrations: { payload, sql, total: payload + sql },
  pricing: {
    costBand: /custo_maximo_centimos/.test(pricing) && /banda/.test(pricing),
    quantityTier: /selecionarEscalao\(banda\.escaloes, quantidade/.test(pricing),
    printTable: /totalImpressao\(/.test(pricing),
  },
  payments: { provider: /eupago/i.test(eupago) ? "Eupago" : null, methods: ["multibanco", "mbway"].filter((m) => eupago.includes(`'${m}'`)) },
  stack: { next: pkg.dependencies.next, payload: pkg.dependencies.payload, postgres: pkg.dependencies["@payloadcms/db-postgres"] },
};
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify(data, null, 2)}\n`);
console.log(JSON.stringify(data));
