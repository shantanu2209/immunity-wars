/**
 * P2.5 — UNDO IS FOR MOVES ONLY, and it is a SESSION rule (Shantanu, 4 September 2026).
 *
 * The design distinction, not a safety valve: movement is repositioning — no dice, no hidden
 * information, you can see where a cell would land — so undoing a move corrects a mis-tap.
 * Everything else is COMMITMENT: attacks roll dice, engulf consumes a target, produce changes
 * the pool. Undoing those would re-roll a bad die and turn a cooperative puzzle into
 * trial-and-error.
 *
 * Three things the ruling said to get right, each pinned below:
 *   1. SESSION rule — the engine's snapshot stack does not know action types and is frozen.
 *   2. ONE move at a time, the last first, back to the last committing action (26 December 2026;
 *      until then all the moves of the turn at once, and none once anything else was done).
 *   3. A REJECTED committing action does not end undo: nothing happened.
 *
 * Written before the implementation and run red first.
 */

import { describe, expect, it } from 'vitest';

import { canonical } from '@immunity-wars/equivalence/hash';
import { installRng, restoreRng } from '@immunity-wars/equivalence/rng';
import { MODES } from '@immunity-wars/content';
import {
  LocalSession,
  MemoryStorage,
  poolFor,
  seededDice,
  type SessionView,
} from '@immunity-wars/session';

import { clone, findResidentMeal } from './constructed.js';

async function atCommandPhase(): Promise<LocalSession> {
  const s = LocalSession.createGame(
    { difficulty: 'training' },
    { storage: new MemoryStorage(), now: () => 0 },
  );
  await s.sendAction({ action: 'draw' });
  await s.sendAction({ action: 'beginCommand' });
  return s;
}

/** Move `cell` to its first legal destination, through the selection-scoped view. */
async function moveOnce(s: LocalSession, cell = 'macrophage'): Promise<void> {
  s.setSelection({ cell, family: null, resident: null });
  const dests = (s.getView().scoped.moveDestinations ?? []) as Record<string, unknown>[];
  const d = dests[0];
  if (!d) throw new Error(`${cell} has no destination — this test cannot move`);
  const out = await s.sendAction({
    action: 'move',
    cell,
    zone: d['zone'],
    lane: d['lane'],
    organ: d['organ'],
    step: d['step'],
  });
  if (!out.ok) throw new Error(`move rejected: ${out.error ?? ''}`);
}

