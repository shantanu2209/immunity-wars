/**
 * THE ROOM'S RULES, each held to the line of the brief it comes from (docs/PHASE3_BRIEF.md §5).
 *
 * **Both halves, as CLAUDE.md requires.** Every rule here is a rule about who may do what, and a
 * rule of that shape has two ways to be wrong: it can fail to forbid, and it can fail to permit.
 * A room that let nobody do anything would satisfy every "must be rejected" test ever written. So
 * each forbidding test has a permitting twin, and where the twin is not obvious it is named.
 *
 * **What this suite does NOT test:** whether an action is legal. That is `applyAction`'s, and the
 * corpus is its oracle. The room decides ownership only, and these tests hold exactly that line.
 */
import { moveDestinations } from '@immunity-wars/engine';
import type { GameState } from '@immunity-wars/engine';
import { BODY_ACTIONS, SEAT_OF_ACTION } from '@immunity-wars/protocol';
import { CELL_KEYS, FAMILIES } from '@immunity-wars/session-core';
import { describe, expect, it } from 'vitest';

import { createRoom, project, seatsOfMode, step, sweep } from './room.js';
import { GRACE_MS, type Inbound, type RoomState } from './types.js';

const T0 = 1_000_000;

/** Runs a script of messages from a fresh room; returns the room and the last step's output. */
function run(
  msgs: readonly Inbound[],
  now = T0,
): { room: RoomState; out: ReturnType<typeof step>['out'] } {
  let room = createRoom('ABC123', now);
  let out: ReturnType<typeof step>['out'] = [];
  for (const m of msgs) {
    const s = step(room, m, now);
    room = s.room;
    out = s.out;
  }
  return { room, out };
}

const join = (ref: string, name: string): Inbound => ({ kind: 'join', ref, name });
const seat = (ref: string, s: string): Inbound => ({ kind: 'claimSeat', ref, seat: s });
/**
 * The refusal CODES a step produced: the room sends codes, never English (P3.2). Read from both
 * places a refusal can be, since an action's refusal is a failed `result` (P3.4).
 */
type Sent = ReturnType<typeof step>['out'][number]['message'];
const refusal = (m: Sent): { code?: string; detail?: string } | null =>
  m.kind === 'error' ? m : m.kind === 'result' && !m.ok ? m : null;
const errorsOf = (out: ReturnType<typeof step>['out']): string[] =>
  out.flatMap((o) => {
    const r = refusal(o.message);
    return r ? [r.code ?? ''] : [];
  });
const detailsOf = (out: ReturnType<typeof step>['out']): (string | undefined)[] =>
  out.flatMap((o) => {
    const r = refusal(o.message);
    return r ? [r.detail] : [];
  });
const member = (room: RoomState, ref: string) => room.members.find((m) => m.ref === ref);

describe('joining', () => {
  it('makes the first member the captain', () => {
    const { room } = run([join('a', 'Kartik'), join('b', 'Shantanu')]);
    expect(room.captain).toBe('a');
    expect(room.members.map((m) => m.name)).toEqual(['Kartik', 'Shantanu']);
  });

  it('tells everyone, and the projection carries no game state at all', () => {
    const { out } = run([join('a', 'Kartik')]);
    // A join sends two things: 'joined' to the joiner alone, then the room to everyone.
    const broadcastOut = out.find((o) => o.message.kind === 'room');
    const msg = broadcastOut?.message;
    expect(broadcastOut?.to).toBe('all');
    expect(msg?.kind).toBe('room');
    if (msg?.kind !== 'room') throw new Error('expected a room message');
    expect(Object.keys(msg.room)).toEqual(['code', 'phase', 'captain', 'members', 'freeSeats']);
    expect(msg.room.freeSeats).toHaveLength(14);
  });
});

describe('what reaches a client, and what never does (P3.2, FINDINGS #77)', () => {
  it('names members by public id, and the captain by id too', () => {
    const { room } = run([join('a', 'Kartik'), join('b', 'Shantanu')]);
    const p = project(room);
    expect(p.members.map((m) => m.id)).toEqual([1, 2]);
    expect(p.captain).toBe(1);
  });

  it('never carries a ref, anywhere in anything it broadcasts', () => {
    // Refs chosen so that a match could not be a coincidence of ordinary text.
    const refA = 'p_SECRET_ref_aaaa';
    const refB = 'p_SECRET_ref_bbbb';
    let room = createRoom('ABC123', T0);
    const everything: string[] = [];
    for (const m of [
      join(refA, 'K'),
      join(refB, 'S'),
      seat(refB, 'nk'),
      { kind: 'disconnect', ref: refB } as Inbound,
      join(refB, 'S'),
    ]) {
      const st = step(room, m, T0);
      room = st.room;
      for (const o of st.out) everything.push(JSON.stringify(o.message));
    }
    const wire = everything.join('\n');
    expect(wire).not.toContain('SECRET');
  });

  it('tells a joiner its own id, and only that joiner', () => {
    const s = step(run([join('a', 'K')]).room, join('b', 'S'), T0);
    const joined = s.out.find((o) => o.message.kind === 'joined');
    expect(joined?.to).toBe('b');
    expect(joined?.message).toEqual({ kind: 'joined', id: 2 });
  });
});

describe('a seat', () => {
  it('is taken by whoever asks first, and the second asker is told who has it', () => {
    const { room, out } = run([
      join('a', 'K'),
      join('b', 'S'),
      seat('a', 'bcell'),
      seat('b', 'bcell'),
    ]);
    expect(member(room, 'a')?.seats).toEqual(['bcell']);
    expect(member(room, 'b')?.seats).toEqual([]);
    expect(errorsOf(out)).toEqual(['seatTaken']);
    expect(detailsOf(out)).toEqual(['K']);
  });

  // The permitting twin: a rule that rejected every claim would pass the test above.
  it('is taken by anyone while the room is in the lobby, captain or not', () => {
    const { room } = run([join('a', 'K'), join('b', 'S'), seat('b', 'nk'), seat('b', 'res_liver')]);
    expect(member(room, 'b')?.seats).toEqual(['nk', 'res_liver']);
  });

  it('is released by its holder', () => {
    const { room } = run([
      join('a', 'K'),
      seat('a', 'nk'),
      { kind: 'releaseSeat', ref: 'a', seat: 'nk' },
    ]);
    expect(member(room, 'a')?.seats).toEqual([]);
    expect(project(room).freeSeats).toContain('nk');
  });

  it('that does not exist is refused', () => {
    const { out } = run([join('a', 'K'), seat('a', 'pancreas')]);
    expect(errorsOf(out)).toEqual(['noSuchSeat']);
  });
});

