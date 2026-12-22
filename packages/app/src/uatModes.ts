import { MODES, SCENARIOS, type ScenarioDef } from '@immunity-wars/content';
import { t } from '@immunity-wars/ui';

/** The three hidden modes UAT offers, ruled 22 December 2026 (docs/LOOK_PLAN.md §83). */
export const UAT_MODES: readonly string[] = ['fullBody', 'newborn', 'weakened'];

/**
 * THE MODES A NEW GAME ALONE MAY BE: the content's choosable ones, and on UAT (our own build,
 * behind our sign-in) the full body, the newborn and the weakened body too. The public app and the
 * Android app offer exactly what the content offers.
 */
export function offeredModes(uat: boolean): typeof MODES {
  if (!uat) return MODES;
  return MODES.map((m) => (UAT_MODES.includes(m.id) ? { ...m, choose: true } : m));
}

/**
 * THE REAL OUTBREAKS A PLAYER MAY PICK (docs/LOOK_PLAN.md section 86): those the content marks
 * offered, on UAT only for now. Every other build offers none, so the title shows no way in.
 */
export function offeredScenarios(uat: boolean): readonly ScenarioDef[] {
  return uat ? SCENARIOS.filter((s) => s.offered === true) : [];
}

/**
 * A REAL OUTBREAK's story, in the player's language: who the body is, said on turn 1, and what
 * happened in the real outbreak on each turn one of its events falls on.
 */
export function storyOf(def: ScenarioDef): {
  opening: string;
  onTurn: Readonly<Record<number, string>>;
} {
  const onTurn: Record<number, string> = {};
  for (const e of def.outbreak?.events ?? [])
    onTurn[e.turn] = t(`scenario.${def.id}.event${e.turn}`);
  return { opening: t(`scenario.${def.id}.story`), onTurn };
}
