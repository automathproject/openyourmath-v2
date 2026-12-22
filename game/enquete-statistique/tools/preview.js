// Outil de développement en boucle locale. Il donne accès aux corrigés.
import { createServer } from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../..");
const jeu = "enquete-statistique/";
const files = new Map();
function add(path, type = "text/javascript") {
  files.set("/" + path, { type, body: readFileSync(join(root, path)) });
}
for (const folder of [
  jeu + "engine/activities",
  jeu + "engine/maths/statistique",
  "commun/engine/activities",
  "commun/engine/maths",
  "commun/engine/random",
])
  for (const name of readdirSync(join(root, folder)))
    if (name.endsWith(".js")) add(folder + "/" + name);
for (const path of [
  "commun/engine/answers.js",
  "commun/engine/random.js",
  "commun/public/forms.js",
  jeu + "public/hints.js",
  jeu + "tools/preview-client.js",
])
  add(path);
add(jeu + "exercices/references.json", "application/json");
add(jeu + "tools/preview.html", "text/html");
const server = createServer((req, res) => {
  const file = files.get(req.url === "/" ? "/" + jeu + "tools/preview.html" : req.url);
  if (!file) return res.writeHead(404).end();
  res.writeHead(200, {
    "Content-Type": file.type + "; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(file.body);
});
server.listen(Number(process.env.PORT ?? 3210), "127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port),
);
