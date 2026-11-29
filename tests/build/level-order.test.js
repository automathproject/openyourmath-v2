import { describe, it, expect } from 'vitest';
import { getLevelOrder } from '../../src/lib/utils/levelOrder.js';

describe('getLevelOrder', () => {
  it('place le lycée avant la licence et le master', () => {
    const levels = ['M2', 'L2', 'Terminale', 'M1', 'L1', 'Première', 'Seconde', 'L3', 'autre'];
    const sorted = [...levels].sort((a, b) => getLevelOrder(a) - getLevelOrder(b));
    expect(sorted).toEqual(['Seconde', 'Première', 'Terminale', 'L1', 'L2', 'L3', 'M1', 'M2', 'autre']);
  });
});
