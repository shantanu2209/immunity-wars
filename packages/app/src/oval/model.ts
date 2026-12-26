/**
 * WHAT THE THREE BOARDS SHOW AND OFFER, read from the session's view. Nothing here decides a rule: what
 * may be done is `offeredActions`, the one place the screens ask, asked once for each piece so that
 * a germ can be tapped first and answer with everything that can be done about it.
 */
import { FAST_DISEASE, INV_SPEED, LYMPH_STEP } from '@immunity-wars/content';
import type { SessionView, ViewState } from '@immunity-wars/session';
import {
  EVERY_SEAT,
  antibodiesDo,
  bodyOffers,
  classOf,
  offeredActions,
  pieceFor,
  produceFor,
  type BoardOffer,
  type ButtonOffer,
  type SeatRule,
} from '@immunity-wars/ui';

import { CELLS, laneOf, type Placed } from './layouts';

export interface Germ extends Placed {
  readonly id: string;
  readonly disease: string;
  readonly type: string;
  readonly hp: number;
  readonly maxhp: number;
  readonly tagged: boolean;
  readonly novel?: boolean;
  readonly unseen?: boolean;
  readonly remembered?: boolean;
  readonly lodged?: boolean;
  readonly inNode?: boolean;
  readonly settled?: boolean;
  readonly inMac?: boolean;
  readonly variant?: boolean;
  readonly stage?: string;
  readonly organ?: string;
  readonly step?: number;
}

export interface Unit extends Placed {
  readonly alive?: boolean;
  readonly step?: number;
}

export const germsOf = (g: ViewState): Germ[] => (g['invaders'] as Germ[] | undefined) ?? [];
export const cellsOf = (g: ViewState): Record<string, Unit> =>
  (g['cells'] as Record<string, Unit> | undefined) ?? {};
export interface ResidentNow {
  readonly step: number;
  readonly ate: boolean;
  readonly infectedBy?: string | null;
}
export const residentsOf = (g: ViewState): Record<string, ResidentNow> =>
  (g['residents'] as Record<string, ResidentNow> | undefined) ?? {};
export interface OrganNow {
  readonly hp: number;
  readonly max: number;
}
export const organsOf = (g: ViewState): Record<string, OrganNow> =>
  (g['organs'] as Record<string, OrganNow> | undefined) ?? {};

export const germClass = (iv: Germ): string => classOf(iv.disease, iv.novel === true);

/** Germs of one disease, alike in all a board can show, on one place are one piece with a count. Two diseases
 * are two pieces, side by side, however alike they look: a piece has one name on its card. */
export interface GermGroup {
  readonly key: string;
  readonly place: Placed;
  readonly piece: string;
  readonly ids: readonly string[];
  readonly first: Germ;
}

export function groupsOf(germs: readonly Germ[]): GermGroup[] {
  const out = new Map<string, { place: Placed; piece: string; ids: string[]; first: Germ }>();
  for (const iv of germs) {
    const { piece } = pieceFor(iv.type, germClass(iv), iv.tagged === true);
    const k = `${laneOf(iv)}:${String(iv.step ?? 0)}:${piece}:${iv.unseen === true ? '?' : iv.disease}`;
    const had = out.get(k);
    if (had) had.ids.push(iv.id);
    else out.set(k, { place: iv, piece, ids: [iv.id], first: iv });
  }
  return [...out.values()].map((v) => ({ ...v, key: v.ids[0] ?? '' }));
}

/** The view as it would be with one piece in hand, for asking what it could do. */
const holding = (view: SessionView, cell: string | null, resident: string | null): SessionView => ({
  ...view,
  selection: { cell, family: null, resident },
  scoped: { ...view.scoped, moveDestinations: null },
});

/** Everything every piece can do to a germ now, and what the body itself can. */
export interface Attacks {
  readonly byGerm: ReadonlyMap<string, readonly BoardOffer[]>;
  readonly net: ButtonOffer | null;
}

/** A lymph node, in a body that has them as places (queue Q26): its health, what is settled in it, and whether
 * it is closed, as the session says. */
