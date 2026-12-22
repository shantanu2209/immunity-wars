import { MODES } from '@immunity-wars/content';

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
