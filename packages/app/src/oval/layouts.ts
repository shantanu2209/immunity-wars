/**
 * THE OVAL BOARD, AS GEOMETRY: where everything stands, for the room it is given.
 *
 * STEPS ARE THE ENGINE'S. On a way in, step 1 is beside the blood and the highest is by the door; on a
 * branch, step 1 is beside the organ and the highest is by the blood; an organ's own place is step 0.
 *
 * No lane is ever made larger or moved: every place on the board is always where it was.
 */
import { ORGANS, ROUTES } from '@immunity-wars/content';

export type Pt = readonly [number, number];

export interface Lane {
  readonly id: string;
  /** The picture at its end: the door of a way in, or the organ. */
  readonly coin: Pt;
  /** Where it meets the blood. */
  readonly from: Pt;
  /** Step 1 first. */
  readonly steps: readonly Pt[];
}

export interface Layout {
  readonly w: number;
  readonly h: number;
  /** The game's packs decide how many organs there are; a lane is keyed `route:nose`, `organ:heart`. */
  readonly lanes: Readonly<Record<string, Lane>>;
  /** Each cell's own place in the blood. */
  readonly cells: Readonly<Record<string, Pt>>;
  /** Where invaders in the blood stand, first come first. */
  readonly hub: readonly Pt[];
  readonly dish: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  /** Sizes, in px across what is visible. */
  readonly size: {
    readonly cell: number;
    /** A cell out on a lane. */
    readonly out: number;
    readonly germ: number;
    readonly coin: number;
    readonly coinBusy: number;
    readonly way: number;
    readonly wayBusy: number;
  };
}

export const CELLS = [
  'macrophage',
  'neutrophil',
  'bcell',
  'tcell',
  'helper',
  'nk',
  'eosinophil',
] as const;

const len = (route: string): number =>
  (ROUTES as Record<string, { len: number } | undefined>)[route]?.len ?? 5;
const branch = (organ: string): number =>
  (ORGANS as Record<string, { branch: number } | undefined>)[organ]?.branch ?? 3;

const WAYS = ['nose', 'gut', 'contact', 'blood', 'wound', 'bite'] as const;
/** Head to foot, as the body has them. */
const HEAD_TO_FOOT = [
  'brain',
  'eyes',
  'ears',
  'mouth',
  'throat',
  'lungs',
  'heart',
  'liver',
  'spleen',
  'gut',
  'kidneys',
  'tract',
  'marrow',
  'bones',
  'muscles',
  'skin',
] as const;

/** How large the pieces are, against the S25 held sideways (566 by 360 beside the panel). */
const scaleOf = (w: number, h: number): number => Math.max(0.74, Math.min(1.8, w / 566, h / 360));

/** A closed curve between an ellipse (n = 2) and a rectangle, read by how far along its own edge. */
function rim(c: Pt, r: Pt, n: number): (f: number) => Pt {
  const N = 1440;
  const pts: [number, number, number][] = [];
  let run = 0;
  for (let k = 0; k <= N; k++) {
    const a = (2 * Math.PI * k) / N;
    const x = c[0] + r[0] * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / n);
    const y = c[1] + r[1] * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / n);
    const prev = pts[k - 1];
    if (prev) run += Math.hypot(x - prev[0], y - prev[1]);
    pts.push([x, y, run]);
  }
  return (f) => {
    const want = (((f % 1) + 1) % 1) * run;
    const q = pts.find((v) => v[2] >= want) ?? pts[0];
    return q ? [q[0], q[1]] : c;
  };
}

/**
 * THE OVAL BOARD, the one Shantanu chose on 26 December 2026: your cells in the middle, the six ways in
 * on the left, the organs round the rest in the body's order.
 *
 * TWO THINGS KEEP THE STEPS APART, both measured before they were built. The rim is a little squarer
 * than an ellipse, so that the corner lanes are longer; and the lanes leave the blood evenly spaced along
 * its edge, not toward its centre, so that they do not bunch there. On the S25 that is 23 px from step
 * to step along the tightest lane and 27 between lanes, where a plain ellipse gave 17 and 24.
 */
