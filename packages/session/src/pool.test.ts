import { DECK_MASTER, ORGANS } from '@immunity-wars/content';
import { describe, expect, it } from 'vitest';

import { poolFor } from './pool.js';

describe("poolFor (queue Q20): what a mode's game is made of", () => {
  it('the core pack is the whole game: every disease that can be dealt and every organ', () => {
    const pool = poolFor(['core']);
    const dealt = DECK_MASTER.filter((c) => !c.novel).map((c) => c.dz);
    for (const dz of dealt) expect(pool.diseases, `${dz} IS LEFT OUT OF THE CORE`).toContain(dz);
    expect([...pool.organs].sort()).toEqual(Object.keys(ORGANS).sort());
  });

  it('a pack no one has is refused by name', () => {
    expect(() => poolFor(['nowhere'])).toThrow('poolFor: no pack is named "nowhere"');
  });
});
