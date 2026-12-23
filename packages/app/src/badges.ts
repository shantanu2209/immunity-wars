/**
 * THE BADGES A REAL OUTBREAK HAS EARNED ON THIS DEVICE (queue Q50, ruled 23 December 2026;
 * docs/LOOK_PLAN.md section 88): for each scenario, the ids of its badges ever earned here.
 *
 * Kept on the device and sent nowhere. It names no player and no time: a badge is the scenario's
 * own id for something done in a game, and the record says only that it was done once here.
 *
 * ITS OWN KEY, as `played.ts` explains: a field added to another record would fail its strict read
 * and reset it. Zod at the read, because a stored value is a trust boundary; anything malformed or
 * missing reads as nothing earned, the harmless direction.
 */
import { z } from 'zod';

import type { KeyValueStore } from './settings';

export const BADGES_KEY = 'immunity-wars.badges';

const Id = z.string().regex(/^[A-Za-z0-9]{1,40}$/);
const BadgesSchema = z.object({
  v: z.literal(1),
  earned: z.record(Id, z.array(Id).max(20)),
});

export type BadgesRecord = z.infer<typeof BadgesSchema>;

const NONE: BadgesRecord = { v: 1, earned: {} };

/** Reads the record. Any failure at all reads as nothing earned. */
export function readBadges(store: KeyValueStore | null): BadgesRecord {
  if (store === null) return NONE;
  try {
    const raw = store.getItem(BADGES_KEY);
    if (raw === null) return NONE;
    const r = BadgesSchema.safeParse(JSON.parse(raw));
    return r.success ? r.data : NONE;
  } catch {
    return NONE;
  }
}

/**
 * Adds what a game earned to what this device had, and returns what it had before, so that the
 * result can say which badges are new. A failed write keeps nothing and says so by returning null.
 */
export function addBadges(
  store: KeyValueStore | null,
  scenario: string,
  earned: readonly string[],
): readonly string[] | null {
  const before = readBadges(store);
  const had = before.earned[scenario] ?? [];
  if (store === null) return null;
  const next = [...new Set([...had, ...earned])];
  try {
    const rec = BadgesSchema.parse({ v: 1, earned: { ...before.earned, [scenario]: next } });
    store.setItem(BADGES_KEY, JSON.stringify(rec));
    return had;
  } catch {
    return null;
  }
}
