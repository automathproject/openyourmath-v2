// Moteur de vérification des réponses (src/lib/maths) : ce qu'un élève écrit
// vraiment, ce qui doit être refusé sans pénalité, et ce qui pourrait bloquer
// le serveur.

import { describe, it, expect } from 'vitest';
import { verifier } from '../../src/lib/maths/verifier.js';

const statut = (attendu, saisie) => verifier(attendu, saisie).statut;
const essayer = (attendu, cas) => {
  for (const [saisie, voulu] of cas) expect(statut(attendu, saisie), saisie).toBe(voulu);
};

describe('nombre', () => {
  it('compare les valeurs, quelle que soit leur écriture', () => {
    essayer({ type: 'nombre', valeur: '\\frac{4\\sqrt6}{3}', forme: 'exacte' }, [
      ['\\frac{8}{\\sqrt6}', 'juste'], ['4\\sqrt{6}/3', 'juste'], ['d = \\frac{8}{\\sqrt{6}}', 'juste'],
      ['\\frac{8\\sqrt6}{6}', 'juste'], ['3{,}27', 'forme'], ['3,266', 'forme'], ['3{,}2', 'faux'], ['\\frac{8}{6}', 'faux'],
    ]);
    essayer({ type: 'nombre', valeur: '\\frac12', forme: 'exacte' }, [['0{,}5', 'juste'], ['0.5', 'juste'], ['50\\%', 'juste'], ['0{,}51', 'faux']]);
    essayer({ type: 'nombre', valeur: 'e^{1/e}' }, [['e^{e^{-1}}', 'juste'], ['\\exp(\\frac1e)', 'juste'], ['\\exponentialE^{\\frac{1}{\\exponentialE}}', 'juste'], ['e', 'faux']]);
  });
  it('distingue deux grands entiers voisins', () => {
    essayer({ type: 'nombre', valeur: '2^{50}-1' }, [['2^{50}', 'faux'], ['1125899906842623', 'juste'], ['1 125 899 906 842 623', 'juste']]);
  });
  it('demande une fraction irréductible', () => {
    essayer({ type: 'nombre', valeur: '\\frac{67}{91}', forme: 'irreductible' }, [
      ['\\frac{67}{91}', 'juste'], ['\\frac{335}{455}', 'forme'], ['1-\\frac{24}{91}', 'forme'], ['0{,}736', 'forme'], ['\\frac{24}{91}', 'faux'],
    ]);
    essayer({ type: 'nombre', valeur: '-\\frac34', forme: 'irreductible' }, [['\\frac{-3}{4}', 'juste'], ['-\\frac{3}{4}', 'juste'], ['-\\frac68', 'forme']]);
  });
  it('accepte une valeur approchée à la tolérance près', () => {
    const attendu = { type: 'nombre', valeur: '1-e^{-5/4}', tolerance: 0.001, pieges: [{ valeur: 'e^{-5/4}', message: 'contraire' }] };
    essayer(attendu, [['0{,}713', 'juste'], ['0,7135', 'juste'], ['1-e^{-1,25}', 'juste'], ['0{,}72', 'faux']]);
    expect(verifier(attendu, '0{,}2865')).toEqual({ statut: 'faux', message: 'contraire' });
  });
  it('calcule dans C quand la question le demande', () => {
    essayer({ type: 'nombre', valeur: '2i', complexe: true }, [['(1+i)^2', 'juste'], ['2e^{i\\pi/2}', 'juste'], ['2\\imaginaryI', 'juste'], ['-2i', 'faux']]);
    expect(statut({ type: 'nombre', valeur: '2' }, '2i')).toBe('illisible');
  });
});

