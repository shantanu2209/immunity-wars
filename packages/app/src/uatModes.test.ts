/** UAT offers the three hidden modes; every other build offers what the content offers. */
import { MODES, SCENARIOS } from '@immunity-wars/content';
import { choosableModes } from '@immunity-wars/ui';
import { describe, expect, it } from 'vitest';

import { UAT_MODES, offeredModes, offeredScenarios, storyOf } from './uatModes';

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

describe('the real outbreaks a game may be (queue Q48)', () => {
  it('only UAT offers them', () => {
    expect(offeredScenarios(false), 'AN OUTBREAK IS OFFERED OUTSIDE UAT').toEqual([]);
    expect(offeredScenarios(true).map((s) => s.id)).toContain('nipahKerala2018');
  });

  it('only a scenario offered to players is offered, and each has its sources', () => {
    for (const s of offeredScenarios(true)) {
      expect(s.offered).toBe(true);
      expect(s.sources?.length).toBeGreaterThan(0);
    }
    const hidden = SCENARIOS.filter((s) => s.offered !== true).map((s) => s.id);
    for (const id of hidden) expect(offeredScenarios(true).map((s) => s.id)).not.toContain(id);
  });

  it("an outbreak's story says a sentence on each turn it has a moment (queue Q50)", () => {
    const nipah = SCENARIOS.find((s) => s.id === 'nipahKerala2018');
    if (!nipah) throw new Error('no Nipah');
    const story = storyOf(nipah);
    expect(story.opening).toContain('Kozhikode');
    expect(Object.keys(story.onTurn).map(Number).sort()).toEqual([2, 3, 4, 5, 6, 7, 8]);
  });
});
