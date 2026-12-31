// Évaluation rapide (src/lib/maths/compiler.js) et saisie sans champ mathématique.

import { describe, it, expect } from 'vitest';
import { compiler } from '../../src/lib/maths/compiler.js';
import { evaluer } from '../../src/lib/maths/evaluer.js';
import { lire, normaliser } from '../../src/lib/maths/lecture.js';
import { reel } from '../../src/lib/maths/nombres.js';
import { verifier } from '../../src/lib/maths/verifier.js';

describe('compiler', () => {
  it('calcule comme evaluer, y compris hors du domaine', () => {
    const formules = [
      '-\\frac{\\ln(1-x)}{2}', '1-e^{-2x}', '2\\sqrt{y}(x-0{,}5)', '\\frac{x-0{,}5}{\\frac{0{,}5}{\\sqrt y}}', 'x^y-3x^2+1', '-x^2', '\\sqrt[3]{x-1}',
      '\\tan(\\pi(x-\\frac12))', '\\arctan x+\\sin(x)\\cos y', '|x-y|', '\\ln(x-1)', '\\frac{1}{x-x}', '\\cosh x-\\sinh x', '\\log(y)+\\log_2(y)', '1+2+x+y-3', '2x\\cdot y\\cdot3', '0^x', '-(-x)', '+x', 'e\\pi',
    ];
    for (const f of formules) {
      const { en } = compiler(f, ['x', 'y']);
      const arbre = lire(f);
      for (const x of [0.03, 0.5, 0.97, 2])
        for (const y of [1, 4, 30]) {
          const v = evaluer(arbre, { x: reel(x), y: reel(y) });
          if (v) expect(en(x, y), `${f} en ${x}, ${y}`).toBeCloseTo(v.re, 9);
          else expect(en(x, y), `${f} en ${x}, ${y}`).toBeNaN();
        }
    }
  });
  it('dit quelles lettres sont utilisées et refuse les autres', () => {
    const f = compiler('2n', ['M', 'n']);
    expect([f.contient('M'), f.contient('n')]).toEqual([false, true]);
    expect(compiler('m+1', ['M', 'n']).en(2, 0)).toBe(3);
    expect(() => compiler('\\lambda t', ['t'])).toThrow(/lambda/);
    try {
      compiler('\\lambda t', ['t']);
    } catch (err) {
      expect(err.lettre).toBe('lambda');
    }
    expect(() => compiler('1-', ['t'])).toThrow();
  });
  it('reste rapide', () => {
    const debut = performance.now();
    const { en } = compiler('\\frac{x-0{,}5}{\\frac{0{,}5}{\\sqrt y}}', ['x', 'y']);
    for (let k = 0; k < 100_000; k++) en(k / 1e5, 30);
    expect(compiler('y!', ['x', 'y']).en(0, 1e9)).toBeNaN();
    expect(performance.now() - debut).toBeLessThan(500);
  });
});

describe('texte tapé sans champ mathématique', () => {
  it('lit les racines et les exposants entre parenthèses', () => {
    const attendu = { type: 'nombre', valeur: '\\frac{4\\sqrt6}{3}' };
    for (const x of ['4*sqrt(6)/3', '4*racine(6)/3', '4 Racine( 6 )/3', '4*6^(1/2)/3', '4√6/3']) expect(verifier(attendu, x).statut, x).toBe('juste');
    expect(verifier({ type: 'expression', valeur: '1-e^{-2t}', variables: 't' }, '1-e^(-2t)').statut).toBe('juste');
    expect(normaliser('sqrt(1+sqrt(x^(2)))')).toBe('\\sqrt{1+\\sqrt{x^{2}}}');
    expect(verifier({ type: 'nombre', valeur: '2' }, 'sqrt(4').statut).toBe('illisible');
    expect(verifier({ type: 'nombre', valeur: '2' }, 'sqrt()').statut).toBe('illisible');
  });
});
