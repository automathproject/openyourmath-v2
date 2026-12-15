// src/lib/server/cors.js
// Ouverture en lecture de quelques routes d'API à des sites partenaires
// (MathALÉA). Le site lui-même n'est pas concerné : un fetch GET de même
// origine n'envoie pas d'en-tête Origin, il n'est donc ni marqué ni limité ici.
//
// Les figures et images de /artifacts/* sont des fichiers statiques, servis
// avant les hooks de SvelteKit : leur CORS est posé dans le Caddyfile, qui
// reprend la même liste d'origines.

import { checkRateLimit } from './rateLimiter.js';
import { getClientIp } from './clientIp.js';

export const ORIGINES_PARTENAIRES =['https://coopmaths.fr', 'https://mathalea.fr'];

/**
 * Routes ouvertes et nombre de requêtes autorisées par minute, par IP et par
 * origine partenaire. Un dépassement renvoie 429 avec Retry-After.
 */
const ROUTES = [
  { nom: 'exercise', motif: /^\/api\/exercise\/[^/]+$/, limiteParMinute: 60 },
  { nom: 'chapters', motif: /^\/api\/chapters$/, limiteParMinute: 30 }
];

/**
 * @param {string} pathname
 * @returns {{ nom: string, limiteParMinute: number } | null}
 */
export function routeOuverte(pathname) {
  return ROUTES.find((r) => r.motif.test(pathname)) ?? null;
}

/**
 * @param {Request} request
 * @returns {string | null} l'origine si elle fait partie des partenaires
 */
export function originePartenaire(request) {
  const origin = request.headers.get('origin');
  return origin && ORIGINES_PARTENAIRES.includes(origin) ? origin : null;
}

/**
 * En-têtes CORS à poser sur la réponse d'une route ouverte. `Vary: Origin`
 * est posé dans tous les cas, pour qu'un cache ne serve pas à une origine la
 * réponse préparée pour une autre.
 * @param {string | null} origine origine partenaire, ou null
 * @returns {Record<string, string>}
 */
export function enTetesCors(origine) {
  if (!origine) return { Vary: 'Origin' };
  return {
    Vary: 'Origin',
    'Access-Control-Allow-Origin': origine,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Expose-Headers': 'Retry-After',
    'Access-Control-Max-Age': '86400'
  };
}

/**
 * Étape du hook `handle` pour les routes ouvertes : répond aux requêtes
 * préalables (OPTIONS), limite le débit des appels venus d'une origine
 * partenaire et pose les en-têtes CORS, y compris sur une réponse 429 pour
 * que le partenaire puisse la lire.
 * @param {import('@sveltejs/kit').RequestEvent} event
 * @param {(event: import('@sveltejs/kit').RequestEvent) => Response | Promise<Response>} resolve
 * @returns {Promise<Response>}
 */
export async function gererCors(event, resolve) {
  const route = routeOuverte(event.url.pathname);
  if (!route) return resolve(event);

  const origine = originePartenaire(event.request);
  const enTetes = enTetesCors(origine);

  if (event.request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: enTetes });
  }

  if (origine) {
    const rl = checkRateLimit(`cors-${route.nom}:${origine}:${getClientIp(event)}`, route.limiteParMinute);
    if (!rl.allowed) {
      return new Response(
        JSON.stringify({
          error: 'Trop de requêtes',
          message: `Limite de ${route.limiteParMinute} requêtes par minute atteinte. Réessayez dans ${rl.retryAfter} s.`,
          retryAfter: rl.retryAfter
        }),
        {
          status: 429,
          headers: { ...enTetes, 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfter) }
        }
      );
    }
  }

  const response = await resolve(event);
  for (const [nom, valeur] of Object.entries(enTetes)) {
    if (nom === 'Vary') response.headers.append(nom, valeur);
    else response.headers.set(nom, valeur);
  }
  return response;
}
