// Registre des ateliers. Leurs fichiers contiennent les solutions : ils restent sur le serveur.
import premieres from "./ateliers/premieres.js";
import attente from "./ateliers/attente.js";
import moyenne from "./ateliers/moyenne.js";
import integrale from "./ateliers/integrale.js";
import largage from "./ateliers/largage.js";
import programme from "./ateliers/programme.js";

export const ateliers = [premieres, attente, moyenne, integrale, largage, programme];
export const etapes = ateliers.flatMap((a) => a.etapes);
export const etape = (id) => etapes.find((e) => e.id === id);
export const atelierDe = (id) => ateliers.find((a) => a.etapes.some((e) => e.id === id));