describe('dropping is not leaving, which is the whole of ruling 4', () => {
  it('keeps an away member and their seats', () => {
    const { room } = run([
      join('a', 'K'),
      join('b', 'S'),
      seat('b', 'tcell'),
      { kind: 'disconnect', ref: 'b' },
    ]);
    expect(member(room, 'b')?.connected).toBe(false);
    expect(member(room, 'b')?.seats).toEqual(['tcell']);
  });

  it('frees the seats of a member who chooses to leave', () => {
    const { room } = run([
      join('a', 'K'),
      join('b', 'S'),
      seat('b', 'tcell'),
      { kind: 'leave', ref: 'b' },
    ]);
    expect(member(room, 'b')).toBeUndefined();
    expect(project(room).freeSeats).toContain('tcell');
  });
});

describe('the captaincy', () => {
  it('passes to the next member in join order who is connected', () => {
    const { room } = run([
      join('a', 'K'),
      join('b', 'S'),
      join('c', 'T'),
      { kind: 'disconnect', ref: 'a' },
    ]);
    expect(room.captain).toBe('b');
  });

  it('does not come back when the old captain returns', () => {
    const { room } = run([
      join('a', 'K'),
      join('b', 'S'),
      { kind: 'disconnect', ref: 'a' },
      join('a', 'K'),
    ]);
    expect(room.captain).toBe('b');
    expect(member(room, 'a')?.connected).toBe(true);
  });

  it('skips an away member and takes the next one', () => {
    const { room } = run([
      join('a', 'K'),
      join('b', 'S'),
      join('c', 'T'),
      { kind: 'disconnect', ref: 'b' },
      { kind: 'disconnect', ref: 'a' },
    ]);
    expect(room.captain).toBe('c');
  });

  it('is nobody in a room where nobody is connected', () => {
    const { room } = run([join('a', 'K'), { kind: 'disconnect', ref: 'a' }]);
    expect(room.captain).toBeNull();
  });
});

describe('the captain reassigning seats', () => {
  const away = (): RoomState =>
    run([join('a', 'K'), join('b', 'S'), seat('b', 'helper'), { kind: 'disconnect', ref: 'b' }])
      .room;

  it("hands an away member's seat to someone present", () => {
    const s = step(away(), { kind: 'assignSeat', ref: 'a', seat: 'helper', to: 1 }, T0);
    expect(member(s.room, 'a')?.seats).toEqual(['helper']);
    expect(member(s.room, 'b')?.seats).toEqual([]);
  });

  it('frees it instead, when the table wants it free', () => {
    const s = step(away(), { kind: 'assignSeat', ref: 'a', seat: 'helper', to: null }, T0);
    expect(project(s.room).freeSeats).toContain('helper');
  });

  it('cannot take a seat from someone who is HERE — the ruling is about waiting, not overruling', () => {
    const room = run([join('a', 'K'), join('b', 'S'), seat('b', 'helper')]).room;
    const s = step(room, { kind: 'assignSeat', ref: 'a', seat: 'helper', to: 1 }, T0);
    expect(errorsOf(s.out)).toEqual(['seatHeldByPresent']);
    expect(member(s.room, 'b')?.seats).toEqual(['helper']);
  });

  it('cannot be done by anyone else', () => {
    const s = step(away(), { kind: 'assignSeat', ref: 'b', seat: 'helper', to: 2 }, T0);
    expect(errorsOf(s.out)).toEqual(['notCaptain']);
  });

  it('cannot hand a seat to someone who is away either', () => {
    const room = run([
      join('a', 'K'),
      join('b', 'S'),
      join('c', 'T'),
      seat('b', 'helper'),
      { kind: 'disconnect', ref: 'b' },
      { kind: 'disconnect', ref: 'c' },
    ]).room;
    const s = step(room, { kind: 'assignSeat', ref: 'a', seat: 'helper', to: 3 }, T0);
    expect(errorsOf(s.out)).toEqual(['memberAway']);
  });
});

describe('rejoining', () => {
  it('restores the member and the seats still theirs', () => {
    const { room } = run([
      join('a', 'K'),
      join('b', 'S'),
      seat('b', 'eosinophil'),
      { kind: 'disconnect', ref: 'b' },
      join('b', 'S'),
    ]);
    expect(member(room, 'b')?.connected).toBe(true);
    expect(member(room, 'b')?.seats).toEqual(['eosinophil']);
  });

  it('gives back nothing that was reassigned while away, and says so by silence', () => {
    let room = run([
      join('a', 'K'),
      join('b', 'S'),
      seat('b', 'eosinophil'),
      { kind: 'disconnect', ref: 'b' },
    ]).room;
    room = step(room, { kind: 'assignSeat', ref: 'a', seat: 'eosinophil', to: 1 }, T0).room;
    room = step(room, join('b', 'S'), T0).room;
    expect(member(room, 'b')?.seats).toEqual([]);
    expect(member(room, 'a')?.seats).toEqual(['eosinophil']);
  });

  it('keeps the join order it first had, so succession cannot be gamed by reconnecting', () => {
    const { room } = run([
      join('a', 'K'),
      join('b', 'S'),
      { kind: 'disconnect', ref: 'b' },
      join('b', 'S'),
    ]);
    expect(member(room, 'b')?.joinOrder).toBe(2);
  });
});