describe('expression', () => {
  it('reconnaît les identités', () => {
    const egales = [
      ['\\sin(2x)', '2\\sin x\\cos x'], ['1', '\\cosh^2x-\\sinh^2x'], ['1', '\\cos^2(x)+\\sin^2(x)'], ['\\frac{e^x-e^{-x}}{2}', '\\operatorname{sh}(x)'],
      ['x+1', '\\frac{x^2-1}{x-1}'], ['\\frac{1}{1-x}', '\\frac{-1}{x-1}'], ['e^{x+1}', 'e\\,e^x'], ['\\tan x', '\\frac{\\sin x}{\\cos x}'],
      ['\\left|x\\right|', '\\sqrt{x^2}'], ['(x+1)^2', 'x²+2x+1'], ['x\\ln(x)', 'x ln(x)'], ['3X+1', '3x+1'],
    ];
    for (const [valeur, saisie] of egales) expect(statut({ type: 'expression', valeur, variables: valeur.includes('X') ? 'X' : 'x' }, saisie), saisie).toBe('juste');
  });
  it('refuse les fausses identités', () => {
    const differentes = [
      ['\\sqrt{x^2}', 'x'], ['x', 'x+10^{-9}'], ['x^2', '2x'], ['\\ln|x|', '\\ln(x)'], ['(x+1)^2', 'x^2+1'], ['\\sin(2x)', '2\\sin(x)'],
      ['(2^{50}-1)x', '2^{50}x'],
    ];
    for (const [valeur, saisie] of differentes) expect(statut({ type: 'expression', valeur, variables: 'x' }, saisie), saisie).toBe('faux');
  });
  it('traite les variables entières', () => {
    essayer({ type: 'expression', valeur: 'n2^{n-1}', variables: { n: { entier: true } } }, [
      ['\\frac{n2^n}{2}', 'juste'], ['n\\cdot2^{n-1}', 'juste'], ['2^{n-1}n(-1)^{2n}', 'juste'], ['n2^n', 'faux'], ['(2n)^{n-1}', 'faux'],
    ]);
    essayer({ type: 'expression', valeur: '2^ne^{x\\sqrt3}\\sin(x+n\\frac{\\pi}{6})', variables: { x: [-2, 2], n: { entier: true } } }, [
      ['2^n\\exp(\\sqrt3x)\\sin\\left(\\frac{6x+n\\pi}{6}\\right)', 'juste'], ['2^ne^{x\\sqrt3}\\sin(x+n\\frac{\\pi}{3})', 'faux'],
    ]);
  });
  it('contrôle la forme demandée', () => {
    const X6 = { type: 'expression', valeur: 'X^6+1', variables: 'X', forme: 'factorisee' };
    essayer(X6, [
      ['(X^2+1)(X^2+\\sqrt3X+1)(X^2-\\sqrt3X+1)', 'juste'], ['-(X^2+1)(X^2+X\\sqrt3+1)(-X^2+X\\sqrt3-1)', 'juste'],
      ['(X^2+1)(X^4-X^2+1)', 'forme'], ['X^6+1', 'forme'], ['(X^2+1)^3', 'faux'],
    ]);
    essayer({ type: 'expression', valeur: '2x^2-2', variables: 'x', forme: 'factorisee' }, [['2(x-1)(x+1)', 'juste'], ['2(x^2-1)', 'forme'], ['(2x-2)(x+1)', 'juste']]);
    essayer({ type: 'expression', valeur: '(x+1)^2', variables: 'x', forme: 'developpee' }, [['x^2+2x+1', 'juste'], ['(x+1)^2', 'forme'], ['x(x+2)+1', 'forme']]);
  });
  it('compare une primitive à une constante près', () => {
    const attendu = { type: 'primitive', valeur: '\\frac{1}{\\sqrt5}\\ln\\left|\\frac{\\sqrt5-2x-1}{\\sqrt5+2x+1}\\right|', variables: { x: [1, 4] } };
    essayer(attendu, [
      ['F(x)=\\frac{1}{\\sqrt5}\\ln\\left|\\frac{2x+1-\\sqrt5}{2x+1+\\sqrt5}\\right|+C', 'juste'],
      ['\\frac{\\sqrt5}{5}(\\ln|x+\\frac{1-\\sqrt5}{2}|-\\ln|x+\\frac{1+\\sqrt5}{2}|)+7', 'juste'],
      ['\\ln|x^2+x-1|', 'faux'], ['Cx', 'faux'],
    ]);
  });
});

