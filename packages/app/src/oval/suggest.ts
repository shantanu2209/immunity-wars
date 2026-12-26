/**
 * A SHARE OF THE ACTION POINTS TO BEGIN FROM (agreed 26 December 2026, docs/OVERHAUL.md): what the captain's
 * card opens on, and changes as they like. It counts what each player's pieces could do now, by the
 * same offers the board makes: a germ one of their pieces can act on, and, for whoever holds the B-Cell, a germ
 * an antibody would help against. A point goes to whoever has the most left undone, then to whoever has least.
 * It says nothing of what to do with them.
 */
import type { SessionView } from '@immunity-wars/session';
import type { SeatRule } from '@immunity-wars/ui';

import { antibodyFor, attacksNow, germsOf } from './model';

export interface Sharer {
  readonly pid: string;
  readonly holds: ReadonlySet<string>;
}

const seatsOf = (s: Sharer): SeatRule => ({
  mine: (seat) => s.holds.has(seat),
  theirs: () => '',
  body: false,
});

export function suggestShare(
  view: SessionView,
  pool: number,
  sharers: readonly Sharer[],
): Record<string, number> {
  // Asked as it will be once the points are out: in the command phase, with something to spend.
  const then: SessionView = { ...view, game: { ...view.game, phase: 'command', ap: pool } };
  const need = sharers.map((s) => {
    const seats = seatsOf(s);
    const reach = attacksNow(then, seats).byGerm.size;
    const make = seats.mine('bcell')
      ? germsOf(then.game).filter((iv) => antibodyFor(then, iv, seats) !== null).length
      : 0;
    return reach + make;
  });
  const given = sharers.map(() => 0);
  for (let n = 0; n < pool; n++) {
    let best = -1;
    for (let i = 0; i < sharers.length; i++) {
      // Whoever holds no piece can spend nothing.
      if (sharers[i]?.holds.size === 0) continue;
      if (best < 0) {
        best = i;
        continue;
      }
      const left = (k: number): number => Math.max(0, (need[k] ?? 0) - (given[k] ?? 0));
      if (left(i) > left(best) || (left(i) === left(best) && (given[i] ?? 0) < (given[best] ?? 0)))
        best = i;
    }
    if (best < 0) break;
    given[best] = (given[best] ?? 0) + 1;
  }
  return Object.fromEntries(sharers.map((s, i) => [s.pid, given[i] ?? 0]));
}
