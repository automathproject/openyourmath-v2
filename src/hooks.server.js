// src/hooks.server.js
// Vite charge les variables de .env dans son propre système ($env/static/private)
// mais ne les injecte pas dans process.env pour le code SSR. Les modules $lib/ia/*
// et $lib/db/* lisent process.env (pour fonctionner aussi en scripts Node standalone) —
// on fait le pont ici, une seule fois au démarrage du serveur.
import { env } from '$env/dynamic/private';
import { verifier } from '$lib/server/signalement/session.js';
import { COOKIE_SESSION } from '$lib/server/signalement/cookies.js';
import { gererCors } from '$lib/server/cors.js';

const BRIDGE = {
  ALBERT_API_KEY: env.ALBERT_API_KEY,
  ALBERT_BASE_URL: env.ALBERT_BASE_URL,
  OLLAMA_BASE_URL: env.OLLAMA_BASE_URL,
  OLLAMA_CHAT_MODEL: env.OLLAMA_CHAT_MODEL,
  OLLAMA_EMBED_MODEL: env.OLLAMA_EMBED_MODEL
};
for (const [key, value] of Object.entries(BRIDGE)) {
  if (value && !process.env[key]) process.env[key] = value;
}

/** @type {import('@sveltejs/kit').Handle} */
export const handle = ({ event, resolve }) => {
  // Identité vérifiée (forge ou GitHub) de la personne qui signale des erreurs.
  event.locals.auteur = verifier(event.cookies.get(COOKIE_SESSION), env.SIGNALEMENT_SESSION_SECRET);
  // Lecture ouverte à MathALÉA sur /api/exercise et /api/chapters.
  return gererCors(event, resolve);
};
