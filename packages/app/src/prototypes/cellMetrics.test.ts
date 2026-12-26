import { describe, expect, it } from 'vitest';

import {
  BASE_WELL_HEX,
  CELL_SPECS,
  REJECTED_DEEP_COBALT_NK,
  contrastRatio,
} from './cellMetrics';

describe('cellMetrics WCAG contrast', () => {
  it('ensures every proposed cell hue clears 3:1 against the #193033 base well', () => {
    expect(CELL_SPECS).toHaveLength(7);
    for (const cell of CELL_SPECS) {
      const ratio = contrastRatio(cell.fill, BASE_WELL_HEX);
      expect(ratio, `${cell.name} (${cell.fill}) vs ${BASE_WELL_HEX}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('proves brighter violet NK passes (>=4:1) while rejected deep cobalt fails (<3:1)', () => {
    const nk = CELL_SPECS.find((c) => c.key === 'nk')!;
    expect(contrastRatio(nk.fill, BASE_WELL_HEX)).toBeGreaterThanOrEqual(4);
    expect(contrastRatio(REJECTED_DEEP_COBALT_NK, BASE_WELL_HEX)).toBeLessThan(3);
  });
});
