/**
 * THE OVAL BOARD, HELD TO THE GAME: every place the engine can put a piece has a place on it, at
 * every size the S25 gives, no two too close to tell apart, and none off the board; and what the panel
 * forecasts and offers is what the engine then does.
 */
import { MODES, ORGANS, ROUTES } from '@immunity-wars/content';
import {
  LocalSession,
  MemoryStorage,
  poolFor,
  seededDice,
  type SessionView,
} from '@immunity-wars/session';
import type { SeatRule } from '@immunity-wars/ui';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';

import { CELLS, oval, whereIs, type Pt } from './layouts';
import {
  attacksNow,
  cellsOf,
  germsOf,
  groupsOf,
  organsOf,
  reachedNext,
  residentsOf,
} from './model';
import { Spoken } from './Spoken';
import { BUSY_PLACED, BUSY_WRITTEN } from './opening';

const SIZES: readonly (readonly [number, number])[] = [
  [566, 360],
  [483, 330],
  [483, 274],
  [1000, 700],
];
const apart = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('the oval board', () => {
  it.each(SIZES)('has every place, on the board, at %i by %i', (w, h) => {
    const L = oval(w, h);
    const all: Pt[] = [...L.hub];
    for (const [r, v] of Object.entries(ROUTES as Record<string, { len: number }>))
      for (let s = 1; s <= v.len; s++) {
        const q = whereIs(L, { zone: 'route', lane: r, step: s });
        expect(q, `${r} ${String(s)}`).not.toBeNull();
        if (q) all.push(q);
      }
    for (const [o, v] of Object.entries(ORGANS as Record<string, { branch: number }>))
      for (let s = 0; s <= v.branch; s++) {
        const q = whereIs(L, { zone: 'branch', organ: o, step: s });
        expect(q, `${o} ${String(s)}`).not.toBeNull();
        if (q) all.push(q);
      }
    for (const k of CELLS) expect(L.cells[k], k).toBeDefined();
    for (const [x, y] of all) {
      expect(x).toBeGreaterThan(8);
      expect(x).toBeLessThan(w - 8);
      expect(y).toBeGreaterThan(8);
      expect(y).toBeLessThan(h - 8);
    }
  });

  it.each(SIZES)('a body with seven organs stands with no gaps, at %i by %i', (w, h) => {
    const seven = ['brain', 'lungs', 'heart', 'liver', 'spleen', 'kidneys', 'marrow'];
    const L = oval(w, h, seven);
    expect(Object.keys(L.lanes).filter((k) => k.startsWith('organ:'))).toEqual(
      seven.map((o) => `organ:${o}`),
    );
    const pts = Object.values(L.lanes).flatMap((l) => [l.coin, ...l.steps]);
    for (const [x, y] of pts) {
      expect(x).toBeGreaterThan(8);
      expect(x).toBeLessThan(w - 8);
      expect(y).toBeGreaterThan(8);
      expect(y).toBeLessThan(h - 8);
    }
    let least = 1e9;
    pts.forEach((p, i) => pts.slice(i + 1).forEach((q) => (least = Math.min(least, apart(p, q)))));
    expect(least, 'PLACES TOO CLOSE ON THE SMALLER BODY').toBeGreaterThan(17);
  });

  it('goes the way the engine does: step 1 is nearest the blood on a way in, nearest the organ on a branch', () => {
    const L = oval(566, 360);
    for (const lane of Object.values(L.lanes)) {
      const first = lane.steps[0];
      const last = lane.steps[lane.steps.length - 1];
      if (!first || !last) throw new Error(`${lane.id} has no steps`);
      const near = lane.id.startsWith('route:') ? lane.from : lane.coin;
      expect(apart(first, near), lane.id).toBeLessThan(apart(last, near));
    }
  });

  it.each(SIZES)('no two places are nearer than a player can tell apart, at %i by %i', (w, h) => {
    const L = oval(w, h);
    const pts = Object.values(L.lanes).flatMap((l) =>
      l.steps.map((q, i) => [`${l.id}:${String(i + 1)}`, q] as const),
    );
    let least = { d: 1e9, who: '' };
    pts.forEach(([a, p], i) => {
      pts.slice(i + 1).forEach(([b, q]) => {
        const d = apart(p, q);
        if (d < least.d) least = { d, who: `${a} and ${b}` };
      });
    });
    expect(least.d, `STEPS TOO CLOSE: ${least.who}`).toBeGreaterThan(h < 300 ? 17 : 19);
  });
});

const make = (seed: number): LocalSession => {
  const mode = MODES.find((m) => m.id === 'fullBody');
  if (!mode) throw new Error('no full body');
  return LocalSession.createGame(
    {
      difficulty: 'normal',
      pool: poolFor(mode.packs),
      placed: [...BUSY_PLACED],
      written: [...BUSY_WRITTEN],
    },
    { storage: new MemoryStorage(), saveId: `t${String(seed)}`, rails: { dice: seededDice(seed) } },
  );
};
const over = (v: SessionView): boolean => Boolean(v.game['won']) || Boolean(v.game['lost']);

