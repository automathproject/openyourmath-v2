import { createServer } from "node:http";
import { openStore } from "./sqlite.js";
import { readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";

const kit = join(import.meta.dirname, "../../public");

// Chaque processus choisit son répertoire public et sa propre base.
export function startGameServer({
  root,
  prefix,
  legacy,
  execute,
  database,
  port,
  host,
}) {
  const store = openStore(database);
  store.clean(Date.now());
  setInterval(() => store.clean(Date.now()), 3600000).unref();
  const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".ttf": "font/ttf",
    ".woff2": "font/woff2",
    ".webp": "image/webp",
    ".gltf": "model/gltf+json",
    ".glb": "model/gltf-binary",
    ".bin": "application/octet-stream",
    ".txt": "text/plain; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".mp3": "audio/mpeg",
  };
  const api = prefix + "api";
  const assets = new Map();
  const dir = join(root, "public");
  // Seuls les fichiers ordinaires sous public/ sont indexés au démarrage.
  // Aucune résolution de chemin à partir de la requête, aucun lien symbolique.
  function indexAssets(folder, url) {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const file = join(folder, entry.name);
      const path = url + entry.name;
      if (entry.isDirectory()) indexAssets(file, path + "/");
      else if (entry.isFile()) {
        const type = types[extname(entry.name)];
        if (type) assets.set(path, { type, file: readFileSync(file) });
      }
    }
  }
  indexAssets(dir, prefix);
  // Le socle du navigateur est le même pour tous les jeux, sous kit/. Le lien
  // symbolique public/kit ne sert qu’à Node et à l’éditeur : il est ignoré ici.
  indexAssets(kit, prefix + "kit/");
  assets.set(prefix, assets.get(prefix + "index.html"));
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
    if (legacy && (path === legacy || path.startsWith(legacy + "/"))) {
      const rest = path.slice(legacy.length + 1);
      res.writeHead(308, {
        Location: prefix + rest + (query ? "?" + query : ""),
      });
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

  server.listen(port, host, () =>
    console.log("http://" + host + ":" + server.address().port),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, () => server.close(() => store.close()));
}