describe('the grace period', () => {
  it('holds a room whose last member has just gone', () => {
    const room = run([join('a', 'K'), { kind: 'disconnect', ref: 'a' }]).room;
    expect(room.emptySince).toBe(T0);
    expect(sweep(room, T0 + GRACE_MS - 1)).not.toBeNull();
  });

  it('discards it once the period is up', () => {
    const room = run([join('a', 'K'), { kind: 'disconnect', ref: 'a' }]).room;
    expect(sweep(room, T0 + GRACE_MS)).toBeNull();
  });

  it('never discards a room somebody is in, however old', () => {
    const room = run([join('a', 'K')]).room;
    expect(room.emptySince).toBeNull();
    expect(sweep(room, T0 + GRACE_MS * 1000)).not.toBeNull();
  });

  it('starts again from the moment the LAST connection goes, not the first', () => {
    let room = run([join('a', 'K'), join('b', 'S')]).room;
    room = step(room, { kind: 'disconnect', ref: 'a' }, T0).room;
    room = step(room, { kind: 'disconnect', ref: 'b' }, T0 + 5000).room;
    expect(room.emptySince).toBe(T0 + 5000);
    expect(sweep(room, T0 + GRACE_MS)).not.toBeNull();
  });

  it('clears when somebody comes back', () => {
    let room = run([join('a', 'K'), { kind: 'disconnect', ref: 'a' }]).room;
    room = step(room, join('a', 'K'), T0 + 1000).room;
    expect(room.emptySince).toBeNull();
  });
});

describe('starting the game', () => {
  const seated = (): RoomState =>
    run([join('a', 'K'), join('b', 'S'), seat('a', 'bcell'), seat('b', 'neutrophil')]).room;

  it("is the captain's to do, and hands the engine the seats as owners", () => {
    const s = step(seated(), { kind: 'start', ref: 'a', difficulty: 'training' }, T0);
    expect(s.room.phase).toBe('playing');
    const g = s.room.game as Record<string, unknown>;
    expect(g['multiplayer']).toBe(true);
    // Public ids, never refs: the engine projects these into every view (FINDINGS #77).
    expect(g['captain']).toBe('m1');
    expect(g['owner']).toEqual({ bcell: 'm1', neutrophil: 'm2' });
    expect(s.out.some((o) => o.message.kind === 'view')).toBe(true);
  });

  it("is nobody else's", () => {
    const s = step(seated(), { kind: 'start', ref: 'b', difficulty: 'training' }, T0);
    expect(errorsOf(s.out)).toEqual(['notCaptain']);
  });

  it('needs somebody seated', () => {
    const room = run([join('a', 'K')]).room;
    const s = step(room, { kind: 'start', ref: 'a', difficulty: 'training' }, T0);
    expect(errorsOf(s.out)).toEqual(['nobodySeated']);
  });

  it('closes the lobby: seats are not claimed once it has begun', () => {
    const started = step(seated(), { kind: 'start', ref: 'a', difficulty: 'training' }, T0).room;
    const s = step(started, seat('b', 'nk'), T0);
    expect(errorsOf(s.out)).toEqual(['lobbyClosed']);
  });
});

describe('the way the room plays (docs/LOOK_PLAN.md section 52, the fourth foundation)', () => {
  const seated = (): RoomState =>
    run([join('a', 'K'), join('b', 'S'), seat('a', 'bcell'), seat('b', 'neutrophil')]).room;
  const told = (out: ReturnType<typeof step>['out']) =>
    out.flatMap((o) => (o.message.kind === 'room' ? [o.message.room] : []))[0];

  it('PASSES: a start that names no mode plays the standard game, and tells the table so', () => {
    const s = step(seated(), { kind: 'start', ref: 'a', difficulty: 'training' }, T0);
    expect(s.room.phase).toBe('playing');
    expect(s.room.mode).toBe('standard');
    expect(told(s.out)?.mode).toBe('standard');
    expect(told(s.out)?.packs).toEqual(['core']);
  });

  it('PASSES: naming the standard game is the same as naming none', () => {
    const s = step(seated(), { kind: 'start', ref: 'a', difficulty: 'hard', mode: 'standard' }, T0);
    expect(s.room.phase).toBe('playing');
    expect(s.room.mode).toBe('standard');
  });

  it('says no mode before the first start', () => {
    expect(project(seated()).mode).toBeUndefined();
    expect(project(seated()).packs).toBeUndefined();
  });

  it('FIRES: refuses a mode the content does not have, and starts nothing', () => {
    const s = step(
      seated(),
      { kind: 'start', ref: 'a', difficulty: 'training', mode: 'nowhere' },
      T0,
    );
    expect(errorsOf(s.out), 'A ROOM STARTED A MODE IT CANNOT PLAY').toEqual(['noSuchMode']);
    expect(s.room.phase).toBe('lobby');
    expect(s.room.mode).toBeNull();
  });

  it('FIRES: refuses a mode that is not played together: the lesson is a game alone', () => {
    const s = step(
      seated(),
      { kind: 'start', ref: 'a', difficulty: 'training', mode: 'lesson' },
      T0,
    );
    expect(errorsOf(s.out), 'A ROOM STARTED A MODE IT CANNOT PLAY').toEqual(['noSuchMode']);
  });
});

