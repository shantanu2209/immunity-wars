/**
 * Pure turn-cue helpers used by `PlayScreen.tsx` (Step 1 fixes, PR #289).
 * Extracted so unit tests and `tools/ci/selftest.ts` controls verify them directly.
 */
import type { ViewState } from '@immunity-wars/session';

/** Action Points shown in the corner & sheet: show next turn's pool while on planning/arrivals cards. */
export function apShownFor(input: {
  planOpen: boolean;
  arrivalsOpen: boolean;
  apNext: number | null;
  apCurrent: number;
}): number {
  if ((input.planOpen || input.arrivalsOpen) && input.apNext !== null) {
    return input.apNext;
  }
  return input.apCurrent;
}

/**
 * Matches the engine's win condition using ONLY fields present on `ViewState`.
 * (Fixed in PR #289 second review: `viewState` does not carry `everInfected`; once `turn > maxTurn`,
 * the onslaught window is closed and infections have already arrived.)
 */
export function willEndTurnWin(view: ViewState): boolean {
  const phase = String(view['phase'] ?? '');
  const turn = Number(view['turn'] ?? 0);
  const maxTurn = Number(view['maxTurn'] ?? 0);
  const invaders = (view['invaders'] as unknown[] | undefined) ?? [];
  return phase === 'command' && maxTurn > 0 && turn > maxTurn && invaders.length === 0;
}
