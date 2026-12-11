// src/lib/server/landingIntro.js
// Chiffres de l'accueil : le nombre d'exercices et un chemin tiré au sort dans
// l'arborescence (niveau → module → chapitre), avec le compte de chaque étape.
// La base ne change qu'au déploiement : on garde le résultat quelques minutes
// pour ne pas reconstruire l'arborescence à chaque visite.
import { getChapterStructure, getExerciseCount } from '$lib/db/queries.js';

const TTL_MS = 10 * 60 * 1000;
/** Niveaux d'où partir : ceux qui parlent au plus grand nombre de visiteurs. */
const NIVEAUX = new Set(['Terminale', 'L1', 'L2', 'L3']);
/** Un chapitre trop petit ferait un exemple peu parlant. */
const MIN_CHAPITRE = 20;

let cache = null;

async function lireDonnees() {
  if (cache && Date.now() - cache.at < TTL_MS) return cache;
  const [total, structure] = await Promise.all([getExerciseCount('', {}), getChapterStructure()]);
  const chemins = [];
  for (const niveau of structure) {
    if (!NIVEAUX.has(niveau.name)) continue;
    for (const module of niveau.modules) {
      for (const chapitre of module.chapters) {
        if (chapitre.exerciseCount >= MIN_CHAPITRE) chemins.push({ niveau, module, chapitre });
      }
    }
  }
  cache = { at: Date.now(), total, chemins };
  return cache;
}

function browseHref(selection) {
  const params = new URLSearchParams();
  for (const key of ['level', 'module', 'chapter']) {
    if (selection[key]) params.set(key, selection[key]);
  }
  return `/browse?${params.toString()}`;
}

/**
 * @param {() => number} [random] tirage, remplaçable dans les tests
 * @returns {Promise<{ total: number, path: Array<{ label: string, count: number, href: string }> } | null>}
 */
export async function getLandingIntro(random = Math.random) {
  try {
    const { total, chemins } = await lireDonnees();
    if (!total) return null;
    const tire = chemins.length ? chemins[Math.floor(random() * chemins.length)] : null;
    const path = tire
      ? [
          { label: tire.niveau.name, count: tire.niveau.exerciseCount, href: browseHref({ level: tire.niveau.name }) },
          {
            label: tire.module.name,
            count: tire.module.exerciseCount,
            href: browseHref({ level: tire.niveau.name, module: tire.module.name })
          },
          {
            label: tire.chapitre.name,
            count: tire.chapitre.exerciseCount,
            href: browseHref({ level: tire.niveau.name, module: tire.module.name, chapter: tire.chapitre.name })
          }
        ]
      : [];
    return { total, path };
  } catch (error) {
    console.error('Landing intro failed:', error);
    return null;
  }
}