describe('every player but the captain holds a piece (v4, ruled 26 September 2026)', () => {
  const start: Inbound = { kind: 'start', ref: 'a', difficulty: 'training' };

  it('refuses the start while a connected player other than the captain holds none, and names them', () => {
    const room = run([
      join('a', 'K'),
      join('b', 'S'),
      join('c', 'R'),
      seat('a', 'bcell'),
      seat('b', 'nk'),
    ]).room;
    const s = step(room, start, T0);
    expect(errorsOf(s.out)).toEqual(['someoneUnseated']);
    expect(detailsOf(s.out)).toEqual(['R']);
    expect(s.room.phase).toBe('lobby');
  });

  // THE PERMITTING HALVES: the rule must let through what it was ruled to let through.
  it('lets the captain hold none', () => {
    const room = run([join('a', 'K'), join('b', 'S'), seat('b', 'nk')]).room;
    const s = step(room, start, T0);
    expect(s.room.phase).toBe('playing');
    const g = s.room.game as Record<string, unknown>;
    expect(g['captain']).toBe('m1');
    expect(g['players']).toEqual(['m1', 'm2']);
  });

  it('counts a resident as a piece', () => {
    const room = run([
      join('a', 'K'),
      join('b', 'S'),
      seat('a', 'bcell'),
      seat('b', 'res_liver'),
    ]).room;
    expect(step(room, start, T0).room.phase).toBe('playing');
  });

  it('leaves out a player who is away and holds nothing, who is then a newcomer to a game under way', () => {
    const lobby = run([
      join('a', 'K'),
      join('b', 'S'),
      join('c', 'R'),
      seat('a', 'bcell'),
      seat('b', 'nk'),
      { kind: 'disconnect', ref: 'c' },
    ]).room;
    const s = step(lobby, start, T0);
    expect(s.room.phase).toBe('playing');
    expect(s.room.members.map((m) => m.ref)).toEqual(['a', 'b']);
    expect((s.room.game as Record<string, unknown>)['players']).toEqual(['m1', 'm2']);
    const back = step(s.room, join('c', 'R'), T0);
    expect(errorsOf(back.out)).toEqual(['lobbyClosed']);
  });

  it('keeps a player who is away and holds a piece: their seats are theirs, as in any drop', () => {
    const lobby = run([
      join('a', 'K'),
      join('b', 'S'),
      seat('a', 'bcell'),
      seat('b', 'nk'),
      { kind: 'disconnect', ref: 'b' },
    ]).room;
    const s = step(lobby, start, T0);
    expect(s.room.phase).toBe('playing');
    expect((s.room.game as Record<string, unknown>)['owner']).toEqual({ bcell: 'm1', nk: 'm2' });
  });
});

describe('a room holds at most fifteen (v4, ruled 26 September 2026)', () => {
  const fifteen = (): RoomState =>
    run(Array.from({ length: 15 }, (_, i) => join(`r${String(i)}`, `P${String(i)}`))).room;

  it('admits the fifteenth and refuses the sixteenth, to them alone', () => {
    expect(fifteen().members).toHaveLength(15);
    const s = step(fifteen(), join('late', 'L'), T0);
    expect(s.out).toEqual([{ to: 'late', message: { kind: 'error', code: 'roomFull' } }]);
    expect(s.room.members).toHaveLength(15);
  });

  // THE PERMITTING HALF: a member of a full room who dropped is not a newcomer.
  it('still lets a member of a full room back in', () => {
    const away = step(fifteen(), { kind: 'disconnect', ref: 'r7' }, T0).room;
    const back = step(away, join('r7', 'P7'), T0);
    expect(errorsOf(back.out)).toEqual([]);
    expect(back.room.members.find((m) => m.ref === 'r7')?.connected).toBe(true);
  });
});

describe('a room for the full body (ruled 22 December 2026, docs/LOOK_PLAN.md section 84)', () => {
  const full = (): RoomState => createRoom('FULL01', T0, 'fullBody');
  const runIn = (room0: RoomState, msgs: readonly Inbound[]): ReturnType<typeof step> => {
    let s: ReturnType<typeof step> = { room: room0, out: [] };
    for (const m of msgs) s = step(s.room, m, T0);
    return s;
  };

  it('offers the seven cells and a resident for each of the sixteen organs', () => {
    expect(seatsOfMode('fullBody')).toHaveLength(23);
    expect(seatsOfMode('newborn')).toHaveLength(23);
    expect(seatsOfMode('weakened')).toHaveLength(23);
    const p = project(runIn(full(), [join('a', 'K')]).room);
    expect(p.seats, 'A FULL-BODY ROOM DOES NOT OFFER ITS SEATS').toHaveLength(23);
    expect(p.freeSeats).toContain('res_skin');
    expect(p.freeSeats).toContain('res_throat');
    expect(p.mode).toBe('fullBody');
  });

  it("leaves today's room exactly as it was: fourteen seats, and no seats or mode said", () => {
    const p = project(run([join('a', 'K')]).room);
    expect(p.freeSeats).toHaveLength(14);
    expect(p.seats).toBeUndefined();
    expect(p.mode).toBeUndefined();
    expect(errorsOf(run([join('a', 'K'), seat('a', 'res_skin')]).out)).toEqual(['noSuchSeat']);
    // A mode the room cannot play is made as today's room.
    expect(createRoom('X', T0, 'lesson').seats).toHaveLength(14);
    expect(createRoom('X', T0, 'standard').body).toBeNull();
  });

  it('admits the twenty-third and refuses the twenty-fourth', () => {
    const msgs = Array.from({ length: 23 }, (_, i) => join(`r${String(i)}`, `P${String(i)}`));
    const room = runIn(full(), msgs).room;
    expect(room.members).toHaveLength(23);
    const s = step(room, join('late', 'L'), T0);
    expect(errorsOf(s.out)).toEqual(['roomFull']);
  });

  it("plays its own mode, made of its packs, with the new organs' residents held", () => {
    const s = runIn(full(), [
      join('a', 'K'),
      join('b', 'S'),
      seat('a', 'res_skin'),
      seat('b', 'nk'),
      { kind: 'start', ref: 'a', difficulty: 'normal' },
    ]);
    expect(errorsOf(s.out)).toEqual([]);
    expect(s.room.mode).toBe('fullBody');
    const g = s.room.game as { residents: Record<string, unknown>; owner: Record<string, string> };
    expect(Object.keys(g.residents)).toContain('skin');
    expect(Object.keys(g.residents)).toContain('throat');
    expect(g.owner['res_skin']).toBe('m1');
    expect(g.owner['nk']).toBe('m2');
  });

  it('gives the captain every seat nobody holds when the game starts (section 85)', () => {
    const s = runIn(full(), [
      join('a', 'K'),
      join('b', 'S'),
      seat('b', 'nk'),
      { kind: 'start', ref: 'a', difficulty: 'normal' },
    ]);
    expect(errorsOf(s.out)).toEqual([]);
    const owner = (s.room.game as { owner: Record<string, string> }).owner;
    const byCaptain = Object.entries(owner).filter(([, who]) => who === 'm1');
    expect(byCaptain, 'THE CAPTAIN DID NOT TAKE THE SEATS NOBODY HELD').toHaveLength(22);
    expect(owner['nk']).toBe('m2');
    expect(owner['res_throat']).toBe('m1');
    // Today's room leaves an unheld seat unheld.
    const today = run([
      join('a', 'K'),
      join('b', 'S'),
      seat('b', 'nk'),
      { kind: 'start', ref: 'a', difficulty: 'normal' },
    ]);
    const owner2 = (today.room.game as { owner: Record<string, string> }).owner;
    expect(Object.values(owner2).filter((who) => who === 'm1')).toHaveLength(0);
  });

  it('plays the weakened body on Hard, whatever the captain asked', () => {
    const s = runIn(createRoom('W', T0, 'weakened'), [
      join('a', 'K'),
      seat('a', 'bcell'),
      { kind: 'start', ref: 'a', difficulty: 'training' },
    ]);
    expect((s.room.game as { difficulty: string }).difficulty).toBe('hard');
  });

  it("refuses another mode in a full-body room, and the full body in today's room", () => {
    const inFull = runIn(full(), [
      join('a', 'K'),
      seat('a', 'bcell'),
      { kind: 'start', ref: 'a', difficulty: 'normal', mode: 'standard' },
    ]);
    expect(errorsOf(inFull.out)).toEqual(['noSuchMode']);
    const inToday = run([
      join('a', 'K'),
      seat('a', 'bcell'),
      { kind: 'start', ref: 'a', difficulty: 'normal', mode: 'fullBody' },
    ]);
    expect(errorsOf(inToday.out), "TODAY'S ROOM STARTED THE FULL BODY").toEqual(['noSuchMode']);
  });

  it('lets only the holder of a new resident act for it', () => {
    const s = runIn(full(), [
      join('a', 'K'),
      join('b', 'S'),
      seat('a', 'res_skin'),
      seat('b', 'nk'),
      { kind: 'start', ref: 'a', difficulty: 'normal' },
    ]);
    const theirs = step(
      s.room,
      { kind: 'action', ref: 'b', id: 1, action: { action: 'resmove', organ: 'skin', step: 1 } },
      T0,
    );
    expect(refusal(theirs.out.at(-1)?.message as Sent)?.code).toBe('notYourPiece');
  });
});

