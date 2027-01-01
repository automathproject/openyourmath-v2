// Registre des ateliers. Leurs fichiers contiennent les solutions : ils restent sur le serveur.
import premieres from "./ateliers/premieres.js";
import attente from "./ateliers/attente.js";
import moyenne from "./ateliers/moyenne.js";
import integrale from "./ateliers/integrale.js";
import tirages from "./ateliers/tirages.js";
import largage from "./ateliers/largage.js";
import programme from "./ateliers/programme.js";
import { defis } from "./defis.js";

// Le défi vient en dernier : il s’ouvre une fois les autres étapes finies.
export const ateliers = [premieres, attente, moyenne, integrale, tirages, largage, programme].map((a) => ({ ...a, etapes: [...a.etapes, defis[a.id]] }));
export const etapes = ateliers.flatMap((a) => a.etapes);
export const etape = (id) => etapes.find((e) => e.id === id);
export const atelierDe = (id) => ateliers.find((a) => a.etapes.some((e) => e.id === id));
