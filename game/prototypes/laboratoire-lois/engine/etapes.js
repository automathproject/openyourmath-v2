// Registre des ateliers. Leurs fichiers contiennent les solutions : ils restent sur le serveur.
import attente from "./ateliers/attente.js";
import moyenne from "./ateliers/moyenne.js";

export const ateliers = [attente, moyenne];
export const etapes = ateliers.flatMap((a) => a.etapes);
export const etape = (id) => etapes.find((e) => e.id === id);
export const atelierDe = (id) => ateliers.find((a) => a.etapes.some((e) => e.id === id));