describe('P2.5: undo is for moves only — a session rule', () => {
  it('before any move, undo is unavailable and an undo request is rejected', async () => {
    installRng(0x51de);
    try {
      const s = await atCommandPhase();
      expect(s.getView().undo).toMatchObject({ available: false, moves: 0 });
      const out = await s.sendAction({ action: 'undo' });
      expect(out.ok).toBe(false);
      s.dispose();
    } finally {
      restoreRng();
    }
  });

  it('two moves, two undos: one step back each, to the start of the phase with AP restored', async () => {
    installRng(0x51de);
    try {
      const s = await atCommandPhase();
      const start = canonical(s.getView().game);
      const apStart = Number(s.getView().game['ap']);

      await moveOnce(s);
      const one = canonical(s.getView().game);
      await moveOnce(s);
      expect(Number(s.getView().game['ap']), 'moves should have spent AP').toBe(apStart - 2);
      expect(s.getView().undo).toMatchObject({ available: true, moves: 2 });

      expect((await s.sendAction({ action: 'undo' })).ok).toBe(true);
      expect(canonical(s.getView().game), 'the first undo takes back one move').toBe(one);
      const out = await s.sendAction({ action: 'undo' });
      expect(out.ok).toBe(true);
      expect(Number(s.getView().game['ap']), 'AP is part of the undo').toBe(apStart);
      expect(canonical(s.getView().game), 'not back at the start of the phase').toBe(start);
      expect(s.getView().undo).toMatchObject({ available: false, moves: 0 });
      s.dispose();
    } finally {
      restoreRng();
    }
  });

  it('a committing action cannot be taken back, nor what was before it; a move after it can', async () => {
    installRng(0x51de);
    try {
      const s = await atCommandPhase();
      await moveOnce(s);
      expect(s.getView().undo.available).toBe(true);
      const commit = await s.sendAction({ action: 'produce', family: 'ENV' });
      expect(commit.ok, 'the control committing action was supposed to be accepted').toBe(true);
      expect(s.getView().undo).toMatchObject({ available: false, moves: 0 });
      expect((await s.sendAction({ action: 'undo' })).ok).toBe(false);
      const made = canonical(s.getView().game);
      await moveOnce(s, 'neutrophil');
      expect(s.getView().undo, 'A MOVE AFTER AN ACTION CANNOT BE TAKEN BACK').toMatchObject({
        available: true,
        moves: 1,
      });
      expect((await s.sendAction({ action: 'undo' })).ok).toBe(true);
      expect(canonical(s.getView().game), 'the antibody stays made').toBe(made);
      expect((await s.sendAction({ action: 'undo' })).ok).toBe(false);
      s.dispose();
    } finally {
      restoreRng();
    }
  });

  it('a committing action the engine does NOT snapshot (orderAntivenom) still ends undo', async () => {
    installRng(0x51de);
    try {
      const s = await atCommandPhase();
      await moveOnce(s);
      const commit = await s.sendAction({ action: 'orderAntivenom' });
      expect(commit.ok, 'the control committing action was supposed to be accepted').toBe(true);
      expect(s.getView().undo.available).toBe(false);
      s.dispose();
    } finally {
      restoreRng();
    }
  });

  it('a REJECTED committing action does not end undo — nothing happened', async () => {
    installRng(0x51de);
    try {
      const s = await atCommandPhase();
      await moveOnce(s);
      const start = canonical(s.getView().game);
      const bad = await s.sendAction({ action: 'strike', cell: 'tcell' });
      expect(bad.ok, 'the control action was supposed to be rejected').toBe(false);
      expect(s.getView().undo).toMatchObject({ available: true, moves: 1 });
      // And the rejected produce (no family) leaves an engine snapshot behind: undo is not misled by it.
      const bad2 = await s.sendAction({ action: 'produce' });
      expect(bad2.ok).toBe(false);
      expect((await s.sendAction({ action: 'undo' })).ok).toBe(true);
      // `start` was taken after the move; the phase start is one move earlier.
      expect(canonical(s.getView().game)).not.toBe(start);
      expect(Number(s.getView().game['ap'])).toBe(6);
      s.dispose();
    } finally {
      restoreRng();
    }
  });

  it('undo is a command-phase thing: a new command phase starts clean', async () => {
    installRng(0x51de);
    try {
      const s = await atCommandPhase();
      await moveOnce(s);
      await s.sendAction({ action: 'endCommand' });
      await s.sendAction({ action: 'draw' });
      await s.sendAction({ action: 'beginCommand' });
      expect(s.getView().undo).toMatchObject({ available: false, moves: 0 });
      s.dispose();
    } finally {
      restoreRng();
    }
  });
});

describe('P2.5: selection clears at phase boundaries — in the session', () => {
  it('draw clears it; end of command clears it', async () => {
    installRng(0x51de);
    try {
      const s = LocalSession.createGame(
        { difficulty: 'training' },
        { storage: new MemoryStorage(), now: () => 0 },
      );
      s.setSelection({ cell: 'macrophage', family: null, resident: null });
      await s.sendAction({ action: 'draw' });
      expect(s.getView().selection.cell, 'draw did not clear the selection').toBeNull();

      await s.sendAction({ action: 'beginCommand' });
      s.setSelection({ cell: 'macrophage', family: null, resident: null });
      await moveOnce(s);
      expect(s.getView().selection.cell, 'a move should keep the selection (chaining)').toBe(
        'macrophage',
      );
      await s.sendAction({ action: 'endCommand' });
      expect(s.getView().selection.cell, 'end of command did not clear the selection').toBeNull();
      s.dispose();
    } finally {
      restoreRng();
    }
  });
});

