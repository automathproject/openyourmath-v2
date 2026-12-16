// Ce répertoire de démonstration est distinct des ressources publiques du serveur.
import { cpSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const out = join(import.meta.dirname, "demo-dist");
mkdirSync(out, { recursive: true });
cpSync(join(import.meta.dirname, "public"), out, { recursive: true });
cpSync(join(import.meta.dirname, "engine"), join(out, "engine"), {
  recursive: true,
});
writeFileSync(
  join(out, "access.js"),
  `import {play} from './engine/game.js'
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
