import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export function openStore(database) {
  mkdirSync(dirname(database), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(database);
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS sessions(code TEXT PRIMARY KEY, state TEXT NOT NULL, revision INTEGER NOT NULL, expires INTEGER); CREATE TABLE IF NOT EXISTS links(name TEXT PRIMARY KEY, code TEXT NOT NULL)",
  );
  const select = db.prepare("SELECT * FROM sessions WHERE code=?");
  const insert = db.prepare("INSERT OR IGNORE INTO sessions VALUES (?,?,1,?)");
  const update = db.prepare(
    "UPDATE sessions SET state=?,revision=revision+1,expires=? WHERE code=? AND revision=?",
  );
  const expire = db.prepare("DELETE FROM sessions WHERE expires<=?");
  // Le nom choisi pour un lien désigne une séance tant qu’elle existe.
  const find = db.prepare("SELECT code FROM links WHERE name=?");
  const reserve = db.prepare("INSERT OR IGNORE INTO links VALUES (?,?)");
  const release = db.prepare(
    "DELETE FROM links WHERE code NOT IN (SELECT code FROM sessions)",
  );
  const store = {
    get: (code) => select.get(code),
    clean(now) {
      expire.run(now);
      release.run();
    },
    linked: (name) => find.get(name)?.code,
    link: (name, code) => reserve.run(name, code).changes === 1,
    save: (code, state, revision, expires) =>
      (revision === undefined
        ? insert.run(code, state, expires)
        : update.run(state, expires, code, revision)
      ).changes === 1,
  };
  return { ...store, close: () => db.close() };
}