/** Move `cell` to an explicit destination, through the session. */
async function moveTo(
  s: LocalSession,
  cell: string,
  d: { zone: string; lane?: string; organ?: string; step?: number },
): Promise<void> {
  const out = await s.sendAction({ action: 'move', cell, ...d });
  if (!out.ok) throw new Error(`move rejected: ${out.error ?? ''}`);
}

const cellOf = (s: LocalSession, cell: string): Record<string, unknown> =>
  (s.getView().game['cells'] as Record<string, Record<string, unknown>>)[cell] ?? {};
const residentOf = (s: LocalSession, organ: string): Record<string, unknown> =>
  (s.getView().game['residents'] as Record<string, Record<string, unknown>>)[organ] ?? {};

describe('CP3: the move class is move, hop, recall and resmove; resengulf commits', () => {
  it('two patrols unwind: the resident back at its organ, AP restored', async () => {
    installRng(0x51de);
    try {
      const s = await atCommandPhase();
      const start = canonical(s.getView().game);
      const apStart = Number(s.getView().game['ap']);
      expect((await s.sendAction({ action: 'resmove', organ: 'liver', step: 1 })).ok).toBe(true);
      expect((await s.sendAction({ action: 'resmove', organ: 'liver', step: 2 })).ok).toBe(true);
      expect(residentOf(s, 'liver')['step']).toBe(2);
      expect(Number(s.getView().game['ap'])).toBe(apStart - 2);
      expect(s.getView().undo).toMatchObject({ available: true, moves: 2 });

      expect((await s.sendAction({ action: 'undo' })).ok).toBe(true);
      expect(residentOf(s, 'liver')['step']).toBe(1);
      expect((await s.sendAction({ action: 'undo' })).ok).toBe(true);
      expect(residentOf(s, 'liver')['step']).toBe(0);
      expect(Number(s.getView().game['ap'])).toBe(apStart);
      expect(canonical(s.getView().game)).toBe(start);
      expect(s.getView().undo).toMatchObject({ available: false, moves: 0 });
      s.dispose();
    } finally {
      restoreRng();
    }
  });

  it('a hop unwinds with the moves that reached the crossing: lane and position restored', async () => {
    installRng(0x51de);
    try {
      const s = await atCommandPhase();
      const start = canonical(s.getView().game);
      // The Monocyte walks to the Nose crossing (speed 1, three moves), then slides to the Gut.
      await moveTo(s, 'macrophage', { zone: 'route', lane: 'nose', step: 1 });
      await moveTo(s, 'macrophage', { zone: 'route', lane: 'nose', step: 2 });
      await moveTo(s, 'macrophage', { zone: 'route', lane: 'nose', step: 3 });
      const hop = await s.sendAction({ action: 'hop', cell: 'macrophage', lane: 'gut' });
      expect(hop.ok, `hop rejected: ${hop.error ?? ''}`).toBe(true);
      expect(cellOf(s, 'macrophage')['lane']).toBe('gut');
      expect(cellOf(s, 'macrophage')['step']).toBe(3);
      expect(s.getView().undo).toMatchObject({ available: true, moves: 4 });

      expect((await s.sendAction({ action: 'undo' })).ok).toBe(true);
      expect(cellOf(s, 'macrophage')['lane'], 'the hop alone is taken back').toBe('nose');
      for (let k = 0; k < 3; k++) await s.sendAction({ action: 'undo' });
      expect(cellOf(s, 'macrophage')['zone']).toBe('hub');
      expect(canonical(s.getView().game)).toBe(start);
      s.dispose();
    } finally {
      restoreRng();
    }
  });

  it('a recall unwinds: back where the cell stood, AP restored', async () => {
    installRng(0x51de);
    try {
      const s = await atCommandPhase();
      const start = canonical(s.getView().game);
      const apStart = Number(s.getView().game['ap']);
      await moveTo(s, 'macrophage', { zone: 'route', lane: 'nose', step: 1 });
      expect((await s.sendAction({ action: 'recall', cell: 'macrophage' })).ok).toBe(true);
      expect(cellOf(s, 'macrophage')['zone']).toBe('hub');
      expect(Number(s.getView().game['ap'])).toBe(apStart - 2);
      expect(s.getView().undo).toMatchObject({ available: true, moves: 2 });

      await s.sendAction({ action: 'undo' });
      expect((await s.sendAction({ action: 'undo' })).ok).toBe(true);
      expect(Number(s.getView().game['ap'])).toBe(apStart);
      expect(canonical(s.getView().game)).toBe(start);
      s.dispose();
    } finally {
      restoreRng();
    }
  });

  it('resengulf ENDS undo — after the patrols that reached the meal', async () => {
    const meal = findResidentMeal();
    expect(meal, 'no reachable resident meal in the recorded games').not.toBeNull();
    if (!meal) return;
    installRng(1);
    try {
      // `from` was captured right after beginCommand: an empty engine stack, so the resumed
      // session starts with undo clean rather than conservatively unavailable.
      const s = LocalSession.resume(clone(meal.from), {
        storage: new MemoryStorage(),
        now: () => 0,
      });
      for (let k = 1; k <= meal.steps; k += 1) {
        const r = await s.sendAction({ action: 'resmove', organ: meal.organ, step: k });
        expect(r.ok, `patrol ${String(k)} rejected: ${r.error ?? ''}`).toBe(true);
      }
      expect(s.getView().undo).toMatchObject({ available: true, moves: meal.steps });
      const eat = await s.sendAction({
        action: 'resengulf',
        organ: meal.organ,
        invaderId: meal.invaderId,
      });
      expect(eat.ok, `resengulf rejected: ${eat.error ?? ''}`).toBe(true);
      const ids = ((s.getView().game['invaders'] as { id?: unknown }[]) ?? []).map((iv) => iv.id);
      expect(ids).not.toContain(meal.invaderId);
      expect(s.getView().undo).toMatchObject({ available: false, moves: 0 });
      expect((await s.sendAction({ action: 'undo' })).ok).toBe(false);
      s.dispose();
    } finally {
      restoreRng();
    }
  });

  it('a selected resident clears at the end of command, like a cell', async () => {
    installRng(0x51de);
    try {
      const s = await atCommandPhase();
      s.setSelection({ cell: null, family: null, resident: 'liver' });
      expect(s.getView().selection.resident).toBe('liver');
      await s.sendAction({ action: 'resmove', organ: 'liver', step: 1 });
      expect(s.getView().selection.resident, 'a patrol keeps the selection (chaining)').toBe(
        'liver',
      );
      await s.sendAction({ action: 'endCommand' });
      expect(s.getView().selection.resident).toBeNull();
      s.dispose();
    } finally {
      restoreRng();
    }
  });
});

