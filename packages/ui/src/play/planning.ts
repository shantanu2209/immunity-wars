/**
 * THE PLANNING SCREEN'S MODEL (P2.5 item 12, blocks b and d) — everything the screen shows,
 * computed from the view and nothing else, so it is tested on recorded states the way every
 * other UI decision here is (`tests/session/src/planning.test.ts`).
 *
 * WHEN: after the draw and its reveal, before the command phase — the view's phase is
 * `infection` with a card drawn (a mop-up sentinel counts: the body still needs a plan) —
 * and, designed in for Phase 3, the engine's `allocation` phase, where the captain hands out
 * the pool before anyone commands. The screen is view-only; its one action is the bottom
 * button, which sends the phase transition the engine expects next (`beginCommand`, or
 * `confirmAllocation` under allocation). The test applies that to the engine, so the button
 * obeys the standing rule like every other offer: what is shown is what is accepted.
 *
 * DEPTH: an invader is in an ENTRY lane (a route, step ≥ 1), in the BLOODSTREAM (the hub —
 * a route at step 0 resolves there too, as the board draws it), or in an ORGAN lane (a
 * branch). Three colours and the word beside each, because the screen's question is "what
 * is happening to the body": green is still outside, amber is circulating, red is at an
 * organ's door or inside it.
 *
 * STACKING AS THE BOARD: the rows are the board's own node model — one row per type group
 * per node, with the same coat and hidden-inside splits — so a row here IS a token there.
 */
import { ORGANS, ROUTES, ROUTE_KEYS } from '@immunity-wars/content';
import type { SessionView } from '@immunity-wars/session';

import { buildNodeModel, type InspectInvader, type Located } from '../board/Board';
import { t } from '../i18n';
import { entryDisplayName, organDisplayName } from '../names';

export type Depth = 'entry' | 'blood' | 'organ';

export interface PlanningGroup {
  key: string;
  /** Invader type, or `novel` for the masked unknown pathogen. */
  type: string;
  novel: boolean;
  coated: boolean;
  hiddenIn: 'liver' | 'macrophage' | null;
  count: number;
  depth: Depth;
  /** The lane or organ key the group stands in, or `blood`. */
  place: string;
  step: number;
  /** Where, in words: "Nose lane, step 3" · "In the bloodstream" · "Liver branch, step 2". */
  where: string;
  art: string | null;
  members: InspectInvader[];
}

export interface TypeCount {
  type: string;
  novel: boolean;
  count: number;
  art: string | null;
}

/** Phase 3's allocation, as the view carries it — read here so the slot is designed in. */
export interface AllocationSlot {
  pool: number;
  captain: string | null;
  budgets: { pid: string; ap: number }[];
}

export interface PlanningModel {
  /** The planning moment is now: show the screen. */
  active: boolean;
  mode: 'plan' | 'allocate';
  /** The Action Points the coming command phase starts with — the engine's `apMax`. */
  apNext: number;
  /** Invaders in the body, and how many of them the rows account for (equal, by test). */
  total: number;
  placed: number;
  byType: TypeCount[];
  /** Deepest first: organ lanes, then the bloodstream, then the entry lanes. */
  groups: PlanningGroup[];
  /** Block a: the figure's markers, organs (with integrity) then entries then the bloodstream. */
  places: PlaceMarker[];
  button: { label: string; params: Record<string, unknown> };
  allocation: AllocationSlot | null;
}

const num = (v: unknown): number => (typeof v === 'number' ? v : 0);
const organName = organDisplayName;
const routeName = entryDisplayName;
void ORGANS;
void ROUTES;

export function depthOf(loc: Located): Depth {
  if (loc.zone === 'branch') return 'organ';
  if (loc.zone === 'route' && typeof loc.step === 'number' && loc.step >= 1) return 'entry';
  return 'blood';
}

export const DEPTH_ORDER: Record<Depth, number> = { organ: 0, blood: 1, entry: 2 };
export const DEPTH_LABEL: Record<Depth, string> = {
  entry: 'planning.depthEntry',
  blood: 'planning.depthBlood',
  organ: 'planning.depthOrgan',
};

/**
 * The PLACE a group stands in: an organ key, a route key, or `hub` for the bloodstream. `hub`
 * rather than `blood`, because `blood` is a route — the needle lane — and block a's
 * silhouette keys its markers by place.
 */
export const HUB_PLACE = 'hub';

/**
 * An organ's place. THE GUT IS BOTH AN ORGAN AND A WAY IN (found 26 December 2026, in the whole
 * body): with one id for the two, what stood in either was counted at both, and a tap on one showed
 * the other's. An organ that shares a way in's key says that it is the organ.
 */
const ORGAN_PLACE = 'organ:';
export function organPlace(organ: string): string {
  return (ROUTE_KEYS as readonly string[]).includes(organ) ? `${ORGAN_PLACE}${organ}` : organ;
}

function placeOf(loc: Located): string {
  if (loc.zone === 'branch' && typeof loc.organ === 'string') return organPlace(loc.organ);
  if (depthOf(loc) === 'entry' && typeof loc.lane === 'string') return loc.lane;
  return HUB_PLACE;
}

/** A place's name for the player: the organ, "{Route} lane", or the bloodstream. */
export function placeName(place: string): string {
  if (place === HUB_PLACE) return t('planning.depthBlood');
  if ((ROUTE_KEYS as readonly string[]).includes(place))
    return t('planning.laneName', { lane: routeName(place) });
  return organName(place.startsWith(ORGAN_PLACE) ? place.slice(ORGAN_PLACE.length) : place);
}

/**
 * BLOCK A's markers — one per organ the game has, one per entry lane, one for the bloodstream:
 * how many invaders stand there (the rows' counts, summed by place — so a badge on the figure
 * is the same number as the rows behind it) and, for an organ, its integrity from the view.
 */
