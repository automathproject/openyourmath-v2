// src/lib/utils/levelOrder.js
// Ordre d'affichage des niveaux : lycée (Seconde → Terminale), licence (L1 → L3),
// master (M1, M2), puis toute autre valeur.

const SECONDARY_LEVELS = ['SECONDE', 'PREMIERE', 'TERMINALE'];

/** @param {string | null | undefined} value */
export function getLevelOrder(value) {
  if (!value) return 1000;
  const label = String(value).trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase();
  const secondary = SECONDARY_LEVELS.indexOf(label);
  if (secondary !== -1) return secondary - SECONDARY_LEVELS.length;
  if (label.startsWith('L')) return parseInt(label.slice(1), 10) || 0;
  if (label.startsWith('M')) return 100 + (parseInt(label.slice(1), 10) || 0);
  return 1000;
}
