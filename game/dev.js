// Serveur de développement : reproduit en local le routage de jeu.openyourmath.org
// (Caddyfile racine). Le catalogue est servi depuis catalogue/site, chaque jeu
// tourne dans son propre processus et reçoit les requêtes de son préfixe.
import { createServer, request } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";

// Préfixe → serveur du jeu. Ajouter ici chaque nouveau jeu.
const games = {
  "enquete-statistique": "enquete-statistique/server.js",
  "convoi-probabilites": "convoi-probabilites/server.js",
  // Non terminé : accessible par lien direct, sans fiche au catalogue.
  "laboratoire-lois": "prototypes/laboratoire-lois/server.js",
};
// Anciens préfixes, transmis au jeu qui les redirige vers le nouveau.
const aliases = { enquete: "enquete-statistique" };

const site = join(import.meta.dirname, "catalogue", "site");
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".webp": "image/webp",
  ".txt": "text/plain; charset=utf-8",
};
// Mêmes en-têtes que catalogue/deploy/Caddyfile, pour voir les blocages en local.
const headers = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-cache",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'none'; style-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};

const children = [];
const backends = new Map();
for (const [name, file] of Object.entries(games)) {
  const child = spawn(process.execPath, [join(import.meta.dirname, file)], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: "0" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  children.push(child);
  const url = String((await once(child.stdout, "data"))[0]).trim();
  backends.set(name, new URL(url));
}

function proxy(req, res, target) {
  const upstream = request(
    {
      host: target.hostname,
      port: target.port,
      path: req.url,
      method: req.method,
      headers: req.headers,
    },
    (answer) => {
      res.writeHead(answer.statusCode, answer.headers);
      answer.pipe(res);
    },
  );
  upstream.on("error", () => {
    res.writeHead(502);
    res.end();
  });
  req.pipe(upstream);
}

async function serve(res, path) {
  let file;
  try {
    const relative = normalize(decodeURIComponent(path)).replace(/^[/\\]+/, "");
    if (relative.split(sep).includes("..")) throw Error();
    file = join(site, relative || "index.html");
    const body = await readFile(file);
    const type = types[extname(file)];
    if (!type) throw Error();
    res.writeHead(200, { ...headers, "Content-Type": type });
    res.end(body);
  } catch {
    res.writeHead(404, headers);
    res.end();
  }
}

const server = createServer((req, res) => {
  const path = req.url.split("?")[0];
  const first = path.match(/^\/([a-z0-9-]+)(?:\/|$)/)?.[1],
    name = aliases[first] ?? first;
  if (backends.has(name)) return proxy(req, res, backends.get(name));
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405);
    return res.end();
  }
  serve(res, path);
});
const host = process.env.HOST || "127.0.0.1";
server.listen(Number(process.env.PORT ?? 3000), host, () =>
  console.log("http://" + host + ":" + server.address().port),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    for (const child of children) child.kill(signal);
    server.close(() => process.exit(0));
    server.closeAllConnections();
  });