describe('arriving after the game has started (P3.4)', () => {
  const started = (): RoomState =>
    step(
      run([join('a', 'K'), join('b', 'S'), seat('a', 'bcell'), seat('b', 'nk')]).room,
      { kind: 'start', ref: 'a', difficulty: 'training' },
      T0,
    ).room;

  it('hands a rejoining member the board, addressed to them alone', () => {
    const away = step(started(), { kind: 'disconnect', ref: 'b' }, T0).room;
    const s = step(away, join('b', 'S'), T0);
    const views = s.out.filter((o) => o.message.kind === 'view');
    // Without it they see nothing until somebody acts, and a table waiting on them will not.
    expect(views.map((o) => o.to)).toContain('b');
  });

  // RULED 25 September 2026 (brief review R2, FINDINGS #86): the engine fixes its players at the
  // start, so a newcomer could be seated but never given Action Points or the captaincy. P3.4 let
  // them in and handed them the board; they are now refused, and play the next game.
  it('refuses a NEW member once the game has started, and shows them nothing of it', () => {
    const before = started();
    const s = step(before, join('c', 'T'), T0);
    expect(s.out).toEqual([{ to: 'c', message: { kind: 'error', code: 'lobbyClosed' } }]);
    expect(s.room.members.map((m) => m.ref)).toEqual(['a', 'b']);
  });

  // The permitting twin: refusing newcomers must not refuse the people already in the game.
  it('still lets a member who dropped back in, with their seats', () => {
    const away = step(started(), { kind: 'disconnect', ref: 'b' }, T0).room;
    const back = step(away, join('b', 'S'), T0).room;
    expect(back.members.find((m) => m.ref === 'b')).toMatchObject({
      connected: true,
      seats: ['nk'],
    });
  });

  // The permitting twin's mirror: there is no board in the lobby, so nothing is sent.
  it('sends no view to someone joining the lobby', () => {
    const s = step(run([join('a', 'K')]).room, join('b', 'S'), T0);
    expect(s.out.some((o) => o.message.kind === 'view')).toBe(false);
  });
});

