/**
 * THE LESSON NAMES THE BUTTON THAT IS THERE (26 December 2026). Alone, a turn's cards have one
 * button, Command your cells: planning was folded away on 25 November (docs/LOOK_PLAN.md section
 * 37). Two of the lesson's sentences went on naming the button that had gone, in every language,
 * until Codex's review read them. The lesson's walk presses what is lit and does not read.
 *
 * Control: pnpm ci:selftest lesson-names-the-button-that-is-there puts one old sentence back.
 */
import { expect, it } from 'vitest';

import { LAZY_LOCALES, UI_I18N_EN, UI_I18N_HI, loadLocale } from './index.js';

const COMMAND = 'play.beginCommand';
const PLAN = 'reveal.plan';

function wrong(name: string, tr: Record<string, string>): string[] {
  return Object.keys(UI_I18N_EN)
    .filter((k) => k.startsWith('guide.'))
    .flatMap((k) => {
      const said = tr[k] ?? '';
      if (said.includes(tr[PLAN] ?? PLAN)) return [`${name} ${k} NAMES A BUTTON THAT IS NOT THERE`];
      const en = (UI_I18N_EN as Record<string, string>)[k] ?? '';
      const names = en.includes((UI_I18N_EN as Record<string, string>)[COMMAND] ?? COMMAND);
      return names && !said.includes(tr[COMMAND] ?? COMMAND)
        ? [`${name} ${k} DOES NOT NAME IT`]
        : [];
    });
}

it('the lesson never names planning, and names Command your cells where the English does', async () => {
  const found = [...wrong('en', UI_I18N_EN), ...wrong('hi', UI_I18N_HI)];
  for (const l of LAZY_LOCALES) found.push(...wrong(l, (await loadLocale(l))?.ui ?? {}));
  expect(found).toEqual([]);
  const named = ['guide.t1.cards', 'guide.t2.cards', 'guide.t3.cards'];
  const en = UI_I18N_EN as Record<string, string>;
  expect(named.filter((k) => en[k]?.includes(en[COMMAND] ?? COMMAND))).toEqual(named);
});
