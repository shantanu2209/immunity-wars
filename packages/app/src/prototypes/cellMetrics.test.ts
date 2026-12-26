import { describe, expect, it } from 'vitest';

import {
  BASE_WELL_HEX,
  CELL_SPECS,
  EUK_GERMS,
  REJECTED_DEEP_COBALT_NK,
  RESIDENTS,
  VISIONS,
  apart,
  closestResidentPairs,
  contrastRatio,
} from './cellMetrics';

describe('cellMetrics (final chosen A+C set + Shantanu choices)', () => {
  it('uses Monocyte and Helper T Alt A, separates Monocyte from Helper T, and clears 3:1 contrast', () => {
    expect(CELL_SPECS).toHaveLength(7);
    const mono = CELL_SPECS.find((c) => c.key === 'macrophage')!;
    const helper = CELL_SPECS.find((c) => c.key === 'helper')!;
    expect(mono.name).toBe('Monocyte');
    expect(helper.source).toContain('Alt A');
    // Monocyte and Helper T must no longer sit near the same gold.
    expect(apart(mono.proposedFill, helper.proposedFill, 'full')).toBeGreaterThan(25);
    for (const cell of CELL_SPECS) {
      expect(
        contrastRatio(cell.presentFill, BASE_WELL_HEX),
        `${cell.name} present`,
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(cell.proposedFill, BASE_WELL_HEX),
        `${cell.name} proposed`,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it('gives real size contrast with lymphocytes near 65%', () => {
    const mono = CELL_SPECS.find((c) => c.key === 'macrophage')!;
    for (const key of ['bcell', 'tcell', 'nk', 'helper'] as const) {
      const c = CELL_SPECS.find((x) => x.key === key)!;
      expect(c.relativeScale, `${c.name} should be lymphocyte-sized`).toBeLessThanOrEqual(0.7);
      expect(mono.relativeScale - c.relativeScale).toBeGreaterThanOrEqual(0.3);
    }
  });

  it('measures Eosinophil vs EUK magenta and all 16 resident macrophages across colour visions', () => {
    const eos = CELL_SPECS.find((c) => c.key === 'eosinophil')!;
    for (const g of EUK_GERMS) {
      for (const v of VISIONS) {
        expect(Number.isFinite(apart(eos.proposedFill, g.hex, v))).toBe(true);
      }
    }
    expect(RESIDENTS).toHaveLength(16);
    const closest = closestResidentPairs('full', 3);
    expect(closest).toHaveLength(3);
    const nk = CELL_SPECS.find((c) => c.key === 'nk')!;
    expect(contrastRatio(nk.proposedFill, BASE_WELL_HEX)).toBeGreaterThanOrEqual(4);
    expect(contrastRatio(REJECTED_DEEP_COBALT_NK, BASE_WELL_HEX)).toBeLessThan(3);
  });
});
