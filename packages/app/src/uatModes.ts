import { MODES, SCENARIOS, type ScenarioDef } from '@immunity-wars/content';
import { hasKey, t } from '@immunity-wars/ui';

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
 * happened in the real outbreak on each turn that has a moment (`scenario.<id>.event<turn>`), dated
 * where the sources date it, with its clues (queue Q50). A moment is the catalogue's: a turn with no
 * sentence has none, so a scenario's moments are written once, in its words.
 */
export function storyOf(def: ScenarioDef): {
  opening: string;
  onTurn: Readonly<Record<number, string>>;
} {
  const onTurn: Record<number, string> = {};
  const last = (def.outbreak?.lastTurn ?? 0) + 4;
  for (let turn = 2; turn <= last; turn += 1) {
    const key = `scenario.${def.id}.event${String(turn)}`;
    if (hasKey(key)) onTurn[turn] = t(key);
  }
  return { opening: t(`scenario.${def.id}.story`), onTurn };
}
