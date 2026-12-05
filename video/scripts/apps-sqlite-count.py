# Applies a folder of SQLite migrations, in name order, to an in-memory database and counts what exists.
# Usage: python scripts/apps-sqlite-count.py <migrations dir>
import pathlib, sqlite3, sys
db = sqlite3.connect(":memory:")
files = sorted(pathlib.Path(sys.argv[1]).glob("*.sql"))
for f in files:
    db.executescript(f.read_text(encoding="utf-8"))
rows = db.execute("select type, count(*) from sqlite_master where name not like 'sqlite_%' group by type").fetchall()
print(len(files), "migrations ->", dict(rows))
