import { join } from "node:path";
import { startGameServer, modules } from "../serveur.js";
import { executeSession } from "../kit.js";
import { play } from "./engine/game.js";

startGameServer({
  root: import.meta.dirname,
  prefix: "/algebre/",
  modules,
  database:
    process.env.ALGEBRA_DB ||
    join(import.meta.dirname, "var", "sessions.sqlite"),
  host: "127.0.0.1",
  port: Number(process.env.PORT ?? 3220),
  execute: (store, q) => executeSession(store, q, play),
});
