/**
 * The unlock layer (docs/LOOK_PLAN.md section 52, the third foundation): a free pack is always
 * unlocked; a locked one only when this device's record names it; anything missing, malformed or
 * refused reads as nothing unlocked; a source's answer replaces what that source unlocked before
 * and leaves the others; a source that cannot be reached changes nothing.
 * Control: pnpm ci:selftest unlock-locked-pack-needs-the-record.
 */
import { describe, expect, it } from 'vitest';

import { UNLOCKS_KEY, isUnlocked, readUnlocks, refreshUnlocks, type UnlockSource } from './unlocks';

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

const throwing: KeyValueStore = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
  removeItem: () => {
    throw new Error('blocked');
  },
};

const core = { id: 'core', access: 'free' } as const;
const gut = { id: 'gut', access: 'locked' } as const;
const known = ['core', 'gut', 'skin'];

const source = (kind: UnlockSource['kind'], answer: readonly string[] | null): UnlockSource => ({
  kind,
  restore: () => Promise.resolve(answer),
});

describe('the unlock layer', () => {
  it('unlocks a free pack everywhere, with no record at all', () => {
    expect(isUnlocked(core, {})).toBe(true);
    expect(isUnlocked(core, readUnlocks(null))).toBe(true);
  });

  it('keeps a locked pack locked until the record names it', () => {
    expect(isUnlocked(gut, {}), 'A LOCKED PACK WAS UNLOCKED WITHOUT THE RECORD').toBe(false);
    expect(isUnlocked(gut, { gut: 'play' })).toBe(true);
    expect(isUnlocked(gut, { skin: 'play' })).toBe(false);
  });

  it('does not unlock a pack the content does not have', () => {
    expect(isUnlocked(undefined, { gut: 'play' })).toBe(false);
  });

  it('reads anything missing, malformed or refused as nothing unlocked', () => {
    expect(readUnlocks(memory())).toEqual({});
    expect(readUnlocks(memory({ [UNLOCKS_KEY]: 'not json' }))).toEqual({});
    expect(readUnlocks(memory({ [UNLOCKS_KEY]: '{"v":2,"packs":{}}' }))).toEqual({});
    expect(readUnlocks(memory({ [UNLOCKS_KEY]: '{"v":1,"packs":{"gut":"stolen"}}' }))).toEqual({});
    expect(readUnlocks(throwing)).toEqual({});
  });

  it('writes what a source vouches for, and reads it back', async () => {
    const store = memory();
    const after = await refreshUnlocks(store, [source('play', ['gut'])], known);
    expect(after).toEqual({ gut: 'play' });
    expect(readUnlocks(store)).toEqual({ gut: 'play' });
  });

  it('holds nothing that tells one device or person from another', async () => {
    const store = memory();
    await refreshUnlocks(store, [source('play', ['gut'])], known);
    expect(JSON.parse(store.getItem(UNLOCKS_KEY) ?? '')).toEqual({ v: 1, packs: { gut: 'play' } });
  });

  it('takes back what a source no longer vouches for, and leaves the other sources alone', async () => {
    const store = memory({ [UNLOCKS_KEY]: '{"v":1,"packs":{"gut":"play","skin":"code"}}' });
    const after = await refreshUnlocks(store, [source('play', [])], known);
    expect(after).toEqual({ skin: 'code' });
  });

  it('keeps what was unlocked when a source cannot be reached', async () => {
    const store = memory({ [UNLOCKS_KEY]: '{"v":1,"packs":{"gut":"play"}}' });
    const failing: UnlockSource = {
      kind: 'play',
      restore: () => Promise.reject(new Error('offline')),
    };
    expect(await refreshUnlocks(store, [source('play', null)], known)).toEqual({ gut: 'play' });
    expect(await refreshUnlocks(store, [failing], known)).toEqual({ gut: 'play' });
  });

  it('ignores a pack a source names that the content does not have', async () => {
    expect(await refreshUnlocks(memory(), [source('play', ['nowhere'])], known)).toEqual({});
  });

  it('answers even when the store refuses to be written', async () => {
    expect(await refreshUnlocks(throwing, [source('play', ['gut'])], known)).toEqual({
      gut: 'play',
    });
  });

  it('answers with no store at all, writing nothing', async () => {
    expect(await refreshUnlocks(null, [source('play', ['gut'])], known)).toEqual({ gut: 'play' });
  });
});
