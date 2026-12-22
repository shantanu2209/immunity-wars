/** UAT offers the three hidden modes; every other build offers what the content offers. */
import { MODES } from '@immunity-wars/content';
import { choosableModes } from '@immunity-wars/ui';
import { describe, expect, it } from 'vitest';

import { UAT_MODES, offeredModes } from './uatModes';

describe('the modes a new game may be', () => {
  it('the public app and Android offer only what the content offers', () => {
    const ids = choosableModes('alone', offeredModes(false)).map((m) => m.id);
    for (const id of UAT_MODES)
      expect(ids, 'A HIDDEN MODE IS OFFERED OUTSIDE UAT').not.toContain(id);
    expect(offeredModes(false)).toBe(MODES);
  });

  it('UAT offers the full body, the newborn and the weakened body beside the standard game', () => {
    const ids = choosableModes('alone', offeredModes(true)).map((m) => m.id);
    expect(ids).toEqual(expect.arrayContaining(['standard', ...UAT_MODES]));
  });
});
