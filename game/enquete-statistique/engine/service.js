import { executeSession } from "./platform/service.js";
import { play } from "./game.js";

export const execute = (store, query) => executeSession(store, query, play);
