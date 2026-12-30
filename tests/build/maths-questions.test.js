// Questions interactives : chaque question du prototype est cohérente, rien de
// privé ne sort, et le moteur s'emballe pour un jeu sans dépendance.

import { describe, it, expect } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import katex from 'katex';
import { corrige, juger, questionPublique } from '../../src/lib/maths/question.js';
import { verifier } from '../../src/lib/maths/verifier.js';
import { QUESTIONS, THEMES } from '../../src/lib/server/prototype/questions.js';
import { activity } from '../../game/commun/engine/index.js';
import { construire } from '../../scripts/build-maths-jeu.js';

const champs = QUESTIONS.flatMap((q) => q.etapes.flatMap((e) => e.champs.map((c) => ({ q, c }))));

describe('questions du prototype', () => {
  it('ont un identifiant unique, un thème connu et une source', () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) {
      expect(THEMES, q.id).toContain(q.theme);
      expect(q.source.uuid, q.id).toMatch(/^\w{4}$/);
    }
  });
  it('acceptent leur propre réponse et rejettent leurs pièges', () => {
    for (const { q, c } of champs.filter(({ c }) => c.attendu.type !== 'libre')) {
      const { attendu } = c;
      const reponse = attendu.type === 'famille' ? `${attendu.valeur}+${attendu.base.map((b, k) => `${'AB'[k]}${b}`).join('+')}` : attendu.valeur;
      const { statut } = verifier(attendu, reponse);
      // Seule X^6+1, écrite telle quelle, n'est pas dans la forme demandée.
      expect(statut, `${q.id}.${c.id}`).toBe(attendu.forme === 'factorisee' ? 'forme' : 'juste');
      for (const p of attendu.pieges ?? []) expect(verifier(attendu, p.valeur), `${q.id} ${p.valeur}`).toEqual({ statut: 'faux', message: p.message });
    }
  });
  it('ont des formules que KaTeX compose', () => {
    const textes = QUESTIONS.flatMap((q) => q.etapes.flatMap((e) => [e.enonce, e.solution, ...e.champs.flatMap((c) => [c.avant ?? '', ...(c.attendu.pieges ?? []).map((p) => p.message)])]));
    for (const texte of textes) {
      const morceaux = texte.split('$');
      expect(morceaux.length % 2, texte).toBe(1);
      for (let k = 1; k < morceaux.length; k += 2) expect(() => katex.renderToString(morceaux[k], { throwOnError: true, strict: false }), morceaux[k]).not.toThrow();
    }
  });
  it('ne publient ni réponse, ni corrigé, ni étape suivante', () => {
    const publiques = JSON.stringify(QUESTIONS.map(questionPublique));
    expect(publiques).not.toMatch(/"(?:attendu|pieges|solution|controle|valeur)"/);
    expect(publiques).not.toContain('serrure');
  });
  it('contrôlent un exemple construit par l’élève', () => {
    const q = QUESTIONS.find((x) => x.id === 'exemple-matrices');
    const M = (a, b, c, d) => `\\begin{pmatrix}${a}&${b}\\\\${c}&${d}\\end{pmatrix}`;
    const essai = (A, B) => juger(q, [{ A, B }]);
    expect(essai(M(0, 1, 0, 0), M(1, 0, 0, 0)).statut).toBe('juste');
    expect(essai(M(1, '\\frac12', 2, 1), M(1, '-\\sqrt2', -2, '2\\sqrt2')).statut).toBe('juste');
    expect(essai(M(1, 0, 0, 1), M(1, 0, 0, 1)).message).toMatch(/AB = /);
    expect(essai(M(0, 0, 0, 0), M(1, 0, 0, 1)).message).toMatch(/nulle aussi/);
    expect(essai(M(1, 0, 0, ''), M(1, 0, 0, 0)).statut).toBe('illisible');
  });
  it('n’ouvrent une étape qu’après la précédente', () => {
    const q = QUESTIONS.find((x) => x.id === 'coffre');
    expect(juger(q, [{ cotes: '5;12' }]).suivante.enonce).toMatch(/règle sans fin/);
    expect(juger(q, [{ cotes: '12;5' }, { somme: '\\frac{20}{3}' }, { code: '80' }]).suivante).toBeNull();
    expect(() => juger(q, [{ cotes: '1;2' }, { somme: '1' }])).toThrow(RangeError);
    expect(() => corrige(q, [{ cotes: '1;2' }, {}])).toThrow(RangeError);
    for (const invalide of [undefined, [], [null, null], 'x', Array(9).fill({})]) expect(() => juger(q, invalide)).toThrow(RangeError);
    expect(juger(q, [{ cotes: { toString: 1 } }]).statut).toBe('illisible');
  });
});

describe('raccord avec les jeux', () => {
  it('fournit un module autonome, utilisable comme champ du socle', async () => {
    const dossier = await fs.mkdtemp(path.join(os.tmpdir(), 'maths-jeu-'));
    try {
      expect(await construire(dossier, { saisie: true })).toBeLessThan(900_000);
      expect((await fs.readdir(dossier)).sort()).toEqual(['champ.js', 'compute-engine-license.txt', 'mathlive-license.txt', 'mathlive.min.js', 'maths.min.js']);

      const { saisie } = await import(/* @vite-ignore */ pathToFileURL(path.join(dossier, 'maths.min.js')).href);
      const derivee = activity({
        id: 'derivee',
        fields: { f: saisie({ type: 'expression', variables: 'x', forme: 'developpee' }) },
        generate: ({ a }) => ({ a }),
        visible: ({ a }) => ({ a }),
        layout: ({ a }) => ({ instruction: `Dériver ${a}x³`, labels: { f: 'Dérivée' }, groups: [{ fields: ['f'] }] }),
        solve: ({ a }) => ({ numbers: { f: `${3 * a}x^2` }, choices: {} }),
        assess: () => ({}),
      });
      const essai = (f) => derivee.evaluate({ a: 2 }, undefined, { f }).failed;
      expect(derivee.describe({ a: 2 }).sheet.types).toEqual({ f: 'maths' });
      expect(essai('6x^2')).toEqual([]);
      expect(essai('6x')).toEqual(['f']);
      expect(() => essai('6x^')).toThrow(/manque/);
      expect(() => essai(12)).toThrow();
    } finally {
      await fs.rm(dossier, { recursive: true });
    }
  });
});
