/**
 * Pure layout math, phase-button logic, clay image mapping, and seeded opening builders
 * for the Step 2 landscape board lab (`/boards.html`).
 * Kept framework-free so it can be tested directly with Vitest.
 */
import { FAMILY, NOVEL_ANTIGENS, ORGANS, ROUTES, ROUTE_KEYS } from '@immunity-wars/content';

export type BoardMode = 'fixed-map' | 'round-map' | 'expanding-22';
export type SizePresetId = 'fill' | 's25-360' | 's25-330' | 's25-274';
export type NewCardMode = 'own-screen' | 'on-board';
export type GermStyle = 'now' | 'outlined' | 'dark-base';
export type PoolChoice = 'standard' | 'fullBody';
export type OpeningId = 'turn1' | 'turn7';

export interface SizePreset {
  readonly id: SizePresetId;
  readonly label: string;
  readonly width: number | null;
  readonly height: number | null;
  readonly barHeight: number;
  readonly cellSize: number;
}

export const SIZE_PRESETS: readonly SizePreset[] = [
  { id: 'fill', label: 'Fill screen', width: null, height: null, barHeight: 44, cellSize: 54 },
  {
    id: 's25-360',
    label: 'S25 Full 780×360',
    width: 780,
    height: 360,
    barHeight: 44,
    cellSize: 48,
  },
  { id: 's25-330', label: 'S25 App 697×330', width: 697, height: 330, barHeight: 44, cellSize: 44 },
  {
    id: 's25-274',
    label: 'S25 Chrome 697×274',
    width: 697,
    height: 274,
    barHeight: 44,
    cellSize: 44,
  },
];

export const SEVEN_CELLS = [
  'macrophage',
  'neutrophil',
  'bcell',
  'tcell',
  'helper',
  'nk',
  'eosinophil',
] as const;

export const CELL_LABELS: Record<string, string> = {
  macrophage: 'Monocyte',
  neutrophil: 'Neutrophil',
  bcell: 'B-Cell',
  tcell: 'Killer T-Cell',
  helper: 'Helper T-Cell',
  nk: 'NK Cell',
  eosinophil: 'Eosinophil',
};

/** Exact engine phase machine buttons (`packages/engine/src/actions.ts`). */
export interface PhaseButtonSpec {
  readonly action: 'draw' | 'beginCommand' | 'endCommand';
  readonly label: string;
  readonly kind: 'gold' | 'mint';
}

export function nextPhaseButton(phase: string, hasDrawn: boolean): PhaseButtonSpec | null {
  if (phase === 'infection' && !hasDrawn) {
    return { action: 'draw', label: 'Draw', kind: 'gold' };
  }
  if (phase === 'infection' && hasDrawn) {
    return { action: 'beginCommand', label: 'Command', kind: 'mint' };
  }
  if (phase === 'command') {
    return { action: 'endCommand', label: 'End turn', kind: 'mint' };
  }
  return null;
}

const KNOWN_INVADERS: ReadonlySet<string> = new Set([
  'virus-ENV',
  'virus-NAK',
  'bacteria-EXB',
  'bacteria-EXB-coated',
  'bacteria-ICB',
  'bacteria-ICB-coated',
  'fungus-EUK',
  'parasite-EUK',
  'parasite-EUK-coated',
  'worm-EUK',
  'worm-EUK-coated',
  'malaria-EUK',
  'hidden-ENV',
  'hidden-NAK',
  'hidden-EUK',
  'toxin-TOX',
  'venom-TOX',
  'unknown',
]);

/** Mirrors `packages/ui/src/board/clay.ts` so the lab renders the game's own clay artwork. */
export function invaderArtPath(
  type: string,
  disease: string,
  novel: boolean,
  coated: boolean,
): string {
  const cls =
    novel || NOVEL_ANTIGENS.has(disease)
      ? 'X'
      : ((FAMILY as Record<string, string | undefined>)[disease] ?? 'X');
  if (cls === 'X') return '/art/clay/board/unknown@3x.webp';
  const base = `${type}-${cls}`;
  if (coated && KNOWN_INVADERS.has(`${base}-coated`)) {
    return `/art/clay/board/${base}-coated@3x.webp`;
  }
  if (KNOWN_INVADERS.has(base)) return `/art/clay/board/${base}@3x.webp`;
  return '/art/clay/board/unknown@3x.webp';
}

export const cellArtPath = (cellKey: string): string => `/art/clay/board/${cellKey}@3x.webp`;
export const organArtPath = (organKey: string): string =>
  `/art/clay/board/organ-${organKey}@3x.webp`;
export const entryArtPath = (laneKey: string): string => `/art/clay/board/entry-${laneKey}@3x.webp`;

export interface LaneDescriptor {
  readonly id: string;
  readonly kind: 'route' | 'organ' | 'hub';
  readonly key: string;
  readonly label: string;
  readonly steps: number;
}

export interface LocatedLike {
  readonly zone?: unknown;
  readonly lane?: unknown;
  readonly organ?: unknown;
  readonly step?: unknown;
}

export function laneIdOf(loc: LocatedLike): string {
  if (loc.zone === 'route' && typeof loc.lane === 'string') return `route:${loc.lane}`;
  if (loc.zone === 'branch' && typeof loc.organ === 'string') return `organ:${loc.organ}`;
  return 'hub';
}

