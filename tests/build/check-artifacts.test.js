import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { hasTikzPicture, validateArtifactReferences, validateTikzArtifacts } from '../../scripts/quality/check-artifacts.js';

const temporaryDirectories = [];

async function fixture({ manifest = true, artifactFile = true } = {}) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'oym-artifacts-'));
  temporaryDirectories.push(root);
  const contentRoot = path.join(root, 'content');
  const sourceFilePath = path.join(contentRoot, 'exercises/amscc/sample.tex');
  const imagePath = path.join(contentRoot, 'images/amscc/png/sample.png');
  const artifactsRoot = path.join(root, 'static/artifacts');
  const staticRoot = path.join(root, 'static');
  const publicUrl = '/artifacts/images/test01/img_1.png';

  await fs.mkdir(path.dirname(sourceFilePath), { recursive: true });
  await fs.mkdir(path.dirname(imagePath), { recursive: true });
  await fs.writeFile(sourceFilePath, '\\uuid{test01}');
  await fs.writeFile(imagePath, 'png');
  if (manifest) {
    await fs.mkdir(artifactsRoot, { recursive: true });
    await fs.writeFile(path.join(artifactsRoot, 'test01.json'), JSON.stringify({
      images: [{ originalPath: 'png/sample', url: publicUrl }]
    }));
  }
  if (artifactFile) {
    const artifactPath = path.join(staticRoot, publicUrl.slice(1));
    await fs.mkdir(path.dirname(artifactPath), { recursive: true });
    await fs.writeFile(artifactPath, 'png');
  }

  return {
    contentRoot,
    artifactsRoot,
    staticRoot,
    entries: [{ filePath: 'content/exercises/amscc/sample.tex', sourceFilePath, uuid: 'test01', imagePath: 'png/sample' }]
  };
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map(directory => fs.rm(directory, { recursive: true, force: true })));
});

describe('check-artifacts', () => {
  it('accepts an image declared and copied to static artifacts', async () => {
    const data = await fixture();
    await expect(validateArtifactReferences(data.entries, data)).resolves.toEqual([]);
  });

  it('reports an image omitted from its artifact manifest', async () => {
    const data = await fixture({ manifest: false });
    const issues = await validateArtifactReferences(data.entries, data);
    expect(issues).toHaveLength(1);
    expect(issues[0].code).toBe('missing-artifact-manifest');
  });

  it('reports an artifact file missing from static', async () => {
    const data = await fixture({ artifactFile: false });
    const issues = await validateArtifactReferences(data.entries, data);
    expect(issues).toHaveLength(1);
    expect(issues[0].code).toBe('missing-artifact-file');
  });

  describe('TikZ', () => {
    async function tikzFixture({ manifest = true, figures = ['/artifacts/tikz/tikz01-tikz_1.svg'], files = figures } = {}) {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'oym-tikz-'));
      temporaryDirectories.push(root);
      const staticRoot = path.join(root, 'static');
      const artifactsRoot = path.join(staticRoot, 'artifacts');
      await fs.mkdir(path.join(artifactsRoot, 'tikz'), { recursive: true });
      if (manifest) {
        await fs.writeFile(path.join(artifactsRoot, 'tikz01.json'), JSON.stringify({
          tikz: figures.map((url, index) => ({ id: `tikz_${index + 1}`, url }))
        }));
      }
      for (const url of files) await fs.writeFile(path.join(staticRoot, url.slice(1)), '<svg/>');
      return {
        artifactsRoot,
        staticRoot,
        entries: [{ filePath: 'content/exercises/amscc/tikz.tex', uuid: 'tikz01', imagePath: null }]
      };
    }

    it('detects uncommented tikzpicture environments only', () => {
      expect(hasTikzPicture('\\begin{tikzpicture}\\end{tikzpicture}')).toBe(true);
      expect(hasTikzPicture('% \\begin{tikzpicture}')).toBe(false);
    });

    it('accepts figures whose SVG is present', async () => {
      const data = await tikzFixture();
      await expect(validateTikzArtifacts(data.entries, data)).resolves.toEqual([]);
    });

    it('reports a declared SVG missing from static', async () => {
      const data = await tikzFixture({
        figures: ['/artifacts/tikz/tikz01-tikz_1.svg', '/artifacts/tikz/tikz01-tikz_2.svg'],
        files: ['/artifacts/tikz/tikz01-tikz_1.svg']
      });
      const issues = await validateTikzArtifacts(data.entries, data);
      expect(issues.map(current => current.code)).toEqual(['missing-tikz-file']);
    });

    it('reports a TikZ exercise without manifest or without declared figure', async () => {
      const withoutManifest = await tikzFixture({ manifest: false, files: [] });
      expect((await validateTikzArtifacts(withoutManifest.entries, withoutManifest))[0].code).toBe('missing-artifact-manifest');
      const withoutFigure = await tikzFixture({ figures: [] });
      expect((await validateTikzArtifacts(withoutFigure.entries, withoutFigure))[0].code).toBe('missing-tikz-record');
    });
  });
});