export interface NodeNow {
  readonly hp: number;
  readonly max: number;
  readonly held: number;
  readonly ate: boolean;
  readonly closed: boolean;
  readonly step: number;
}
export function nodesOf(
  g: ViewState,
  closed: SessionView['queries']['nodes'],
): Record<string, NodeNow> {
  const raw = (g['nodes'] ?? {}) as Record<string, { hp?: unknown; max?: unknown; ate?: unknown }>;
  const germs = germsOf(g);
  return Object.fromEntries(
    Object.entries(raw).map(([lane, n]) => [
      lane,
      {
        hp: Number(n.hp ?? 0),
        max: Number(n.max ?? 0),
        held: germs.filter((iv) => iv.inNode === true && iv.lane === lane).length,
        ate: n.ate === true,
        closed: closed?.[lane]?.closed === true,
        step: LYMPH_STEP,
      },
    ]),
  );
}

export function attacksNow(view: SessionView, seats: SeatRule = EVERY_SEAT): Attacks {
  const byGerm = new Map<string, BoardOffer[]>();
  let net: ButtonOffer | null = null;
  const add = (offers: readonly BoardOffer[]): void => {
    for (const o of offers) {
      if (o.kind !== 'attack' || o.invaderId === undefined) continue;
      const list = byGerm.get(o.invaderId);
      if (list) list.push(o);
      else byGerm.set(o.invaderId, [o]);
    }
  };
  if (view.game['phase'] === 'command') {
    if (seats.body) add(bodyOffers(view).board);
    for (const k of CELLS) {
      const o = offeredActions(holding(view, k, null), seats);
      add(o.board);
      net = net ?? o.buttons.find((b) => b.action === 'net') ?? null;
    }
    for (const organ of Object.keys(residentsOf(view.game)))
      add(offeredActions(holding(view, null, organ), seats).board);
  }
  return { byGerm, net };
}

/** Whether an antibody could coat it, as far as a player can see. */
export const coatable = (iv: Germ): boolean =>
  iv.unseen !== true &&
  iv.tagged !== true &&
  (antibodiesDo(iv.type, iv.variant === true)?.startsWith('coat') ?? false);

/** The antibody that would help against a germ, when none is in store and one can be made now. */
export function antibodyFor(
  view: SessionView,
  iv: Germ,
  seats: SeatRule = EVERY_SEAT,
): { family: string; offer: ButtonOffer | null; reason: string | null } | null {
  if (iv.unseen === true || iv.tagged === true) return null;
  const does = antibodiesDo(iv.type, iv.variant === true);
  if (does === null || does === 'neither') return null;
  if (iv.type === 'malaria' && iv.stage === 'liver') return null;
  const family = germClass(iv);
  const store = (view.game['ab'] as Record<string, number> | undefined)?.[family] ?? 0;
  if (store > 0) return null;
  return { family, ...produceFor(view, family, seats) };
}

/**
 * THE FORECAST: the organs something will reach when the turn ends, if nothing is done. It reads each
 * germ's pace from the content's own tables and never promises that a germ will miss: a fever, a
 * weakened Neutrophil or an antibody that helps a virus in can change a pace, so this says "will reach"
 * only where the slowest pace gets there. If a board is chosen, the engine is to answer this itself.
 */
export function reachedNext(view: SessionView): Map<string, number> {
  const out = new Map<string, number>();
  if (view.queries.effects.skipMarch) return out;
  for (const iv of germsOf(view.game)) {
    // A worm settles in and feeds later: it does no damage by arriving.
    if (iv.type === 'worm') continue;
    if (iv.zone !== 'branch' || iv.lodged || iv.inNode || iv.settled || iv.inMac) continue;
    const pace =
      (FAST_DISEASE as Record<string, number | undefined>)[iv.disease] ??
      (INV_SPEED as Record<string, number | undefined>)[iv.type] ??
      1;
    const step = iv.step ?? 0;
    if (step > 0 && step <= pace && iv.organ !== undefined)
      out.set(iv.organ, (out.get(iv.organ) ?? 0) + 1);
  }
  return out;
}

/** How many steps a germ has left before it is in the blood, or at its organ. */
export function stepsLeft(iv: Germ): { to: 'blood' | 'organ' | null; n: number } {
  if (iv.zone === 'route') return { to: 'blood', n: iv.step ?? 0 };
  if (iv.zone === 'branch' && !iv.lodged) return { to: 'organ', n: iv.step ?? 0 };
  return { to: null, n: 0 };
}
