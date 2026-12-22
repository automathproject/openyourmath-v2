import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { parseUuidArgs } from '../../scripts/build-tikz.js';
import { prepareUuidArgs, sourceNeedsTikz } from '../../scripts/prepare-exercise.js';
import { addedExercisePaths } from '../../scripts/prepare-new-exercises.js';
import { isReleaseVersion, RELEASE_STATUS_ARGS } from '../../scripts/release-content.js';

describe('prepare-exercise', () => {
  it('detects TikZ while ignoring commented code', () => {
    expect(sourceNeedsTikz('\\begin{tikzpicture}\\end{tikzpicture}')).toBe(true);
    expect(sourceNeedsTikz('% \\begin{tikzpicture}\n\\question{Sans figure.}')).toBe(false);
  });

  it('accepts pnpm’s argument separator', () => {
    expect(prepareUuidArgs(['--', 'X7pQ'])).toEqual(['X7pQ']);
  });
});

describe('build-tikz', () => {
  it('accepts one or more targeted UUIDs without duplicates', () => {
    expect(parseUuidArgs(['--uuid', 'X7pQ', '--uuid=A2bC', '--uuid', 'X7pQ']))
      .toEqual(['X7pQ', 'A2bC']);
    expect(parseUuidArgs([])).toEqual([]);
  });

  it('rejects incomplete and unknown options', () => {
    expect(() => parseUuidArgs(['--uuid'])).toThrow('Usage');
    expect(() => parseUuidArgs(['--all'])).toThrow('Option inconnue');
  });

  it('accepts pnpm’s argument separator before targeted UUIDs', () => {
    expect(parseUuidArgs(['--', '--uuid', 'X7pQ'])).toEqual(['X7pQ']);
  });
});

describe('prepare-new-exercises', () => {
  it('selects only new exercise sources from Git status', () => {
    const status = [
      '?? content/exercises/amscc/X7pQ.tex',
      'A  content/exercises/exo7/9-L3/A2bC.tex',
      ' M content/exercises/amscc/existing.tex',
      '?? content/images/amscc/png/X7pQ-1.png',
      '?? docs/note.md',
      ''
    ].join('\0');

    expect(addedExercisePaths(status)).toEqual([
      'content/exercises/amscc/X7pQ.tex',
      'content/exercises/exo7/9-L3/A2bC.tex'
    ]);
  });
});

describe('release-content', () => {
  it('accepts semantic versions used for Docker tags', () => {
    expect(isReleaseVersion('2.4.3')).toBe(true);
    expect(isReleaseVersion('2.4.3-rc.1')).toBe(true);
    expect(isReleaseVersion('v2.4.3')).toBe(false);
    expect(isReleaseVersion('2.4')).toBe(false);
  });

  it('ignores work in progress in game/ only, which stays out of the image', () => {
    const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'release-status-'));
    const status = () => execFileSync('git', RELEASE_STATUS_ARGS, { cwd: repo, encoding: 'utf8' }).trim();
    try {
      execFileSync('git', ['init', '-q'], { cwd: repo });
      fs.mkdirSync(path.join(repo, 'game'));
      fs.writeFileSync(path.join(repo, 'game', 'brouillon.js'), '');
      expect(status()).toBe('');
      fs.writeFileSync(path.join(repo, 'autre.js'), '');
      expect(status()).toBe('?? autre.js');
    } finally {
      fs.rmSync(repo, { recursive: true, force: true });
    }
    expect(fs.readFileSync('.dockerignore', 'utf8')).toMatch(/^\/game\/$/m);
  });
});
