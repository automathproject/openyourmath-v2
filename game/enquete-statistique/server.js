import { join } from "node:path";
import { startGameServer } from "../commun/engine/platform/http.js";
import { execute } from "./engine/service.js";

startGameServer({
  root: import.meta.dirname,
  prefix: "/enquete-statistique/",
  legacy: "/enquete", // Conserver les anciens liens et les onglets ouverts.
  database:
    process.env.GAME_DB || join(import.meta.dirname, "var", "sessions.sqlite"),
  host: process.env.HOST || "127.0.0.1",
  port: Number(process.env.PORT ?? 3200),
  execute,
});