describe('an action', () => {
  const playing = (): RoomState => {
    const room = run([
      join('a', 'K'),
      join('b', 'S'),
      seat('a', 'bcell'),
      seat('b', 'neutrophil'),
    ]).room;
    return step(room, { kind: 'start', ref: 'a', difficulty: 'training' }, T0).room;
  };

  it("is refused when the sender does not hold that seat: ownership is the room's business", () => {
    const s = step(
      playing(),
      { kind: 'action', id: 1, ref: 'b', action: { action: 'move', cell: 'bcell' } },
      T0,
    );
    expect(errorsOf(s.out)).toEqual(['notYourPiece']);
  });

  // The permitting twin, and it matters: a room that refused every action would pass the test
  // above. The draw belongs to no seat, so it is the action that proves the path is open.
  it('reaches the engine when the room has no objection', () => {
    const s = step(playing(), { kind: 'action', id: 1, ref: 'a', action: { action: 'draw' } }, T0);
    expect(errorsOf(s.out)).toEqual([]);
    expect(s.out.some((o) => o.message.kind === 'view')).toBe(true);
  });

  it("is the ENGINE's to refuse when it is illegal, and the room passes that refusal on", () => {
    // Nothing is drawn yet, so commanding is the engine's to reject — not the room's.
    const s = step(
      playing(),
      { kind: 'action', id: 1, ref: 'a', action: { action: 'beginCommand' } },
      T0,
    );
    // The engine said no, in its own words, which the client renders through the engine
    // catalogue as single player does.
    expect(errorsOf(s.out)).toEqual(['engine']);
    expect(detailsOf(s.out)[0]).toBeTruthy();
  });

  /*
   * FINDINGS #94, THE RELAY'S HALF (ruled 30 September 2026). `a` is the captain and holds the
   * B-Cell; `b` holds the Neutrophil. The engine needs no `cell` for these actions, so until this
   * the room read none and let them through from anyone. Each refusal has its permitting twin: an
   * action that reaches the ENGINE, whose own refusal (nothing is drawn yet) shows the room had none.
   */
  const act = (ref: string, action: Record<string, unknown>): string[] =>
    errorsOf(step(playing(), { kind: 'action', id: 1, ref, action }, T0).out);

  it("an action that can only be one piece's is refused from anyone who does not hold that piece, though it names none", () => {
    // Everything in the table but `net`, which is b's own.
    const notBs = Object.keys(SEAT_OF_ACTION).filter((n) => n !== 'net');
    expect(notBs.length).toBeGreaterThanOrEqual(6);
    for (const name of notBs) {
      expect(act('b', { action: name, family: 'ENV', invaderId: 'i1' }), name).toEqual([
        'notYourPiece',
      ]);
    }
    // And the B-Cell's player cannot throw the Neutrophil's NET.
    expect(act('a', { action: 'net' })).toEqual(['notYourPiece']);
  });

  it('naming a piece the sender does hold does not make the action theirs', () => {
    // Engulf is the Monocyte's alone; b holds the Neutrophil and says so.
    expect(act('b', { action: 'engulf', cell: 'neutrophil', invaderId: 'i1' })).toEqual([
      'notYourPiece',
    ]);
  });

  it("the piece's own player reaches the engine with the same actions", () => {
    expect(act('a', { action: 'produce', family: 'ENV' })).toEqual(['engine']);
    expect(act('b', { action: 'net' })).toEqual(['engine']);
  });

  it("the body's actions are refused from anyone but the captain", () => {
    expect(BODY_ACTIONS.size).toBe(10);
    for (const name of BODY_ACTIONS) {
      expect(
        act('b', { action: name, disease: 'Influenza', invaderId: 'i1', ap: 1, lane: 'nose' }),
        name,
      ).toEqual(['notCaptain']);
    }
  });

  it("the captain reaches the engine with the body's actions", () => {
    for (const name of BODY_ACTIONS) {
      expect(
        act('a', { action: name, disease: 'Influenza', invaderId: 'i1', ap: 1, lane: 'nose' }),
        name,
      ).toEqual(['engine']);
    }
  });

  it("cannot smuggle someone else's pid inside the action: the room stamps the sender's own", () => {
    // 'b' asks to begin command as the captain 'a'. The engine gives beginCommand to the captain
    // only, so if the smuggled pid won, this would be accepted.
    const drawn = step(
      playing(),
      { kind: 'action', id: 1, ref: 'a', action: { action: 'draw' } },
      T0,
    ).room;
    const s = step(
      drawn,
      { kind: 'action', id: 1, ref: 'b', action: { action: 'beginCommand', pid: 'a' } },
      T0,
    );
    expect(errorsOf(s.out)).toEqual(['engine']);
  });

  it('is refused before the game starts', () => {
    const room = run([join('a', 'K')]).room;
    const s = step(room, { kind: 'action', id: 1, ref: 'a', action: { action: 'draw' } }, T0);
    expect(errorsOf(s.out)).toEqual(['notStarted']);
  });

  it('is refused from someone who is not in the room at all', () => {
    const s = step(playing(), { kind: 'action', id: 1, ref: 'z', action: { action: 'draw' } }, T0);
    expect(errorsOf(s.out)).toEqual(['notInRoom']);
  });

  // PROTOCOL v2 (P3.4): every action is answered, by its own id, to its sender alone.
  it('is answered with a result carrying its own id, to the sender alone, after the view', () => {
    const s = step(playing(), { kind: 'action', id: 42, ref: 'a', action: { action: 'draw' } }, T0);
    const results = s.out.filter((o) => o.message.kind === 'result');
    expect(results).toEqual([{ to: 'a', message: { kind: 'result', id: 42, ok: true } }]);
    // Last, so a sender whose promise resolves on it already holds the view the action caused.
    expect(s.out.findIndex((o) => o.message.kind === 'result')).toBeGreaterThan(
      s.out.findIndex((o) => o.message.kind === 'view'),
    );
  });

  // Found by the first run against the live relay (P3.5): the room's end came AFTER the result, so
  // a client whose promise had resolved still thought the game was on, and acted into an ended room.
  it('is answered last even when it ends the game, after the room says so', () => {
    let room = playing();
    let ending: ReturnType<typeof step> | null = null;
    for (let turn = 0; turn < 80 && ending === null; turn += 1) {
      for (const action of ['draw', 'beginCommand', 'confirmAllocation', 'endCommand']) {
        const s = step(room, { kind: 'action', id: turn, ref: 'a', action: { action } }, T0);
        room = s.room;
        if (room.phase === 'ended') {
          ending = s;
          break;
        }
      }
    }
    // Not vacuous: a game that nobody defends does end.
    if (ending === null) throw new Error('no game ended in 80 turns');
    const kinds = ending.out.map((o) => o.message.kind);
    expect(kinds[kinds.length - 1]).toBe('result');
    const ended = ending.out.find((o) => o.message.kind === 'room')?.message;
    expect(ended?.kind === 'room' && ended.room.phase).toBe('ended');
  });

  it('is answered by id when refused too, and a refusal is never an `error`', () => {
    const s = step(playing(), { kind: 'action', id: 7, ref: 'z', action: { action: 'draw' } }, T0);
    expect(s.out).toEqual([
      { to: 'z', message: { kind: 'result', id: 7, ok: false, code: 'notInRoom' } },
    ]);
  });

  it('carries every scoped answer beside the view, for every cell and every family', () => {
    const s = step(playing(), { kind: 'action', id: 1, ref: 'a', action: { action: 'draw' } }, T0);
    const view = s.out.find((o) => o.message.kind === 'view')?.message;
    if (view?.kind !== 'view') throw new Error('no view');
    expect(Object.keys(view.scoped.moveDestinations)).toEqual([...CELL_KEYS]);
    expect(Object.keys(view.scoped.productionDetail)).toEqual([...FAMILIES]);
    expect(Object.keys(view.queries).length).toBeGreaterThan(0);
  });
});

