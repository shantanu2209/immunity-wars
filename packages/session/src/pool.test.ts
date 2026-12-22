import { ALL_ORGANS, DECK_MASTER } from '@immunity-wars/content';
import { describe, expect, it } from 'vitest';

import { poolFor } from '@immunity-wars/session-core';

describe("poolFor (queue Q20): what a mode's game is made of", () => {
  it("the core pack is today's whole game: every disease that can be dealt and every organ of the board", () => {
    const pool = poolFor(['core']);
    const dealt = DECK_MASTER.filter((c) => !c.novel).map((c) => c.dz);
    for (const dz of dealt) expect(pool.diseases, `${dz} IS LEFT OUT OF THE CORE`).toContain(dz);
    expect([...pool.organs].sort()).toEqual([...ALL_ORGANS].sort());
  });

  it('the full body plays the Skin besides (queue Q21), with what it needs', () => {
    const pool = poolFor(['core', 'skin']);
    expect([...pool.organs].sort()).toEqual([...ALL_ORGANS, 'skin'].sort());
    expect(poolFor(['skin']).organs, 'A PACK WAS PLAYED WITHOUT WHAT IT NEEDS').toContain('heart');
  });

  it('a pack no one has is refused by name', () => {
    expect(() => poolFor(['nowhere'])).toThrow('poolFor: no pack is named "nowhere"');
  });
});
