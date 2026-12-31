import { join } from "node:path";
import { startGameServer } from "../../commun/engine/server.js";
import { executeSession } from "../../commun/engine/index.js";
import { play } from "./engine/game.js";

// Le préfixe est l’adresse publique du jeu : le changer casserait les liens et les parties.
startGameServer({
  root: import.meta.dirname,
  prefix: "/laboratoire-lois/",
  database: process.env.LABO_DB || join(import.meta.dirname, "var", "sessions.sqlite"),
  host: process.env.HOST || "127.0.0.1",
  port: Number(process.env.PORT ?? 3240),
  execute: (store, q) => executeSession(store, q, play),
});