export function oval(w: number, h: number, organs: readonly string[] = HEAD_TO_FOOT): Layout {
  const k = scaleOf(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const cell = 39 * k;
  const dish = { x: cx - cell * 2.95, y: cy - cell * 1.18, w: cell * 5.9, h: cell * 2.36 };
  const out = rim([cx, cy], [cx - 28 * k, cy - 26 * k], 2.5);
  const edge = rim([cx, cy], [dish.w / 2 + 2, dish.h / 2 + 2], 2.6);
  // Clockwise from the foot of the left side: the ways in up it, then the organs round the rest, head
  // to foot. Only the organs this game has, so that a body with seven has no gaps.
  const order = [
    ...[...WAYS].reverse().map((r) => `route:${r}`),
    ...HEAD_TO_FOOT.filter((o) => organs.includes(o)).map((o) => `organ:${o}`),
  ];
  const wayGap = Math.min(1 / order.length, 1 / 19);
  const organGap = (1 - (WAYS.length - 1) * wayGap) / (order.length - WAYS.length + 1);
  const lanes: Record<string, Lane> = {};
  order.forEach((id, i) => {
    // The ways in, with their five steps, are centred on the long left side and kept to it, however few
    // organs there are to share the rest.
    const f =
      i < WAYS.length
        ? 0.5 + (i - (WAYS.length - 1) / 2) * wayGap
        : 0.5 + ((WAYS.length - 1) / 2) * wayGap + (i - WAYS.length + 1) * organGap;
    const coin = out(f);
    const from = edge(f);
    const [kind, key = ''] = id.split(':');
    const way = kind === 'route';
    const n = way ? len(key) : branch(key);
    const dx = coin[0] - from[0];
    const dy = coin[1] - from[1];
    const d = Math.hypot(dx, dy) || 1;
    const near = 17 * k;
    const gap = (d - near - 32 * k) / ((way ? 5 : 3) - 1);
    // Every lane begins the same distance from the blood; step 1 of a branch is its last.
    const steps = Array.from({ length: n }, (_, j): Pt => {
      const s = (near + (way ? j : n - 1 - j) * gap) / d;
      return [from[0] + dx * s, from[1] + dy * s];
    });
    lanes[id] = { id, coin, from, steps };
  });
  const p = cell + 3;
  const cells: Record<string, Pt> = {};
  CELLS.forEach((c, i) => {
    const top = i < 4;
    cells[c] = [cx + (top ? i - 1.5 : i - 5) * p, cy + (top ? -1 : 1) * (p / 2)];
  });
  return {
    w,
    h,
    lanes,
    cells,
    dish,
    // Beside your cells, two on each side.
    hub: [
      [cx + p * 1.92, cy + p * 0.5],
      [cx - p * 1.92, cy + p * 0.5],
      [cx + p * 2.34, cy - p * 0.16],
      [cx - p * 2.34, cy - p * 0.16],
    ],
    size: {
      cell,
      out: 34 * k,
      germ: 28 * k,
      coin: 31 * k,
      coinBusy: 36 * k,
      way: 34 * k,
      wayBusy: 38 * k,
    },
  };
}

export interface Placed {
  readonly zone?: unknown;
  readonly lane?: unknown;
  readonly organ?: unknown;
  readonly step?: unknown;
}

/** The lane something stands on, or `hub` in the blood. */
export function laneOf(p: Placed): string {
  if (p.zone === 'route') return `route:${String(p.lane)}`;
  if (p.zone === 'branch') return `organ:${String(p.organ)}`;
  return 'hub';
}

/** Where a place is on a board; null for the blood, whose places are the layout's own. */
export function whereIs(L: Layout, p: Placed): Pt | null {
  const lane = L.lanes[laneOf(p)];
  if (!lane) return null;
  const step = Number(p.step ?? 0);
  if (step <= 0) return lane.coin;
  return lane.steps[Math.min(step, lane.steps.length) - 1] ?? lane.coin;
}
