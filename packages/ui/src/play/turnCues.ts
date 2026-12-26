/**
 * Pure turn-cue helpers used by `PlayScreen.tsx` (Step 1 fixes, PR #289).
 * Extracted so unit tests and `tools/ci/selftest.ts` controls verify them directly.
 */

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

/** Matches `packages/engine/src/spread.ts` win condition so `End turn (Win!)` is never a false promise. */
export function willEndTurnWin(input: {
  phase: string;
  turn: number;
  maxTurn: number;
  everInfected: boolean;
  invaderCount: number;
}): boolean {
  return (
    input.phase === 'command' &&
    input.maxTurn > 0 &&
    input.turn > input.maxTurn &&
    input.everInfected &&
    input.invaderCount === 0
  );
}