describe('équation, vecteur, matrice', () => {
  it('compare une équation à un facteur près', () => {
    essayer({ type: 'equation', valeur: '3x+3y+z-7=0', variables: ['x', 'y', 'z'] }, [
      ['z=7-3x-3y', 'juste'], ['-6x-6y-2z=-14', 'juste'], ['x+y+\\frac z3=\\frac73', 'juste'],
      ['3x+3y+z=0', 'faux'], ['0=0', 'faux'], ['3x+3y+z-7', 'illisible'],
    ]);
  });
  it('compare des coordonnées', () => {
    essayer({ type: 'vecteur', valeur: '(-9;14;7)' }, [
      ['(-9;14;7)', 'juste'], ['\\left(-9\\,;\\,14\\,;\\,7\\right)', 'juste'], ['M(-9;14;7)', 'juste'], ['\\begin{pmatrix}-9\\\\14\\\\7\\end{pmatrix}', 'juste'],
      ['(14;-9;7)', 'faux'], ['(-9;14)', 'illisible'], ['(-9,14,7)', 'illisible'], ['7', 'illisible'],
    ]);
    essayer({ type: 'vecteur', valeur: '(1;-2;0)', direction: true }, [['(-3;6;0)', 'juste'], ['(0;0;0)', 'faux'], ['(1;2;0)', 'faux']]);
  });
  it('compare des matrices', () => {
    const B = '\\begin{pmatrix}7&3&-2\\\\2&1&2\\end{pmatrix}';
    essayer({ type: 'matrice', valeur: B }, [
      [`B=${B}`, 'juste'], ['\\frac17\\begin{pmatrix}49&21&-14\\\\14&7&14\\end{pmatrix}', 'illisible'],
      ['\\begin{pmatrix}7&3&2\\\\2&1&2\\end{pmatrix}', 'faux'], ['\\begin{pmatrix}7&3\\\\2&1\\end{pmatrix}', 'illisible'],
    ]);
  });
});

describe('ensembles', () => {
  it('lit la notation française des intervalles', () => {
    const attendu = { type: 'ensemble', valeur: ']-1;-\\frac12[\\cup]2;+\\infty[' };
    essayer(attendu, [
      ['\\left]-1;-\\frac{1}{2}\\right[\\cup\\left]2;+\\infty\\right[', 'juste'], [']2;+\\infty[\\cup]-1;-0{,}5[', 'juste'],
      ['S=]-1;-\\frac12[\\cup]2;\\infty[', 'juste'], ['(\\R', 'illisible'], ['x>2', 'illisible'], [']-1;-\\frac12[', 'faux'],
      [']-1;-\\frac12[\\cup]2;+\\infty]', 'illisible'], [']2;-1[', 'illisible'], ['(2;5)', 'illisible'],
    ]);
    expect(verifier(attendu, '[-1;-\\frac12]\\cup]2;+\\infty[').message).toMatch(/bornes sont bonnes/);
  });
  it('comprend les écritures équivalentes', () => {
    essayer({ type: 'ensemble', valeur: '\\R\\setminus\\{0\\}' }, [
      ['\\R^*', 'juste'], ['\\mathbb{R}^{*}', 'juste'], [']-\\infty;0[\\cup]0;+\\infty[', 'juste'], ['\\R_+^*\\cup\\R_-^*', 'juste'], ['\\R', 'faux'], ['\\R_+', 'faux'],
    ]);
    essayer({ type: 'ensemble', valeur: '\\{2\\}' }, [['[2;2]', 'juste'], ['\\{\\sqrt4\\}', 'juste'], ['\\emptyset', 'faux']]);
    essayer({ type: 'ensemble', valeur: '[0;1]' }, [['[0,1]', 'juste'], ['[0;\\frac12]\\cup[\\frac12;1]', 'juste'], ['[0;\\frac12[\\cup]\\frac12;1]', 'faux']]);
  });
  it('compare des listes sans ordre', () => {
    const attendu = { type: 'liste', valeur: '\\{5-2i;6-3i\\}', complexe: true };
    essayer(attendu, [['\\left\\{6-3i;5-2i\\right\\}', 'juste'], ['5-2i;6-3i', 'juste'], ['z_1=5-2i;z_2=6-3i', 'juste'], ['\\{5-2i,6-3i\\}', 'illisible'], ['\\{5+2i;6-3i\\}', 'faux'], ['[5-2i;6-3i]', 'illisible']]);
    expect(verifier(attendu, '\\{5-2i\\}').message).toMatch(/manque/);
    expect(verifier(attendu, '\\{5-2i;6-3i').message).toMatch(/accolade/);
    essayer({ type: 'liste', valeur: '\\{1;2;4;5;7\\}' }, [['\\{7;5;4;2;1\\}', 'juste'], ['\\{1,2,4,5,7\\}', 'illisible'], ['\\{1;2;3;4;5;7\\}', 'faux']]);
  });
});

