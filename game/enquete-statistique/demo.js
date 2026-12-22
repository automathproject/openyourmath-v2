// Ce répertoire de démonstration est distinct des ressources publiques du serveur.
import { cpSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const out = join(import.meta.dirname, "demo-dist");
mkdirSync(out, { recursive: true });
// public/kit est un lien vers le socle commun : la démo en reçoit une copie.
cpSync(join(import.meta.dirname, "public"), out, {
  recursive: true,
  dereference: true,
});
// Même disposition que dans le dépôt, pour garder les imports relatifs.
const commun = join(import.meta.dirname, "..", "commun");
const moteur = join(out, "moteur");
cpSync(
  join(import.meta.dirname, "engine"),
  join(moteur, "enquete-statistique", "engine"),
  { recursive: true },
);
cpSync(join(commun, "engine"), join(moteur, "commun", "engine"), {
  recursive: true,
});
writeFileSync(
  join(out, "kit", "access.js"),
  `import {play} from '../moteur/enquete-statistique/engine/game.js'
export const offline=true
export async function call(q){
 const key='enquete.demo'
 const s=q.action==='solo'?null:JSON.parse(localStorage.getItem(key)||'null')
 if(!s&&q.action!=='solo')throw Error('Partie introuvable.')
 const {state,response}=play(s,q)
 localStorage.setItem(key,JSON.stringify(state))
 return response
}`,
);
console.log("Démo générée dans " + out);