/** The seats of a player at a table who holds no piece and is not the captain. */
const NOBODY: SeatRule = { mine: () => false, theirs: () => 'Asha', body: false };

describe('what the panel says, against the engine', () => {
  const said = {
    forecasts: 0,
    wrong: [] as string[],
    attacks: 0,
    offered: 0,
    notMine: 0,
    refused: [] as string[],
  };
  beforeAll(async () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = make(seed);
      for (let turn = 0; turn < 12 && !over(s.getView()); turn++) {
        await s.sendAction({ action: 'draw' });
        await s.sendAction({ action: 'beginCommand' });
        if (seed % 2 === 0) {
          // Every attack a germ's card offers must be one the engine takes.
          for (let n = 0; n < 12; n++) {
            const v = s.getView();
            const all = attacksNow(v).byGerm;
            if (all.size > 0) said.offered++;
            if (attacksNow(v, NOBODY).byGerm.size > 0) said.notMine++;
            const o = [...all.values()][0]?.[0];
            if (!o || over(v)) break;
            said.attacks++;
            const r = await s.sendAction(o.params);
            if (!r.ok) {
              said.refused.push(`${o.action}: ${r.error ?? ''}`);
              break;
            }
          }
        }
        const v = s.getView();
        const next = reachedNext(v);
        const was = Object.fromEntries(Object.entries(organsOf(v.game)).map(([k, o]) => [k, o.hp]));
        await s.sendAction({ action: 'endCommand' });
        for (const o of next.keys()) {
          said.forecasts++;
          const now = organsOf(s.getView().game)[o]?.hp ?? 0;
          if (now >= (was[o] ?? 0))
            said.wrong.push(
              `seed ${String(seed)} turn ${String(turn + 1)} ${o}: ${JSON.stringify(
                germsOf(v.game)
                  .filter((q) => q.organ === o)
                  .map((q) => [q.disease, q.type, q.step]),
              )}`,
            );
        }
      }
      s.dispose();
    }
  }, 60_000);

  it('an organ it says will be reached is hurt by the turn that follows', () => {
    expect(said.forecasts).toBeGreaterThan(50);
    expect(said.wrong, 'AN ORGAN FORECAST TO BE HURT WAS NOT').toEqual([]);
  });

  it('every attack a germ is offered is one the engine takes', () => {
    expect(said.attacks).toBeGreaterThan(20);
    expect(said.refused).toEqual([]);
  });

  it('together, a germ’s card offers nothing with a piece this player does not hold', () => {
    expect(said.offered, 'no attack was offered, so this shows nothing').toBeGreaterThan(0);
    expect(said.notMine, 'A PIECE SOMEBODY ELSE HOLDS WAS OFFERED').toBe(0);
  });

  it('a screen reader is told of every germ, cell, organ and lymph node, and where a piece may go', async () => {
    const s = make(1);
    await s.sendAction({ action: 'draw' });
    const g = s.getView().game;
    const said = renderToStaticMarkup(
      createElement(Spoken, {
        groups: groupsOf(germsOf(g)),
        cells: cellsOf(g),
        residents: residentsOf(g),
        organs: organsOf(g),
        nodes: { nose: { hp: 1, max: 2, held: 1, ate: false, closed: true, step: 3 } },
        glow: [{ place: { zone: 'route', lane: 'nose', step: 1 }, hop: false }],
        onTap: () => undefined,
      }),
    );
    for (const iv of germsOf(g))
      expect(said, 'THE LIST LEAVES A GERM OUT').toContain(iv.disease.split("'")[0]);
    for (const what of ['Monocyte', 'Heart: ', 'Lymph node, health 1 of 2', 'Closed', 'Move to'])
      expect(said).toContain(what);
    s.dispose();
  });

  it('germs alike on one place are one piece, and a coated one stands apart', async () => {
    const s = make(1);
    await s.sendAction({ action: 'draw' });
    const g = germsOf(s.getView().game).find((q) => q.type === 'bacteria');
    if (!g) throw new Error('nothing in the body');
    const same = groupsOf([g, { ...g, id: 'b' }, { ...g, id: 'c', tagged: !g.tagged }]);
    expect(same.map((q) => q.ids.length)).toEqual([2, 1]);
    // Hepatitis B and Hepatitis C look the same and stand together in the lesson: each has its own name.
    const two = groupsOf([
      { ...g, id: 'b', type: 'hidden', disease: 'Hepatitis B' },
      { ...g, id: 'c', type: 'hidden', disease: 'Hepatitis C' },
    ]);
    expect(two.length, 'TWO DISEASES WERE DRAWN AS ONE').toBe(2);
    expect(two[0]?.piece, 'the two no longer look alike, so this shows nothing').toBe(
      two[1]?.piece,
    );
    s.dispose();
  });
});