export function locationKey(loc: LocatedLike): string {
  if (loc.zone === 'route' && typeof loc.lane === 'string') {
    return `route:${loc.lane}:${String(Number(loc.step ?? 0))}`;
  }
  if (loc.zone === 'branch' && typeof loc.organ === 'string') {
    return `organ:${loc.organ}:${String(Number(loc.step ?? 0))}`;
  }
  return 'hub';
}

export function entryDisplayLabel(lane: string): string {
  if (lane === 'gut') return 'Swallowed';
  if (lane === 'blood') return 'Bloodstream';
  const def = (ROUTES as Record<string, { name?: string }>)[lane];
  return def?.name ?? lane;
}

export function buildLanes(organKeys: readonly string[]): LaneDescriptor[] {
  const routes: LaneDescriptor[] = ROUTE_KEYS.map((rk) => {
    const def = (ROUTES as Record<string, { name?: string; len?: number }>)[rk];
    return {
      id: `route:${rk}`,
      kind: 'route',
      key: rk,
      label: entryDisplayLabel(rk),
      steps: typeof def?.len === 'number' ? def.len : 5,
    };
  });
  const organs: LaneDescriptor[] = organKeys.map((ok) => {
    const def = (ORGANS as Record<string, { name?: string; branch?: number }>)[ok];
    return {
      id: `organ:${ok}`,
      kind: 'organ',
      key: ok,
      label: def?.name ?? ok,
      steps: typeof def?.branch === 'number' ? def.branch : 3,
    };
  });
  return [...routes, ...organs];
}

export interface LaneStatus {
  readonly invaderCount: number;
  readonly cellCount: number;
  readonly damaged: boolean;
  readonly critical: boolean;
  readonly urgent: boolean;
  readonly busy: boolean;
}

export function laneStepsLeftToRight(lane: LaneDescriptor): {
  readonly step: number;
  readonly key: string;
  readonly label: string;
}[] {
  if (lane.kind === 'route') {
    // Engine walks route steps DOWN: len (entrance, e.g. 5) -> ... -> 1 -> bloodstream hub.
    return Array.from({ length: lane.steps }, (_, i) => {
      const step = lane.steps - i;
      return {
        step,
        key: `route:${lane.key}:${step}`,
        label: step === lane.steps ? `In (${step})` : step === 1 ? '1 → Hub' : String(step),
      };
    });
  }
  // Engine walks branch steps DOWN: branch (hub side, e.g. 3) -> ... -> 1 -> 0 (organ itself).
  return Array.from({ length: lane.steps + 1 }, (_, i) => {
    const step = lane.steps - i;
    return {
      step,
      key: `organ:${lane.key}:${step}`,
      label: step === lane.steps ? `Hub (${step})` : step === 0 ? 'Organ (0)' : String(step),
    };
  });
}

/**
 * Repeatable crowded ~turn-7 placement (all organs whole, several lanes busy, some germs near
 * the bloodstream/organs) using the engine's real `placed` mechanism — safe on BOTH 7 and 16 organs!
 */
export const BUSY_PLACED = [
  { dz: 'Influenza', step: 1 },
  { dz: 'Cholera', step: 2 },
  { dz: 'Tetanus', step: 3 },
  { dz: 'Dengue', step: 2 },
  { dz: 'Strep throat', step: 4 },
  { dz: 'Tuberculosis', step: 5 },
] as const;

export const BUSY_WRITTEN: readonly (readonly string[])[] = [
  ['Pneumonia'],
  ['Malaria'],
  ['Measles'],
];

export function computeLaneStatuses(
  lanes: readonly LaneDescriptor[],
  invaders: readonly LocatedLike[],
  cells: readonly LocatedLike[],
  organs: Record<string, { hp?: unknown; max?: unknown }>,
  selectedLaneId: string,
): Record<string, LaneStatus> {
  const out: Record<string, LaneStatus> = {};
  for (const lane of lanes) {
    const invHere = invaders.filter((iv) => laneIdOf(iv) === lane.id);
    const cellHere = cells.filter((c) => laneIdOf(c) === lane.id);
    const org = lane.kind === 'organ' ? organs[lane.key] : undefined;
    const hp = typeof org?.hp === 'number' ? org.hp : 1;
    const max = typeof org?.max === 'number' ? org.max : 1;
    const damaged = lane.kind === 'organ' && hp < max;
    const critical = lane.kind === 'organ' && hp <= 1 && max > 0;
    // Engine counts DOWN toward the target: low step numbers are closest to danger!
    const urgent =
      damaged ||
      critical ||
      invHere.some((iv) => {
        const step = Number(iv.step ?? lane.steps);
        return lane.kind === 'organ' ? step <= 1 : step <= 2;
      });
    const busy = lane.id === selectedLaneId || invHere.length > 0 || cellHere.length > 0 || urgent;
    out[lane.id] = {
      invaderCount: invHere.length,
      cellCount: cellHere.length,
      damaged,
      critical,
      urgent,
      busy,
    };
  }
  return out;
}

/**
 * Relative row height weight for "All 22 lanes, expanding when busy":
 * designed so ALL 22 lanes fit inside the phone viewport without scrolling.
 * Quiet lanes shrink faint and slim; selected/urgent/occupied lanes expand cleanly.
 */
export function laneRowWeight(
  laneId: string,
  status: LaneStatus | undefined,
  selectedLaneId: string,
): number {
  if (laneId === selectedLaneId) return 3.4;
  if (status?.urgent) return 2.2;
  if (status?.busy) return 1.65;
  return 0.42;
}
