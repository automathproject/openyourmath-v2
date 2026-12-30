import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseLatexFile } from '../../scripts/parse-latex.js';

const source = (licence) => String.raw`\uuid{Lic1}
\titre{Exercice adapté}
\auteur{Alain Soyeur ; Maxime Nguyen}
${licence}
\niveau{L1}

\contenu{
\question{Calculer $1+1$.}
}
`;

describe('licence propre à un exercice', () => {
  let dossier;

  beforeEach(() => {
    dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'licence-exercice-'));
  });
  afterEach(() => {
    fs.rmSync(dossier, { recursive: true, force: true });
  });

  async function lire(licence) {
    const fichier = path.join(dossier, 'Lic1.tex');
    fs.writeFileSync(fichier, source(licence));
    return (await parseLatexFile(fichier)).mainData;
  }

  it('reprend \\licence{} avec son adresse', async () => {
    const exercice = await lire(String.raw`\licence{CC BY-NC-SA 4.0}`);
    expect(exercice.license_code).toBe('CC BY-NC-SA 4.0');
    expect(exercice.license_url).toBe('https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr');
  });

  it('laisse la licence se déduire des auteurs en son absence', async () => {
    expect(await lire('')).not.toHaveProperty('license_code');
  });
});
