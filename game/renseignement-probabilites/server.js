import { join } from "node:path";
import { startGameServer } from "../commun/engine/server.js";
import { executeSession } from "../commun/engine/index.js";
import { play } from "./engine/game.js";

// Prototype local : le préfixe suit le nom provisoire du dossier (D11).
startGameServer({
  root: import.meta.dirname,
  prefix: "/renseignement-probabilites/",
  database:
    process.env.PROBA_DB || join(import.meta.dirname, "var", "sessions.sqlite"),
  host: process.env.HOST || "127.0.0.1",
  port: Number(process.env.PORT ?? 3230),
  execute: (store, q) => executeSession(store, q, play),
});
