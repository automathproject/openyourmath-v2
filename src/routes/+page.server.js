// src/routes/+page.server.js
// L'accueil annonce le nombre réel d'exercices et montre un chemin dans
// l'arborescence. Ne lit pas l'URL : la recherche (?q=…) ne relance pas ce load.
import { getLandingIntro } from '$lib/server/landingIntro.js';

export async function load() {
  return { intro: await getLandingIntro() };
}
