// Les seuls modules du navigateur prêtés aux prototypes sont listés ici.
import { join } from "node:path";
export { openStore } from "../enquete-statistique/engine/platform/sqlite.js";
export { startGameServer } from "../enquete-statistique/engine/platform/http.js";

const client = join(import.meta.dirname, "../enquete-statistique/public");
export const modules = Object.fromEntries(
  [
    "access.js",
    "forms.js",
    "platform/progress.js",
    "platform/library.js",
    "controllers/live.js",
  ].map((name) => [name, join(client, name)]),
);
