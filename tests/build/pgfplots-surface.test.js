// Surfaces pgfplots décrites pour la figure 3D de la version web
// (scripts/utils/pgfplots-surface.js) : expressions pgfmath, lecture de l'axe,
// et refus de tout ce qui n'est pas reconnu (la figure reste alors en SVG).

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { compileExpression, surfaceFromTikz } from '../../scripts/utils/pgfplots-surface.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
const evaluate = (source, x = 0, y = 0, options) => compileExpression(source, options).fn(x, y);
const tikz = (body, axisOptions = '') => `\\begin{tikzpicture}\n\\begin{axis}[${axisOptions}]\n${body}\n\\end{axis}\n\\end{tikzpicture}`;

describe('expressions pgfmath', () => {
  it('respecte les priorités de pgfmath', () => {
    expect(evaluate('x^3 - 3*x^2*y + y^3', 2, 1)).toBe(8 - 12 + 1);
    expect(evaluate('-x^2', 3)).toBe(-9);
    expect(evaluate('2^-1')).toBe(0.5);
    expect(evaluate('2^3^2')).toBe(512);
    expect(evaluate('(x^2 + y^2)*exp(-x)', 0, 2)).toBe(4);
    expect(evaluate('x*y + 1/x + 1/y', 1, 2)).toBe(3.5);
    expect(evaluate('\\x + \\y', 1, 2)).toBe(3);
  });

  it('calcule la trigonométrie en degrés, comme pgfmath', () => {
    expect(evaluate('sin(90)')).toBeCloseTo(1);
    expect(evaluate('cos(deg(pi))')).toBeCloseTo(-1);
    expect(evaluate('sin(pi/2)', 0, 0, { degrees: false })).toBeCloseTo(1);
  });

  it('refuse ce qu’il ne connaît pas', () => {
    expect(() => compileExpression('2x')).toThrow();
    expect(() => compileExpression('foo(x)')).toThrow(/inconnu/);
    expect(() => compileExpression('x +')).toThrow();
    expect(() => compileExpression('x; y')).toThrow();
  });

  it('dit quelles variables sont employées', () => {
    expect([...compileExpression('y*2 + 1').used]).toEqual(['y']);
  });
});

describe('surfaceFromTikz', () => {
  it('décrit une surface : bornes, vue, noms des axes et valeurs', () => {
    const { spec, reason } = surfaceFromTikz(tikz('\\addplot3[surf] {x^2 - y};',
      'view={30}{20}, domain=-1:1, y domain=0:2, samples=3, xlabel=$x$, zlabel={$f(x,y)$}, zmin=-3, zmax=3, colormap/cool'));
    expect(reason).toBeUndefined();
    expect(spec).toMatchObject({ version: 1, x: [-1, 1], y: [0, 2], z: [-3, 3], view: [30, 20] });
    expect(spec.labels[0]).toContain('katex');
    expect(spec.labels[1]).toBe('');
    expect(spec.plots).toEqual([{ kind: 'surface', x: [-1, 1], y: [0, 2], z: [[1, 0, 1], [0, -1, 0], [-1, -2, -1]] }]);
  });

  it('prend les options du tracé avant celles de l’axe, et note les valeurs non définies', () => {
    const { spec } = surfaceFromTikz(tikz('\\addplot3[surf, domain=0:1] {1/x};', 'domain=-2:2, domain y=-1:1, samples=2'));
    expect(spec.plots[0].x).toEqual([0, 1]);
    expect(spec.plots[0].y).toEqual([-1, 1]);
    expect(spec.plots[0].z[0]).toEqual([null, 1]);
  });

  it('lit une courbe paramétrée d’une seule variable', () => {
    const { spec } = surfaceFromTikz(tikz('\\addplot3[surf] {y^2/x};\n\\addplot3[thick, samples=4] (0,y,y);', 'domain=-2:2, zmin=-4, zmax=4'));
    expect(spec.plots[1].kind).toBe('curve');
    expect(spec.plots[1].pts[0]).toEqual([0, -2, -2]);
    expect(spec.plots[1].pts.at(-1)).toEqual([0, 2, 2]);
  });

  it('arrondit les bornes en z quand l’axe ne les donne pas', () => {
    const { spec } = surfaceFromTikz(tikz('\\addplot3[surf] {x*y};', 'domain=-1.3:1.3, samples=5'));
    expect(spec.z[0]).toBeLessThanOrEqual(-1.69);
    expect(spec.z[1]).toBeGreaterThanOrEqual(1.69);
  });

  it.each([
    ['un tracé 2D', tikz('\\addplot {x^2};'), /commande non prise en charge/],
    ['un nœud dans l’axe', tikz('\\addplot3[surf] {x};\n\\node at (0,0,0) {A};'), /commande non prise en charge/],
    ['une surface sans surf', tikz('\\addplot3 {x*y};'), /sans « surf »/],
    ['une option inconnue', tikz('\\addplot3[surf] {x};', 'axis equal'), /option d'axe non prise en charge/],
    ['des coordonnées', tikz('\\addplot3 coordinates {(0,0,0)};'), /coordonnées/],
    ['une surface paramétrée', tikz('\\addplot3[surf] (x, y, x*y);'), /paramétrée/],
    ['une figure hors axe', '\\begin{tikzpicture}\\draw (0,0) -- (1,1);\\end{tikzpicture}', /axe pgfplots/],
    ['un axe suivi d’un dessin', '\\begin{tikzpicture}\\begin{axis}\\addplot3[surf] {x};\\end{axis}\\draw (0,0) -- (1,1);\\end{tikzpicture}', /axe pgfplots/],
  ])('laisse en SVG %s', (_, latex, reason) => {
    const result = surfaceFromTikz(latex);
    expect(result.spec).toBeUndefined();
    expect(result.reason).toMatch(reason);
  });

  it('convertit les surfaces du corpus', () => {
    const tikzOf = (uuid) => [...fs.readFileSync(path.join(ROOT, 'content/exercises/amscc', `${uuid}.tex`), 'utf8')
      .matchAll(/\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g)].map((m) => m[0]).filter((t) => t.includes('\\addplot3'));
    for (const uuid of ['qGRj', 'o5At', 'nSSt', 'ebva', 'kzF4']) {
      const figures = tikzOf(uuid);
      expect(figures.length, uuid).toBeGreaterThan(0);
      for (const figure of figures) expect(surfaceFromTikz(figure).reason, uuid).toBeUndefined();
    }
    const { spec } = surfaceFromTikz(tikzOf('qGRj')[0]);
    expect(spec).toMatchObject({ x: [-3, 3], y: [-3, 3], z: [-20, 20], view: [30, 30] });
    expect(spec.plots[0].z).toHaveLength(40);
  });
});
