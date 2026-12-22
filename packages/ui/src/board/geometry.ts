/**
 * P2.2 step 3 — the board's geometry, derived from the content pack AT RENDER TIME.
 *
 * `packages/content/src/board/geometry.json` is the single source for the on-screen board and
 * the printed A2 artwork (PHASE2_BRIEF §5). This module is a data-to-code transformation of it
 * and nothing else: **no coordinate literal appears anywhere in `packages/ui`** — a generated
 * file would be a second copy of the geometry that can drift, so nothing is generated; the
 * tables are read through content's validated loader and mapped to drawing primitives.
 *
 * State decides WHICH node a token sits on; geometry decides WHERE that node is. That split is
 * the whole module.
 */

import {
  BRANCH,
  ENTRY,
  FULL_GEOMETRY,
  HUB,
  ORGAN_POS,
  ROUTE,
  VIEWBOX as CROP,
} from '@immunity-wars/content';

export interface Pt {
  readonly x: number;
  readonly y: number;
}

/**
 * WHICH BOARD (docs/LOOK_PLAN.md §83). `standard` is today's board, the print's. `full` is the
 * full-body board, ruled on 22 December 2026: every organ, drawn only in a game whose organs are
 * not all on today's board. Both share the canvas and the bloodstream, so the crop, the board's
 * shape and the hub are one; what differs is where each lane, branch and organ is.
 */
export type BoardLayout = 'standard' | 'full';

interface Tables {
  route: Record<string, Record<string, Pt>>;
  branch: Record<string, Record<string, Pt>>;
  entry: Record<string, Pt & { t: string }>;
  organ: Record<string, Pt>;
  chip: Record<string, Pt>;
}
const TABLES: Record<BoardLayout, Tables> = {
  standard: {
    route: ROUTE as Record<string, Record<string, Pt>>,
    branch: BRANCH as Record<string, Record<string, Pt>>,
    entry: ENTRY as Record<string, Pt & { t: string }>,
    organ: ORGAN_POS as Record<string, Pt>,
    chip: {},
  },
  full: {
    route: FULL_GEOMETRY.ROUTE as Record<string, Record<string, Pt>>,
    branch: FULL_GEOMETRY.BRANCH,
    entry: FULL_GEOMETRY.ENTRY as Record<string, Pt & { t: string }>,
    organ: FULL_GEOMETRY.ORGAN_POS,
    chip: FULL_GEOMETRY.CHIP_POS,
  },
};
const routeTable = TABLES.standard.route;
const organTable = TABLES.standard.organ;

/** The board's viewBox: the generator's crop to the annotations plus a safe margin (S25 item
 *  11) — positions stay in the 660-unit canvas; only the visible window tightens. */
const crop = CROP as { x: number; y: number; w: number; h: number };
export const VIEWBOX = `${crop.x} ${crop.y} ${crop.w} ${crop.h}`;
/** The board's shape as a CSS aspect ratio, width over height: the play area's shape in every stage
 *  (piece 5 of the play screen, docs/for-P2.7.md §19). From the crop, so no number is authored here. */
export const BOARD_ASPECT = `${crop.w} / ${crop.h}`;
export const HUB_POS = HUB as Pt;
export const LANES: readonly string[] = Object.keys(routeTable);
export const BOARD_ORGANS: readonly string[] = Object.keys(organTable);
/** The organs a layout draws: today's seven, or every organ the rules have. */
export const organsOf = (layout: BoardLayout): readonly string[] =>
  Object.keys(TABLES[layout].organ);

/**
 * The board a game is drawn on: the full-body board when the game has an organ today's board
 * does not draw, today's board otherwise. Read off the game's own organs, so a game alone on
 * today's board is drawn exactly as before.
 */
export function layoutOf(view: { organs?: unknown } | null | undefined): BoardLayout {
  const organs = view?.organs;
  if (!organs || typeof organs !== 'object') return 'standard';
  return Object.keys(organs).some((o) => !(o in organTable)) ? 'full' : 'standard';
}

/** Numbered steps of a table, sorted ascending. Empty for an unknown key — never a throw. */
function steps(table: Record<string, Record<string, Pt>>, key: string): (Pt & { step: number })[] {
  const t = table[key];
  if (!t) return [];
  return Object.keys(t)
    .map(Number)
    .sort((a, b) => a - b)
    .flatMap((step) => {
      const p = t[String(step)];
      return p ? [{ step, x: p.x, y: p.y }] : [];
    });
}

export const routeSteps = (
  lane: string,
  layout: BoardLayout = 'standard',
): (Pt & { step: number })[] => steps(TABLES[layout].route, lane);
export const branchSteps = (
  organ: string,
  layout: BoardLayout = 'standard',
): (Pt & { step: number })[] => steps(TABLES[layout].branch, organ);
export const entryOf = (
  lane: string,
  layout: BoardLayout = 'standard',
): (Pt & { t: string }) | null => TABLES[layout].entry[lane] ?? null;
export const organPos = (organ: string, layout: BoardLayout = 'standard'): Pt | null =>
  TABLES[layout].organ[organ] ?? null;
/** The full-body board's coin for an organ: written in the geometry, as today's board's is drawn. */
export const fullChipPos = (organ: string): Pt | null => TABLES.full.chip[organ] ?? null;

/** SVG polyline points attribute for a run of positions. */
export const polyPoints = (pts: readonly Pt[]): string => pts.map((p) => `${p.x},${p.y}`).join(' ');

/** Where something at a game location sits on the board. Null when the location cannot resolve. */
export function tokenPos(
  loc: {
    zone?: unknown;
    lane?: unknown;
    organ?: unknown;
    step?: unknown;
  },
  layout: BoardLayout = 'standard',
): Pt | null {
  const t = TABLES[layout];
  const step = typeof loc.step === 'number' ? loc.step : 0;
  if (loc.zone === 'hub') return HUB_POS;
  if (loc.zone === 'route' && typeof loc.lane === 'string') {
    if (step < 1) return HUB_POS;
    return t.route[loc.lane]?.[String(step)] ?? null;
  }
  if (loc.zone === 'branch' && typeof loc.organ === 'string') {
    // Step 0 on a branch is the organ tissue itself.
    if (step < 1) return t.organ[loc.organ] ?? null;
    return t.branch[loc.organ]?.[String(step)] ?? null;
  }
  return null;
}