describe('S25 item 2: undo says WHY it is unavailable', () => {
  it('no moves yet → no-moves; a committing action → committed, naming it; end of command → not-command', async () => {
    installRng(0x51de);
    try {
      const s = await atCommandPhase();
      expect(s.getView().undo).toMatchObject({ reason: 'no-moves', committedBy: null });
      await moveOnce(s);
      expect(s.getView().undo).toMatchObject({ reason: 'available', committedBy: null });
      const commit = await s.sendAction({ action: 'produce', family: 'ENV' });
      expect(commit.ok).toBe(true);
      expect(s.getView().undo).toMatchObject({ reason: 'committed', committedBy: 'produce' });
      await moveOnce(s, 'neutrophil');
      expect(s.getView().undo).toMatchObject({ reason: 'available', committedBy: null });
      await s.sendAction({ action: 'endCommand' });
      expect(s.getView().undo).toMatchObject({ reason: 'not-command', committedBy: null });
      s.dispose();
    } finally {
      restoreRng();
    }
  });

  it('a game resumed mid-command → resumed, until a move is made, which can be taken back', async () => {
    installRng(0x51de);
    try {
      // A session with a storage this test can read: the autosave after the move is the state
      // Continue would resume from.
      const storage = new MemoryStorage();
      const s = LocalSession.createGame({ difficulty: 'training' }, { storage, now: () => 0 });
      await s.sendAction({ action: 'draw' });
      await s.sendAction({ action: 'beginCommand' });
      await moveOnce(s);
      const saved = await storage.get('current');
      expect(saved, 'no autosave after the move').not.toBeNull();
      const s2 = LocalSession.resume(saved?.state, { storage: new MemoryStorage(), now: () => 0 });
      expect(s2.getView().undo).toMatchObject({ available: false, reason: 'resumed' });
      await moveOnce(s2, 'neutrophil');
      expect(s2.getView().undo).toMatchObject({ available: true, moves: 1 });
      expect((await s2.sendAction({ action: 'undo' })).ok).toBe(true);
      expect(s2.getView().undo).toMatchObject({ available: false, reason: 'resumed' });
      await s2.sendAction({ action: 'endCommand' });
      await s2.sendAction({ action: 'draw' });
      await s2.sendAction({ action: 'beginCommand' });
      expect(s2.getView().undo).toMatchObject({ reason: 'no-moves' });
      s.dispose();
      s2.dispose();
    } finally {
      restoreRng();
    }
  });
});

