// tests/build/cors.test.js
// Lecture ouverte aux partenaires (src/lib/server/cors.js) : en-têtes CORS
// sur /api/exercise et /api/chapters, limite de débit des seuls appels
// partenaires, site lui-même inchangé.

import { describe, expect, it } from 'vitest';
import { gererCors, routeOuverte } from '../../src/lib/server/cors.js';

let ipSuivante = 0;

/** Événement minimal : chaque appel prend une IP neuve, sauf si `ip` est donnée. */
function evenement(chemin, { origin, method = 'GET', ip } = {}) {
  const headers = new Headers({ 'x-forwarded-for': ip ?? `10.0.0.${++ipSuivante}` });
  if (origin) headers.set('origin', origin);
  const url = new URL(`https://openyourmath.org${chemin}`);
  return { url, request: new Request(url, { method, headers }), getClientAddress: () => '127.0.0.1' };
}

const resolve = () => new Response('{}', { headers: { 'Content-Type': 'application/json' } });

describe('routes ouvertes', () => {
  it('ouvre /api/exercise/{uuid} et /api/chapters, rien d’autre', () => {
    expect(routeOuverte('/api/exercise/tPb8')?.nom).toBe('exercise');
    expect(routeOuverte('/api/chapters')?.nom).toBe('chapters');
    expect(routeOuverte('/api/search')).toBeNull();
    expect(routeOuverte('/api/exercises/random')).toBeNull();
    expect(routeOuverte('/api/exercise/tPb8/autre')).toBeNull();
  });
});

describe('en-têtes CORS', () => {
  it('autorise une origine partenaire', async () => {
    const r = await gererCors(evenement('/api/exercise/tPb8', { origin: 'https://mathalea.fr' }), resolve);
    expect(r.headers.get('access-control-allow-origin')).toBe('https://mathalea.fr');
    expect(r.headers.get('access-control-expose-headers')).toBe('Retry-After');
    expect(r.headers.get('vary')).toBe('Origin');
  });

  it('n’autorise pas une autre origine, mais pose Vary', async () => {
    const r = await gererCors(evenement('/api/chapters', { origin: 'https://exemple.org' }), resolve);
    expect(r.headers.get('access-control-allow-origin')).toBeNull();
    expect(r.headers.get('vary')).toBe('Origin');
  });

  it('laisse /api/search tel quel', async () => {
    const r = await gererCors(evenement('/api/search?q=x', { origin: 'https://mathalea.fr' }), resolve);
    expect(r.headers.get('access-control-allow-origin')).toBeNull();
    expect(r.headers.get('vary')).toBeNull();
  });

  it('répond aux requêtes préalables sans appeler la route', async () => {
    let appelee = false;
    const r = await gererCors(
      evenement('/api/exercise/tPb8', { origin: 'https://coopmaths.fr', method: 'OPTIONS' }),
      () => { appelee = true; return resolve(); }
    );
    expect(r.status).toBe(204);
    expect(r.headers.get('access-control-allow-methods')).toBe('GET, OPTIONS');
    expect(appelee).toBe(false);
  });
});

describe('limite de débit', () => {
  it('coupe au-delà de 30 requêtes par minute sur /api/chapters, avec CORS sur le 429', async () => {
    const ip = '192.0.2.1';
    for (let i = 0; i < 30; i++) {
      const r = await gererCors(evenement('/api/chapters', { origin: 'https://mathalea.fr', ip }), resolve);
      expect(r.status).toBe(200);
    }
    const r = await gererCors(evenement('/api/chapters', { origin: 'https://mathalea.fr', ip }), resolve);
    expect(r.status).toBe(429);
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(r.headers.get('access-control-allow-origin')).toBe('https://mathalea.fr');
  });

  it('compte chaque route et chaque origine à part', async () => {
    const ip = '192.0.2.2';
    for (let i = 0; i < 30; i++) {
      await gererCors(evenement('/api/chapters', { origin: 'https://mathalea.fr', ip }), resolve);
    }
    const autreRoute = await gererCors(evenement('/api/exercise/tPb8', { origin: 'https://mathalea.fr', ip }), resolve);
    const autreOrigine = await gererCors(evenement('/api/chapters', { origin: 'https://coopmaths.fr', ip }), resolve);
    expect(autreRoute.status).toBe(200);
    expect(autreOrigine.status).toBe(200);
  });

  it('ne limite pas le site lui-même (pas d’en-tête Origin)', async () => {
    const ip = '192.0.2.3';
    for (let i = 0; i < 100; i++) {
      const r = await gererCors(evenement('/api/chapters', { ip }), resolve);
      expect(r.status).toBe(200);
    }
  });
});
