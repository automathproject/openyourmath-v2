// src/lib/server/clientIp.js

/**
 * Adresse IP du client. Caddy transmet l'IP réelle via X-Forwarded-For.
 * @param {import('@sveltejs/kit').RequestEvent} event
 * @returns {string}
 */
export function getClientIp(event) {
  const forwarded = event.request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  try { return event.getClientAddress(); } catch { return 'unknown'; }
}