describe('undo, played together (v4, ruled 27 September 2026)', () => {
  type Act = Record<string, unknown>;
  const act = (room: RoomState, ref: string, action: Act, id = 1) =>
    step(room, { kind: 'action', id, ref, action }, T0);
  const game = (room: RoomState): GameState => room.game as GameState;
  const budget = (room: RoomState, pid: string): number =>
    (game(room).apBudget as Record<string, number>)[pid] ?? 0;
  const where = (room: RoomState, cell: string): string =>
    JSON.stringify((game(room).cells as unknown as Record<string, unknown>)[cell]);
  /** A legal move off the bloodstream for `cell`, read from the room's own game. */
  const moveOf = (room: RoomState, cell: string): Act => {
    const d = (
      moveDestinations(game(room), cell as never) as unknown as Record<string, unknown>[]
    ).find((x) => x['zone'] !== 'hub');
    if (!d) throw new Error(`no move for ${cell}`);
    return {
      action: 'move',
      cell,
      zone: d['zone'],
      lane: d['lane'],
      organ: d['organ'],
      step: d['step'],
    };
  };
  const viewUndo = (out: ReturnType<typeof step>['out']) => {
    const v = out.find((o) => o.message.kind === 'view')?.message;
    return v?.kind === 'view' ? v.undo : 'no view';
  };
  // THE ROOM CHANGES ITS GAME IN PLACE: every RoomState here shares one game object, so a value is
  // read the moment it is wanted, and never later from a room held earlier.
  /** Command, with 2 of the captain's points handed to b, who holds the NK cell. */
  const commanding = (): RoomState => {
    let room = run([join('a', 'K'), join('b', 'S'), seat('a', 'macrophage'), seat('b', 'nk')]).room;
    room = step(room, { kind: 'start', ref: 'a', difficulty: 'training' }, T0).room;
    for (const a of [
      { action: 'draw' },
      { action: 'beginCommand' },
      { action: 'allocateAP', toPid: 'm2', amount: 2 },
      { action: 'confirmAllocation' },
    ])
      room = act(room, 'a', a).room;
    return room;
  };

  it("takes back a player's own moves, and their Action Points with them", () => {
    const before = commanding();
    const at = where(before, 'nk');
    const points = budget(before, 'm2');
    expect(points).toBe(2);
    let room = act(before, 'b', moveOf(before, 'nk')).room;
    room = act(room, 'b', moveOf(room, 'nk'), 2).room;
    expect(budget(room, 'm2')).toBe(points - 2);
    expect(where(room, 'nk')).not.toBe(at);
    const s = act(room, 'b', { action: 'undo' }, 3);
    expect(errorsOf(s.out)).toEqual([]);
    expect(where(s.room, 'nk')).toBe(at);
    expect(budget(s.room, 'm2')).toBe(points);
    expect(viewUndo(s.out)).toBeNull();
  });

  it('tells everyone whose moves an undo would take back, and how many', () => {
    const before = commanding();
    const one = act(before, 'b', moveOf(before, 'nk'));
    expect(viewUndo(one.out)).toEqual({ member: 2, moves: 1 });
    const two = act(one.room, 'b', moveOf(one.room, 'nk'), 2);
    expect(viewUndo(two.out)).toEqual({ member: 2, moves: 2 });
  });

  it("refuses another player's undo, and leaves the moves where they are", () => {
    const before = commanding();
    const moved = act(before, 'b', moveOf(before, 'nk')).room;
    const there = where(moved, 'nk');
    const s = act(moved, 'a', { action: 'undo' }, 2);
    expect(errorsOf(s.out)).toEqual(['nothingToUndo']);
    expect(where(s.room, 'nk')).toBe(there);
  });

  it('refuses an undo once someone else has acted since', () => {
    const before = commanding();
    let room = act(before, 'b', moveOf(before, 'nk')).room;
    const other = act(room, 'a', moveOf(room, 'macrophage'), 2);
    expect(errorsOf(other.out)).toEqual([]);
    room = other.room;
    const there = where(room, 'nk');
    const s = act(room, 'b', { action: 'undo' }, 3);
    expect(errorsOf(s.out)).toEqual(['nothingToUndo']);
    expect(where(s.room, 'nk')).toBe(there);
  });

  it('survives a refused action in between: nothing changed, so there is nothing to lose', () => {
    const before = commanding();
    const at = where(before, 'nk');
    const points = budget(before, 'm2');
    let room = act(before, 'b', moveOf(before, 'nk')).room;
    const refused = act(room, 'b', { action: 'move', cell: 'nk', zone: 'nowhere' }, 2);
    expect(errorsOf(refused.out)).not.toEqual([]);
    room = refused.room;
    const s = act(room, 'b', { action: 'undo' }, 3);
    expect(errorsOf(s.out)).toEqual([]);
    expect(where(s.room, 'nk')).toBe(at);
    expect(budget(s.room, 'm2')).toBe(points);
  });

  it('has nothing to take back before anyone moves', () => {
    const s = act(commanding(), 'b', { action: 'undo' });
    expect(errorsOf(s.out)).toEqual(['nothingToUndo']);
  });
});

