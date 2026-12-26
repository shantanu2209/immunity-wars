import { describe, expect, it } from 'vitest';

import {
  BASE_WELL_HEX,
  CELL_SPECS,
  REJECTED_DEEP_COBALT_NK,
  RESIDENTS,
  contrastRatio,
} from './cellMetrics';

describe('cellMetrics (Shantanu chosen A+C set)', () => {
  it('uses Monocyte (not Macrophage) and clears 3:1 in both present and proposed palettes', () => {
    expect(CELL_SPECS).toHaveLength(7);
    expect(CELL_SPECS.some((c) => c.name === 'Monocyte')).toBe(true);
    expect(CELL_SPECS.some((c) => c.name === 'Macrophage')).toBe(false);
    for (const cell of CELL_SPECS) {
      expect(
        contrastRatio(cell.presentFill, BASE_WELL_HEX),
        `${cell.name} present (${cell.presentFill})`,
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(cell.proposedFill, BASE_WELL_HEX),
        `${cell.name} proposed (${cell.proposedFill})`,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it('has real relative size differences across the 7 cells', () => {
    const scales = new Set(CELL_SPECS.map((c) => c.relativeScale));
    expect(scales.size).toBeGreaterThanOrEqual(6);
    const mono = CELL_SPECS.find((c) => c.key === 'macrophage')!;
    const helper = CELL_SPECS.find((c) => c.key === 'helper')!;
    expect(mono.relativeScale).toBeGreaterThan(helper.relativeScale);
  });

  it('includes all 16 resident macrophages and confirms violet NK passes while cobalt fails', () => {
    expect(RESIDENTS).toHaveLength(16);
    const nk = CELL_SPECS.find((c) => c.key === 'nk')!;
    expect(contrastRatio(nk.proposedFill, BASE_WELL_HEX)).toBeGreaterThanOrEqual(4);
    expect(contrastRatio(REJECTED_DEEP_COBALT_NK, BASE_WELL_HEX)).toBeLessThan(3);
  });
});
