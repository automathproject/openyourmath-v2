// tests/build/ia-contributions.test.js
// Champ \ia{modèle ; rôle ; date} des sources (exobase#4) : validateur,
// lecture, affichage et aller-retour du format .tex de l'éditeur.

import { describe, it, expect } from 'vitest';

import {
  parseIaContribution,
  parseIaContributionsJson,
  formatIaContribution,
  formatIaDetail,
} from '../../src/lib/iaContributions.js';
import { validateSource } from '../../scripts/quality/check-exercise-sources.js';
import { buildExerciseTex, parseExerciseTex } from '../../src/lib/latex/exerciseTex.js';

const SOURCE = String.raw`
\uuid{ia01}
\titre{Exercice corrigé par une IA}
\auteur{PC*3 Louis-le-Grand}
\ia{Claude Opus 5.5 (Anthropic) ; correction ; 2026-12-12}
\ia{Mistral (Albert) ; relecture ; 2026-12-13}
\contenu{
\question{Calculer $1+1$.}
\reponse{$2$.}
}`;

describe('champ \\ia', () => {
  it('est accepté par le validateur, répété ou non', () => {
    expect(validateSource(SOURCE, 'ia.tex')).toEqual([]);
  });

  it('se lit en modèle, rôle et date', () => {
    expect(parseIaContribution('Claude Opus 5.5 (Anthropic) ; correction ; 2026-12-12')).toEqual({
      model: 'Claude Opus 5.5 (Anthropic)',
      role: 'correction',
      date: '2026-12-12',
    });
    expect(parseIaContribution('Claude Opus 5.5')).toEqual({ model: 'Claude Opus 5.5', role: '', date: '' });
    expect(parseIaContribution('  ')).toBeNull();
  });

  it('se relit depuis la base, même vide ou invalide', () => {
    expect(parseIaContributionsJson(null)).toEqual([]);
    expect(parseIaContributionsJson('pas du json')).toEqual([]);
    expect(parseIaContributionsJson('[{"model":"M","role":"r","date":""},{"role":"x"}]')).toEqual([
      { model: 'M', role: 'r', date: '' },
    ]);
  });

  it('s’affiche avec le rôle, le modèle et la date en français', () => {
    expect(formatIaContribution({ model: 'Claude Opus 5.5 (Anthropic)', role: 'correction', date: '2026-12-12' }))
      .toBe('Correction par IA : Claude Opus 5.5 (Anthropic), 12 décembre 2026');
    expect(formatIaContribution({ model: 'Mistral', role: '', date: '' })).toBe('Contribution d’IA : Mistral');
  });

  it('survit à l’aller-retour de l’éditeur, une ligne par contribution', () => {
    const { meta, blocks } = parseExerciseTex(SOURCE);
    expect(meta.ia).toEqual([
      'Claude Opus 5.5 (Anthropic) ; correction ; 2026-12-12',
      'Mistral (Albert) ; relecture ; 2026-12-13',
    ]);
    expect(meta.author).toBe('PC*3 Louis-le-Grand');
    const rebuilt = buildExerciseTex(meta, blocks);
    expect(rebuilt.match(/\\ia\{/g)).toHaveLength(2);
    expect(parseExerciseTex(rebuilt).meta.ia).toEqual(meta.ia);
  });
});

describe('formatIaDetail', () => {
  it('met le modèle en tête, puis le rôle et la date', () => {
    expect(formatIaDetail({ model: 'Claude Opus 5.5 (Anthropic)', role: 'correction', date: '2026-12-12' }))
      .toBe('Claude Opus 5.5 (Anthropic) — correction, 12 décembre 2026');
    expect(formatIaDetail({ model: 'Mistral' })).toBe('Mistral');
  });
});

describe('export LaTeX', () => {
  it('mentionne la contribution d’IA en commentaire sous l’en-tête de l’exercice', async () => {
    const { buildLatexExport } = await import('../../src/lib/latex/export.js');
    const ex = {
      uuid: 'ia01', title: 'Exercice', chapter: 'Matrice', author: 'PC*3 Louis-le-Grand', level: 'L2',
      content: [{ type: 'question', latex: 'Calculer $1+1$.' }],
      ai_contributions: [{ model: 'Claude Opus 5.5 (Anthropic)', role: 'correction', date: '2026-12-12' }],
    };
    const out = buildLatexExport([ex], 'Test');
    const tex = typeof out === 'string' ? out : out.latex ?? out.content ?? JSON.stringify(out);
    expect(tex).toContain('Correction par IA : Claude Opus 5.5 (Anthropic), 12 décembre 2026');
  });
});
