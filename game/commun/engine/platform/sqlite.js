import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export function openStore(database) {
  mkdirSync(dirname(database), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(database);
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS sessions(code TEXT PRIMARY KEY, state TEXT NOT NULL, revision INTEGER NOT NULL, expires INTEGER)",
  );
  const select = db.prepare("SELECT * FROM sessions WHERE code=?");
  const insert = db.prepare("INSERT OR IGNORE INTO sessions VALUES (?,?,1,?)");
  const update = db.prepare(
    "UPDATE sessions SET state=?,revision=revision+1,expires=? WHERE code=? AND revision=?",
  );
  const expire = db.prepare("DELETE FROM sessions WHERE expires<=?");
  const store = {
    get: (code) => select.get(code),
    clean: (now) => expire.run(now),
    save: (code, state, revision, expires) =>
      (revision === undefined
        ? insert.run(code, state, expires)
        : update.run(state, expires, code, revision)
      ).changes === 1,
  };
  return { ...store, close: () => db.close() };
}
