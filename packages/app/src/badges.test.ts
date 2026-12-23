/**
 * A real outbreak's badges on this device (queue Q50): nothing earned reads as nothing, what a game
 * earned is kept and added to, the result is told what was there before, and a store that throws
 * or holds something malformed never takes the app down.
 */
import { describe, expect, it } from 'vitest';

import { BADGES_KEY, addBadges, readBadges } from './badges';

import type { KeyValueStore } from './settings';

const memory = (seed: Record<string, string> = {}): KeyValueStore => {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
};

describe('the badges a device keeps', () => {
  it('reads nothing earned from an empty, malformed or unreadable store', () => {
    expect(readBadges(null).earned).toEqual({});
    expect(readBadges(memory()).earned).toEqual({});
    expect(readBadges(memory({ [BADGES_KEY]: '{not json' })).earned).toEqual({});
    expect(readBadges(memory({ [BADGES_KEY]: '{"v":2,"earned":{}}' })).earned).toEqual({});
    const throwing: KeyValueStore = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => undefined,
    };
    expect(readBadges(throwing).earned).toEqual({});
    expect(addBadges(throwing, 'nipah', ['chainCut'])).toBeNull();
  });

  it('keeps what a game earned, adds to it, and says what was there before', () => {
    const store = memory();
    expect(addBadges(store, 'nipahKerala2018', ['chainCut'])).toEqual([]);
    expect(
      addBadges(store, 'nipahKerala2018', ['chainCut', 'savedBoth']),
      'A BADGE EARNED WAS NOT KEPT',
    ).toEqual(['chainCut']);
    expect(readBadges(store).earned['nipahKerala2018'], 'A BADGE EARNED WAS NOT KEPT').toEqual([
      'chainCut',
      'savedBoth',
    ]);
  });

  it('keeps nothing but the ids: no time, no player', () => {
    const store = memory();
    addBadges(store, 'nipahKerala2018', ['fromClues']);
    expect(JSON.parse(store.getItem(BADGES_KEY) ?? '')).toEqual({
      v: 1,
      earned: { nipahKerala2018: ['fromClues'] },
    });
  });
});
