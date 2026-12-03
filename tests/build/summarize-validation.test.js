// tests/build/summarize-validation.test.js
// Un modèle qui ignore le schéma demandé (« concepts_math » au lieu de
// « concepts »…) ne doit pas produire une métadonnée aux listes vides.

import { describe, it, expect } from 'vitest';

import { summarizeExercise } from '../../src/lib/ia/summarize.js';

const exercise = {
  uuid: 'TEST',
  title: 'Codage affine',
  content: [{ type: 'texte', latex: 'On code une lettre $x$ par $y \\equiv 7x + 5 \\pmod{26}$.' }],
};

const summary = 'L\'exercice étudie un codage affine des lettres modulo 26 et son décodage.';

function chatReturning(obj) {
  return async () => JSON.stringify(obj);
}

describe('summarizeExercise : validation du schéma', () => {
  it('accepte un résumé complet', async () => {
    const result = await summarizeExercise(exercise, {
      chatFn: chatReturning({
        summary,
        concepts: ['congruence'],
        methods: ['algorithme d\'Euclide'],
        objects: ['entier relatif'],
      }),
    });
    expect(result.methods).toEqual(['algorithme d\'Euclide']);
  });

  it('refuse des listes vides et nomme les clés inattendues', async () => {
    await expect(summarizeExercise(exercise, {
      chatFn: chatReturning({
        summary,
        concepts_math: ['théorème de Bézout'],
        concepts_informatiques: ['codage'],
      }),
    })).rejects.toThrow(/"concepts" est vide \(clés inattendues : concepts_math, concepts_informatiques\)/);
  });

  it('refuse une liste de méthodes vide', async () => {
    await expect(summarizeExercise(exercise, {
      chatFn: chatReturning({ summary, concepts: ['congruence'], methods: [], objects: ['entier relatif'] }),
    })).rejects.toThrow(/"methods" est vide/);
  });
});