export interface PlaceMarker {
  place: string;
  /** The organ's or the way in's own key, which its picture, its name and its position go by. */
  name: string;
  kind: 'organ' | 'entry' | 'hub';
  depth: Depth;
  count: number;
  /** Organs only: integrity now and at full, and whether the organ has failed. */
  hp: { hp: number; max: number; failed: boolean } | null;
}

export function whereText(loc: Located): string {
  const step = typeof loc.step === 'number' ? loc.step : 0;
  if (loc.zone === 'branch' && typeof loc.organ === 'string') {
    const organ = organName(loc.organ);
    return step < 1
      ? t('planning.whereOrgan', { organ })
      : t('planning.whereBranch', { organ, step });
  }
  if (depthOf(loc) === 'entry' && typeof loc.lane === 'string') {
    return t('planning.whereRoute', { lane: routeName(loc.lane), step });
  }
  return t('planning.whereBlood');
}

interface Invaderish extends Located {
  id?: unknown;
  type?: unknown;
  novel?: unknown;
}

export function planningModel(view: SessionView): PlanningModel {
  const g = view.game;
  const phase = String(g['phase']);
  const mode: PlanningModel['mode'] = phase === 'allocation' ? 'allocate' : 'plan';
  const drawn = g['drawn'];
  const active =
    mode === 'allocate' || (phase === 'infection' && drawn !== null && drawn !== undefined);

  const invaders = (g['invaders'] as Invaderish[] | undefined) ?? [];
  const byId = new Map<string, Invaderish>();
  for (const iv of invaders) byId.set(String(iv.id ?? ''), iv);

  const counts = new Map<string, TypeCount>();
  for (const iv of invaders) {
    const novel = iv.novel === true;
    const type = novel ? 'novel' : String(iv.type ?? '?');
    const c = counts.get(type) ?? { type, novel, count: 0, art: novel ? null : `path-${type}` };
    c.count += 1;
    counts.set(type, c);
  }
  const byType = [...counts.values()].sort(
    (a, b) => b.count - a.count || a.type.localeCompare(b.type),
  );

  const groups: PlanningGroup[] = [];
  for (const node of buildNodeModel(g, view.queries.readyTurn).values()) {
    for (const tok of node.display) {
      if (tok.kind !== 'invader') continue;
      const ids = new Set(tok.ids ?? []);
      const members = node.inspect.invaders.filter((iv) => ids.has(iv.id));
      const first = members[0];
      if (!first) continue;
      const loc: Located = byId.get(first.id) ?? {};
      groups.push({
        key: tok.key,
        type: first.novel ? 'novel' : first.type,
        novel: first.novel,
        coated: tok.coated === true,
        hiddenIn: tok.hiddenIn ?? null,
        count: members.length,
        depth: depthOf(loc),
        place: placeOf(loc),
        step: typeof loc.step === 'number' ? loc.step : 0,
        where: whereText(loc),
        art: tok.art,
        members,
      });
    }
  }
  groups.sort(
    (a, b) =>
      DEPTH_ORDER[a.depth] - DEPTH_ORDER[b.depth] ||
      a.place.localeCompare(b.place) ||
      a.step - b.step ||
      a.type.localeCompare(b.type),
  );

  const total = invaders.length;
  const placed = groups.reduce((s, x) => s + x.count, 0);

  const countAt = (place: string): number =>
    groups.filter((x) => x.place === place).reduce((s, x) => s + x.count, 0);
  const organs =
    (g['organs'] as
      Record<string, { hp?: unknown; max?: unknown; failed?: unknown }> | undefined) ?? {};
  const organList = ((g['organList'] as unknown[] | undefined) ?? Object.keys(organs)).map(String);
  const places: PlaceMarker[] = [
    ...organList.map((o): PlaceMarker => {
      const org = organs[o];
      return {
        place: organPlace(o),
        name: o,
        kind: 'organ',
        depth: 'organ',
        count: countAt(organPlace(o)),
        hp: org
          ? { hp: num(org.hp), max: num(org.max), failed: org.failed === true || num(org.hp) <= 0 }
          : null,
      };
    }),
    ...(ROUTE_KEYS as readonly string[]).map((r): PlaceMarker => ({
      place: r,
      name: r,
      kind: 'entry',
      depth: 'entry',
      count: countAt(r),
      hp: null,
    })),
    {
      place: HUB_PLACE,
      name: HUB_PLACE,
      kind: 'hub',
      depth: 'blood',
      count: countAt(HUB_PLACE),
      hp: null,
    },
  ];
  // COMMAND YOUR CELLS STARTS PLAY, in both modes (ruled 26 September 2026, after the P3.6
  // session). Played together, the captain's Plan your turn begins the allocation, so planning and
  // the handing out of points are one screen, and its button confirms them and starts command.
  // It read "Confirm the plan", one more step, while Command your cells only opened the allocation.
  const button =
    mode === 'allocate'
      ? { label: t('play.beginCommand'), params: { action: 'confirmAllocation' } }
      : { label: t('play.beginCommand'), params: { action: 'beginCommand' } };

  let allocation: AllocationSlot | null = null;
  if (mode === 'allocate') {
    const players = (g['players'] as unknown[] | undefined) ?? [];
    const budget = (g['apBudget'] as Record<string, unknown> | undefined) ?? {};
    allocation = {
      pool: num(g['apPool']),
      captain: typeof g['captain'] === 'string' ? g['captain'] : null,
      budgets: players.map((p) => ({ pid: String(p), ap: num(budget[String(p)]) })),
    };
  }

  return {
    active,
    mode,
    apNext: num(g['apMax']),
    total,
    placed,
    byType,
    groups,
    places,
    button,
    allocation,
  };
}
