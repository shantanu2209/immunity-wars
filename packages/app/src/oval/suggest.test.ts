/** THE SHARE THE CAPTAIN'S CARD OPENS ON, against real games. Control: pnpm ci:selftest oval-share-spends-the-pool. */
import { LocalSession, MemoryStorage, seededDice } from '@immunity-wars/session';
import { describe, expect, it } from 'vitest';

import { CELLS } from './layouts';
import { attacksNow } from './model';
import { suggestShare, type Sharer } from './suggest';

const make = (difficulty: 'normal' | 'hard'): LocalSession =>
  LocalSession.createGame(
    { difficulty },
    { storage: new MemoryStorage(), saveId: 't', rails: { dice: seededDice(3) } },
  );
const seat = (pid: string, ...cells: string[]): Sharer => ({ pid, holds: new Set(cells) });

describe('a suggested share of the Action Points', () => {
  it('hands out the whole pool and no more, and nothing to a player with no piece', async () => {
    const s = make('hard');
    await s.sendAction({ action: 'draw' });
    const v = s.getView();
    for (const pool of [0, 1, 4, 6]) {
      const got = suggestShare(v, pool, [
        seat('m1', 'bcell', 'macrophage'),
        seat('m2', 'tcell', 'nk'),
        seat('m3'),
      ]);
      expect(got['m3']).toBe(0);
      const sum = Object.values(got).reduce((a, b) => a + b, 0);
      expect(sum, 'THE SUGGESTED SHARE IS NOT THE POOL').toBe(pool);
    }
    s.dispose();
  });

  it('gives most to whoever has most to do', async () => {
    const s = make('normal');
    await s.sendAction({ action: 'draw' });
    const base = s.getView();
    // Three uncoated bacteria far from every cell: only the B-Cell's player has anything to do.
    const germ = (id: string): Record<string, unknown> => ({
      id,
      disease: 'Cholera',
      type: 'bacteria',
      family: 'EXB',
      hp: 1,
      maxhp: 1,
      tagged: false,
      zone: 'route',
      lane: 'gut',
      step: 5,
    });
    const v = {
      ...base,
      game: { ...base.game, invaders: ['i901', 'i902', 'i903'].map(germ), ab: {} },
    };
    const others = CELLS.filter((c) => c !== 'bcell');
    expect(
      attacksNow(v, { mine: (c) => others.includes(c as never), theirs: () => '', body: false })
        .byGerm.size,
    ).toBe(0);
    const got = suggestShare(v, 4, [seat('m1', ...others), seat('m2', 'bcell')]);
    expect(got).toEqual({ m1: 1, m2: 3 });
    s.dispose();
  });
});
