// tests/build/latex-export-unicode.test.js
// Caractères Unicode du texte dans l'export LaTeX (src/lib/latex/export.js).
//
// Le PDF du site est compilé par lualatex. Avec l'encodage T1, « et » y
// sortaient en ń et ż, et œ, — ou … disparaissaient sans erreur. La compilation
// réelle n'est vérifiée que si TeX Live et pdftotext sont installés.

import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateLatexDocument } from '../../src/lib/latex/export.js';

const exercise = {
  uuid: 'aaaa',
  title: 'Le « cœur » du sujet',
  sectionPath: ['Section « une »'],
  content: [
    {
      type: 'question',
      latex: 'Le sergent : « Toujours $18\\,000$. » Un «mot» collé, \\og une macro \\fg{}, $x=\\text{« vrai »}$. % note « cachée »',
    },
    { type: 'code', latex: 'print("« bonjour »")' },
    { type: 'solution', latex: 'Un nœud – à 30° – coûte 5 €… voilà.' },
  ],
};
const source = generateLatexDocument([exercise], 'Liste « à part »');

const available = (command, flag) => spawnSync(command, [flag]).status === 0;
const hasPdftotext = available('pdftotext', '-v');

/** Texte du PDF produit par un moteur, espaces (insécables compris) réduits. */
function compiledText(engine) {
  const dir = mkdtempSync(join(tmpdir(), 'oym-export-'));
  try {
    writeFileSync(join(dir, 'document.tex'), source);
    const run = spawnSync(engine, ['-interaction=nonstopmode', '-halt-on-error', 'document.tex'], { cwd: dir });
    const log = readFileSync(join(dir, 'document.log'), 'utf8');
    expect(run.status, log.slice(-2000)).toBe(0);
    expect(log).not.toMatch(/^Missing character/m);
    return spawnSync('pdftotext', ['-layout', 'document.pdf', '-'], { cwd: dir, encoding: 'utf8' })
      .stdout.replace(/\s+/g, ' ');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('export LaTeX — caractères Unicode du texte', () => {
  it("réserve inputenc et l'encodage T1 à pdfTeX", () => {
    const conditional = source.match(/\\ifPDFTeX\n([\s\S]*?)\\fi\n/);
    expect(conditional?.[1]).toContain('\\usepackage[T1]{fontenc}');
    expect(conditional?.[1]).toContain('\\usepackage[utf8]{inputenc}');
    expect(source.replace(conditional[0], '')).not.toMatch(/fontenc|inputenc/);
    expect(source.indexOf('\\usepackage{iftex}')).toBeLessThan(source.indexOf('\\ifPDFTeX'));
  });

  it('confie les guillemets à babel-french sans réécrire les blocs', () => {
    expect(source).toContain('\\frenchsetup{og=«, fg=»}');
    expect(source).toContain('« Toujours $18\\,000$. »');
    expect(source).toContain('print("« bonjour »")');
    expect(source).toContain('% note « cachée »');
  });

  it("n'appelle pas \\frenchsetup dans une autre langue", () => {
    expect(generateLatexDocument([exercise], 'List', { language: 'english' })).not.toContain('\\frenchsetup');
  });

  for (const engine of ['lualatex', 'pdflatex']) {
    it.skipIf(!hasPdftotext || !available(engine, '--version'))(
      `donne un PDF fidèle avec ${engine}`,
      () => {
        const text = compiledText(engine);
        expect(text).toContain('Liste « à part »');
        expect(text).toContain('Section « une »');
        expect(text).toContain('Exercice 1 — Le « cœur » du sujet');
        expect(text).toContain('« Toujours 18 000. »');
        expect(text).toContain('Un « mot » collé, « une macro »');
        expect(text).toContain('« vrai »');
        expect(text).toContain('print("« bonjour »")');
        expect(text).toMatch(/nœud – à 30 ?° – coûte 5 €/);
        expect(text).not.toMatch(/[ńżřš]|cachée/);
      },
      120_000,
    );
  }
});