/**
 * EVERY MOVE OF MANY GAMES, TAKEN BACK. Shantanu, 26 December 2026: "Sometimes on just a move also it does
 * not allow me to undo even though I had not taken any actions." So it is not enough that the cases
 * someone thought of work: whole games are played at random, on the standard body and the whole one, and
 * after every move of every kind the game must offer to take it back, and land exactly where it was.
 */
describe('26 December 2026: any move can be taken back, in games played at random', () => {
  const said = {
    moves: 0,
    kinds: new Set<string>(),
    afterAction: 0,
    revealed: 0,
    refused: [] as string[],
    wrong: [] as string[],
  };
  const whole = (s: LocalSession): string => canonical(s.exportReportState());
  const unseen = (v: SessionView): number =>
    ((v.game['invaders'] as { unseen?: boolean }[] | undefined) ?? []).filter((i) => i.unseen)
      .length;

  it('plays them', async () => {
    const full = MODES.find((m) => m.id === 'fullBody');
    if (!full) throw new Error('no full body');
    for (let seed = 1; seed <= 60; seed++) {
      const roll = seededDice(seed * 7919);
      const pick = <T>(xs: readonly T[]): T | undefined => xs[Math.floor(roll() * xs.length)];
      const s = LocalSession.createGame(
        {
          difficulty: (['training', 'normal', 'hard'] as const)[seed % 3] ?? 'normal',
          ...(seed % 2 === 0 ? { pool: poolFor(full.packs) } : {}),
        },
        { storage: new MemoryStorage(), now: () => 0, rails: { dice: seededDice(seed) } },
      );
      for (let turn = 0; turn < 14; turn++) {
        await s.sendAction({ action: 'draw' });
        await s.sendAction({ action: 'beginCommand' });
        let acted = false;
        for (let n = 0; n < 14; n++) {
          const v = s.getView();
          if (Number(v.game['ap']) <= 0 || v.game['won'] || v.game['lost']) break;
          if (roll() < 0.25) {
            const fam = pick(['ENV', 'NAK', 'EXB', 'ICB', 'TOX', 'EUK']);
            const iv = pick((v.game['invaders'] as { id: string }[] | undefined) ?? []);
            const act = pick([
              { action: 'produce', family: fam },
              { action: 'tag', invaderId: iv?.id },
              { action: 'neutralise', invaderId: iv?.id },
              { action: 'engulf', cell: 'macrophage', invaderId: iv?.id },
            ]);
            if (act && (await s.sendAction(act)).ok) acted = true;
            continue;
          }
          const cell = pick(['macrophage', 'neutrophil', 'tcell', 'helper', 'nk', 'eosinophil']);
          const organ = pick(Object.keys((v.game['residents'] as object | undefined) ?? {})) ?? '';
          const at = residentOf(s, organ)['step'];
          s.setSelection({ cell: cell ?? null, family: null, resident: null });
          const d = pick((s.getView().scoped.moveDestinations ?? []) as Record<string, unknown>[]);
          const move = pick([
            d
              ? {
                  action: 'move',
                  cell,
                  zone: d['zone'],
                  lane: d['lane'],
                  organ: d['organ'],
                  step: d['step'],
                }
              : null,
            { action: 'recall', cell },
            { action: 'hop', cell },
            { action: 'resmove', organ, step: Number(at ?? 0) + 1 },
            { action: 'resrecall', organ },
          ]);
          if (!move) continue;
          const before = whole(s);
          const hidden = unseen(s.getView());
          if (!(await s.sendAction(move)).ok) continue;
          said.moves++;
          said.kinds.add(move.action);
          if (acted) said.afterAction++;
          const u = s.getView().undo;
          const where = `seed ${String(seed)} turn ${String(turn + 1)} ${JSON.stringify(move)}`;
          if (unseen(s.getView()) < hidden) {
            said.revealed++;
            if (u.available || u.reason !== 'revealed')
              said.wrong.push(`${where}: shown, and offered back`);
            continue;
          }
          if (!u.available) {
            said.refused.push(`${where}: ${u.reason}`);
            continue;
          }
          // Half are taken back, and half kept, so that later ones stand on a run of moves.
          if (roll() < 0.5) {
            await s.sendAction({ action: 'undo' });
            if (whole(s) !== before) said.wrong.push(where);
          }
        }
        await s.sendAction({ action: 'endCommand' });
        if (s.getView().game['won'] || s.getView().game['lost']) break;
      }
      s.dispose();
    }
    expect(said.moves).toBeGreaterThan(1500);
    expect([...said.kinds].sort()).toEqual(['hop', 'move', 'recall', 'resmove', 'resrecall']);
    expect(said.afterAction, 'moves after an antibody or an attack').toBeGreaterThan(300);
  }, 120_000);

  it('never refuses one, but where it showed what an unseen germ is', () => {
    expect(said.refused, 'A PLAIN MOVE COULD NOT BE TAKEN BACK').toEqual([]);
  });

  it('puts the game back exactly', () => {
    expect(said.wrong, 'TAKING A MOVE BACK DID NOT RESTORE THE GAME').toEqual([]);
  });

  it('a move that shows what an unseen germ is cannot be taken back, and says so', async () => {
    installRng(0x51de);
    try {
      // Only a body with the Eyes has germs that arrive unseen.
      const full = MODES.find((m) => m.id === 'fullBody');
      if (!full) throw new Error('no full body');
      const s = LocalSession.createGame(
        { difficulty: 'training', pool: poolFor(full.packs) },
        { storage: new MemoryStorage(), now: () => 0 },
      );
      await s.sendAction({ action: 'draw' });
      await s.sendAction({ action: 'beginCommand' });
      const state = s.exportReportState();
      const iv = (state['invaders'] as Record<string, unknown>[])[0];
      if (!iv) throw new Error('nothing in the body');
      Object.assign(iv, { zone: 'route', lane: 'nose', organ: null, step: 1, unseen: true });
      const t = LocalSession.resume(state, { storage: new MemoryStorage(), now: () => 0 });
      await moveTo(t, 'neutrophil', { zone: 'route', lane: 'gut', step: 1 });
      expect(t.getView().undo).toMatchObject({ available: true, moves: 1 });
      await moveTo(t, 'macrophage', { zone: 'route', lane: 'nose', step: 1 });
      expect(unseen(t.getView()), 'the cell should have seen it').toBe(0);
      expect(t.getView().undo, 'A LOOK AT A HIDDEN GERM WAS OFFERED BACK').toMatchObject({
        available: false,
        reason: 'revealed',
      });
      s.dispose();
      t.dispose();
    } finally {
      restoreRng();
    }
  });
});