describe('famille de solutions', () => {
  const attendu = {
    type: 'famille', valeur: '-\\frac{x}{8}e^{-x/2}\\cos x', base: ['e^{-x/2}\\cos x', 'e^{-x/2}\\sin x'], variables: { x: [-3, 3] },
  };
  it('laisse choisir les constantes et la base', () => {
    essayer(attendu, [
      ['K_1\\cos(x)e^{-x/2}+K_2\\sin(x)e^{-x/2}-\\frac18xe^{-x/2}\\cos(x)', 'juste'],
      ['y(x)=e^{-\\frac x2}(A(\\cos(x)+\\sin(x))+B\\sin(x)-\\frac{x\\cos(x)}{8}+3\\cos(x))', 'juste'],
      ['e^{-x/2}(A\\cos(x)+B\\sin(x))', 'faux'], ['e^{-x/2}(A\\cos(x)+B\\cos(x)-\\frac{x\\cos(x)}{8})', 'faux'],
      ['e^{-x/2}(A\\cos(x)-\\frac{x\\cos(x)}{8})', 'faux'], ['e^{-x/2}(A\\cos(x+B)-\\frac{x\\cos(x)}{8})', 'forme'],
    ]);
    essayer({ type: 'famille', valeur: '0', base: ['(x+1)^2', 'x'], variables: { x: [-3, 3] } }, [['C(x+1)^2+Dx', 'juste'], ['C_1(1+x)^2+C_2(x)', 'juste'], ['(C(x+1))^2+Dx', 'forme']]);
  });
});

describe('saisies refusées sans pénalité', () => {
  it('explique ce qui manque', () => {
    const attendu = { type: 'expression', valeur: 'x', variables: 'x' };
    const cas = {
      '': /Saisissez/, ' \\, ': /Saisissez/, '\\frac{1}{}': /manque/, '\\frac{\\placeholder{}}{2}': /cases vides/, '2+': /./, '3 4x': /signe entre deux nombres/,
      'x+y': /« y »/, '1/2x': /deux façons/, '\\ln x\\sin x': /parenthèses/, '\\int_0^1xdx': /intégrale/, 'x\\pm1': /±/, '\\text{oui}': /./, '\\ln': /argument/, 'x^50': /exposant/, '\\ln(x': /parenthèse fermante/, 'x)': /de trop/, '\\,^{x}': /manque/, '\\sin()': /manque/, '[x+1]^2': /parenthèses/,
      '\\infty': /infini/, '(1;2)': /seule valeur/, 'constructor': /./, '__proto__': /./, '\\sqrt{': /./, ')': /./, 'f(x)': /« f »/,
    };
    for (const [saisie, message] of Object.entries(cas)) {
      const r = verifier(attendu, saisie);
      expect(r.statut, saisie).toBe('illisible');
      expect(r.message, saisie).toMatch(message);
    }
  });
  it('signale à l’auteur une description fausse', () => {
    expect(() => verifier({ type: 'nombre', valeur: '\\frac{1}{' }, '1')).toThrow(/attendue illisible/);
    expect(() => verifier({ type: 'expression', valeur: '\\ln(x)', variables: { x: [-3, -1] } }, 'x')).toThrow(/domaine/);
    expect(() => verifier({ type: 'inconnu' }, '1')).toThrow(/inconnu/);
  });
  it('répond vite à une saisie hostile', () => {
    const cas = [
      '9^{9^{9^{9}}}', '|'.repeat(300), '\\left|'.repeat(24), '('.repeat(290), '9'.repeat(300), '9^{'.repeat(60) + '9' + '}'.repeat(60),
      '170!^{170!}', '(170!)^{60}(170!)^{60}', '\\sum_{k=1}^{10^9}\\frac1k', '-'.repeat(300), "x'".repeat(100), '\\left|x\\right|'.repeat(4),
      '\\sin('.repeat(20), '\\sqrt[3]{\\exp('.repeat(15), '\\frac{\\exp(\\sqrt[3]{'.repeat(8), '\\{'.repeat(100), '\\R\\setminus'.repeat(20), '[0;1]\\cup'.repeat(20) + '[0;1]', '1000^{1000}'.repeat(20), '\\binom{1000}{500}'.repeat(15),
    ];
    for (const saisie of cas) {
      for (const attendu of [{ type: 'expression', valeur: 'x', variables: 'x' }, { type: 'ensemble', valeur: '[0;1]' }, { type: 'liste', valeur: '\\{1\\}', complexe: true }]) {
        const debut = performance.now();
        verifier(attendu, saisie);
        expect(performance.now() - debut, saisie.slice(0, 40)).toBeLessThan(250);
      }
    }
  });
});
