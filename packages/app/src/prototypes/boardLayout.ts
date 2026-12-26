/**
 * Pure layout math and presets for the Step 2 landscape board lab (`/boards.html`).
 * Kept framework-free so it can be tested directly with Vitest.
 */
import { ORGANS, ROUTES, ROUTE_KEYS } from '@immunity-wars/content';

export type BoardMode = 'fixed-map' | 'round-map' | 'expanding-22';
export type SizePresetId = 'codex' | 's25-360' | 's25-330' | 's25-274';
export type NewCardMode = 'own-screen' | 'on-board';
export type GermStyle = 'now' | 'outlined' | 'dark-base';
export type PoolChoice = 'standard' | 'fullBody';

export interface SizePreset {
  readonly id: SizePresetId;
  readonly label: string;
  readonly width: number | null;
  readonly height: number | null;
  readonly barHeight: number;
  readonly cellSize: number;
}

export const SIZE_PRESETS: readonly SizePreset[] = [
  { id: 'codex', label: 'Codex (48 / 68)', width: null, height: null, barHeight: 48, cellSize: 68 },
  { id: 's25-360', label: 'S25 Full 780×360', width: 780, height: 360, barHeight: 40, cellSize: 50 },
  { id: 's25-330', label: 'S25 App 697×330', width: 697, height: 330, barHeight: 38, cellSize: 44 },
  { id: 's25-274', label: 'S25 Chrome 697×274', width: 697, height: 274, barHeight: 34, cellSize: 38 },
];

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
    const urgent =
      damaged ||
      critical ||
      invHere.some((iv) => {
        const step = Number(iv.step ?? 0);
        return lane.kind === 'organ' ? step >= lane.steps - 1 : step >= lane.steps - 2;
      });
    const busy =
      lane.id === selectedLaneId || invHere.length > 0 || cellHere.length > 0 || urgent;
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
 * Relative row height weight for the "All 22 lanes, expanding when busy" prototype:
 * selected lanes expand most, busy/urgent lanes expand medium, quiet lanes fold slim.
 */
export function laneRowWeight(
  laneId: string,
  status: LaneStatus | undefined,
  selectedLaneId: string,
): number {
  if (laneId === selectedLaneId) return 3.2;
  if (status?.urgent) return 2.1;
  if (status?.busy) return 1.7;
  return 0.72;
}
