import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync, mkdirSync } from "node:fs";
import { extname, join, dirname } from "node:path";
import { execute } from "./engine/service.js";

const database =
  process.env.GAME_DB || join(import.meta.dirname, "var", "sessions.sqlite");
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
store.clean(Date.now());
setInterval(() => store.clean(Date.now()), 3600000).unref();
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".webp": "image/webp",
  ".txt": "text/plain; charset=utf-8",
};
// Le jeu occupe le préfixe /enquete-statistique/ de jeu.openyourmath.org. Le
// catalogue et les autres jeux du domaine sont servis par leurs propres conteneurs.
const prefix = "/enquete-statistique/";
// Ancien préfixe, jusqu'à la version 2026.12.18-3 : redirection permanente qui
// conserve la méthode, pour les liens connus et les onglets restés ouverts.
const legacy = "/enquete";
const api = prefix + "api";
const assets = new Map();
const dir = join(import.meta.dirname, "public");
for (const name of readdirSync(dir)) {
  const type = types[extname(name)];
  if (type)
    assets.set(prefix + name, { type, file: readFileSync(join(dir, name)) });
}
assets.set(prefix, assets.get(prefix + "index.html"));
// Les ressources sont désignées par des adresses relatives : la page doit être
// ouverte sous /enquete-statistique/, avec la barre finale. La racine ne sert
// qu'en local.
const redirects = new Map([
  [prefix.slice(0, -1), prefix],
  ["/", prefix],
]);
const server = createServer({ requestTimeout: 12000 }, async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  const [path, query] = req.url.split("?");
  if (path === legacy || path.startsWith(legacy + "/")) {
    const rest = path.slice(legacy.length + 1);
    res.writeHead(308, { Location: prefix + rest + (query ? "?" + query : "") });
    return res.end();
  }
  if (req.method === "GET" || req.method === "HEAD") {
    const target = redirects.get(path);
    if (target) {
      res.writeHead(308, { Location: target + (query ? "?" + query : "") });
      return res.end();
    }
    const asset = assets.get(path);
    if (!asset) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": asset.type,
      "Cache-Control": "no-cache",
    });
    return res.end(asset.file);
  }
  if (
    req.method !== "POST" ||
    path !== api ||
    !req.headers["content-type"]?.startsWith("application/json")
  ) {
    res.writeHead(400);
    return res.end();
  }
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  try {
    let body = "";
    req.setEncoding("utf8");
    for await (const part of req) {
      body += part;
      if (body.length > 8192) throw Error("Requête trop longue.");
    }
    const q = JSON.parse(body);
    const result = await execute(store, q);
    res.end(JSON.stringify(result));
  } catch (err) {
    res.statusCode = 400;
    const message =
      err.code || err instanceof TypeError || err instanceof SyntaxError
        ? "Requête invalide ou stockage indisponible."
        : err.message;
    res.end(JSON.stringify({ error: message }));
  }
});
const host = process.env.HOST || "127.0.0.1";
server.listen(Number(process.env.PORT ?? 3200), host, () =>
  console.log("http://" + host + ":" + server.address().port),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => server.close(() => db.close()));