describe("the table's fixed messages (protocol v3)", () => {
  const say = (ref: string, message: string): Inbound => ({ kind: 'say', ref, message });

  it('go to everyone, the sender included, with who said them by public id and never a ref', () => {
    const { out } = run([join('a', 'K'), join('b', 'S'), say('b', 'wait')]);
    expect(out).toEqual([{ to: 'all', message: { kind: 'said', from: 2, message: 'wait' } }]);
  });

  it('are only the ones on the list: an id the room does not know is refused, and reaches nobody', () => {
    const { out } = run([join('a', 'K'), join('b', 'S'), say('b', 'laterMessage')]);
    expect(errorsOf(out)).toEqual(['noSuchMessage']);
    expect(out.every((o) => o.to === 'b')).toBe(true);
  });

  it('a signal is about a germ in the body, and nothing else can be pointed at', () => {
    const start: Inbound[] = [
      join('a', 'K'),
      join('b', 'S'),
      seat('a', 'bcell'),
      seat('b', 'tcell'),
      { kind: 'start', ref: 'a', difficulty: 'training' },
      { kind: 'action', ref: 'a', id: 1, action: { action: 'draw' } },
    ];
    const { room } = run(start);
    const germ = (room.game as { invaders: { id: string }[] }).invaders[0]?.id ?? '';
    expect(germ).not.toBe('');
    const point = (message: string, about?: string): readonly { message: unknown }[] =>
      step(room, { kind: 'say', ref: 'b', message, about }, 0).out;
    expect(point('help', germ)).toEqual([
      { to: 'all', message: { kind: 'said', from: 2, message: 'help', about: germ } },
    ]);
    for (const [m, at] of [
      ['help', 'i99999'],
      ['help', undefined],
      ['wait', germ],
    ] as const)
      expect(point(m, at), 'A SIGNAL ABOUT NOTHING IN THE BODY WAS PASSED ON').toEqual([
        { to: 'b', message: expect.objectContaining({ kind: 'error', code: 'noSuchMessage' }) },
      ]);
  });

  it('are refused from anyone not in the room', () => {
    const { out } = run([join('a', 'K'), say('z', 'wait')]);
    expect(errorsOf(out)).toEqual(['notInRoom']);
  });

  it('work in the lobby and in the game alike', () => {
    const lobby = run([join('a', 'K'), say('a', 'ready')]);
    expect(lobby.out[0]?.message).toMatchObject({ kind: 'said', message: 'ready' });
    const game = run([
      join('a', 'K'),
      seat('a', 'bcell'),
      { kind: 'start', ref: 'a', difficulty: 'training' },
      say('a', 'goodMove'),
    ]);
    expect(game.room.phase).toBe('playing');
    expect(game.out[0]?.message).toMatchObject({ kind: 'said', from: 1, message: 'goodMove' });
  });
});

describe('the reducer itself', () => {
  it('never mutates the room it was given', () => {
    const before = run([join('a', 'K'), join('b', 'S')]).room;
    const snapshot = JSON.stringify(before);
    step(before, seat('a', 'nk'), T0);
    step(before, { kind: 'disconnect', ref: 'a' }, T0);
    step(before, { kind: 'leave', ref: 'b' }, T0);
    expect(JSON.stringify(before)).toBe(snapshot);
  });

  it('answers an unknown sender without throwing', () => {
    const room = run([join('a', 'K')]).room;
    expect(() => step(room, { kind: 'disconnect', ref: 'nobody' }, T0)).not.toThrow();
    expect(step(room, { kind: 'disconnect', ref: 'nobody' }, T0).out).toEqual([]);
  });
});

describe('another game in the same room (v5, ruled 25 and 30 September 2026)', () => {
  /** Two members, a piece each, and a game that nobody defends played to its end. */
  const ended = (): RoomState => {
    let room = run([
      join('a', 'K'),
      join('b', 'S'),
      seat('a', 'bcell'),
      seat('b', 'neutrophil'),
    ]).room;
    room = step(room, { kind: 'start', ref: 'a', difficulty: 'training' }, T0).room;
    for (let turn = 0; turn < 80 && room.phase !== 'ended'; turn += 1)
      for (const action of ['draw', 'beginCommand', 'confirmAllocation', 'endCommand']) {
        room = step(room, { kind: 'action', id: turn, ref: 'a', action: { action } }, T0).room;
        if (room.phase === 'ended') break;
      }
    // Not vacuous: a game that nobody defends does end.
    if (room.phase !== 'ended') throw new Error('no game ended in 80 turns');
    return room;
  };
  const rematch = (ref: string): Inbound => ({ kind: 'rematch', ref });

  it('FIRES: the captain takes an ended room back to its lobby, the same people in the same seats', () => {
    const before = ended();
    const s = step(before, rematch('a'), T0);
    expect(s.room.phase).toBe('lobby');
    expect(s.room.game).toBeNull();
    expect(s.room.undoRun).toBeNull();
    expect(s.room.members.map((m) => [m.ref, m.seats])).toEqual(
      before.members.map((m) => [m.ref, m.seats]),
    );
    expect(s.room.captain).toBe('a');
    // The way it plays is kept: the next game is the same kind of game (section 52).
    expect(s.room.mode).toBe('standard');
    const told = s.out.find((o) => o.message.kind === 'room');
    expect(told?.to).toBe('all');
    expect(told?.message.kind === 'room' && told.message.room.phase).toBe('lobby');
  });

  it('PASSES: only the captain may, as only the captain starts a game', () => {
    const s = step(ended(), rematch('b'), T0);
    expect(errorsOf(s.out)).toEqual(['notCaptain']);
    expect(s.room.phase).toBe('ended');
  });

  it('PASSES: not in a game under way, and a second tap in the lobby does nothing', () => {
    const lobby = step(ended(), rematch('a'), T0).room;
    const again = step(lobby, rematch('a'), T0);
    expect(again.out).toEqual([]);
    expect(again.room).toBe(lobby);
    const playing = step(lobby, { kind: 'start', ref: 'a', difficulty: 'training' }, T0).room;
    const mid = step(playing, rematch('a'), T0);
    expect(errorsOf(mid.out)).toEqual(['alreadyStarted']);
    expect(mid.room.phase).toBe('playing');
  });

  it('opens the room to a newcomer again, who was refused while it stood ended', () => {
    const room = ended();
    expect(errorsOf(step(room, join('c', 'R'), T0).out)).toEqual(['gameEnded']);
    const back = step(step(room, rematch('a'), T0).room, join('c', 'R'), T0);
    expect(errorsOf(back.out)).toEqual([]);
    expect(member(back.room, 'c')).toBeDefined();
  });

  it('starts another game from it, a new one, with the seats as they stand', () => {
    const first = ended();
    const lobby = step(first, rematch('a'), T0).room;
    const s = step(lobby, { kind: 'start', ref: 'a', difficulty: 'normal' }, T0);
    expect(s.room.phase).toBe('playing');
    expect(s.room.game).not.toBe(first.game);
    const g = s.room.game as Record<string, unknown>;
    expect(g['won']).not.toBe(true);
    expect(g['lost']).toBeFalsy();
    expect(g['owner']).toEqual({ bcell: 'm1', neutrophil: 'm2' });
    expect(g['difficulty']).toBe('normal');
  });
});
