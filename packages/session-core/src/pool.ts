/**
 * WHAT A MODE'S GAME IS MADE OF (docs/LOOK_PLAN.md section 53): the packs a mode plays, and every
 * pack they stand on, resolved to the diseases that may be dealt and the organs in play, for the
 * engine's pool (queue Q20).
 *
 * The packs are content and the engine holds no data, so the resolving is here: it is the one
 * place a mode's packs become a game. Today the core pack brings everything, so the core's pool is
 * the whole game; a pack added later (Skin, say) is in a game only when a mode plays it.
 */
import { PACKS } from '@immunity-wars/content';

export interface Pool {
  readonly diseases: readonly string[];
  readonly organs: readonly string[];
  /** The mechanics the packs bring (queue Q26: a pack that makes the lymph nodes places). */
  readonly mechanics: readonly string[];
}

/** Every pack named and every pack they need, once each. A name no pack carries is refused. */
function withNeeds(ids: readonly string[]): (typeof PACKS)[number][] {
  const out: (typeof PACKS)[number][] = [];
  const visit = (id: string): void => {
    if (out.some((x) => x.id === id)) return;
    const p = PACKS.find((x) => x.id === id);
    if (!p) throw new Error(`poolFor: no pack is named "${id}"`);
    out.push(p);
    p.needs.forEach(visit);
  };
  ids.forEach(visit);
  return out;
}

/** The pool a set of packs makes: the diseases and organs they bring, in no particular order. */
export function poolFor(packIds: readonly string[]): Pool {
  const packs = withNeeds(packIds);
  const diseases = new Set<string>();
  const organs = new Set<string>();
  const mechanics = new Set<string>();
  for (const p of packs) {
    p.brings.diseases.forEach((d) => diseases.add(d));
    p.brings.organs.forEach((o) => organs.add(o));
    p.brings.mechanics.forEach((m) => mechanics.add(m));
  }
  return { diseases: [...diseases], organs: [...organs], mechanics: [...mechanics] };
}
