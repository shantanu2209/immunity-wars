/**
 * THE UNLOCK LAYER (docs/LOOK_PLAN.md section 52, the third foundation): one question the app can
 * ask, "is this pack unlocked on this device?", and one record that answers it.
 *
 * A FREE PACK IS ALWAYS UNLOCKED. A locked pack is unlocked when the record names it. The record
 * is filled by SOURCES: Google Play first, then a code bought on the web or a school's licence, as
 * the plan has it. **No source is built yet**: the interface they plug into is, so that a source
 * is added without touching the screens or the record. The game never asks which source unlocked
 * a pack.
 *
 * WHAT THE RECORD HOLDS, and why so little. A pack's id, and which kind of source unlocked it, for
 * each pack unlocked. No account, no purchase token, no order number, no time: nothing that tells
 * one person or one device from another (CLAUDE.md, "No personal data"). A source that needs a
 * token to restore a purchase (Google Play's) asks its own store for it again each time.
 *
 * WHAT A LOCK IS, said plainly (the build plan): every pack ships inside the app so that it plays
 * offline, so a determined person can open one. The lock is for honest buyers.
 *
 * ITS OWN KEY, for the reason `played.ts` gives. Zod at the read, because a stored value is a trust
 * boundary; anything missing or malformed reads as nothing unlocked, which shows every locked pack
 * as locked: the harmless way, since a source restores what it sold.
 */
import type { PackDef } from '@immunity-wars/content';
import { z } from 'zod';

import type { KeyValueStore } from './settings';

export const UNLOCKS_KEY = 'immunity-wars.unlocks';

/** The kinds of source that may unlock a pack. `test` is the developers' own, on test builds. */
export const SOURCE_KINDS = ['play', 'code', 'school', 'test'] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

const RecordSchema = z.object({
  v: z.literal(1),
  packs: z.record(z.string().regex(/^[a-z][a-zA-Z0-9]*$/u), z.enum(SOURCE_KINDS)),
});
type UnlockRecord = z.infer<typeof RecordSchema>;

/** What this device has unlocked, pack by pack. Any failure at all reads as nothing. */
export function readUnlocks(store: KeyValueStore | null): Readonly<Record<string, SourceKind>> {
  if (store === null) return {};
  try {
    const raw = store.getItem(UNLOCKS_KEY);
    if (raw === null) return {};
    const r = RecordSchema.safeParse(JSON.parse(raw));
    return r.success ? r.data.packs : {};
  } catch {
    return {};
  }
}

function write(store: KeyValueStore, packs: UnlockRecord['packs']): boolean {
  try {
    store.setItem(UNLOCKS_KEY, JSON.stringify(RecordSchema.parse({ v: 1, packs })));
    return true;
  } catch {
    return false;
  }
}

/**
 * THE QUESTION. A free pack is unlocked everywhere; a locked one when this device's record names
 * it. A pack the content does not have is not unlocked.
 */
export function isUnlocked(
  pack: Pick<PackDef, 'id' | 'access'> | undefined,
  unlocks: Readonly<Record<string, SourceKind>>,
): boolean {
  if (pack === undefined) return false;
  return pack.access === 'free' || unlocks[pack.id] !== undefined;
}

/**
 * A SOURCE: somewhere that can say which packs this device may have. `restore` asks it again
 * (the app on start, or a Restore button) and answers with the packs it vouches for now. A source
 * that cannot be reached answers `null`, and what it unlocked before is kept: a phone offline on a
 * train still plays what was bought.
 */
export interface UnlockSource {
  readonly kind: SourceKind;
  restore(): Promise<readonly string[] | null>;
}

/**
 * Asks each source and writes what they answer. A source's answer replaces what that source
 * unlocked before, so a refund taken back by the store is taken back here; what other sources
 * unlocked is left alone. Returns the record as it now stands.
 */
export async function refreshUnlocks(
  store: KeyValueStore | null,
  sources: readonly UnlockSource[],
  knownPacks: readonly string[],
): Promise<Readonly<Record<string, SourceKind>>> {
  const packs: Record<string, SourceKind> = { ...readUnlocks(store) };
  for (const source of sources) {
    let answer: readonly string[] | null;
    try {
      answer = await source.restore();
    } catch {
      answer = null;
    }
    if (answer === null) continue;
    for (const [id, kind] of Object.entries(packs)) {
      if (kind === source.kind) delete packs[id];
    }
    for (const id of answer) {
      if (knownPacks.includes(id) && packs[id] === undefined) packs[id] = source.kind;
    }
  }
  if (store !== null) write(store, packs);
  return packs;
}
